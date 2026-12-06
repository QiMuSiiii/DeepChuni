"""Build the five old Japanese catalogues from public, dated sources.

The SEGA catalogues provide membership and displayed levels. Mainframe and
the Paradise-era author table provide the measured constants. The two LXNS
exports can corroborate an exact chart and level in the corresponding edition.
Run with openpyxl and --input-dir pointing at the files in the source manifest.
"""

import argparse
import base64
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
import gzip
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import unicodedata

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
SEGA = 'https://chunithm.sega.jp'
PARTS = ('bas', 'adv', 'exp', 'mas', 'ult')
VERSIONS = {
    15500: ('PARADISE LOST', '2021-11-03', 'pl-sega-late', '20211023023731'),
    20000: ('NEW', '2022-04-13', 'new-sega', '20220331183134'),
    20500: ('NEW PLUS', '2022-10-12', 'new-plus-sega', '20220927223603'),
    21000: ('SUN', '2023-05-10', 'sun-sega-latest', '20230402125746'),
    21500: ('SUN PLUS', '2023-12-13', 'sun-plus-sega', '20231213090716'),
}
BOOKS = {
    20000: ('new-mainframe', '1ycrNnSbnl7xgaoMCGPu31QF_ulPmwji28RldY7pZSfQ'),
    20500: ('new-plus-mainframe', '1m9BXU3D8rD4qYPn4YrxnzI3-2NydDwB-GTs1h88UX-U'),
    21000: ('sun-mainframe', '1AQswvf1DaJ1ZlcESoX1TWliVSjkWwiyj9ONA3f6dNlc'),
    21500: ('sun-plus-mainframe', '1FaorKV15tTc6RaEliIRi9vj95aasRl46ej35BPXA3Ic'),
}
NEXT_OPENING = {
    20500: ('sun-start-sega', '20221013105644'),
    21000: ('sun-plus-start-sega', '20230511102419'),
}
LXNS = {20000: 'new-lxns.json', 20500: 'new-plus-lxns.json'}
PL_FINAL_UPDATE = {'ラグトレイン': '稲葉曇', '幽霊東京': 'Ayase', 'ポジティブ・パレード': 'DECO*27'}
UPDATE_NOTICES = {
    15500: ['https://info-chunithm.sega.jp/1019/'],
    20500: ['https://info-chunithm.sega.jp/2996/'],
    21000: ['https://info-chunithm.sega.jp/4673/', 'https://info-chunithm.sega.jp/4692/', 'https://info-chunithm.sega.jp/4790/'],
}
# Existing site IDs use the regular arcade chart, never the WORLD'S END IDs.
# The dates below are the first Japanese operation dates from SEGA's timeline.
PL_ERAS = (
    ('2015-07-16', 10000), ('2016-02-04', 10500), ('2016-08-25', 11000),
    ('2017-02-09', 11500), ('2017-08-24', 12000), ('2018-03-08', 12500),
    ('2018-10-25', 13000), ('2019-04-11', 13500), ('2019-10-24', 14000),
    ('2020-07-16', 14500), ('2021-01-21', 15000), ('2021-05-13', 15500),
)


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def save_json(path, data, compact=False):
    options = {'separators': (',', ':')} if compact else {'indent': 2}
    path.write_text(json.dumps(data, ensure_ascii=False, **options) + '\n', encoding='utf-8')


def text(value):
    return unicodedata.normalize('NFKC', str(value or '')).strip()


def identity(value):
    return ''.join(char for char in text(value).casefold() if char.isalnum())


def paradise_identity(value):
    # There are two unrelated songs called Worlds End and WORLD'S END.
    return ''.join(char for char in text(value).casefold().replace('’', "'") if char.isalnum() or char == "'")


def number(value):
    try:
        parsed = float(text(value))
    except ValueError:
        return None
    return round(parsed, 1) if 1 <= parsed <= 16 and abs(parsed * 10 - round(parsed * 10)) < 1e-6 else None


