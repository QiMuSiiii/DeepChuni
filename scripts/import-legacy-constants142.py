"""Build STAR PLUS (12500), AMAZON PLUS (13500), and CRYSTAL PLUS (14500) Japanese archives.

SEGA Wayback Machine common.json captures provide official song membership and displayed levels.
Authoritative community historical constant archives provide measured constants:
- CRYSTAL PLUS (14500): MAX-eipi/ChunithmMusicDataTable crystalplus/index.html + @RKS49019722 Mainframe blog
- AMAZON PLUS (13500): @RKS49019722 Mainframe blog (660 MAS OP max 50891.50 verified) + CHUNITHM Wiki history
- STAR PLUS (12500): @RKS49019722 Mainframe blog + CHUNITHM Wiki STAR+ version-span history

Pre-NEW CHUNITHM uses split=7 (.0-.6 integer, .7-.9 '+') and Lv.1-6 strictly equal n.0.
Unmeasured Lv.7+ charts strictly remain level_value=None without constantEvidenceType.
Existing v119+ entries in src/history-snapshots.json are preserved untouched.
"""

import argparse
import base64
from collections import Counter, defaultdict
from datetime import datetime, timezone
import gzip
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import unicodedata


ROOT = Path(__file__).resolve().parents[1]
SEGA = 'https://chunithm.sega.jp'
PARTS = ('bas', 'adv', 'exp', 'mas')
PL_ERAS = (
    ('2015-07-16', 10000), ('2016-02-04', 10500), ('2016-08-25', 11000),
    ('2017-02-09', 11500), ('2017-08-24', 12000), ('2018-03-08', 12500),
    ('2018-10-25', 13000), ('2019-04-11', 13500), ('2019-10-24', 14000),
    ('2020-07-16', 14500), ('2021-01-21', 15000), ('2021-05-13', 15500),
)

EDITIONS = {
    12500: {
        'name': 'STAR PLUS',
        'cutoff': '2018-10-24',
        'sega_file': 'star-plus-sega-20181010.json',
        'sega_url': f'https://web.archive.org/web/20181010080755id_/{SEGA}/js/music/json/common.json',
        'late_file': 'amazon-early-sega-20181219.json',
        'late_url': f'https://web.archive.org/web/20181219134251id_/{SEGA}/data/common.json',
        'late_max_release': '181024',
        'late_exact_release': '181011',
        'wiki_additions_file': 'wiki-star-plus-additions.html',
        'wiki_additions_url': 'https://wikiwiki.jp/chunithmwiki/CHUNITHM%20STAR%20PLUS%20%E6%A5%BD%E6%9B%B2%E4%B8%80%E8%A6%A7(%E8%BF%BD%E5%8A%A0%E6%97%A5%E9%A0%86)',
        'blog_file': 'star-plus-fanclub.html',
        'blog_url': 'https://chunithmfanclub.hatenablog.com/entry/2018/02/10/050504',
        'author_file': None,
        'author_url': None,
    },
    13500: {
        'name': 'AMAZON PLUS',
        'cutoff': '2019-10-23',
        'sega_file': 'amazon-plus-sega-20190726.json',
        'sega_url': f'https://web.archive.org/web/20190726061440id_/{SEGA}/data/common.json',
        'late_file': 'crystal-start-sega-20191027.json',
        'late_url': f'https://web.archive.org/web/20191027071302id_/{SEGA}/data/common.json',
        'late_max_release': '191023',
        'late_exact_release': None,
        'wiki_additions_file': 'wiki-amazon-plus-additions.html',
        'wiki_additions_url': 'https://wikiwiki.jp/chunithmwiki/CHUNITHM%20AMAZON%20PLUS%20%E6%A5%BD%E6%9B%B2%E4%B8%80%E8%A6%A7(%E8%BF%BD%E5%8A%A0%E6%97%A5%E9%A0%86)',
        'blog_file': 'amazon-plus-fanclub.html',
        'blog_url': 'https://chunithmfanclub.hatenablog.com/entry/2019/04/02/120832',
        'author_file': None,
        'author_url': None,
    },
    14500: {
        'name': 'CRYSTAL PLUS',
        'cutoff': '2021-01-20',
        'sega_file': 'crystal-plus-sega-20210119.json',
        'sega_url': f'https://web.archive.org/web/20210119064445id_/{SEGA}/data/common.json',
        'late_file': None,
        'late_url': None,
        'late_max_release': None,
        'late_exact_release': None,
        'wiki_additions_file': None,
        'wiki_additions_url': None,
        'blog_file': 'crystal-plus-fanclub.html',
        'blog_url': 'https://chunithmfanclub.hatenablog.com/entry/2020/07/03/214826',
        'author_file': 'crystal-plus-author-index.html',
        'author_url': 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/crystalplus/index.html',
    },
}


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def save_json(path, data, compact=False):
    options = {'separators': (',', ':')} if compact else {'indent': 2}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, **options) + '\n', encoding='utf-8', newline='\n')


