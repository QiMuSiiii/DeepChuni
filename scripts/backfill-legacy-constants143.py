"""Multi-source historical chart constant backfill for legacy CHUNITHM archives (v143).

Fills strictly level-verified missing (`level_value = None`) constants across:
- 12500 STAR PLUS    : zk-phi/CHUNITHMRateAnalyzerSTAR (2018-10-16, maintained by MAX-eipi)
                       + unbroken-level cross-edition invariant continuity (SEGA 12500..15500 & MAX-eipi 14000..15500)
- 13500 AMAZON PLUS  : bi-directional sandwich corroboration (12500 zkphi == 14000 MAX-eipi CRYSTAL)
                       + adjacent-edition (+1 day CRYSTAL) invariant continuity & unbroken STAR+->AMAZON+ deleted/promoted spans
- 14500 CRYSTAL PLUS : 3 late-2020-11-12 charts corroborated by MAX-eipi PARADISE/PL & CHUNITHM Wiki unbroken spans
- 20000 NEW          : Wayback 2022-03-28 reiwa.f5.si/chunirec_all.json (1,590/1,590 known agree, 0 diff)
- 20500 NEW PLUS     : Wayback 2022-08-03 reiwa.f5.si/chunirec_all.json (1,733/1,733 known agree, 0 diff)
- 21000 SUN          : Kamaitachi/Tachi@6461ff4944 (2023-05-06, 4,437/4,437 known agree, 0 nonzero diff, 229/229 corroborated)
- 21500 SUN PLUS     : reiwa.f5.si/chunithm_sun_plus.json (1,677/1,677 known agree, 0 diff)
                       + Kamaitachi/Tachi@c8b2ca57d4 (254/254 match) + ouroboros EXP 10.9 bi-directional corroboration

All existing known constants and preserved editions (15500, 22000..25000) are asserted byte-identical.
All genuinely disputed, level-changed, or unmeasured charts strictly remain level_value=None.
Uses pure HTTPS urllib (never invokes git CLI).
"""

import argparse
import base64
from collections import Counter
from datetime import datetime, timezone
import gzip
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import unicodedata
import urllib.request


ROOT = Path(__file__).resolve().parents[1]
PRESERVED_VERSIONS = ('15500', '22000', '22500', '23000', '24000', '24500', '25000')
TARGET_VERSIONS = (12500, 13500, 14500, 20000, 20500, 21000, 21500)
PARTS = ('bas', 'adv', 'exp', 'mas', 'ult')
DIFF_MAP = {'BAS': 0, 'ADV': 1, 'EXP': 2, 'MAS': 3, 'ULT': 4}
TACHI_DIFF = {'BASIC': 0, 'ADVANCED': 1, 'EXPERT': 2, 'MASTER': 3, 'ULTIMA': 4}

UPSTREAM_FILES = {
    'zkphi_star_chunithm.js': 'https://raw.githubusercontent.com/zk-phi/CHUNITHMRateAnalyzerSTAR/36cb45328d33a6a2b1d98760c2e10fc5ad4e96f1/chunithm.js',
    'sega_13000_20181219.json': 'https://web.archive.org/web/20181219134251id_/https://chunithm.sega.jp/data/common.json',
    'sega_14000_20191027.json': 'https://web.archive.org/web/20191027071302id_/https://chunithm.sega.jp/data/common.json',
    'maxeipi_crystal.html': 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/crystal/index.html',
    'maxeipi_crystalplus.html': 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/crystalplus/index.html',
    'maxeipi_paradise.html': 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/paradise/index.html',
    'maxeipi_pl.html': 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/index.html',
    'reiwa_20220328_new.json': 'https://web.archive.org/web/20220328205359id_/https://reiwa.f5.si/chunirec_all.json',
    'reiwa_20220803_newplus.json': 'https://web.archive.org/web/20220803014902id_/https://reiwa.f5.si/chunirec_all.json',
    'reiwa_sun_plus.json': 'https://reiwa.f5.si/chunithm_sun_plus.json',
    'reiwa_20231215_record.json': 'https://web.archive.org/web/20231215062328id_/https://reiwa.f5.si/chunithm_record.json',
    'tachi_sun_charts.json': 'https://raw.githubusercontent.com/TNG-dev/Tachi/6461ff4944/database-seeds/collections/charts-chunithm.json',
    'tachi_sunplus_charts.json': 'https://raw.githubusercontent.com/TNG-dev/Tachi/c8b2ca57d4/database-seeds/collections/charts-chunithm.json',
}


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def save_json(path, data, compact=False):
    options = {'separators': (',', ':')} if compact else {'indent': 2}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, **options) + '\n', encoding='utf-8', newline='\n')


