## 变更摘要

<!-- 简明说明本次 PR 解决的问题、新增的功能或调整的数据 -->

- 变更类型：`[ ] 功能新增 (feat)` / `[ ] 缺陷修复 (fix)` / `[ ] 曲库或定数数据 (data)` / `[ ] 视觉与主题 (ui)` / `[ ] 性能或文档 (perf/docs)`
- 关联 Issue（如有）：`#`

## 改动范围

<!-- 列出核心修改的文件或模块，例如 src/server.js、src/theme-xvx203.css、src/fitted-model221.js -->

## 验证结果

- [ ] 已运行 `npm run build:cloudflare && npm run package:selfhost`
- [ ] 已通过 `node scripts/verify-release.mjs` 与 `npm run dx:doctor`
- [ ] 已运行受影响模块的单元测试（例如 `npm run dx:test:unit` 或对应 `tests/*.mjs`）
- [ ] 未提交 `.env`、`wrangler.prod.jsonc`、`worker/`、`dist/` 或任何密钥/构建产物
- [ ] 无内联 `<script>` 或 `onclick=`（严格遵守 `script-src 'self'` CSP）
- [ ] （若涉及 UI）已核查桌面端 `1440×900`、移动端 `390×844` 及经典/简洁主题

## 截图 / 录屏（如涉及前端 UI 或导图）

<!-- 请在此粘贴修改前/后的对比截图 -->
