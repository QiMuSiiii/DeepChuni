# v290 更新日志 · 文档与门禁实现同步

日期：2026-12-12，基线：v289

## 变更

修复 #37 列出的三处文档与实现不一致，不涉及行为变化：

- `docs/ENGINEERING.md` 第 5 节：前端覆盖层原写为只按 ESLint `no-func-assign` / `no-redeclare` 计数，实际 `scripts/debt-check.mjs` 还启用了 `no-class-assign`，现已补上。
- `CONTRIBUTING.md`「提交 PR 前自检清单」：增加第 5 步 `node scripts/debt-check.mjs`，与 `AGENTS.md` 的要求和 CI 的 `debt-ratchet` job 一致。
- `scripts/debt-check.mjs` 头注释：原写 “local hooks” 和 `--fast` “used by local hooks”，但仓库里没有任何 git hook 配置（hook 属于个人配置），改为 “local runs” 和 “quick local check”。
- `DEVELOPMENT_PROGRESS.md`：v288 的交付状态更新为已合并（PR #42，`acf631b`）。

## 验证

- `node scripts/debt-check.mjs`：五项指标不超基线。门禁文件被修改的警告属预期，本次只改了注释。
- `node scripts/build-fingerprint.mjs --base origin/main`：一致，构建只有版本号变化。
- `node tests/debt-check.mjs` 通过。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。站点代码不变，无 D1 迁移。

## 已知限制

- #43（新增测试排除项能否用 `debt-baseline-raise` 标签批准）需要所有者决定，本次不涉及。
