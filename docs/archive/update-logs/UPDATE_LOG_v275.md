# v275 更新日志 · 构建生成文件不再纳入 Git

日期：2026-12-11，基线：v274（`7d4cac0`）。不改网站功能，无 D1 迁移。

## 变更

- `git rm --cached` 38 个构建生成的文件，加入 `.gitignore`「Generated build artifacts」一节：
  - `build-info.json`（`scripts/compose.mjs` 写入）
  - `deploy/cloudflare/admin.mjs`（`prepare-cloudflare-admin.mjs`）、`admin-assets.mjs` / `admin-score-domain.mjs` / `admin-song-names.mjs`（`prepare-admin73.mjs`）、`build-report.json`（`prepare-cloudflare.mjs`）
  - `deploy/standalone/` 下 `package-selfhost.mjs` 复制或生成的 `CHANGELOG.md`、`build-info.json`、`ART-SOURCES.md`、`admin.mjs`、`admin-console.mjs`、`admin-assets.mjs`、`admin-score-domain.mjs`、`admin-song-names.mjs`、`db.mjs`、`drizzle/`（20 个文件）、`social-bucket100.mjs`、`jacket-assets90.mjs`
- 仍跟踪的手写文件：`deploy/cloudflare/{admin-console,backup,entry,workflow-entry}.mjs`、`wrangler.jsonc`；`deploy/standalone/{server.mjs,package.json,Dockerfile,compose.yaml,Caddyfile,.env.example,.dockerignore,README.md}`。
- CI「Repository hygiene」新增：被跟踪的文件不得匹配 `.gitignore`。
- `package-selfhost.mjs` 先运行 `prepare-admin73.mjs`，不再依赖事先跑过 `build:cloudflare`。
- AGENTS.md 构建产物规则引用 `.gitignore`；`deploy/standalone/README.md` 改写。

## 验证

- 新克隆仓库：`npm run build && npm run package:selfhost`（README 方式 B）成功；再跑 `npm run build:cloudflare`；之后 `git status --porcelain` 为空。
- `dx:doctor`、`verify-release` 通过；单元测试失败项与基线相同。

## 部署

合并后由 GitHub Actions 自动部署（部署流程先构建再部署，不依赖这些文件被跟踪）。

## 已知限制

- `deploy/cloudflare/` 下的历史一次性验收文件不是构建生成的，未处理。
