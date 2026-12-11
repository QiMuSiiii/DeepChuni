# v288 更新日志 · 门禁与版本脚本的 git 读取错误处理

日期：2026-12-12，基线：v287

## 变更

- **#36 `scripts/debt-check.mjs`**：`gitShow` 原本把所有 git 错误都当作“基准提交中没有这个文件”，于是“按名字检查新增测试排除项”和“基线上调检查”会被静默跳过。现在先用 `git ls-tree` 确认路径是否存在：确实不存在才返回 `null`；路径存在却读不出来（对象损坏、ref 无效、挂载盘错误等）按配置错误报出，退出码 3。
- 同一主题下的另外两处静默跳过：基准提交没有 `tests/suite.json` 时，排除项检查整体被跳过，现在视为基准没有任何排除项，当前所有排除项都按新增处理；基准提交中的基线不是 JSON 对象（非法 JSON，或 `null`、数组、数字等）时，上调检查被跳过，现在按配置错误报出。
- **#39 `scripts/bump-version.mjs`**：读取远端版本号从 `git show origin/main:VERSION.json` 改为 `git cat-file blob`（与 `debt-check` 一致）。原因是 `git show REF:路径` 会先把参数当作文件做 stat，在不允许文件名含 `:` 的挂载盘上报 EPERM。没有 `origin/main` 时照旧警告并只用本地版本号；解析 `origin/main` 时出现“不存在”以外的 git 错误（不在仓库中、目录归属不安全等），或 `VERSION.json` 读不出来时，报错退出（退出码 2），不改任何文件。原来的做法是退回本地版本号，可能与协作者已合入的版本撞号。
- 新增 `tests/bump-version.mjs`（5 个场景：协作者版本更高、本地领先、没有 origin/main、其他 git 错误、远端文件读不出来）。`tests/debt-check.mjs` 增加 3 个场景（基准文件读不出来、基准中的基线不是 JSON 对象、基准没有 `suite.json`）。两个测试都不继承 `GIT_*` 环境变量，以免在 git hook 等环境中波及真实仓库。
- `docs/ENGINEERING.md` 第 5 节“配置错误”一行补上新增的情形。

## 验证

- 新增场景在新脚本上全部通过。首轮新增的 6 个场景放到旧脚本上跑，4 个失败：其中 1 个只是“没有 origin/main”的警告文案不同，另外 3 个正好对应修复前的行为：
  - debt-check：基准文件读不出来时退出码为 0（检查被跳过）。
  - debt-check：基准没有 `suite.json` 时，新增的排除项没有被报出。
  - bump-version：远端版本已是 v12 时，本应停止，却算出了 v11（撞号风险）。
- 版本号由修改后的 `bump-version` 生成：首次读到 `origin/main` 的 v286；协作者随后合入 v287，合并 main 后再次运行，正确读到 v287 并顺延为 v288。在本仓库所在的挂载盘上，`git show HEAD:scripts/debt-check.mjs` 复现了 EPERM。
- 独立审查（deepchuni-reviewer，opus）结论可合并，已采纳其建议：非“不存在”的 `rev-parse` 错误不再退回本地版本号、基准基线非法 JSON 不再静默跳过、“本地领先”场景改为真正领先、测试隔离 `GIT_*` 环境变量、ENGINEERING.md 同步、去掉一个走不到的分支。
- 全套判定器结果见 PR 描述。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。站点代码不变，构建只有版本号变化，无 D1 迁移。

## 已知限制

- 门禁在开启 `main` 的 Ruleset 之前只起提示作用（见 #35）。
