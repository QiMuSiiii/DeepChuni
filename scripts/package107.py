import hashlib
import json
import pathlib
import zipfile
import re
import os

R = pathlib.Path(__file__).resolve().parent.parent
rel = R / 'releases'
rel.mkdir(exist_ok=True)

comp_zip = rel / 'CHUNI_RECORD_v107_complete.zip'
cloud_zip = rel / 'CHUNI_RECORD_v107_cloudflare.zip'
for existing in (comp_zip, cloud_zip):
    if existing.exists():
        existing.unlink()

ver_json = json.loads((R / 'VERSION.json').read_text(encoding='utf8'))
ver_txt = (R / 'VERSION.txt').read_text(encoding='utf8').strip()
build_info = json.loads((R / 'build-info.json').read_text(encoding='utf8'))
deployment = json.loads((R / 'DEPLOYMENT_STATUS.json').read_text(encoding='utf8'))

assert ver_json['version'] == 'v107', ver_json
assert ver_txt == 'v107', ver_txt
assert build_info['version'] == 'v107', build_info
assert deployment['version'] == 'v107' and deployment['status'] == 'succeeded'
assert deployment['appRevision'] == build_info['appRevision']

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

runtime_hashes = {
    sha(R / 'worker/index.js'),
    sha(R / 'dist/server/index.js'),
    sha(R / 'deploy/standalone/app.mjs'),
}
assert len(runtime_hashes) == 1, f'Runtime parity mismatch: {runtime_hashes}'
runtime_sha = next(iter(runtime_hashes))

SECRET_KEYS = {'DATA_KEY', 'ADMIN_TOKEN', 'LXNS_CLIENT_SECRET', 'LXNS_DEVELOPER_TOKEN', 'FISH_CLIENT_SECRET', 'QQ_CLIENT_SECRET', 'QQ_APP_KEY'}
secrets = set()
priv_dir = R / '.work/cloudflare-private'
sec_file = priv_dir / 'secrets.json'
if sec_file.exists():
    for k, v in json.loads(sec_file.read_text(encoding='utf8')).items():
        if k in SECRET_KEYS and isinstance(v, str) and len(v) > 8:
            secrets.add(v)
for fn in ('fish-client-secret.txt', 'lxns79-secrets.json'):
    fp = priv_dir / fn
    if fp.exists():
        txt = fp.read_text(encoding='utf8').strip()
        if txt.startswith('{'):
            for k, v in json.loads(txt).items():
                if k in SECRET_KEYS and isinstance(v, str) and len(v) > 8:
                    secrets.add(v)
        elif len(txt) > 8:
            secrets.add(txt)

if priv_dir.exists():
    for private_file in priv_dir.glob('v*'):
        if private_file.is_file():
            secrets.update(re.findall(r'\b[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{32}\b', private_file.read_text(encoding='utf8', errors='ignore')))

EXCLUDE_TOP = {'.codex', '.agents', '.aws', '.git', '.work', '.wrangler', '.openai', 'backups', 'outputs', 'releases', 'node_modules'}
EXCLUDE_DIRS = {'.codex', '.agents', '.aws', '.git', '.work', '.wrangler', 'node_modules', '__pycache__', 'social-images'}
BAD_SUFFIXES = ('.db', '.sqlite', '.sqlite3', '.sqlite-wal', '.sqlite-shm', '.db-wal', '.db-shm', '.db-journal', '.sqlite-journal', '.key', '.pem')

def check_clean(src: pathlib.Path):
    assert src.suffix.lower() not in BAD_SUFFIXES and not src.name.endswith('.db-wal'), f'DB file leaked: {src}'
    assert src.name != '.env', f'Environment file leaked: {src}'
    if secrets and src.suffix.lower() in ('.js', '.mjs', '.json', '.jsonc', '.html', '.css', '.md', '.txt', '.py', '.sh'):
        text = src.read_text(encoding='utf8', errors='ignore')
        for s in secrets:
            assert s not in text, f'Secret leaked in {src}'

def write_zip(target: pathlib.Path, pairs: list[tuple[pathlib.Path, str]]):
    with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for src, arc in sorted(pairs, key=lambda x: x[1]):
            check_clean(src)
            z.write(src, arc.replace('\\', '/'))

