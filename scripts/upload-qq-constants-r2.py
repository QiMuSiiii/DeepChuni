#!/usr/bin/env python3
"""Upload complete public constant-table JPEGs to the separate full-image cache.
Reads the same private R2 token as upload-public-assets-r2.py. Never prints credentials."""
import hashlib, hmac, datetime, json, os, urllib.request, urllib.parse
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
SRC = ROOT / '.work' / 'constant-tables-full-v150'
PREFIX = 'qqbot-constants/full-v150/'

SECRET_KEY = os.environ.get('R2_SECRET_ACCESS_KEY', '').strip()
if not SECRET_KEY and TOKEN_PATH.exists():
    SECRET_KEY = hashlib.sha256(TOKEN_PATH.read_text('utf-8').strip().encode('utf-8')).hexdigest()
if not (ACCOUNT_ID and BUCKET and ACCESS_KEY and SECRET_KEY):
    raise SystemExit('Missing R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY (set via env or local .env)')


def sign_request(method, path_uri, query_str='', headers=None, payload=b''):
    t = datetime.datetime.now(datetime.timezone.utc)
    amz_date = t.strftime('%Y%m%dT%H%M%SZ')
    date_stamp = t.strftime('%Y%m%d')
    region, service = 'auto', 's3'
    payload_hash = hashlib.sha256(payload).hexdigest()
    hdrs = {'host': HOST, 'x-amz-date': amz_date, 'x-amz-content-sha256': payload_hash}
    for k, v in (headers or {}).items():
        hdrs[k.lower()] = str(v)
    keys = sorted(hdrs)
    canonical_headers = ''.join(f'{k}:{hdrs[k].strip()}\n' for k in keys)
    signed_headers = ';'.join(keys)
    canonical_request = f'{method}\n{path_uri}\n{query_str}\n{canonical_headers}\n{signed_headers}\n{payload_hash}'
    scope = f'{date_stamp}/{region}/{service}/aws4_request'
    string_to_sign = f'AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n' + hashlib.sha256(canonical_request.encode()).hexdigest()

    def sign(k, msg):
        return hmac.new(k, msg.encode(), hashlib.sha256).digest()

    k = sign(('AWS4' + SECRET_KEY).encode(), date_stamp)
    k = sign(k, region); k = sign(k, service); k = sign(k, 'aws4_request')
    signature = hmac.new(k, string_to_sign.encode(), hashlib.sha256).hexdigest()
    hdrs['Authorization'] = f'AWS4-HMAC-SHA256 Credential={ACCESS_KEY}/{scope}, SignedHeaders={signed_headers}, Signature={signature}'
    return hdrs


def put(key, payload, total):
    quoted = '/'.join(urllib.parse.quote(p, safe='-_~.') for p in key.split('/'))
    path_uri = f'/{BUCKET}/{quoted}'
    hdrs = sign_request('PUT', path_uri, '', {'Content-Type': 'image/jpeg', 'x-amz-meta-total': str(total)}, payload)
    req = urllib.request.Request(f'https://{HOST}{path_uri}', data=payload, headers=hdrs, method='PUT')
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.status


def main():
    files = sorted(SRC.glob('*.jpg'))
    if not files:
        raise SystemExit('no files; run scripts/prebuild-constant-tables.mjs first')
    ok = fail = 0

    def job(path):
        key = PREFIX + path.name
        info = json.loads(path.with_suffix('.json').read_text('utf-8'))
        payload = path.read_bytes()
        if info['name'] != path.name or len(payload) != info['bytes'] or len(payload) > 4_500_000 or info['total'] <= 0:
            raise ValueError('full-image manifest mismatch')
        return put(key, payload, info['total'])

    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(job, p): p for p in files}
        for i, fut in enumerate(as_completed(futures), 1):
            p = futures[fut]
            try:
                fut.result(); ok += 1
            except Exception as exc:
                fail += 1
                print('FAIL', p.name, type(exc).__name__, exc)
            if i % 100 == 0:
                print('progress', i, '/', len(files), 'ok', ok, 'fail', fail)
    print('done ok', ok, 'fail', fail, 'total', len(files))
    if fail:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