def level_band(level, version):
    base = int(level.rstrip('+')) * 10
    split = 7 if version == 15500 else 5
    return (base + split, base + 9) if level.endswith('+') else (base, base + split - 1)


def matches_level(value, level, version):
    if value is None:
        return False
    lo, hi = level_band(level, version)
    return lo <= round(value * 10) <= hi


def level_for(value, version):
    tenth = round(value * 10)
    split = 7 if version == 15500 else 5
    return str(tenth // 10) + ('+' if tenth % 10 >= split else '')


def official_url(stamp, version):
    endpoint = '/data/common.json' if version == 15500 else '/storage/json/music.json'
    return f'https://web.archive.org/web/{stamp}id_/{SEGA}{endpoint}'


def source_record(path, url):
    return {'file': path.name, 'source': url, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def sega_songs(path):
    rows = load_json(path)
    rows = [r for r in rows if r.get('lev_mas') and not r.get('we_kanji') and r.get('catcode') != "WORLD'S END"]
    # The Paradise website's sort IDs repeat. Its title/artist pair is the identity.
    keys = [(row['title'], row['artist']) if 'catcode' in row else row['id'] for row in rows]
    assert len(set(keys)) == len(rows), path
    return rows


def book_values(path, aliases):
    """Collect the two edition columns, plus the ordinary new-song columns."""
    book = load_workbook(path, read_only=True, data_only=True)
    current, previous = defaultdict(set), defaultdict(set)
    try:
        for sheet in book.worksheets:
            if not re.match(r'^(?:1[01234]|新曲のみ)', sheet.title):
                continue
            new_only = sheet.title == '新曲のみ'
            headings = {}
            for row_index, row in enumerate(sheet.values, 1):
                for i, title in enumerate(row[:-1]):
                    if new_only and text(title) == '曲名' and text(row[i + 1]) == '譜面':
                        for j in range(i + 2, min(i + 5, len(row))):
                            if text(row[j]).casefold() in ('定数', 'new'):
                                headings[i] = j
                                break
                    if isinstance(title, (int, float)) and int(title) == title:
                        title = str(int(title))
                    if not isinstance(title, str) or text(row[i + 1]).lower() not in PARTS:
                        continue
                    key = (identity(aliases.get(title, title)), PARTS.index(text(row[i + 1]).lower()))
                    if new_only:
                        j = headings.get(i)
                        val = number(row[j]) if j is not None and j < len(row) else None
                        if val is not None:
                            current[key].add(val)
                    elif row_index >= 4 and i + 4 < len(row):
                        old, new = number(row[i + 3]), number(row[i + 4])
                        if new is not None:
                            current[key].add(new)
                        if old is not None:
                            previous[key].add(old)
    finally:
        book.close()
    return current, previous


def paradise_values(path):
    values = defaultdict(set)
    rows = re.findall(r'<div class="table-cell cell-title">(.*?)</div>\s*<ul>(.*?)</ul>',
                      path.read_text(encoding='utf-8'), re.S)
    for name, cells in rows:
        key = paradise_identity(unescape(name))
        for part, flags, value in re.findall(r'<li class="table-cell cell-(bas|adv|exp|mas)\s*([^"]*)">([^<]*)<', cells):
            value = number(value)
            if value is not None and not flags:
                values[key, PARTS.index(part)].add(value)
    return values


def paradise_sega_date(row):
    raw = row.get('release') or ''
    return datetime.strptime(raw, '%y%m%d').date().isoformat() if re.fullmatch(r'\d{6}', raw) else None


def paradise_metadata(row, by_title, title_aliases):
    if row['title'] in title_aliases:
        return title_aliases[row['title']]
    candidates = [s for s in by_title[identity(row['title'])] if s['version'] <= 15500]
    artist = identity(row['artist'])
    artists = [s for s in candidates if identity(s.get('artist')) == artist]
    if len(artists) == 1:
        return artists[0]
    if len(candidates) == 1:
        return candidates[0]
    return None


def chosen_constant(options, level, version):
    for evidence, values in options:
        fitting = {value for value in values if matches_level(value, level, version)}
        if len(fitting) == 1:
            return fitting.pop(), evidence
    return None, None


def with_late_songs(rows, next_path, version, meta, direct, retrospective):
    """First next-edition capture corroborates late songs tagged as this edition."""
    included = {int(row['id']) for row in rows}
    upcoming = sega_songs(next_path)
    additions = [row for row in upcoming
                 if int(row['id']) not in included and meta[int(row['id'])]['version'] == version]
    by_id = {int(row['id']): row for row in rows}
    for row in upcoming:
        song = by_id.get(int(row['id']))
        key = (identity(row['title']), 4)
        evidence = direct.get(key, set()) or retrospective.get(key, set())
        if song and row.get('lev_ult') and not song.get('lev_ult') and len(evidence) == 1:
            # Only add an ULTIMA whose constant was already observed in this edition.
            song['lev_ult'] = level_for(next(iter(evidence)), version)
    return rows + additions, {int(row['id']) for row in additions}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=Path, required=True)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    work = args.input_dir
    history_path = ROOT / 'src/history-snapshots.json'
    source_path = ROOT / 'docs/constant-archives/sources.json'
    history, sources = load_json(history_path), load_json(source_path)
    metadata = {}
    for key in sorted(history, key=int, reverse=True):
        if int(key) <= 21500:
            continue
        payload = json.loads(gzip.decompress(base64.b64decode(history[key]['gzip'])))
        for song in payload['songs']:
            if any(chart['difficulty'] == 3 for chart in song['difficulties']):
                metadata.setdefault(song['id'], song)
    for song in load_json(ROOT / 'src/deleted-songs-jp.json')['songs']:
        metadata.setdefault(song['id'], song)
    by_title = defaultdict(list)
    for song in metadata.values():
        by_title[identity(song['title'])].append(song)
    archive_versions = [v for v in payload['versions'] if v['version'] <= 21500]

    alias_path = ROOT / 'docs/constant-archives/legacy-matches119.json'
    choices = load_json(alias_path)
    books = {version: book_values(work / (book + '.xlsx'), choices['bookTitleAliases'])
             for version, (book, _) in BOOKS.items()}
    pl_file = work / 'pl-author-index.html'
    pl_values = paradise_values(pl_file)
    pl_aliases = {title: metadata[ident] for title, ident in choices['paradiseIds'].items()}
    ordered_versions = list(VERSIONS)
    retrieved = datetime.now(timezone.utc).isoformat(timespec='seconds')
    report = []
    song_debuts = {}
    first_ultima = {}
    for index, (version, (name, cutoff, stem, stamp)) in enumerate(VERSIONS.items()):
        path = work / (stem + '.json')
        source = official_url(stamp, version)
        upstream = [source_record(path, source)]
        observed = defaultdict(set)
        for entry in choices['chartObservations']:
            if entry['version'] != version:
                continue
            for title, value in entry['constants'].items():
                observed[identity(title), entry['difficulty']].add(value)
            upstream.append({'source': entry['source'], 'type': 'historical-chart-observation'})
        raw = sega_songs(path)
        direct, _ = books.get(version, ({}, {}))
        next_book = ordered_versions[index + 1] if index + 1 < len(ordered_versions) else None
        retrospective = books[next_book][1] if next_book is not None else {}
        for book_version in (version, next_book):
            if book_version in BOOKS:
                book, sheet_id = BOOKS[book_version]
                upstream.append(source_record(work / (book + '.xlsx'), f'https://docs.google.com/spreadsheets/d/{sheet_id}/edit'))
        if version == 15500:
            upstream.append(source_record(pl_file, 'https://raw.githubusercontent.com/MAX-eipi/ChunithmMusicDataTable/ee801ea72184a44fa274a3eaa0b983508ff6c2e4/index.html'))
            titles_in_archive = {identity(row['title']) for row in raw}
            for title, artist in PL_FINAL_UPDATE.items():
                key = identity(title)
                if key in titles_in_archive:
                    continue
                row = {'title': title, 'artist': artist, 'release': '211021', 'id': None, 'catcode': 'niconico'}
                for difficulty, part in enumerate(PARTS[:4]):
                    values = pl_values[paradise_identity(title), difficulty]
                    assert len(values) == 1, (title, part, values)
                    row['lev_' + part] = level_for(next(iter(values)), version)
                raw.append(row)
        lxns_rows = {}
        if version in LXNS:
            lxns_path = work / LXNS[version]
            upstream.append(source_record(lxns_path, f'https://maimai.lxns.net/api/v0/chunithm/song/list?version={version}&notes=true'))
            lxns_rows = {song['id']: song for song in load_json(lxns_path)['songs'] if not song.get('disabled')}
        extra_ids = set()
        if version in NEXT_OPENING:
            next_stem, next_stamp = NEXT_OPENING[version]
            next_path = work / (next_stem + '.json')
            raw, extra_ids = with_late_songs(raw, next_path, version, metadata, direct, retrospective)
            upstream.append(source_record(next_path, official_url(next_stamp, version)))
        songs, missing, unmatched, extras = [], [], [], []
        evidence_counts = Counter()
        for row in raw:
            origin = int(row['id']) if row['id'] is not None else None
            title = row['title']
            historical_date = paradise_sega_date(row) if version == 15500 else None
            if version == 15500:
                match = paradise_metadata(row, by_title, pl_aliases)
                if match is None:
                    unmatched.append({'archiveId': origin, 'title': title, 'artist': row['artist'],
                                      'candidates': [s['id'] for s in by_title[identity(title)]]})
                    continue
            else:
                match = metadata[origin]
            ident = match['id']
            debut = int(match['version'])
            if historical_date:
                # The original site lists a first date before catalogues moved to NEW IDs.
                debut = min(debut, max((value for when, value in PL_ERAS if when <= historical_date), default=10000))
                assert historical_date <= cutoff, row
            debut = min(debut, song_debuts.get(ident, version))
            assert debut <= version, (version, title, debut)
            song_debuts[ident] = debut
            key_title = identity(title)
            actual_parts = [(d, level) for d, part in enumerate(PARTS)
                            if re.fullmatch(r'\d{1,2}\+?', level := text(row.get('lev_' + part)))]
            known_meta = {d['difficulty']: d for d in match['difficulties']}
            same_edition = {d['difficulty']: d for d in lxns_rows.get(ident, {}).get('difficulties', [])}
            charts = []
            for difficulty, level in actual_parts:
                if version == 15500 and difficulty == 4:
                    continue
                key = (key_title, difficulty)
                direct_vals = direct.get(key, set())
                previous_vals = retrospective.get(key, set())
                pl_vals = pl_values.get((paradise_identity(title), difficulty), set()) if version == 15500 else set()
                if origin in extra_ids:
                    # The following edition can change a level. Use the old directly measured constant.
                    value_set = direct_vals or previous_vals
                    if len(value_set) == 1:
                        level = level_for(next(iter(value_set)), version)
                    elif difficulty == 4:
                        # The following edition may add an ULTIMA to this song.
                        continue
                lxns = same_edition.get(difficulty, {})
                lxns_vals = {lxns['level_value']} if lxns.get('level') == level and number(lxns.get('level_value')) is not None else set()
                value, evidence = chosen_constant(
                    [('historical-mainframe', direct_vals), ('historical-paradise-table', pl_vals),
                     ('historical-mainframe-previous', previous_vals), ('historical-lxns-reference', lxns_vals),
                     ('historical-chart-observation', observed.get(key, set()))], level, version)
                # NEW and later use the displayed integer/half-step below Lv.10. Keep this derivation distinct.
                if value is None and version >= 20000 and int(level.rstrip('+')) < 10:
                    value, evidence = level_band(level, version)[0] / 10, 'historical-display-level'
                if difficulty == 4:
                    first_ultima.setdefault(ident, version)
                details = same_edition.get(difficulty) or known_meta.get(difficulty, {})
                chart = {'difficulty': difficulty, 'level': level, 'level_value': value,
                         'version': first_ultima[ident] if difficulty == 4 else debut,
                         'note_designer': details.get('note_designer') or '', 'notes': details.get('notes') or {'total': 0}}
                if evidence:
                    chart['constantEvidenceType'] = evidence
                    evidence_counts[evidence] += 1
                else:
                    missing.append({'id': ident, 'title': title, 'difficulty': difficulty, 'level': level,
                                    'sourceConflicts': sorted(direct_vals | pl_vals | previous_vals | lxns_vals)})
                charts.append(chart)
            if origin in extra_ids or origin is None:
                extras.append({'id': ident, 'title': title})
            songs.append({'id': ident, 'title': title, 'artist': row['artist'], 'version': debut,
                          'genre': match.get('genre') or row.get('catname') or row.get('catcode'),
                          'bpm': match.get('bpm'), 'difficulties': charts,
                          **({'release_date': historical_date} if historical_date else {}),
                          **({'legacyWebId': origin} if version == 15500 and origin is not None else {})})
        duplicates = [ident for ident, count in Counter(s['id'] for s in songs).items() if count != 1]
        ordinary = sum(len(s['difficulties']) for s in songs)
        counts = {'songs': len(songs), 'charts': ordinary, 'knownConstants': ordinary - len(missing),
                  'unknownConstants': len(missing), 'constantEvidence': dict(evidence_counts)}
        provenance = {'version': version, 'name': name, 'cutoffDate': cutoff, 'source': source,
                      'retrievedAt': retrieved, 'sha256': upstream[0]['sha256'],
                      'provider': 'SEGA 日服曲库存档 / 历史定数表', 'region': '日服历史档案', 'reference': True,
                      **counts, 'supplementarySources': upstream[1:], 'updateNotices': UPDATE_NOTICES.get(version, []), 'lateSongs': extras}
        validation = {**provenance, 'unmatched': unmatched, 'duplicateMappedIds': duplicates, 'missing': missing}
        print(json.dumps({**counts, 'name': name, 'unknownByDifficulty': dict(Counter(c['difficulty'] for c in missing)),
                          'unmatched': unmatched, 'duplicates': duplicates, 'lateSongs': extras}, ensure_ascii=False))
        report.append(validation)
        if args.write:
            assert not duplicates and not unmatched, f'{version} unresolved identity mapping'
            assert max(s['version'] for s in songs) == version
            assert ordinary >= len(songs) * 4 and sum(evidence_counts.values()) + len(missing) == ordinary
            titles = sorted({s['genre'] for s in songs})
            data = {'songs': songs, 'genres': [{'id': i, 'genre': g} for i, g in enumerate(titles)],
                    'versions': [v for v in archive_versions if v['version'] <= version]}
            compressed = gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), compresslevel=9, mtime=0)
            history[str(version)] = {**provenance, 'gzip': base64.b64encode(compressed).decode()}
            sources = [s for s in sources if s['version'] != version] + [provenance]
    save_json(work / 'audit.json', report)
    if args.write:
        save_json(history_path, dict(sorted(history.items(), key=lambda pair: int(pair[0]))), compact=True)
        save_json(source_path, sorted(sources, key=lambda item: item['version']))
        audit_path = ROOT / 'docs/validation/v119/legacy-archive-audit.json'
        audit_path.parent.mkdir(parents=True, exist_ok=True)
        save_json(audit_path, report)


if __name__ == '__main__':
    main()
