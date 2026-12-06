#!/usr/bin/env python3
"""DeepChuni v216 · Convert & upload all 2,523 HDD full-body character PNGs to R2 (WebP)
under public-assets/avatars-full-v216/<avatar_id> and update src/avatar-catalog.json.
Idempotent, resumable, preserves official 128x128 headshots in avatars-head-v2/.
"""
import argparse
import datetime
import hashlib
import hmac
import io
import json
import os
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

def _load_dotenv(env_path: Path):
    if not env_path.exists():
        return
    for raw in env_path.read_text('utf-8').splitlines():
        line = raw.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        k, v = line.split('=', 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v

_load_dotenv(ROOT / '.env')
SRC_DIR = ROOT / 'avatar-fullbody' / 'avatar-fullbody'
CATALOG_PATH = ROOT / 'src' / 'avatar-catalog.json'
TOKEN_PATH = ROOT / '.work' / 'cloudflare-private' / 'r2-api-token.txt'
AUDIT_PATH = ROOT / 'docs' / 'validation' / 'v216' / 'avatar-fullbody-audit.json'

ACCOUNT_ID = os.environ.get('R2_ACCOUNT_ID', '').strip()
BUCKET = os.environ.get('R2_BUCKET', '').strip()
HOST = f'{ACCOUNT_ID}.r2.cloudflarestorage.com'
ACCESS_KEY = os.environ.get('R2_ACCESS_KEY_ID', '').strip()
R2_PREFIX = 'public-assets/avatars-full-v216/'

SECRET_KEY = os.environ.get('R2_SECRET_ACCESS_KEY', '').strip()
if not SECRET_KEY and TOKEN_PATH.exists():
    SECRET_KEY = hashlib.sha256(TOKEN_PATH.read_text('utf-8').strip().encode('utf-8')).hexdigest()
if not (ACCOUNT_ID and BUCKET and ACCESS_KEY and SECRET_KEY):
    raise SystemExit('Missing R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY (set via env or local .env)')


def sign_request(method: str, path_uri: str, query_str: str = '', headers: dict = None, payload: bytes = b''):
    t = datetime.datetime.now(datetime.timezone.utc)
    amz_date = t.strftime('%Y%m%dT%H%M%SZ')
    date_stamp = t.strftime('%Y%m%d')
    region = 'auto'
    service = 's3'
    payload_hash = hashlib.sha256(payload).hexdigest()
    hdrs = {'host': HOST, 'x-amz-date': amz_date, 'x-amz-content-sha256': payload_hash}
    if headers:
        for k, v in headers.items():
            hdrs[k.lower()] = str(v)
    sorted_keys = sorted(hdrs.keys())
    canonical_headers = ''.join(f'{k}:{hdrs[k].strip()}\n' for k in sorted_keys)
    signed_headers = ';'.join(sorted_keys)
    canonical_request = f'{method}\n{path_uri}\n{query_str}\n{canonical_headers}\n{signed_headers}\n{payload_hash}'
    scope = f'{date_stamp}/{region}/{service}/aws4_request'
    string_to_sign = f'AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n' + hashlib.sha256(canonical_request.encode('utf-8')).hexdigest()

    def sign(k, msg):
        return hmac.new(k, msg.encode('utf-8'), hashlib.sha256).digest()

    k_date = sign(('AWS4' + SECRET_KEY).encode('utf-8'), date_stamp)
    k_region = sign(k_date, region)
    k_service = sign(k_region, service)
    k_signing = sign(k_service, 'aws4_request')
    signature = hmac.new(k_signing, string_to_sign.encode('utf-8'), hashlib.sha256).hexdigest()
    auth = f'AWS4-HMAC-SHA256 Credential={ACCESS_KEY}/{scope}, SignedHeaders={signed_headers}, Signature={signature}'
    out_headers = dict(hdrs)
    out_headers['Authorization'] = auth
    return out_headers


def s3_request(method: str, key: str = '', query_params: dict = None, payload: bytes = b'', content_type: str = None):
    if key:
        quoted = '/'.join(urllib.parse.quote(part, safe='-_~.') for part in key.split('/'))
        path_uri = f'/{BUCKET}/{quoted}'
    else:
        path_uri = f'/{BUCKET}'
    query_str = ''
    if query_params:
        parts = sorted((urllib.parse.quote(str(k), safe='-_.~'), urllib.parse.quote(str(v), safe='-_.~')) for k, v in query_params.items())
        query_str = '&'.join(f'{k}={v}' for k, v in parts)
    extra = {}
    if content_type:
        extra['Content-Type'] = content_type
    hdrs = sign_request(method, path_uri, query_str, extra, payload)
    url = f'https://{HOST}{path_uri}' + (f'?{query_str}' if query_str else '')
    req = urllib.request.Request(url, data=(payload if method in ('PUT', 'POST') else None), headers=hdrs, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, resp.read()


def list_existing(prefix: str):
    existing = set()
    token_next = None
    while True:
        qp = {'list-type': '2', 'prefix': prefix, 'max-keys': '1000'}
        if token_next:
            qp['continuation-token'] = token_next
        _, xml_bytes = s3_request('GET', '', qp)
        root = ET.fromstring(xml_bytes)
        ns = {'s3': 'http://s3.amazonaws.com/doc/2006-03-01/'}
        for contents in root.findall('s3:Contents', ns):
            k = contents.findtext('s3:Key', '', ns)
            if k:
                existing.add(k)
        if root.findtext('s3:IsTruncated', 'false', ns).lower() == 'true':
            token_next = root.findtext('s3:NextContinuationToken', None, ns)
        else:
            break
    return existing


def encode_and_upload(job):
    avatar_id, png_path, r2_key, dry_run = job
    with Image.open(png_path) as im:
        if im.mode != 'RGBA':
            im = im.convert('RGBA')
        buf = io.BytesIO()
        im.save(buf, format='WEBP', quality=88, method=4)
        webp_bytes = buf.getvalue()
    if len(webp_bytes) > 2_500_000:
        with Image.open(png_path) as im:
            if im.mode != 'RGBA':
                im = im.convert('RGBA')
            buf = io.BytesIO()
            im.save(buf, format='WEBP', quality=78, method=4)
            webp_bytes = buf.getvalue()
    if not dry_run:
        last_err = None
        for attempt in range(3):
            try:
                status, _ = s3_request('PUT', r2_key, payload=webp_bytes, content_type='image/webp')
                if status in (200, 201):
                    return avatar_id, len(webp_bytes), True, None
                last_err = f'HTTP {status}'
            except Exception as e:
                last_err = str(e)
                time.sleep(0.4 * (attempt + 1))
        return avatar_id, len(webp_bytes), False, last_err
    return avatar_id, len(webp_bytes), True, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--upload', action='store_true', help='Upload WebP full-body images to R2')
    ap.add_argument('--write-catalog', action='store_true', help='Update src/avatar-catalog.json')
    ap.add_argument('--workers', type=int, default=16)
    args = ap.parse_args()

    catalog = json.loads(CATALOG_PATH.read_text('utf-8'))
    by_id = {a['id']: a for a in catalog['avatars']}
    by_gid = {a['gameId']: a for a in catalog['avatars'] if isinstance(a.get('gameId'), int)}

    png_files = sorted(p for p in SRC_DIR.iterdir() if p.suffix.lower() == '.png')
    matched = []
    unmatched = []
    for p in png_files:
        stem = p.stem
        hit = by_id.get(stem)
        if not hit:
            m = re.search(r'(\d+)$', stem)
            if m and int(m.group(1)) in by_gid:
                hit = by_gid[int(m.group(1))]
        if hit:
            matched.append((hit, p))
        else:
            unmatched.append(p.name)

    print(f'Matched {len(matched)} / {len(png_files)} PNGs (unmatched={len(unmatched)})')
    assert len(unmatched) == 0, f'Unexpected unmatched PNGs: {unmatched[:10]}'

    uploaded_count = 0
    skipped_count = 0
    failed = []
    total_webp_bytes = 0

    if args.upload:
        t0 = time.time()
        existing = list_existing(R2_PREFIX)
        print(f'R2 existing under {R2_PREFIX}: {len(existing)}')
        jobs = []
        for hit, p in matched:
            r2_key = R2_PREFIX + hit['id']
            if r2_key in existing:
                skipped_count += 1
            else:
                jobs.append((hit['id'], p, r2_key, False))
        print(f'Queued for WebP encode + R2 PUT: {len(jobs)} (skipped already in R2: {skipped_count})')
        if jobs:
            done = 0
            with ThreadPoolExecutor(max_workers=args.workers) as ex:
                futs = [ex.submit(encode_and_upload, j) for j in jobs]
                for fut in as_completed(futs):
                    aid, nbytes, ok, err = fut.result()
                    done += 1
                    total_webp_bytes += nbytes
                    if ok:
                        uploaded_count += 1
                    else:
                        failed.append({'id': aid, 'error': err})
                    if done % 250 == 0 or done == len(jobs):
                        dt = time.time() - t0
                        print(f'  [{done}/{len(jobs)}] uploaded={uploaded_count} failed={len(failed)} webp_mb={total_webp_bytes/1048576:.1f} elapsed={dt:.1f}s', flush=True)
        assert len(failed) == 0, f'Upload failures: {failed[:10]}'

    upgraded_headshot = 0
    upgraded_wiki = 0
    if args.write_catalog:
        for hit, p in matched:
            img = hit.get('image') or ''
            if 'static.wikitide.net' in img:
                upgraded_wiki += 1
            elif 'assets2.lxns.net' in img:
                upgraded_headshot += 1
            hit['fullBodyR2'] = 'v216'
            hit['format'] = 'webp'
            if isinstance(hit.get('gameId'), int):
                hit['image'] = f"https://assets2.lxns.net/chunithm/character/{hit['gameId']}.png"
                hit['detail'] = f"游戏高清全身立绘 · ID {hit['gameId']}"
                hit.pop('sourcePage', None)

        now_iso = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z')
        full_total = sum(
            1 for a in catalog['avatars']
            if a.get('fullBodyR2') == 'v216'
            or a.get('kind') in ('sega', 'bundled', 'deepchuni')
            or not a.get('image')
            or 'chunithm.sega.jp' in (a.get('image') or '')
            or 'static.wikitide.net' in (a.get('image') or '')
        )
        headshot_only = sum(
            1 for a in catalog['avatars']
            if a.get('fullBodyR2') != 'v216'
            and 'assets2.lxns.net' in (a.get('image') or '')
        )
        catalog['meta']['retrievedAt'] = now_iso
        catalog['meta']['hddFullBodyCount'] = len(matched)
        catalog['meta']['fullBodyCount'] = full_total
        catalog['meta']['headshotOnlyCount'] = headshot_only
        CATALOG_PATH.write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        print(f'Updated {CATALOG_PATH}: total={len(catalog["avatars"])}, fullBody={full_total}, headshotOnly={headshot_only}, upgradedHeadshot={upgraded_headshot}, upgradedWiki={upgraded_wiki}')

        AUDIT_PATH.parent.mkdir(parents=True, exist_ok=True)
        AUDIT_PATH.write_text(json.dumps({
            'generatedAt': now_iso,
            'r2Prefix': R2_PREFIX,
            'matchedCount': len(matched),
            'uploadedCount': uploaded_count,
            'skippedExistingCount': skipped_count,
            'upgradedFromHeadshot': upgraded_headshot,
            'upgradedFromWiki': upgraded_wiki,
            'catalogTotal': len(catalog['avatars']),
            'fullBodyTotal': full_total,
            'headshotOnlyRemaining': headshot_only,
            'webpUploadedMB': round(total_webp_bytes / 1048576, 2)
        }, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
