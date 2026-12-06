import os, sys, json, hashlib, zipfile, shutil, re
from pathlib import Path, PurePosixPath

r = Path(r'C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2')
release = r / 'releases'
release.mkdir(parents=True, exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()

# 1. Update DEPLOYMENT_STATUS.json
dep_status = {
    'version': 'v71',
    'status': 'ready',
    'target': 'Standalone & Local Self-Hosted',
    'workbuddy': 'ready for user update'
}
(r / 'DEPLOYMENT_STATUS.json').write_text(json.dumps(dep_status, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
(r / 'deploy/standalone/DEPLOYMENT_STATUS.json').write_text(json.dumps(dep_status, ensure_ascii=False, indent=2) + '\n', encoding='utf8')

# 2. Check runtime parity
runtime = (r / 'worker/index.js').read_bytes()
assert runtime == (r / 'dist/server/index.js').read_bytes() == (r / 'deploy/standalone/app.mjs').read_bytes(), 'Runtime mismatch'

# 3. Allowed files for complete
block = {'.git', '.work', 'backups', 'releases', 'node_modules', 'data', '__pycache__'}
tops = {
    '.gitignore', '.env.example', 'AGENTS.md', 'README.md', 'CHANGELOG.md',
    'DEVELOPMENT_PROGRESS.md', 'REQUIREMENTS_TRACE.md', 'VERSION.json', 'VERSION.txt',
    'build-info.json', 'package.json', 'UPDATE_LOG_v67.md', 'UPDATE_LOG_v68.md',
    'UPDATE_LOG_v69.md', 'UPDATE_LOG_v70.md', 'UPDATE_LOG_v71.md', 'DEPLOYMENT_STATUS.json'
}
dirs = {'src', 'scripts', 'tests', 'docs', 'drizzle', 'deploy', 'worker', 'dist'}

def allowed(p):
    rel = p.relative_to(r)
    parts = rel.parts
    if any(x in block for x in parts):
        return False
    if '.openai' in parts and rel.as_posix() != 'dist/.openai/hosting.json':
        return False
    if '.sqlite' in p.name.lower() or p.suffix in {'.key', '.db', '.pyc'} or p.name == '.env':
        return False
    if p.suffix == '.zip' and rel.as_posix() != 'src/assets/mascots.zip':
        return False
    if p.name == 'browser-failure.png':
        return False
    return (len(parts) == 1 and p.name in tops) or (len(parts) > 1 and parts[0] in dirs)

files = sorted(p for p in r.rglob('*') if p.is_file() and allowed(p))
print('Complete files count:', len(files))

# Verify no legacy credential seeds
with zipfile.ZipFile(r / 'backups/v66/CHUNI_RECORD_v66_complete.zip') as z:
    legacy = z.read('deploy/standalone/server.mjs').decode()
    seeds = {m.group(1) for m in re.finditer(r"ADMIN_TOKEN[^\n;]{0,70}?\|\|\s*['\"]([^'\"]{16,})['\"]", legacy)}

for p in files:
    if p.suffix in {'.js', '.mjs', '.json', '.md', '.txt', '.yaml', '.html', '.py'}:
        content = p.read_bytes()
        assert not any(t.encode() in content for t in seeds), 'Legacy embedded credential: ' + str(p.relative_to(r))

# Source manifest
manifest = [{'path': p.relative_to(r).as_posix(), 'bytes': p.stat().st_size, 'sha256': sha(p.read_bytes())} for p in files]
manifestPath = r / '.work/v71-source-manifest.json'
manifestPath.parent.mkdir(parents=True, exist_ok=True)
manifestPath.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf8')

work_stage = r / '.work/release-stage-v71'
if work_stage.exists():
    shutil.rmtree(work_stage)
work_stage.mkdir(parents=True, exist_ok=True)

def pack(name, entries):
    candidate = work_stage / name
    with zipfile.ZipFile(candidate, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for p, arc in entries:
            assert '..' not in PurePosixPath(arc).parts and not PurePosixPath(arc).is_absolute()
            z.write(p, arc)
    with zipfile.ZipFile(candidate) as z:
        assert z.testzip() is None, f'Corrupted zip: {name}'
        assert not any('.sqlite' in n.lower() or 'encryption.key' in n or any(part in {'.git', '.work', 'node_modules', 'data'} for part in PurePosixPath(n).parts) for n in z.namelist()), f'Illegal entries in {name}'
    target = release / name
    shutil.copy2(candidate, target)
    print(f'Packed {name}: {target.stat().st_size} bytes, sha256={sha(target.read_bytes())}')
    return {'file': name, 'bytes': target.stat().st_size, 'sha256': sha(target.read_bytes())}

artifacts = []

# 1. Complete package
complete_entries = [(p, p.relative_to(r).as_posix()) for p in files] + [(manifestPath, 'SOURCE_MANIFEST.json')]
artifacts.append(pack('CHUNI_RECORD_v71_complete.zip', complete_entries))

# 2. Standalone package - including standalone server files AND all documentation
standalone_dir = r / 'deploy/standalone'
sa_files = [(p, p.relative_to(standalone_dir).as_posix()) for p in standalone_dir.rglob('*') if p.is_file() and not p.name.endswith('.sqlite') and not p.name.endswith('.key') and p.name != '.env']

# Add all documentation under docs/
for p in (r / 'docs').rglob('*'):
    if p.is_file() and not any(part in {'.git', 'node_modules', '__pycache__'} for part in p.parts):
        sa_files.append((p, 'docs/' + p.relative_to(r / 'docs').as_posix()))

# Add top-level docs
for doc_name in ['AGENTS.md', 'README.md', 'CHANGELOG.md', 'VERSION.json', 'VERSION.txt', 'UPDATE_LOG_v71.md', 'REQUIREMENTS_TRACE.md', 'DEVELOPMENT_PROGRESS.md']:
    doc_p = r / doc_name
    if doc_p.is_file() and not any(arc == doc_name for _, arc in sa_files):
        sa_files.append((doc_p, doc_name))

artifacts.append(pack('CHUNI_RECORD_v71_standalone.zip', sa_files))

# 3. Admin system package
artifacts.append(pack('CHUNI_RECORD_v71_admin_system.zip', sa_files))

# 4. WorkBuddy update package
upgrade = [
    (r / 'deploy/standalone/app.mjs', 'app.mjs'),
    (r / 'build-info.json', 'build-info.json'),
    (r / 'VERSION.json', 'VERSION.json'),
    (r / 'VERSION.txt', 'VERSION.txt'),
    (r / 'UPDATE_LOG_v71.md', 'UPDATE_LOG_v71.md'),
    (r / 'deploy/standalone/STANDALONE_v71.md', 'STANDALONE_v71.md'),
    (r / 'deploy/standalone/WORKBUDDY_UPDATE_v71.md', 'WORKBUDDY_UPDATE_v71.md')
] + [(p, 'drizzle/' + p.relative_to(r / 'drizzle').as_posix()) for p in (r / 'drizzle').rglob('*') if p.is_file()]
artifacts.append(pack('CHUNI_RECORD_v71_workbuddy_update.zip', upgrade))

# 5. Copy update log
shutil.copy2(r / 'UPDATE_LOG_v71.md', release / 'UPDATE_LOG_v71.md')

# 6. SHA256SUMS_v71.txt
sums_content = ''.join(x['sha256'] + '  ' + x['file'] + '\n' for x in artifacts)
(release / 'SHA256SUMS_v71.txt').write_text(sums_content, encoding='utf8')

# 7. Release manifest
(release / 'v71-release-manifest.json').write_text(json.dumps({'artifacts': artifacts, 'runtimeSha256': sha(runtime), 'version': 'v71'}, ensure_ascii=False, indent=2) + '\n', encoding='utf8')

print('All v71 release artifacts built successfully!')
