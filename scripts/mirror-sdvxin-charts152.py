#!/usr/bin/env python3
"""Mirror all sdvx.in CHUNITHM (EXP/MAS/ULT/WE) chart images to local disk (data/sdvxin-charts/)
and Cloudflare R2 (deepchuni-social-images -> sdvxin-charts/), pre-composited as crisp opaque
dark-canvas RGB WebP (~450 KB each, 6x smaller than raw 3 MB RGBA) while extracting pixel-exact
2-measure crop coordinates into src/chartle-crops151.json for DeepChartle.
Resumable & idempotent. Never prints credentials."""

import argparse
import datetime
import hashlib
import hmac
import io
import json
import os
import sys
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np
import requests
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
INDEX_PATH = ROOT / 'src' / 'sdvxin-charts151.json'
CROPS_OUT = ROOT / 'src' / 'chartle-crops151.json'
LOCAL_DIR = ROOT / 'data' / 'sdvxin-charts'
STATE_PATH = ROOT / '.work' / 'sdvxin-mirror-state152.json'
TOKEN_PATH = ROOT / '.work' / 'cloudflare-private' / 'r2-api-token.txt'

ACCOUNT_ID = os.environ.get('R2_ACCOUNT_ID', '').strip()
BUCKET = os.environ.get('R2_BUCKET', '').strip()
HOST = f'{ACCOUNT_ID}.r2.cloudflarestorage.com'
ACCESS_KEY = os.environ.get('R2_ACCESS_KEY_ID', '').strip()
R2_PREFIX = 'sdvxin-charts/'

Image.MAX_IMAGE_PIXELS = 40_000_000

_tls = threading.local()


def get_session():
    s = getattr(_tls, 'session', None)
    if s is None:
        s = requests.Session()
        adapter = requests.adapters.HTTPAdapter(pool_connections=16, pool_maxsize=16)
        s.mount('https://', adapter)
        s.mount('http://', adapter)
        _tls.session = s
    return s


def load_secret_key():
    env_sk = os.environ.get('R2_SECRET_ACCESS_KEY', '').strip()
    if env_sk:
        return env_sk
    if not TOKEN_PATH.exists():
        return None
    tok = TOKEN_PATH.read_text('utf-8').strip()
    return hashlib.sha256(tok.encode('utf-8')).hexdigest()


SECRET_KEY = load_secret_key()


def sign_r2(method, path_uri, headers, payload_hash):
    t = datetime.datetime.now(datetime.timezone.utc)
    amz_date = t.strftime('%Y%m%dT%H%M%SZ')
    date_stamp = t.strftime('%Y%m%d')
    region, service = 'auto', 's3'
    hdrs = {'host': HOST, 'x-amz-date': amz_date, 'x-amz-content-sha256': payload_hash}
    for k, v in headers.items():
        hdrs[k.lower()] = str(v)
    keys = sorted(hdrs)
    canonical_headers = ''.join(f'{k}:{hdrs[k].strip()}\n' for k in keys)
    signed_headers = ';'.join(keys)
    canonical_request = f'{method}\n{path_uri}\n\n{canonical_headers}\n{signed_headers}\n{payload_hash}'
    scope = f'{date_stamp}/{region}/{service}/aws4_request'
    string_to_sign = f'AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n' + hashlib.sha256(canonical_request.encode()).hexdigest()

    def _s(k, msg):
        return hmac.new(k, msg.encode(), hashlib.sha256).digest()

    k = _s(('AWS4' + SECRET_KEY).encode(), date_stamp)
    k = _s(k, region)
    k = _s(k, service)
    k = _s(k, 'aws4_request')
    sig = hmac.new(k, string_to_sign.encode(), hashlib.sha256).hexdigest()
    hdrs['Authorization'] = f'AWS4-HMAC-SHA256 Credential={ACCESS_KEY}/{scope}, SignedHeaders={signed_headers}, Signature={sig}'
    return hdrs


def r2_put(key, payload: bytes, content_type='image/webp'):
    if not SECRET_KEY:
        return 0
    quoted = '/'.join(urllib.parse.quote(p, safe='-_~.') for p in key.split('/'))
    path_uri = f'/{BUCKET}/{quoted}'
    payload_hash = hashlib.sha256(payload).hexdigest()
    sess = get_session()
    last_err = None
    for attempt in range(4):
        try:
            hdrs = sign_r2('PUT', path_uri, {
                'Content-Type': content_type,
                'Cache-Control': 'public, max-age=31536000, immutable',
            }, payload_hash)
            resp = sess.put(f'https://{HOST}{path_uri}', data=payload, headers=hdrs, timeout=45)
            if 200 <= resp.status_code < 300:
                return resp.status_code
            last_err = RuntimeError(f'R2 PUT HTTP {resp.status_code}')
        except Exception as exc:
            last_err = exc
        time.sleep(0.6 * (attempt + 1))
    raise last_err


