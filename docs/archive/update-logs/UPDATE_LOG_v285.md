# v285 更新日志 · 结构债务门禁与工程规则

日期：2026-12-11，基线：v284

## 变更

- 新增 `docs/ENGINEERING.md`，作为代码结构、对外契约、验证与审查规则的唯一来源，不依赖某个 AI 工具或编辑器。`AGENTS.md`「工程协作与高效率规则」第一条指向它，并要求提交前运行门禁。
- 新增 `scripts/debt-check.mjs`：统计带版本号的源文件与测试、`!important`、`:not(#`、测试排除项，以及拼接后 APP 包中的函数覆盖层（ESLint `no-func-assign` / `no-redeclare` / `no-class-assign`）。任一指标超过 `scripts/debt-baseline.json`、本次新增带版本号的文件或测试排除项、基线被上调时失败；搬移已有的 `!important` 只警告。
- 基线由 `npm run build` 后执行 `node scripts/debt-check.mjs --init --worker worker/index.js` 生成：versionedFiles 335、cssImportant 19366、cssNotIdHack 11233、testExclusions 34、frontendOverrides 59。
- 新增 `tests/debt-check.mjs`，在临时仓库中覆盖 12 个门禁场景，`npm test` 自动运行。
- CI 新增 `debt-ratchet` job。上调基线需要所有者给 PR 加 `debt-baseline-raise` 标签。手动重跑沿用原事件，读不到新加的标签；加标签后需推送新 commit 或关闭再打开 PR。
- 开发依赖新增 `eslint` 10.16.0；`package-lock.json` 只新增 eslint 及其依赖。
- 读取历史版本文件改用 `git cat-file blob`：在不允许文件名含 `:` 的挂载盘（如经 sshfs 访问的 Windows 磁盘）上，`git show REF:路径` 会报 EPERM，使按名字的排除项检查和基线上调检查被静默跳过。

## 验证

- `node tests/debt-check.mjs`：12 个场景全部通过。
- `npm run build` 后 `node scripts/debt-check.mjs --worker worker/index.js`：五项指标与基线持平，「✓ 结构债务未增加」；不带 `--worker`（内存拼接）结果相同。ESLint 10.16.0 与 9.39.5 的覆盖层计数同为 59。
- 在临时副本中新增或替换测试排除项、新增带版本号文件，门禁均失败。
- `build:cloudflare`、`package:selfhost`、`validate`、`verify-release`、`dx:doctor` 通过。
- `dx:test:unit -- --jobs 3 --timeout 180000` 124/124。默认 6 并发在 sshfs 挂载盘上曾出现 `jackets90`（90 秒单项超时）与 `v80_features` 失败，单独运行均通过。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。站点代码不变，构建只有版本号变化，无 D1 迁移。

## 已知限制

- 在所有者为 `main` 开启 Ruleset（必须通过 `verify`、`render-verify`、`debt-ratchet`）之前，`debt-ratchet` 失败不阻止合并，只起提示作用。CODEOWNERS 与 `debt-baseline-raise` 标签同样待所有者设置。
- `AGENTS.md` 中与 `docs/GAME_RULES.md` 重复的规则和过时的部署说明留待另一个 PR 精简。
- 判断类问题（重复实现、断言被削弱等）不由门禁机械判定，见 `docs/ENGINEERING.md` 第 6 节审查清单。
