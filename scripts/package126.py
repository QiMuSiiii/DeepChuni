import hashlib
import json
import os
import pathlib
import re
import zipfile

R = pathlib.Path(__file__).resolve().parent.parent
rel = R / 'releases'
rel.mkdir(exist_ok=True)

comp_zip = rel / 'CHUNI_RECORD_v126_complete.zip'
lite_zip = rel / 'CHUNI_RECORD_v126_lite_code_review.zip'
for existing in (comp_zip, lite_zip):
    if existing.exists():
        existing.unlink()

ver_json = json.loads((R / 'VERSION.json').read_text(encoding='utf8'))
ver_txt = (R / 'VERSION.txt').read_text(encoding='utf8').strip()
build_info = json.loads((R / 'build-info.json').read_text(encoding='utf8'))
deployment = json.loads((R / 'DEPLOYMENT_STATUS.json').read_text(encoding='utf8'))

assert ver_json['version'] == 'v126', ver_json
assert ver_txt == 'v126', ver_txt
assert build_info['version'] == 'v126', build_info
assert deployment['version'] == 'v126' and deployment['status'] == 'succeeded'
assert deployment['appRevision'] == build_info['appRevision']

def sha(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

runtime_hashes = {
    sha(R / 'worker/index.js'),
    sha(R / 'dist/server/index.js'),
    sha(R / 'deploy/standalone/app.mjs'),
}
assert len(runtime_hashes) == 1, f'Runtime parity mismatch: {runtime_hashes}'
runtime_sha = next(iter(runtime_hashes))

# Collect all private secrets to guarantee zero leakage in either zip
SECRET_KEYS = {
    'DATA_KEY', 'ADMIN_TOKEN', 'LXNS_CLIENT_SECRET', 'LXNS_DEVELOPER_TOKEN',
    'FISH_CLIENT_SECRET', 'QQ_CLIENT_SECRET', 'QQ_APP_KEY',
}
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
            secrets.update(re.findall(
                r'\b[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{32}\b',
                private_file.read_text(encoding='utf8', errors='ignore'),
            ))

EXCLUDE_TOP = {'.codex', '.agents', '.aws', '.git', '.work', '.wrangler', '.openai', 'backups', 'outputs', 'releases', 'node_modules'}
EXCLUDE_DIRS = {'.codex', '.agents', '.aws', '.git', '.work', '.wrangler', 'node_modules', '__pycache__', 'social-images'}
BAD_SUFFIXES = (
    '.db', '.sqlite', '.sqlite3', '.sqlite-wal', '.sqlite-shm',
    '.db-wal', '.db-shm', '.db-journal', '.sqlite-journal', '.key', '.pem',
)
MEDIA_SUFFIXES = {
    '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.ico', '.svg',
    '.mp4', '.webm', '.mov', '.avi', '.wav', '.mp3', '.ogg',
    '.woff', '.woff2', '.ttf', '.otf', '.eot',
    '.zip', '.gz', '.tar', '.7z', '.rar',
}

def check_clean(src: pathlib.Path):
    assert src.suffix.lower() not in BAD_SUFFIXES and not src.name.endswith('.db-wal'), f'DB file leaked: {src}'
    assert src.name != '.env', f'Environment file leaked: {src}'
    if secrets and src.suffix.lower() in ('.js', '.mjs', '.json', '.jsonc', '.html', '.css', '.md', '.txt', '.py', '.sh', '.sql', '.yaml', '.yml'):
        text = src.read_text(encoding='utf8', errors='ignore')
        for s in secrets:
            assert s not in text, f'Secret leaked in {src}'

def write_zip(target: pathlib.Path, pairs: list[tuple[pathlib.Path, str]], extra_texts: dict[str, str] | None = None):
    with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for src, arc in sorted(pairs, key=lambda x: x[1]):
            check_clean(src)
            z.write(src, arc.replace('\\', '/'))
        for arc, content in sorted((extra_texts or {}).items()):
            for s in secrets:
                assert s not in content, f'Secret leaked in generated {arc}'
            z.writestr(arc.replace('\\', '/'), content.encode('utf8'))

# ---------------------------------------------------------------------------
# 1. Complete Deployment Package (CHUNI_RECORD_v126_complete.zip)
# ---------------------------------------------------------------------------
comp_pairs: list[tuple[pathlib.Path, str]] = []
for folder, dirs, names in os.walk(R):
    parent = pathlib.Path(folder)
    dirs[:] = [
        d for d in dirs
        if d not in EXCLUDE_DIRS
        and (parent != R or d not in EXCLUDE_TOP)
        and not (parent == R / 'deploy/standalone' and d == 'data')
        and not (parent == R / 'deploy/cloudflare' and d in {'tooling', 'deploy'})
    ]
    for name in names:
        p = parent / name
        if p in (R / 'docs/validation/v126/packages.json', R / 'SOURCE_MANIFEST.json'):
            continue
        if p.name.startswith('tmp_') or p.name.startswith('_tmp_'):
            continue
        relpath = p.relative_to(R)
        # Omit heavy historical validation screenshots/videos prior to v126
        if (
            len(relpath.parts) > 2
            and relpath.parts[:2] == ('docs', 'validation')
            and relpath.parts[2] != 'v126'
            and p.suffix.lower() in MEDIA_SUFFIXES
        ):
            continue
        if relpath.as_posix() == 'deploy/cloudflare/deployed-site.jpg':
            continue
        comp_pairs.append((p, relpath.as_posix()))

manifest = {
    'version': 'v126',
    'runtimeSHA256': runtime_sha,
    'files': [
        {'path': arc, 'bytes': src.stat().st_size, 'sha256': sha(src)}
        for src, arc in sorted(comp_pairs, key=lambda x: x[1])
    ],
}
manifest_path = R / 'SOURCE_MANIFEST.json'
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
comp_pairs.append((manifest_path, 'SOURCE_MANIFEST.json'))

# ---------------------------------------------------------------------------
# 2. Lite Code-Review Package (CHUNI_RECORD_v126_lite_code_review.zip)
#    Pure source code, tests, scripts, migrations, configs, and docs.
#    ZERO texture/image/sticker/font/video assets & ZERO duplicated giant builds.
# ---------------------------------------------------------------------------
LITE_EXCLUDE_JSON_IN_SRC = {
    # Base64/gzip data blobs & thumbnail bundles (not readable source code)
    'jacket-thumbs90.json',
    'jacket-thumbs90.sources.json',
    'history-snapshots.json',
    'chunirec-snapshot.json',
    'chunisupport-snapshot.json',
}
LITE_CODE_SUFFIXES = {
    '.js', '.mjs', '.cjs', '.ts', '.css', '.html', '.json', '.jsonc',
    '.md', '.txt', '.py', '.sh', '.sql', '.yaml', '.yml', '.example',
}
LITE_EXACT_NAMES = {'Dockerfile', 'Caddyfile', '.dockerignore', '.gitignore', '.env.example'}

lite_pairs: list[tuple[pathlib.Path, str]] = []
for src, arc in comp_pairs:
    parts = pathlib.PurePosixPath(arc).parts
    suf = src.suffix.lower()

    # Never include any media/binary assets or SOURCE_MANIFEST (which lists stripped assets)
    if suf in MEDIA_SUFFIXES or arc == 'SOURCE_MANIFEST.json':
        continue
    # Exclude compiled single-file bundles (duplicated from src/ + embedded assets)
    if parts[0] in {'worker', 'dist'}:
        continue
    if arc in {'deploy/cloudflare/app.mjs', 'deploy/standalone/app.mjs'}:
        continue
    # Exclude all static asset directories (textures, stickers, jackets, generated bundles)
    if parts[:2] == ('src', 'assets'):
        continue
    if len(parts) >= 3 and parts[0] == 'deploy' and parts[2] == 'public':
        continue
    # Exclude raw thumbnail / gzip snapshot blobs in src/
    if parts[0] == 'src' and len(parts) == 2 and parts[1] in LITE_EXCLUDE_JSON_IN_SRC:
        continue
    # Exclude bulky historical validation JSON dumps & redundant standalone doc copies
    if parts[:2] == ('docs', 'validation'):
        continue
    if parts[:2] == ('deploy', 'standalone') and len(parts) == 3 and suf == '.md' and parts[2] != 'README.md':
        continue
    # Keep only code, configs, schemas, scripts, tests, migrations, and documentation
    if suf not in LITE_CODE_SUFFIXES and src.name not in LITE_EXACT_NAMES:
        continue
    lite_pairs.append((src, arc))

ai_review_readme = f"""# DeepChuni (`CHUNI_RECORD`) v126 · 精简代码审阅包说明

本压缩包专为 **AI 辅助代码审查、架构阅读、Bug 排查与算法核对** 整理，仅包含全部前后端源码、样式表、配置、SQL 迁移、构建/部署脚本、112 组自动化测试与文档说明，**已剥离全部贴图/曲绘/角色立绘/二进制素材及重复编译产物**。

## 一、快速定位（建议先读）
1. `HANDOVER_v126.md`：项目整体架构、线上状态、模块索引与部署规范。
2. `UPDATE_LOG_v126.md`：`v126` 全部新增与重构细节。
3. `DEPLOYMENT_STATUS.json` & `build-info.json`：线上版本号、Workers 地址与构建指纹。
4. `AGENTS.md`：项目开发与视觉还原规范。

## 二、包内包含内容
- `src/`：全部前端与后端源码（`.js` / `.mjs` / `.css` / `.html`）、曲库及映射索引 JSON（`catalog-24000.json`、`theme-assets.json`、`courses.json`、`maps.json`、`aliases.json`、`pinyin.json` 等）。
- `deploy/cloudflare/`：Worker 入口（`entry.mjs`）、管理后台（`admin*.mjs`）、`wrangler.jsonc` 与全部 D1 迁移 SQL（`migrations/*.sql`）。
- `deploy/standalone/`：独立 Node.js / SQLite / Docker 服务端代码与编排文件（`server.mjs`、`db.mjs`、`Dockerfile`、`compose.yaml`、`Caddyfile`）。
- `drizzle/`：数据库 Schema 与迁移脚本。
- `scripts/`：三端构建组装（`compose.mjs`、`build-cloudflare.mjs`、`package-selfhost.mjs`）、校验（`verify-release.mjs`）与数据同步脚本。
- `tests/`：全部 112 组单测与 Playwright 浏览器回归测试（最准确的功能契约参考）。
- 根目录及 `docs/` 文档：历代更新日志、变更记录、开发进度与部署说明。

## 三、已剥离的大体积非代码内容（如需运行或部署请使用完整部署包）
- `src/assets/**`：主题背景、角色立绘、称号框与 77 枚 SEGA 官方名片贴纸图片素材。
- `deploy/cloudflare/public/**` 与 `deploy/standalone/public/**`：编译产出的静态曲绘、`_bundled` 素材包与打包后 `app.js`/`app.css`。
- `worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs`、`deploy/cloudflare/app.mjs`：由 `node scripts/compose.mjs` 从 `src/` 编译生成的重复单文件产物（三端一致 SHA-256：`{runtime_sha}`）。
- `src/jacket-thumbs90*.json`、`src/history-snapshots.json`、`src/chunirec-snapshot.json`、`src/chunisupport-snapshot.json`：体积较大的曲绘缩略图与 gzip 离线快照数据块。
- `docs/validation/**`：历史视觉验证截图与临时报告。

> 生产地址：`https://deepchuni.xyz` / `https://deepchuni.qimusi.workers.dev` · Version ID：`7793e776-eacb-499b-9c73-21527901bd57`
"""

write_zip(comp_zip, comp_pairs)
write_zip(lite_zip, lite_pairs, extra_texts={'AI_REVIEW_README.md': ai_review_readme})

# Verify both archives for integrity, size limit, and zero texture/media leakage in lite zip
with zipfile.ZipFile(comp_zip, 'r') as zc:
    assert zc.testzip() is None, 'Complete zip CRC check failed'
    comp_count = len(zc.namelist())

with zipfile.ZipFile(lite_zip, 'r') as zl:
    assert zl.testzip() is None, 'Lite zip CRC check failed'
    lite_names = zl.namelist()
    lite_count = len(lite_names)
    leaked_media = [n for n in lite_names if pathlib.PurePosixPath(n).suffix.lower() in MEDIA_SUFFIXES]
    assert not leaked_media, f'Media files leaked into lite zip: {leaked_media[:10]}'

assert lite_zip.stat().st_size < 100 * 1024 * 1024, f'Lite zip exceeds 100MB: {lite_zip.stat().st_size}'

rel_log = rel / 'UPDATE_LOG_v126.md'
rel_log.write_bytes((R / 'UPDATE_LOG_v126.md').read_bytes())
rel_handover = rel / 'HANDOVER_v126.md'
rel_handover.write_bytes((R / 'HANDOVER_v126.md').read_bytes())

sums_text = '\n'.join([
    f"{sha(comp_zip)}  {comp_zip.name}",
    f"{sha(lite_zip)}  {lite_zip.name}",
    f"{sha(rel_log)}  {rel_log.name}",
    f"{sha(rel_handover)}  {rel_handover.name}",
]) + '\n'
(rel / 'SHA256SUMS_v126.txt').write_text(sums_text, encoding='utf8')

pkg_report = {
    'version': 'v126',
    'privateValueScan': 'PASS',
    'databaseFilesExcluded': True,
    'liteMediaExcluded': True,
    'liteUnder100MB': True,
    'runtimeParity': 'PASS',
    'runtimeSHA256': runtime_sha,
    'artifacts': [
        {
            'file': comp_zip.name,
            'bytes': comp_zip.stat().st_size,
            'mb': round(comp_zip.stat().st_size / (1024 * 1024), 2),
            'fileCount': comp_count,
            'sha256': sha(comp_zip),
        },
        {
            'file': lite_zip.name,
            'bytes': lite_zip.stat().st_size,
            'mb': round(lite_zip.stat().st_size / (1024 * 1024), 2),
            'fileCount': lite_count,
            'sha256': sha(lite_zip),
        },
        {'file': rel_log.name, 'bytes': rel_log.stat().st_size, 'sha256': sha(rel_log)},
        {'file': rel_handover.name, 'bytes': rel_handover.stat().st_size, 'sha256': sha(rel_handover)},
    ],
}
val_dir = R / 'docs/validation/v126'
val_dir.mkdir(parents=True, exist_ok=True)
(val_dir / 'packages.json').write_text(json.dumps(pkg_report, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
print(json.dumps(pkg_report, indent=2, ensure_ascii=False))