def fetch_webp(url: str):
    sess = get_session()
    headers = {
        'Referer': 'https://sdvx.in/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) DeepChuni-Mirror/1.52',
        'Accept': 'image/webp,image/*,*/*',
    }
    last_err = None
    for attempt in range(4):
        try:
            resp = sess.get(url, headers=headers, timeout=25)
            if resp.status_code == 404:
                return None
            if resp.status_code == 200:
                raw = resp.content
                if len(raw) >= 12 and raw[:4] == b'RIFF' and raw[8:12] == b'WEBP':
                    return raw
                # sdvx.in returns 200 HTML page for missing charts
                if raw[:15].lstrip().startswith(b'<'):
                    return None
                return raw
            last_err = RuntimeError(f'HTTP {resp.status_code}')
        except Exception as exc:
            last_err = exc
        time.sleep(0.5 * (attempt + 1))
    if last_err:
        raise last_err
    return None


def detect_columns(bg_arr):
    H, W = bg_arr.shape[:2]
    col_mask = (bg_arr[:, :, 3] > 0).mean(axis=0) > 0.28
    starts = np.where(np.diff(col_mask.astype(int)) == 1)[0] + 1
    ends = np.where(np.diff(col_mask.astype(int)) == -1)[0] + 1
    if col_mask[0]:
        starts = np.r_[0, starts]
    if col_mask[-1]:
        ends = np.r_[ends, W]
    cols = [(int(s), int(e)) for s, e in zip(starts, ends) if e - s >= 80]
    if not cols:
        stride = 200
        cols = [(x + 50, min(W, x + 200)) for x in range(0, W - 80, stride)]
    return cols