def text(value):
    return unicodedata.normalize('NFKC', unescape(str(value or ''))).strip()


def identity(value):
    return ''.join(char for char in text(value).casefold() if char.isalnum())


def paradise_identity(value):
    # Distinguish WORLD'S END (id 779) from Worlds End (id 782).
    return ''.join(char for char in text(value).casefold().replace('’', "'") if char.isalnum() or char == "'")


def number(value):
    try:
        parsed = float(text(value))
    except ValueError:
        return None
    return round(parsed, 1) if 1 <= parsed <= 16 and abs(parsed * 10 - round(parsed * 10)) < 1e-6 else None


def level_band(level):
    base = int(level.rstrip('+')) * 10
    return (base + 7, base + 9) if level.endswith('+') else (base, base + 6)


def matches_level(value, level):
    if value is None:
        return False
    lo, hi = level_band(level)
    return lo <= round(value * 10) <= hi


def level_for(value):
    tenth = round(value * 10)
    return str(tenth // 10) + ('+' if tenth % 10 >= 7 else '')


def sega_date(raw):
    raw = str(raw or '').strip()
    return datetime.strptime(raw, '%y%m%d').date().isoformat() if re.fullmatch(r'\d{6}', raw) else None


def era_for_date(iso_date):
    return max((ver for when, ver in PL_ERAS if when <= iso_date), default=10000)


def source_record(path, url):
    return {'file': path.name, 'source': url, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def sega_songs(path):
    rows = []
    for row in load_json(path):
        if not row.get('lev_mas') or row.get('we_kanji') or row.get('lev_WE') or row.get('lev_we') or row.get('catcode') == "WORLD'S END":
            continue
        copy = dict(row)
        copy['title'] = unescape(row['title'])
        copy['artist'] = unescape(row['artist'])
        rows.append(copy)
    keys = [(row['title'], row['artist']) for row in rows]
    assert len(set(keys)) == len(rows), path
    return rows


def author_table_values(path):
    values = defaultdict(set)
    rows = re.findall(r'<div class="table-cell cell-title">(.*?)</div>\s*<ul>(.*?)</ul>',
                      path.read_text(encoding='utf-8'), re.S)
    for name, cells in rows:
        if name == '%music-name%':
            continue
        key = paradise_identity(unescape(name))
        for part, flags, raw_val in re.findall(r'<li class="table-cell cell-(bas|adv|exp|mas)\s*([^"]*)">([^<]*)<', cells):
            value = number(raw_val)
            if value is not None and not flags.strip():
                values[key, PARTS.index(part)].add(value)
    return values


def blog_table_values(path, aliases):
    values = defaultdict(set)
    html = path.read_text(encoding='utf-8', errors='replace')
    for table in re.findall(r'<table[^>]*>(.*?)</table>', html, re.S):
        for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', table, re.S):
            tds = re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', tr, re.S)
            if len(tds) < 2:
                continue
            head = re.sub(r'<[^>]+>', '', unescape(tds[0])).strip()
            if not re.fullmatch(r'1[0-4]\.\d', head):
                continue
            val = round(float(head), 1)
            cell_html = re.sub(r'<br\s*/?>', '\n', tds[1])
            cell_html = re.sub(r'</p>\s*<p[^>]*>', '\n', cell_html)
            cell = re.sub(r'<[^>]+>', '', unescape(cell_html))
            for line in (ln.strip() for ln in cell.splitlines() if ln.strip()):
                for part in re.split(r'\s*/\s*', line):
                    part = part.strip()
                    if not part:
                        continue
                    diff = 3
                    tag_match = re.search(r'\s*\((EXP|EX|MAS|赤)\)\s*$', part, re.I)
                    if tag_match:
                        tag = tag_match.group(1).upper()
                        diff = 2 if tag in ('EXP', 'EX', '赤') else 3
                        part = part[:tag_match.start()].strip()
                    mapped = aliases.get(part, part)
                    for item in (mapped if isinstance(mapped, list) else [mapped]):
                        values[paradise_identity(item), diff].add(val)
    return values


def match_canonical(row, by_title, title_aliases):
    if row['title'] in title_aliases:
        return title_aliases[row['title']]
    candidates = [s for s in by_title[identity(row['title'])] if s['version'] <= 15500] or by_title[identity(row['title'])]
    artist = identity(row['artist'])
    exact_artist = [s for s in candidates if identity(s.get('artist')) == artist]
    if len(exact_artist) == 1:
        return exact_artist[0]
    sub_artist = [s for s in candidates if artist and identity(s.get('artist')) and (artist in identity(s.get('artist')) or identity(s.get('artist')) in artist)]
    if len(sub_artist) == 1:
        return sub_artist[0]
    if len(candidates) == 1:
        return candidates[0]
    return None


def chosen_constant(options, level):
    for evidence, values in options:
        fitting = {value for value in values if matches_level(value, level)}
        if len(fitting) == 1:
            return fitting.pop(), evidence
    return None, None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=Path, required=True)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    work = args.input_dir

    history_path = ROOT / 'src/history-snapshots.json'
    source_path = ROOT / 'docs/constant-archives/sources.json'
    history = load_json(history_path)
    sources = load_json(source_path)

    # Snapshot SHA-256 of every pre-existing key so we can prove zero drift on write.
    preserved_keys = [k for k in history if int(k) not in EDITIONS]
    preserved_hashes = {
        k: hashlib.sha256(json.dumps(history[k], ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
        for k in preserved_keys
    }

    metadata = {}
    pl_release_dates = {}
    archive_versions = None
    for key in sorted(history, key=int, reverse=True):
        if int(key) in EDITIONS:
            continue
        payload = json.loads(gzip.decompress(base64.b64decode(history[key]['gzip'])))
        if int(key) == 15500:
            archive_versions = list(payload['versions'])
            for song in payload['songs']:
                if song.get('release_date'):
                    pl_release_dates[song['id']] = song['release_date']
        for song in payload['songs']:
            if any(chart['difficulty'] == 3 for chart in song['difficulties']):
                metadata.setdefault(song['id'], song)
    for song in load_json(ROOT / 'src/catalog-24000.json')['songs']:
        if any(chart['difficulty'] == 3 for chart in song['difficulties']):
            metadata.setdefault(song['id'], song)
    for song in load_json(ROOT / 'src/deleted-songs-jp.json')['songs']:
        metadata.setdefault(song['id'], song)

    assert archive_versions is not None, '15500 snapshot must provide base version list'
    by_title = defaultdict(list)
    for song in metadata.values():
        by_title[identity(song['title'])].append(song)

    m119 = load_json(ROOT / 'docs/constant-archives/legacy-matches119.json')
    m142 = load_json(ROOT / 'docs/constant-archives/legacy-matches142.json')
    pl_aliases = {title: metadata[ident] for title, ident in m119['paradiseIds'].items()}
    blog_aliases = m142['blogTitleAliases']

    retrieved = datetime.now(timezone.utc).isoformat(timespec='seconds')
    new_snapshots = {}
    report = []

    for version in sorted(EDITIONS):
        cfg = EDITIONS[version]
        name = cfg['name']
        cutoff = cfg['cutoff']
        sega_path = work / cfg['sega_file']
        upstream = [source_record(sega_path, cfg['sega_url'])]
        raw = sega_songs(sega_path)

        late_keys = set()
        if cfg['late_file']:
            late_path = work / cfg['late_file']
            upstream.append(source_record(late_path, cfg['late_url']))
            existing_pid = {paradise_identity(r['title']) for r in raw}
            existing_id = {identity(r['title']) for r in raw}
            late_candidates = sega_songs(late_path)
            late_overrides = m142.get('lateLevelOverrides', {}).get(str(version), {})
            for cand in late_candidates:
                rel = cand.get('release') or ''
                if cfg['late_exact_release'] is not None:
                    if rel != cfg['late_exact_release']:
                        continue
                elif not rel or rel > cfg['late_max_release']:
                    continue
                if paradise_identity(cand['title']) in existing_pid:
                    continue
                if identity(cand['title']) in existing_id and text(cand['title']) not in ("WORLD'S END", 'Worlds End'):
                    continue
                if cand['title'] in late_overrides:
                    for field, lv in late_overrides[cand['title']].items():
                        if field.startswith('lev_'):
                            cand[field] = lv
                raw.append(cand)
                late_keys.add((cand['title'], cand['artist']))

        if cfg['wiki_additions_file']:
            w_add = work / cfg['wiki_additions_file']
            if w_add.exists():
                upstream.append(source_record(w_add, cfg['wiki_additions_url']))

        author_vals = {}
        if cfg['author_file']:
            author_path = work / cfg['author_file']
            author_vals = author_table_values(author_path)
            upstream.append(source_record(author_path, cfg['author_url']))

        blog_path = work / cfg['blog_file']
        blog_vals = blog_table_values(blog_path, blog_aliases)
        upstream.append(source_record(blog_path, cfg['blog_url']))

        wiki_obs = defaultdict(set)
        for entry in m142['wikiObservations']:
            if entry['version'] != version:
                continue
            for title, val in entry['constants'].items():
                wiki_obs[paradise_identity(title), entry['difficulty']].add(round(float(val), 1))
            upstream.append({'source': entry['source'], 'type': 'historical-wiki-observation'})

        # Cross-verification assertions
        cross_check = {}
        if version == 14500:
            disagreements = []
            overlap = 0
            for k, bset in blog_vals.items():
                if k in author_vals:
                    overlap += 1
                    if bset != author_vals[k]:
                        disagreements.append((k, sorted(bset), sorted(author_vals[k])))
            assert not disagreements, f'CRYSTAL PLUS author vs blog disagreements: {disagreements}'
            cross_check = {'authorVsBlogOverlap': overlap, 'disagreements': 0}

        songs, missing, unmatched, extras = [], [], [], []
        evidence_counts = Counter()
        ap_blog_mas_constants = []

        for row in raw:
            origin = int(row['id']) if row.get('id') is not None and str(row['id']).isdigit() else None
            title = row['title']
            match = match_canonical(row, by_title, pl_aliases)
            if match is None:
                unmatched.append({'archiveId': origin, 'title': title, 'artist': row['artist'],
                                  'candidates': [s['id'] for s in by_title[identity(title)]]})
                continue
            ident = match['id']
            raw_date = sega_date(row.get('release'))
            is_late = (title, row['artist']) in late_keys

            # Use SEGA corrected release date from 15500 when a late-capture row carried a placeholder date.
            historical_date = raw_date
            if is_late and ident in pl_release_dates and pl_release_dates[ident] <= cutoff:
                historical_date = pl_release_dates[ident]
            if historical_date:
                assert historical_date <= cutoff, (version, title, historical_date, cutoff)

            # Determine debut version cleanly: modern non-deleted metadata has true debut;
            # deleted-songs-jp encoded lastVersion, so derive debut from SEGA release date for deleted songs.
            if match.get('deleted') or int(match['version']) > version:
                debut = min(int(match['version']), era_for_date(historical_date)) if historical_date else version
            else:
                debut = int(match['version'])
            assert debut <= version, (version, title, debut, historical_date)

            p_key = paradise_identity(title)
            known_meta = {d['difficulty']: d for d in match.get('difficulties', [])}
            charts = []
            for difficulty, part in enumerate(PARTS):
                level = text(row.get('lev_' + part))
                assert re.fullmatch(r'\d{1,2}\+?', level), (version, title, part, level)
                a_vals = author_vals.get((p_key, difficulty), set())
                b_vals = blog_vals.get((p_key, difficulty), set())
                w_vals = wiki_obs.get((p_key, difficulty), set())
                options = []
                if version == 14500:
                    options.append(('historical-crystalplus-table', a_vals))
                options.append(('historical-mainframe-blog', b_vals))
                options.append(('historical-wiki-observation', w_vals))
                value, evidence = chosen_constant(options, level)
                if value is None and int(level.rstrip('+')) <= 6:
                    # Pre-NEW CHUNITHM Lv.1-6 have no decimals and no '+' band (verified 0 exceptions across 3,200+ charts).
                    value, evidence = float(int(level)), 'historical-display-level'
                if value is not None:
                    assert matches_level(value, level), (version, title, part, level, value)
                    assert level_for(value) == level, (version, title, part, level, value)
                if version == 13500 and difficulty == 3 and evidence == 'historical-mainframe-blog':
                    ap_blog_mas_constants.append(value)

                details = known_meta.get(difficulty, {})
                chart = {
                    'difficulty': difficulty,
                    'level': level,
                    'level_value': value,
                    'version': debut,
                    'note_designer': details.get('note_designer') or '',
                    'notes': details.get('notes') or {'total': 0},
                }
                if evidence:
                    chart['constantEvidenceType'] = evidence
                    evidence_counts[evidence] += 1
                else:
                    missing.append({
                        'id': ident,
                        'title': title,
                        'difficulty': difficulty,
                        'level': level,
                        'sourceConflicts': sorted(a_vals | b_vals | w_vals),
                    })
                charts.append(chart)

            if is_late:
                extras.append({'id': ident, 'title': title})
            songs.append({
                'id': ident,
                'title': title,
                'artist': row['artist'],
                'version': debut,
                'genre': match.get('genre') or row.get('catname') or row.get('catcode'),
                'bpm': match.get('bpm'),
                'difficulties': charts,
                **({'release_date': historical_date} if historical_date else {}),
                **({'legacyWebId': origin} if origin is not None else {}),
            })

        if version == 13500:
            op_max = sum((c + 3.0) * 5.0 for c in ap_blog_mas_constants)
            assert len(ap_blog_mas_constants) == 660, len(ap_blog_mas_constants)
            assert abs(op_max - 50891.50) < 1e-9, f'AMAZON PLUS 660 MAS OP max mismatch: {op_max}'
            cross_check = {'blogMasCount': 660, 'blogPublishedMasOpMax': 50891.50, 'computedMasOpMax': round(op_max, 2)}

        duplicates = [ident for ident, count in Counter(s['id'] for s in songs).items() if count != 1]
        ordinary = sum(len(s['difficulties']) for s in songs)
        counts = {
            'songs': len(songs),
            'charts': ordinary,
            'knownConstants': ordinary - len(missing),
            'unknownConstants': len(missing),
            'constantEvidence': dict(sorted(evidence_counts.items())),
        }
        provenance = {
            'version': version,
            'name': name,
            'cutoffDate': cutoff,
            'source': cfg['sega_url'],
            'retrievedAt': retrieved,
            'sha256': upstream[0]['sha256'],
            'provider': 'SEGA 日服曲库存档 / 历史定数表',
            'region': '日服历史档案',
            'reference': True,
            **counts,
            'supplementarySources': upstream[1:],
            'updateNotices': [],
            'lateSongs': extras,
        }
        validation = {
            **provenance,
            'crossCheck': cross_check,
            'unknownByDifficulty': dict(sorted(Counter(c['difficulty'] for c in missing).items())),
            'unmatched': unmatched,
            'duplicateMappedIds': duplicates,
            'missing': missing,
        }
        print(json.dumps({
            'version': version,
            'name': name,
            **counts,
            'unknownByDifficulty': validation['unknownByDifficulty'],
            'unmatched': len(unmatched),
            'duplicates': len(duplicates),
            'lateSongs': len(extras),
            'crossCheck': cross_check,
        }, ensure_ascii=False))
        report.append(validation)

        assert not duplicates and not unmatched, f'{version} unresolved identity mapping'
        assert max(s['version'] for s in songs) == version
        assert ordinary == len(songs) * 4 and sum(evidence_counts.values()) + len(missing) == ordinary

        titles = sorted({s['genre'] for s in songs})
        data = {
            'songs': songs,
            'genres': [{'id': i, 'genre': g} for i, g in enumerate(titles)],
            'versions': [v for v in archive_versions if v['version'] <= version],
        }
        compressed = gzip.compress(
            json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8'),
            compresslevel=9,
            mtime=0,
        )
        entry = {**provenance, 'gzip': base64.b64encode(compressed).decode('ascii')}
        new_snapshots[str(version)] = entry
        if args.write:
            history[str(version)] = entry
            sources = [s for s in sources if s['version'] != version] + [provenance]

    save_json(work / 'new-snapshots.json', new_snapshots, compact=True)
    save_json(work / 'audit.json', report)
    if args.write:
        # Verify zero modification to every preserved key before writing.
        for k, old_hash in preserved_hashes.items():
            cur_hash = hashlib.sha256(json.dumps(history[k], ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
            assert cur_hash == old_hash, f'Preserved history key {k} changed!'
        save_json(history_path, dict(sorted(history.items(), key=lambda pair: int(pair[0]))), compact=True)
        save_json(source_path, sorted(sources, key=lambda item: item['version']))
        save_json(ROOT / 'docs/validation/v142/legacy-archive-audit.json', report)
        print('Successfully wrote src/history-snapshots.json, docs/constant-archives/sources.json, docs/validation/v142/legacy-archive-audit.json, and .work/legacy142/new-snapshots.json')


if __name__ == '__main__':
    main()