comp_pairs = []
for folder, dirs, names in os.walk(R):
    parent = pathlib.Path(folder)
    dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS and (parent != R or d not in EXCLUDE_TOP) and not (parent == R / 'deploy/standalone' and d == 'data')]
    for name in names:
        p = parent / name
        if p in (R / 'docs/validation/v107/packages.json', R / 'SOURCE_MANIFEST.json'):
            continue
        if p.name.startswith('tmp_') or p.name.startswith('_tmp_'):
            continue
        relpath = p.relative_to(R)
        if len(relpath.parts) > 2 and relpath.parts[:2] == ('docs', 'validation') and relpath.parts[2] != 'v107' and p.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm', '.bmp'}:
            continue
        comp_pairs.append((p, relpath.as_posix()))

manifest = {
    'version': 'v107',
    'runtimeSHA256': runtime_sha,
    'files': [
        {'path': arc, 'bytes': src.stat().st_size, 'sha256': sha(src)}
        for src, arc in sorted(comp_pairs, key=lambda x: x[1])
    ],
}
manifest_path = R / 'SOURCE_MANIFEST.json'
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
comp_pairs.append((manifest_path, 'SOURCE_MANIFEST.json'))

cf_root = R / 'deploy/cloudflare'
cloud_pairs = []
for p in cf_root.rglob('*'):
    if not p.is_file():
        continue
    rel_parts = p.relative_to(cf_root).parts
    if any(part in EXCLUDE_DIRS for part in rel_parts):
        continue
    cloud_pairs.append((p, p.relative_to(cf_root).as_posix()))

for extra_src, extra_arc in [
    (R / 'VERSION.json', 'VERSION.json'),
    (R / 'VERSION.txt', 'VERSION.txt'),
    (R / 'build-info.json', 'build-info.json'),
    (R / 'UPDATE_LOG_v107.md', 'UPDATE_LOG_v107.md'),
    (R / 'HANDOVER_v107.md', 'HANDOVER_v107.md'),
    (R / 'CHANGELOG.md', 'CHANGELOG.md'),
    (R / 'DEPLOYMENT_STATUS.json', 'DEPLOYMENT_STATUS.json'),
    (R / 'docs/deployment/CLOUDFLARE_v107.md', 'DEPLOYMENT.md'),
]:
    if extra_src.exists():
        cloud_pairs.append((extra_src, extra_arc))

write_zip(comp_zip, comp_pairs)
write_zip(cloud_zip, cloud_pairs)

rel_log = rel / 'UPDATE_LOG_v107.md'
rel_log.write_bytes((R / 'UPDATE_LOG_v107.md').read_bytes())
rel_handover = rel / 'HANDOVER_v107.md'
rel_handover.write_bytes((R / 'HANDOVER_v107.md').read_bytes())

sums_text = '\n'.join([
    f"{sha(comp_zip)}  {comp_zip.name}",
    f"{sha(cloud_zip)}  {cloud_zip.name}",
    f"{sha(rel_log)}  {rel_log.name}",
    f"{sha(rel_handover)}  {rel_handover.name}",
]) + '\n'
(rel / 'SHA256SUMS_v107.txt').write_text(sums_text, encoding='utf8')

pkg_report = {
    'version': 'v107',
    'privateValueScan': 'PASS',
    'historicalValidationMediaOmitted': True,
    'existingFilesDeleted': False,
    'databaseFilesExcluded': True,
    'runtimeParity': 'PASS',
    'runtimeSHA256': runtime_sha,
    'artifacts': [
        {'file': comp_zip.name, 'bytes': comp_zip.stat().st_size, 'sha256': sha(comp_zip)},
        {'file': cloud_zip.name, 'bytes': cloud_zip.stat().st_size, 'sha256': sha(cloud_zip)},
        {'file': rel_log.name, 'bytes': rel_log.stat().st_size, 'sha256': sha(rel_log)},
        {'file': rel_handover.name, 'bytes': rel_handover.stat().st_size, 'sha256': sha(rel_handover)},
    ],
}
val_dir = R / 'docs/validation/v107'
val_dir.mkdir(parents=True, exist_ok=True)
(val_dir / 'packages.json').write_text(json.dumps(pkg_report, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
print(json.dumps(pkg_report, indent=2, ensure_ascii=False))
