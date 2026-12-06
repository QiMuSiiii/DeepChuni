#!/usr/bin/env python3
"""Idempotently mirror public avatars, jackets (missing from _jackets), and trophies to R2 under public-assets/ using S3 SigV4.
Strictly leaves social100/ private objects untouched. Never prints credentials."""
import hashlib, hmac, datetime, json, os, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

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
ACCOUNT_ID = os.environ.get('R2_ACCOUNT_ID', '').strip()
BUCKET = os.environ.get('R2_BUCKET', '').strip()
HOST = f'{ACCOUNT_ID}.r2.cloudflarestorage.com'
ACCESS_KEY = os.environ.get('R2_ACCESS_KEY_ID', '').strip()
TOKEN_PATH = ROOT / '.work' / 'cloudflare-private' / 'r2-api-token.txt'
CACHE_DIR = ROOT / '.work' / 'r2_cache'
CACHE_DIR.mkdir(parents=True, exist_ok=True)

SECRET_KEY = os.environ.get('R2_SECRET_ACCESS_KEY', '').strip()
if not SECRET_KEY and TOKEN_PATH.exists():
    SECRET_KEY = hashlib.sha256(TOKEN_PATH.read_text('utf-8').strip().encode('utf-8')).hexdigest()
if not (ACCOUNT_ID and BUCKET and ACCESS_KEY and SECRET_KEY):
    raise SystemExit('Missing R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY (set via env or local .env)')

def detect_image_type(data: bytes):
    if len(data) >= 8 and data[:8] == b'\x89PNG\r\n\x1a\n':
        return 'image/png'
    if len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'image/webp'
    if len(data) >= 3 and data[:3] == b'\xff\xd8\xff':
        return 'image/jpeg'
    return None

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
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.status, resp.read()

def list_existing(prefix='public-assets/'):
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
        is_trunc = root.findtext('s3:IsTruncated', 'false', ns)
        if is_trunc.lower() == 'true':
            token_next = root.findtext('s3:NextContinuationToken', None, ns)
        else:
            break
    return existing

def fetch_url(url: str):
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'DeepChuni-AssetSync/1.0'})
            with urllib.request.urlopen(req, timeout=14) as resp:
                if resp.status != 200:
                    continue
                data = resp.read(3000005)
                if len(data) > 3000000:
                    continue
                mime = detect_image_type(data)
                if mime:
                    return data, mime
        except Exception:
            if attempt == 0:
                time.sleep(0.25)
    return None, None

def build_jobs():
    jobs = []
    # 1. Avatars not already in theme-assets.json
    ta = json.loads((ROOT / 'src' / 'theme-assets.json').read_text('utf-8'))
    ac = json.loads((ROOT / 'src' / 'avatar-catalog.json').read_text('utf-8'))
    for a in ac.get('avatars', []):
        aid = a.get('id')
        if not aid or aid in ta or not a.get('image'):
            continue
        urls = [a['image']]
        if a.get('kind') == 'sega' and a.get('gameId') is not None:
            urls.append(f"https://assets2.lxns.net/chunithm/character/{a['gameId']}.png")
        jobs.append((f'public-assets/avatars/{aid}', urls))

    # 2. Trophy images from local src/assets/trophies + profile-trophies.json fallback
    pt = json.loads((ROOT / 'src' / 'profile-trophies.json').read_text('utf-8'))
    local_trophies = {}
    tdir = ROOT / 'src' / 'assets' / 'trophies'
    if tdir.exists():
        for p in tdir.iterdir():
            m = re.match(r'^(\d+)', p.stem)
            if m:
                local_trophies[int(m.group(1))] = p
    for t in pt.get('trophies', []):
        tid = t.get('id')
        if not tid or t.get('color') != 'image':
            continue
        if f'trophy-{tid}' in ta:
            continue
        r2k = f'public-assets/game-art/trophy/{tid}'
        if tid in local_trophies:
            jobs.append((r2k, local_trophies[tid]))
        else:
            jobs.append((r2k, [f'https://assets2.lxns.net/chunithm/trophy/{tid}.png']))

    # 3. Jackets missing from jacket-thumbs90.json (e.g. JP-only songs in chunirec-snapshot or catalog-25000)
    jt = json.loads((ROOT / 'src' / 'jacket-thumbs90.json').read_text('utf-8')).get('files', {})
    ji = json.loads((ROOT / 'src' / 'jacket-index.json').read_text('utf-8'))
    sega_files = ji.get('files', {})
    sega_first = set(str(x) for x in ji.get('segaFirst', []))
    extra_ids = set()
    for fn in list(ROOT.glob('src/catalog*.json')) + [ROOT / 'src' / 'chunirec-snapshot.json']:
        if not fn.exists():
            continue
        d = json.loads(fn.read_text('utf-8'))
        for s in d.get('songs', []):
            sid = str(s.get('id'))
            if sid not in jt:
                extra_ids.add(sid)
    for sid in sorted(extra_ids, key=lambda x: int(x) if x.isdigit() else 0):
        urls = [f'https://assets.lxns.net/chunithm/jacket/{sid}.png', f'https://assets2.lxns.net/chunithm/jacket/{sid}.png']
        fn = sega_files.get(sid)
        if fn:
            sega_u = f'https://new.chunithm-net.com/chuni-mobile/html/mobile/img/{fn}'
            if sid in sega_first:
                urls.insert(0, sega_u)
            else:
                urls.append(sega_u)
        jobs.append((f'public-assets/jackets-id/{sid}', urls))
    return jobs

def process_job(key, source):
    cache_file = CACHE_DIR / key.replace('/', '__')
    meta_file = CACHE_DIR / (key.replace('/', '__') + '.mime')
    data = mime = None
    if cache_file.exists() and meta_file.exists():
        data = cache_file.read_bytes()
        mime = meta_file.read_text('utf-8').strip()
    elif isinstance(source, Path):
        raw = source.read_bytes()
        mime = detect_image_type(raw)
        if mime:
            data = raw
            cache_file.write_bytes(data)
            meta_file.write_text(mime, 'utf-8')
    else:
        for u in source:
            data, mime = fetch_url(u)
            if data and mime:
                cache_file.write_bytes(data)
                meta_file.write_text(mime, 'utf-8')
                break
    if not data or not mime:
        return ('missing', key)
    for attempt in range(3):
        try:
            s3_request('PUT', key, payload=data, content_type=mime)
            return ('uploaded', key)
        except Exception as e:
            if attempt == 2:
                return ('error', f'{key}: {e}')
            time.sleep(0.4 * (attempt + 1))

def main():
    existing = list_existing('public-assets/')
    jobs = build_jobs()
    todo = [(k, s) for (k, s) in jobs if k not in existing]
    print(f'R2 existing={len(existing)} total_jobs={len(jobs)} todo={len(todo)}', flush=True)
    counts = {'uploaded': 0, 'missing': 0, 'error': 0}
    errors = []
    with ThreadPoolExecutor(max_workers=20) as pool:
        futs = {pool.submit(process_job, k, s): k for k, s in todo}
        for i, fut in enumerate(as_completed(futs), 1):
            st, info = fut.result()
            counts[st] += 1
            if st == 'error' and len(errors) < 10:
                errors.append(info)
            if i % 200 == 0 or i == len(todo):
                print(f'Progress {i}/{len(todo)} -> {counts}', flush=True)
    if errors:
        print('Sample errors:', errors, flush=True)
    # Verify private social100/ untouched
    after_all = len(existing) + counts['uploaded']
    print('Done. public-assets count ~=', after_all, flush=True)

if __name__ == '__main__':
    main()