def detect_2measure_crops(cols, bar_arr, obj_arr, W, H):
    cands = []
    for ci, (x0, x1) in enumerate(cols):
        gx0 = max(0, x0 - 46)
        m_ys = []
        if bar_arr is not None and x0 > gx0:
            g_alpha = bar_arr[:, gx0:x0, 3] > 40
            ys = np.where(g_alpha.any(axis=1))[0]
            clusters = []
            for y in ys:
                if not clusters or y > clusters[-1][-1] + 6:
                    clusters.append([int(y)])
                else:
                    clusters[-1].append(int(y))
            m_ys = [round((g[0] + g[-1]) / 2) for g in clusters if len(g) >= 3]
        # Fallback to standard 384px measure spacing if bar.webp didn't expose >= 3 lines
        if len(m_ys) < 3:
            step = 384 if H >= 900 else max(180, H // 4)
            m_ys = list(range(16, H, step))
            if len(m_ys) < 3:
                m_ys = [0, H // 2, H]
        # Skip the very first column if chart has >= 4 columns (usually quiet intro)
        if len(cols) >= 4 and ci == 0:
            continue
        for k in range(len(m_ys) - 2):
            yt, yb = m_ys[k], m_ys[k + 2]
            seg_h = yb - yt
            if seg_h < 180 or seg_h > 1300:
                continue
            iy0, iy1 = max(0, yt), min(H, yb)
            ix0, ix1 = min(W - 1, x0 + 12), max(x0 + 13, x1 - 12)
            sub_a = obj_arr[iy0:iy1, ix0:ix1, 3] > 80
            sub_rgb = obj_arr[iy0:iy1, ix0:ix1, :3]
            bright = sub_a & ((sub_rgb[:, :, 0] > 110) | (sub_rgb[:, :, 1] > 110) | (sub_rgb[:, :, 2] > 110))
            dens = float(bright.mean())
            if dens < 0.03:
                continue
            # Also reward vertical spread (both measures have notes, not 1 empty measure!)
            mid = (iy0 + iy1) // 2
            top_d = float(bright[:max(1, mid - iy0)].mean())
            bot_d = float(bright[max(1, mid - iy0):].mean())
            balance = min(top_d, bot_d) / max(0.001, max(top_d, bot_d))
            score = dens * (0.55 + 0.45 * balance)
            cands.append((score, ci, x0, max(0, yt - 6), x1 - x0, min(H, yb + 6) - max(0, yt - 6)))

    cands.sort(reverse=True)
    picked = []
    used_cols = set()
    for sc, ci, x0, yt, cw, ch in cands:
        if ci in used_cols and len(cands) > 6:
            continue
        used_cols.add(ci)
        picked.append([int(x0), int(yt), int(cw), int(ch)])
        if len(picked) >= 3:
            break
    if not picked and cols:
        ci = len(cols) // 2
        x0, x1 = cols[ci]
        ch = min(H, 768)
        yt = max(0, (H - ch) // 2)
        picked.append([int(x0), int(yt), int(x1 - x0), int(ch)])
    return picked


def composite_chart(bg_im, bar_im, obj_raw: bytes, quality=80):
    obj_im = Image.open(io.BytesIO(obj_raw)).convert('RGBA')
    W, H = obj_im.size
    comp = Image.new('RGBA', (W, H), (8, 12, 22, 255))
    bg_arr = None
    bar_arr = None
    if bg_im is not None:
        b = bg_im if bg_im.size == (W, H) else bg_im.resize((W, H))
        comp.alpha_composite(b)
        bg_arr = np.array(b)
    comp.alpha_composite(obj_im)
    if bar_im is not None:
        br = bar_im if bar_im.size == (W, H) else bar_im.resize((W, H))
        comp.alpha_composite(br)
        bar_arr = np.array(br)
    obj_arr = np.array(obj_im)
    cols = detect_columns(bg_arr) if bg_arr is not None else [(x + 50, min(W, x + 200)) for x in range(0, W - 80, 200)]
    crops = detect_2measure_crops(cols, bar_arr, obj_arr, W, H)

    # Encode crisp RGB WebP (6x smaller than RGBA!)
    rgb = comp.convert('RGB')
    buf = io.BytesIO()
    rgb.save(buf, format='WEBP', quality=quality, method=4)
    webp_bytes = buf.getvalue()
    # Compute column geometry metadata [W, H, colOffset, colStride, colWidth]
    col_off = cols[0][0] if cols else 50
    col_w = (cols[0][1] - cols[0][0]) if cols else 150
    col_stride = (cols[1][0] - cols[0][0]) if len(cols) >= 2 else 200
    return webp_bytes, crops, [int(W), int(H), int(col_off), int(col_stride), int(col_w)]


def build_jobs(index_data):
    groups = []
    seen = set()
    # Popular & boss showcase songs first so they hit R2 within seconds
    priority_song_ids = {
        618, 1086, 2339, 464, 298, 201, 180, 258, 21, 2184, 2233, 2718, 2833, 2846, 2838, 2858,
        807, 1017, 2338, 2554, 2597, 2616, 2698, 2768, 2796, 2802, 2825, 2826, 2844, 712, 972,
    }
    norm_entries = []
    for song_id_str, val in (index_data.get('bySong') or {}).items():
        sid, mask = val[0], int(val[1])
        folder = sid[:2]
        gk = f'{folder}/{sid}'
        if gk in seen:
            continue
        seen.add(gk)
        diffs = []
        if mask & 2:
            diffs.append('mst')
        if mask & 4:
            diffs.append('ult')
        if mask & 1:
            diffs.append('exp')
        if diffs:
            prio = 0 if int(song_id_str) in priority_song_ids else (1 if int(song_id_str) >= 2000 else 2)
            norm_entries.append((prio, int(song_id_str), folder, sid, diffs))
    norm_entries.sort()
    for _, _, folder, sid, diffs in norm_entries:
        groups.append((folder, sid, diffs))
    for w in (index_data.get('weList') or []):
        sid = str(w[0])
        gk = f'end/{sid}'
        if gk in seen:
            continue
        seen.add(gk)
        groups.append(('end', sid, ['end']))
    return groups


def save_outputs(state, lock):
    with lock:
        STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
        tmp = STATE_PATH.with_suffix('.tmp')
        tmp.write_text(json.dumps(state, ensure_ascii=False, separators=(',', ':')), 'utf-8')
        tmp.replace(STATE_PATH)

        # Write compact chartle-crops151.json
        crops_obj = {
            'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
            'count': len(state['charts']),
            'charts': {
                k: {'c': v['crops'], 'g': v['geom']}
                for k, v in state['charts'].items()
                if v.get('crops')
            },
        }
        ctmp = CROPS_OUT.with_suffix('.tmp')
        ctmp.write_text(json.dumps(crops_obj, ensure_ascii=False, separators=(',', ':')), 'utf-8')
        ctmp.replace(CROPS_OUT)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--workers', type=int, default=10)
    ap.add_argument('--limit', type=int, default=0, help='Limit song groups (0=all)')
    ap.add_argument('--song-id', type=int, action='append', default=[], help='Only mirror the specified DeepChuni song IDs')
    ap.add_argument('--no-upload', action='store_true')
    ap.add_argument('--quality', type=int, default=80)
    args = ap.parse_args()

    index_data = json.loads(INDEX_PATH.read_text('utf-8'))
    if args.song_id:
        requested = set(args.song_id)
        index_data = {
            'bySong': {song_id: entry for song_id, entry in index_data['bySong'].items() if int(song_id) in requested},
            'weList': [entry for entry in index_data['weList'] if entry[6] in requested],
        }
    groups = build_jobs(index_data)
    if args.song_id and not groups:
        ap.error('No published chart images match the requested song IDs')
    if args.limit > 0:
        groups = groups[:args.limit]

    if STATE_PATH.exists():
        state = json.loads(STATE_PATH.read_text('utf-8'))
    else:
        state = {'charts': {}, 'missing': []}
    missing_set = set(state.get('missing', []))
    lock = threading.Lock()

    total_charts = sum(len(d) for _, _, d in groups)
    already_done = sum(
        1 for f, sid, diffs in groups for df in diffs
        if (f'{f}/{sid}_{df}' in state['charts'] and (args.no_upload or state['charts'][f'{f}/{sid}_{df}'].get('r2'))
            and (LOCAL_DIR / f / f'{sid}_{df}.webp').exists())
    )
    print(f'Mirror plan: {len(groups)} song groups / {total_charts} charts (already complete: {already_done}, R2 upload: {not args.no_upload and bool(SECRET_KEY)})', flush=True)

    stats = {'ok': 0, 'skip': 0, 'miss': 0, 'fail': 0, 'bytes': 0}
    t0 = time.time()

    def process_group(folder, sid, diffs):
        todo = []
        for df in diffs:
            ck = f'{folder}/{sid}_{df}'
            local_p = LOCAL_DIR / folder / f'{sid}_{df}.webp'
            rec = state['charts'].get(ck)
            if rec and local_p.exists() and (args.no_upload or rec.get('r2')):
                with lock:
                    stats['skip'] += 1
                continue
            todo.append((df, ck, local_p, rec))
        if not todo:
            return

        # Check if we only need R2 upload (already composited on disk)
        need_dl = [item for item in todo if not (item[2].exists() and item[3] and item[3].get('crops'))]
        bg_im = bar_im = None
        if need_dl:
            bg_raw = fetch_webp(f'https://sdvx.in/chunithm/{folder}/bg/{sid}bg.webp')
            bar_raw = fetch_webp(f'https://sdvx.in/chunithm/{folder}/bg/{sid}bar.webp')
            if bg_raw:
                try:
                    bg_im = Image.open(io.BytesIO(bg_raw)).convert('RGBA')
                except Exception:
                    bg_im = None
            if bar_raw:
                try:
                    bar_im = Image.open(io.BytesIO(bar_raw)).convert('RGBA')
                except Exception:
                    bar_im = None

        for df, ck, local_p, rec in todo:
            try:
                if local_p.exists() and rec and rec.get('crops'):
                    webp_bytes = local_p.read_bytes()
                    crops, geom = rec['crops'], rec['geom']
                else:
                    obj_raw = fetch_webp(f'https://sdvx.in/chunithm/{folder}/obj/data{sid}{df}.webp')
                    if not obj_raw:
                        with lock:
                            missing_set.add(ck)
                            stats['miss'] += 1
                        continue
                    webp_bytes, crops, geom = composite_chart(bg_im, bar_im, obj_raw, quality=args.quality)
                    local_p.parent.mkdir(parents=True, exist_ok=True)
                    local_p.write_bytes(webp_bytes)

                r2_ok = bool(rec and rec.get('r2'))
                if not args.no_upload and SECRET_KEY and not r2_ok:
                    r2_put(f'{R2_PREFIX}{folder}/{sid}_{df}.webp', webp_bytes)
                    r2_ok = True

                with lock:
                    state['charts'][ck] = {'bytes': len(webp_bytes), 'crops': crops, 'geom': geom, 'r2': r2_ok}
                    missing_set.discard(ck)
                    stats['ok'] += 1
                    stats['bytes'] += len(webp_bytes)
            except Exception as exc:
                with lock:
                    stats['fail'] += 1
                print(f'FAIL {ck}: {type(exc).__name__}: {exc}', flush=True)

    done_groups = 0
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = [pool.submit(process_group, f, sid, diffs) for f, sid, diffs in groups]
        for fut in as_completed(futs):
            fut.result()
            done_groups += 1
            if done_groups % 25 == 0 or done_groups == len(groups):
                state['missing'] = sorted(missing_set)
                save_outputs(state, lock)
                elapsed = max(0.1, time.time() - t0)
                processed = stats['ok'] + stats['skip'] + stats['miss'] + stats['fail']
                rate = stats['ok'] / elapsed if stats['ok'] else 0
                rem = max(0, total_charts - processed)
                eta = (rem / rate / 60.0) if rate > 0 else 0
                print(
                    f'[{done_groups}/{len(groups)} groups] ok={stats["ok"]} skip={stats["skip"]} '
                    f'miss={stats["miss"]} fail={stats["fail"]} size={stats["bytes"]/1048576:.1f}MB '
                    f'rate={rate:.1f}/s ETA={eta:.1f}m',
                    flush=True,
                )

    state['missing'] = sorted(missing_set)
    save_outputs(state, lock)
    print('DONE:', stats, 'total_indexed_charts:', len(state['charts']), flush=True)


if __name__ == '__main__':
    main()