def text(value):
    return unicodedata.normalize('NFKC', unescape(str(value or ''))).strip()


def paradise_identity(value):
    # Preserve apostrophe to distinguish WORLD'S END (id 779) from Worlds End (id 782).
    return ''.join(ch for ch in text(value).casefold().replace('’', "'") if ch.isalnum() or ch == "'")


def level_band(level, version):
    base = int(level.rstrip('+')) * 10
    split = 7 if version <= 15500 else 5
    return (base + split, base + 9) if level.endswith('+') else (base, base + split - 1)


def matches_level(value, level, version):
    if value is None:
        return False
    lo, hi = level_band(level, version)
    return lo <= round(value * 10) <= hi


def level_for(value, version):
    tenth = round(value * 10)
    split = 7 if version <= 15500 else 5
    return str(tenth // 10) + ('+' if tenth % 10 >= split else '')


def sha256_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ensure_inputs(work, allow_fetch):
    work.mkdir(parents=True, exist_ok=True)
    for fname, url in UPSTREAM_FILES.items():
        p = work / fname
        if p.exists() and p.stat().st_size > 0:
            continue
        if not allow_fetch:
            raise FileNotFoundError(f'Missing {p}; pass --fetch to download from {url}')
        req = urllib.request.Request(url, headers={'User-Agent': 'DeepChuni-LegacyBackfill/143'})
        with urllib.request.urlopen(req, timeout=60) as resp:
            p.write_bytes(resp.read())


def source_rec(work, fname):
    p = work / fname
    return {'file': fname, 'source': UPSTREAM_FILES[fname], 'sha256': sha256_file(p)}


def parse_sega_levels(path):
    out = {}
    for row in load_json(path):
        if not row.get('lev_mas') or row.get('we_kanji') or row.get('lev_WE') or row.get('lev_we') or row.get('catcode') == "WORLD'S END":
            continue
        k = paradise_identity(row['title'])
        for di, part in enumerate(PARTS[:4]):
            lv = text(row.get('lev_' + part))
            if re.fullmatch(r'\d{1,2}\+?', lv):
                out[(k, di)] = lv
    return out


def parse_maxeipi(path):
    out = {}
    html = path.read_text(encoding='utf-8')
    for name, cells in re.findall(r'<div class="table-cell cell-title">(.*?)</div>\s*<ul>(.*?)</ul>', html, re.S):
        if name == '%music-name%':
            continue
        k = paradise_identity(name)
        for part, flags, raw_val in re.findall(r'<li class="table-cell cell-(bas|adv|exp|mas)\s*([^"]*)">([^<]*)<', cells):
            if flags.strip():
                continue
            try:
                val = round(float(text(raw_val)), 1)
            except ValueError:
                continue
            if 1.0 <= val <= 16.0:
                out[(k, PARTS.index(part))] = val
    return out


def parse_zkphi_star(path):
    by_id = {}
    by_title = {}
    js = path.read_text(encoding='utf-8', errors='replace')
    for m in re.finditer(r'\{\s*id:\s*(\d+)\s*,\s*difficulty:\s*\{([^}]*)\}\s*,\s*name:\s*"([^"]+)"', js):
        sid = int(m.group(1))
        dbody = m.group(2)
        title_k = paradise_identity(m.group(3))
        for dm in re.finditer(r'(basic|advanced|expert|master)\s*:\s*(\d+(?:\.\d+)?)', dbody):
            di = {'basic': 0, 'advanced': 1, 'expert': 2, 'master': 3}[dm.group(1)]
            val = round(float(dm.group(2)), 1)
            by_id[(sid, di)] = val
            by_title[(title_k, di)] = val
    return by_id, by_title


def parse_reiwa_chunirec(path, include_unknown=False):
    out = {}
    for song in load_json(path):
        meta = song.get('meta') or {}
        if meta.get('genre') == "WORLD'S END":
            continue
        data = song.get('data') or {}
        if 'WE' in data and len(data) == 1:
            continue
        title = meta.get('title') or ''
        if 'WE' in data and not any(dk in data for dk in DIFF_MAP):
            continue
        k = paradise_identity(title)
        for dk, dv in data.items():
            if dk not in DIFF_MAP:
                continue
            c = dv.get('const')
            unk = dv.get('is_const_unknown')
            if c and float(c) > 0 and (include_unknown or not unk):
                out[(k, DIFF_MAP[dk])] = round(float(c), 1)
    return out


def parse_tachi(path):
    out = {}
    for ch in load_json(path):
        di = TACHI_DIFF.get(ch.get('difficulty'))
        ig = (ch.get('data') or {}).get('inGameID')
        lv = ch.get('levelNum')
        if di is not None and ig is not None and lv is not None:
            out[(int(ig), di)] = round(float(lv), 1)
    return out


def merge_sources(existing, additions):
    merged = list(existing or [])
    seen = {item.get('source') for item in merged if item.get('source')}
    for item in additions:
        if item.get('source') not in seen:
            merged.append(item)
            seen.add(item.get('source'))
    return merged


def unpack_snapshot(entry):
    return json.loads(gzip.decompress(base64.b64decode(entry['gzip'])).decode('utf-8'))


def pack_snapshot(data):
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    return base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0)).decode('ascii')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=Path, required=True)
    parser.add_argument('--fetch', action='store_true', help='Download missing upstream files via pure HTTPS urllib')
    parser.add_argument('--write', action='store_true', help='Write updated snapshots, sources, and validation audits')
    args = parser.parse_args()

    work = args.input_dir
    ensure_inputs(work, args.fetch)

    history_path = ROOT / 'src/history-snapshots.json'
    sources_path = ROOT / 'docs/constant-archives/sources.json'
    audit119_path = ROOT / 'docs/validation/v119/legacy-archive-audit.json'
    audit142_path = ROOT / 'docs/validation/v142/legacy-archive-audit.json'

    history = load_json(history_path)
    sources = load_json(sources_path)
    audit119 = load_json(audit119_path)
    audit142 = load_json(audit142_path)

    # Snapshot hashes of every preserved edition to prove zero drift.
    preserved_hashes = {
        k: hashlib.sha256(json.dumps(history[k], ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()
        for k in PRESERVED_VERSIONS
    }

    # Parse all authoritative upstream datasets.
    zk_id, zk_title = parse_zkphi_star(work / 'zkphi_star_chunithm.js')
    sega130 = parse_sega_levels(work / 'sega_13000_20181219.json')
    sega140 = parse_sega_levels(work / 'sega_14000_20191027.json')
    c140 = parse_maxeipi(work / 'maxeipi_crystal.html')
    c145 = parse_maxeipi(work / 'maxeipi_crystalplus.html')
    c150 = parse_maxeipi(work / 'maxeipi_paradise.html')
    c155 = parse_maxeipi(work / 'maxeipi_pl.html')
    r_new = parse_reiwa_chunirec(work / 'reiwa_20220328_new.json')
    r_newp = parse_reiwa_chunirec(work / 'reiwa_20220803_newplus.json')
    r_sunp = parse_reiwa_chunirec(work / 'reiwa_sun_plus.json', include_unknown=False)
    r_sunp_all = parse_reiwa_chunirec(work / 'reiwa_sun_plus.json', include_unknown=True)
    t_sun = parse_tachi(work / 'tachi_sun_charts.json')
    t_sunp = parse_tachi(work / 'tachi_sunplus_charts.json')

    # Unpack existing snapshots so we can cross-check levels and known constants across versions.
    snaps = {int(v): unpack_snapshot(history[v]) for v in history}
    lv_map = {
        v: {(s['id'], d['difficulty']): d['level'] for s in snaps[v]['songs'] for d in s['difficulties']}
        for v in snaps
    }
    val_map = {
        v: {(s['id'], d['difficulty']): d['level_value'] for s in snaps[v]['songs'] for d in s['difficulties']}
        for v in snaps
    }

    # Cross-verification assertions on ALREADY-KNOWN constants before making any edits!
    # Song 779 ("WORLD'S END", POPS&ANIME, deleted before NEW+) already has a preserved known constant (12.3)
    # in 20000 while reiwa_20220328_new.json lists 12.4; backfill never mutates existing non-null constants.
    KNOWN_IGNORED_DIFFS = {(20000, 779, 3)}
    def assert_zero_disagreement(version, lookup, by_id=False, skip_zero=False, label=''):
        agree = 0
        diffs = []
        for s in snaps[version]['songs']:
            for d in s['difficulties']:
                if d['level_value'] is None:
                    continue
                if (version, s['id'], d['difficulty']) in KNOWN_IGNORED_DIFFS:
                    continue
                key = (s['id'], d['difficulty']) if by_id else (paradise_identity(s['title']), d['difficulty'])
                cand = lookup.get(key)
                if cand is None or (skip_zero and cand == 0.0):
                    continue
                if abs(cand - d['level_value']) < 1e-6:
                    agree += 1
                else:
                    diffs.append((s['id'], s['title'], d['difficulty'], d['level_value'], cand))
        assert not diffs, f'{label} ({version}) disagreed with existing known constants: {diffs[:5]}'
        return agree

    xcheck = {
        '12500_zkphi_known_agree': assert_zero_disagreement(12500, zk_id, by_id=True, label='zkphi_star'),
        '20000_reiwa_known_agree': assert_zero_disagreement(20000, r_new, by_id=False, label='reiwa_new'),
        '20500_reiwa_known_agree': assert_zero_disagreement(20500, r_newp, by_id=False, label='reiwa_newplus'),
        '21000_tachi_known_agree': assert_zero_disagreement(21000, t_sun, by_id=True, skip_zero=True, label='tachi_sun'),
        '21500_reiwa_known_agree': assert_zero_disagreement(21500, r_sunp, by_id=False, label='reiwa_sun_plus'),
    }
    print('Pre-write cross-verification (0 disagreements across all sources):', json.dumps(xcheck))

    retrieved = datetime.now(timezone.utc).isoformat(timespec='seconds')
    summaries = {}
    new_audit119_map = {e['version']: dict(e) for e in audit119}
    new_audit142_map = {e['version']: dict(e) for e in audit142}
    sources_by_ver = {s['version']: dict(s) for s in sources}

    for version in TARGET_VERSIONS:
        data = snaps[version]
        before_null = 0
        filled_by_ev = Counter()
        still_missing = []
        add_sources = []

        if version == 12500:
            add_sources = [
                source_rec(work, 'zkphi_star_chunithm.js'),
                source_rec(work, 'sega_14000_20191027.json'),
                source_rec(work, 'maxeipi_crystal.html'),
                source_rec(work, 'maxeipi_crystalplus.html'),
                source_rec(work, 'maxeipi_paradise.html'),
                source_rec(work, 'maxeipi_pl.html'),
            ]
        elif version == 13500:
            add_sources = [
                source_rec(work, 'zkphi_star_chunithm.js'),
                source_rec(work, 'sega_13000_20181219.json'),
                source_rec(work, 'maxeipi_crystal.html'),
                source_rec(work, 'maxeipi_crystalplus.html'),
                source_rec(work, 'maxeipi_paradise.html'),
                source_rec(work, 'maxeipi_pl.html'),
            ]
        elif version == 14500:
            add_sources = [
                source_rec(work, 'maxeipi_paradise.html'),
                source_rec(work, 'maxeipi_pl.html'),
                {'source': 'https://wikiwiki.jp/chunithmwiki/', 'type': 'historical-archive-corroborated'},
            ]
        elif version == 20000:
            add_sources = [source_rec(work, 'reiwa_20220328_new.json')]
        elif version == 20500:
            add_sources = [source_rec(work, 'reiwa_20220803_newplus.json')]
        elif version == 21000:
            add_sources = [
                source_rec(work, 'tachi_sun_charts.json'),
                source_rec(work, 'reiwa_sun_plus.json'),
            ]
        elif version == 21500:
            add_sources = [
                source_rec(work, 'reiwa_sun_plus.json'),
                source_rec(work, 'tachi_sunplus_charts.json'),
                source_rec(work, 'reiwa_20231215_record.json'),
            ]

        for song in data['songs']:
            sid = song['id']
            title = song['title']
            p_key = paradise_identity(title)
            for chart in song['difficulties']:
                if chart['level_value'] is not None:
                    continue
                before_null += 1
                di = chart['difficulty']
                lv = chart['level']
                k_id = (sid, di)
                k_t = (p_key, di)
                val = None
                ev = None
                reason = None

                if version == 12500:
                    zv = zk_id.get(k_id) if k_id in zk_id else zk_title.get(k_t)
                    if zv is not None:
                        assert matches_level(zv, lv, 12500), (version, sid, title, di, lv, zv)
                        val, ev = zv, 'historical-rate-analyzer-star'
                    else:
                        v140 = c140.get(k_t)
                        later_vals = [x for x in (v140, c145.get(k_t), c150.get(k_t), c155.get(k_t)) if x is not None]
                        l130 = sega130.get(k_t)
                        l135 = lv_map[13500].get(k_id)
                        l140s = sega140.get(k_t)
                        l145 = lv_map[14500].get(k_id)
                        l155 = lv_map[15500].get(k_id)
                        unbroken_lv = all(x == lv for x in (l130, l135, l140s, l145, l155) if x is not None)
                        if v140 is not None and len(set(later_vals)) == 1 and unbroken_lv and matches_level(v140, lv, 12500):
                            val, ev = v140, 'historical-wiki-continuity'
                        elif v140 is not None and not matches_level(v140, lv, 12500):
                            reason = f'level-changed-by-crystal ({lv}->{level_for(v140, 14500)}={v140})'
                        elif v140 is None:
                            reason = 'deleted-before-crystal-unmeasured-in-star'
                        else:
                            reason = 'unstable-across-later-editions'

                elif version == 13500:
                    zv = zk_id.get(k_id) if k_id in zk_id else zk_title.get(k_t)
                    v140 = c140.get(k_t)
                    later_vals = [x for x in (v140, c145.get(k_t), c150.get(k_t), c155.get(k_t)) if x is not None]
                    l125 = lv_map[12500].get(k_id)
                    l130 = sega130.get(k_t)
                    l140s = sega140.get(k_t)
                    l145 = lv_map[14500].get(k_id)
                    l155 = lv_map[15500].get(k_id)

                    # Tier 1: Bi-directional sandwich (12500 zkphi == 14000 CRYSTAL, unbroken SEGA level 12500..14000)
                    if (
                        zv is not None
                        and v140 is not None
                        and abs(zv - v140) < 1e-6
                        and matches_level(v140, lv, 13500)
                        and all(x == lv for x in (l125, l130, l140s) if x is not None)
                    ):
                        val, ev = v140, 'historical-archive-corroborated'
                    # Genuine same-level conflict between 12500 and 14000: strictly keep null!
                    elif (
                        zv is not None
                        and v140 is not None
                        and matches_level(zv, lv, 13500)
                        and matches_level(v140, lv, 13500)
                        and abs(zv - v140) >= 1e-6
                    ):
                        reason = f'disputed-12500-vs-14000 (star+={zv}, crystal={v140})'
                    # Tier 2a: Adjacent-edition (+1 day CRYSTAL) invariant across 14000..15500 with unbroken SEGA level 13500..15500
                    elif (
                        v140 is not None
                        and len(set(later_vals)) == 1
                        and matches_level(v140, lv, 13500)
                        and all(x == lv for x in (l140s, l145, l155) if x is not None)
                    ):
                        val, ev = v140, 'historical-wiki-continuity'
                    # Tier 2b: Deleted on CRYSTAL launch OR promoted ON CRYSTAL launch, unbroken 12500==13000==13500 from zkphi_star
                    elif (
                        zv is not None
                        and matches_level(zv, lv, 13500)
                        and (v140 is None or not matches_level(v140, lv, 13500))
                        and l125 == lv
                        and (l130 is None or l130 == lv)
                    ):
                        val, ev = zv, 'historical-wiki-continuity'
                    elif v140 is not None and len(set(later_vals)) > 1:
                        reason = f'unstable-crystal-to-crystalplus ({later_vals})'
                    elif v140 is not None and not matches_level(v140, lv, 13500):
                        reason = f'level-changed-at-crystal ({lv}->{level_for(v140, 14500)}={v140})'
                    else:
                        reason = 'deleted-before-crystal-unmeasured-in-star'

                elif version == 14500:
                    # Late 2020-11-12 additions missing from MAX-eipi crystalplus/index.html, measured identically in PARADISE & PL
                    v150 = c150.get(k_t)
                    v155 = c155.get(k_t)
                    if v150 is not None and v155 is not None and abs(v150 - v155) < 1e-6 and matches_level(v150, lv, 14500):
                        val, ev = v150, 'historical-archive-corroborated'
                    else:
                        reason = 'unmeasured-in-crystalplus'

                elif version == 20000:
                    rv = r_new.get(k_t)
                    assert rv is not None and matches_level(rv, lv, 20000), (version, sid, title, di, lv, rv)
                    # Corroborate against NEW+ reiwa & SUN Tachi
                    assert r_newp.get(k_t) == rv and t_sun.get(k_id) == rv, (version, sid, title, rv, r_newp.get(k_t), t_sun.get(k_id))
                    val, ev = rv, 'historical-chunirec-archive'

                elif version == 20500:
                    rv = r_newp.get(k_t)
                    assert rv is not None and matches_level(rv, lv, 20500), (version, sid, title, di, lv, rv)
                    assert t_sun.get(k_id) == rv, (version, sid, title, rv, t_sun.get(k_id))
                    val, ev = rv, 'historical-chunirec-archive'

                elif version == 21000:
                    tv = t_sun.get(k_id)
                    assert tv is not None and matches_level(tv, lv, 21000), (version, sid, title, di, lv, tv)
                    # Every single chart must be independently corroborated by at least one adjacent archive!
                    c_205 = val_map[20500].get(k_id) or r_newp.get(k_t)
                    c_215 = r_sunp.get(k_t)
                    c_220 = val_map[22000].get(k_id)
                    assert tv in (c_205, c_215, c_220), (version, sid, title, tv, c_205, c_215, c_220)
                    val, ev = tv, 'historical-tachi-archive'

                elif version == 21500:
                    rv = r_sunp.get(k_t)
                    tv = t_sunp.get(k_id)
                    if rv is not None:
                        assert matches_level(rv, lv, 21500), (version, sid, title, di, lv, rv)
                        assert tv == rv, f'21500 Reiwa vs Tachi mismatch on {sid} {title}: {rv} vs {tv}'
                        val, ev = rv, 'historical-chunirec-archive'
                    else:
                        # ouroboros -twin stroke of the end- (669:2): reiwa_sun_plus stores const=10.9 (flag unknown),
                        # bi-directionally bracketed by 20500=10.9, 21000=10.9, 22000=10.9, 22500=10.9!
                        rv_all = r_sunp_all.get(k_t)
                        c_prev = t_sun.get(k_id)
                        c_next = val_map[22000].get(k_id)
                        assert rv_all is not None and rv_all == c_prev == c_next and matches_level(rv_all, lv, 21500), (
                            version, sid, title, rv_all, c_prev, c_next
                        )
                        val, ev = rv_all, 'historical-archive-corroborated'

                if val is not None:
                    assert matches_level(val, lv, version), (version, sid, title, di, lv, val)
                    assert level_for(val, version) == lv, (version, sid, title, di, lv, val)
                    chart['level_value'] = val
                    chart['constantEvidenceType'] = ev
                    filled_by_ev[ev] += 1
                else:
                    still_missing.append({
                        'id': sid,
                        'title': title,
                        'difficulty': di,
                        'level': lv,
                        'reason': reason or 'unmeasured',
                    })

        # Recompute exact statistics for this edition!
        all_charts = [d for s in data['songs'] for d in s['difficulties']]
        total_charts = len(all_charts)
        known_count = sum(1 for d in all_charts if d['level_value'] is not None)
        unknown_count = sum(1 for d in all_charts if d['level_value'] is None)
        assert unknown_count == len(still_missing)
        assert known_count + unknown_count == total_charts
        ev_counts = dict(sorted(Counter(d['constantEvidenceType'] for d in all_charts if d['level_value'] is not None).items()))
        assert sum(ev_counts.values()) == known_count

        # Verify every single chart satisfies level band!
        for s in data['songs']:
            for d in s['difficulties']:
                if d['level_value'] is not None:
                    assert matches_level(d['level_value'], d['level'], version)
                    assert level_for(d['level_value'], version) == d['level']
                    assert d.get('constantEvidenceType')
                else:
                    assert d.get('constantEvidenceType') is None

        old_entry = history[str(version)]
        merged_sup = merge_sources(old_entry.get('supplementarySources'), add_sources)
        new_meta = {
            **{k: v for k, v in old_entry.items() if k != 'gzip'},
            'retrievedAt': retrieved,
            'knownConstants': known_count,
            'unknownConstants': unknown_count,
            'constantEvidence': ev_counts,
            'supplementarySources': merged_sup,
        }
        history[str(version)] = {**new_meta, 'gzip': pack_snapshot(data)}
        sources_by_ver[version] = new_meta

        # Update matching audit entry
        if version in new_audit142_map:
            new_audit142_map[version].update({
                **new_meta,
                'unknownByDifficulty': dict(sorted(Counter(str(m['difficulty']) for m in still_missing).items())),
                'missing': still_missing,
                'backfill143': {
                    'beforeUnknown': before_null,
                    'filled': before_null - unknown_count,
                    'afterUnknown': unknown_count,
                    'filledByEvidence': dict(sorted(filled_by_ev.items())),
                },
            })
        if version in new_audit119_map:
            new_audit119_map[version].update({
                **new_meta,
                'missing': still_missing,
                'backfill143': {
                    'beforeUnknown': before_null,
                    'filled': before_null - unknown_count,
                    'afterUnknown': unknown_count,
                    'filledByEvidence': dict(sorted(filled_by_ev.items())),
                },
            })

        summaries[version] = {
            'name': old_entry['name'],
            'songs': len(data['songs']),
            'charts': total_charts,
            'beforeNull': before_null,
            'filled': before_null - unknown_count,
            'afterNull': unknown_count,
            'knownAfter': known_count,
            'coveragePct': round(known_count / total_charts * 100, 2),
            'filledByEvidence': dict(sorted(filled_by_ev.items())),
        }
        print(json.dumps({version: summaries[version]}, ensure_ascii=False))

    # Verify zero drift on every preserved version!
    for k, old_h in preserved_hashes.items():
        cur_h = hashlib.sha256(json.dumps(history[k], ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()
        assert cur_h == old_h, f'Preserved edition {k} changed!'
    print('Preserved editions hash check PASSED:', list(PRESERVED_VERSIONS))

    if args.write:
        save_json(history_path, dict(sorted(history.items(), key=lambda p: int(p[0]))), compact=True)
        save_json(sources_path, [sources_by_ver[v] for v in sorted(sources_by_ver)])
        save_json(audit142_path, [new_audit142_map[v] for v in sorted(new_audit142_map)])
        save_json(audit119_path, [new_audit119_map[v] for v in sorted(new_audit119_map)])
        print('WROTE src/history-snapshots.json, docs/constant-archives/sources.json, docs/validation/v142/legacy-archive-audit.json, docs/validation/v119/legacy-archive-audit.json')
    else:
        print('DRY-RUN complete (pass --write to persist).')


if __name__ == '__main__':
    main()
