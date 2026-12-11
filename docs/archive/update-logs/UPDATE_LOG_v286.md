# v286 更新日志 · 构建产物指纹判定器

日期：2026-12-12，基线：v285

## 变更

- 新增 `scripts/build-fingerprint.mjs` 与 `npm run dx:fingerprint`（#40 第 1 项）。默认用 `merge-base(HEAD, origin/main)` 对比当前工作区（含未提交改动），也可 `--base <ref> --head <ref>` 对比两个提交，`--print [--head <ref>]` 只输出一侧的指纹，`--json` 输出机器可读报告。参数缺值时报错退出。退出码 0 一致、1 有差异、2 出错。
- 基准提交只用 `git archive` 解包 `VERSION.json`、`scripts/compose.mjs`、`src/`、`services/render-node/` 到临时 `.work/fingerprint-*`，用完删除；不动 Git worktree 注册和构建产物。
- 比较粒度：worker 中的 `HTML`、`APP`、`CSS`、每个数据常量、`ASSETS` / `THEME_ASSETS`（逐键，懒加载 chunk 与主题 CSS 解码后按行比较）、服务端代码；渲染包各文件；`buildInfo` 各字段。`VERSION.json` 的 `version` / `date` / `baseline` 不参与比较。
- 每个有差异的文本段给出判定：仅行顺序变化、仅缩进或行尾空白变化（行内空白变化按内容变化处理）、仅派生变化（`HTML` 中的 `?v=`、`APP` 开头的 `CLIENT_ASSET_REVS141`）、内容变化；并给出变动行区间、移出和新增的行数，以及这些行分别来自哪个 `src/` 文件（按去空白后的整行匹配）。
- `scripts/dx-runtime.mjs` 的 `composeInMemory()` 返回值新增 `renderFiles`（原本已在内存中捕获，只是没有返回）。
- 新增 `tests/build-fingerprint.mjs`（`npm test` 自动运行）：合成构建覆盖各判定，另做一次真实组装，确认段落识别正确、版本号变化不算差异。
- `docs/ENGINEERING.md` 第 4 节把指纹对比列入验证表，从“尚未具备”中移除；`docs/DEV_TOOLKIT.md` 增加用法。

## 验证

- `node tests/build-fingerprint.mjs` 通过。
- 当前工作区对比 `origin/main`：一致（退出码 0）。
- `--base HEAD~1 --head HEAD`（v284 → v285，只改工具与文档）：一致，版本号变化被正确排除。
- `--base 534c8ba~1 --head 534c8ba`（v284，改了 `src/features105.js` 一行）：报告 `APP` 内容变化 1 行，移出与新增均归因到 `src/features105.js`，与该提交的实际改动一致；`HTML` 仅派生变化；`buildInfo` 只有 `appRevision` / `interfaceRevision` 变化。
- 临时把 `src/wishes-server.js` 中一个函数下移、改 `src/todo264.css` 一处字重：报告 `SERVER_CODE` 仅行顺序变化、`CSS` 内容变化 1 行（来源 `src/todo264.css`）、`HTML` 仅派生变化，`buildInfo` 的 `cssRevision` / `interfaceRevision` 变化；退出码 1。实验改动已还原。
- 独立审查（deepchuni-reviewer）结论可合并；据其建议修正：`--print --head` 崩溃、行内空白变化被判为“仅空白变化”、`CLIENT_ASSET_REVS141` 派生判定未限定在 `APP` 段、参数缺值被静默忽略，并补了对应测试。
- 全套判定器结果见 PR 描述。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。站点代码不变，构建只有版本号变化，无 D1 迁移。

## 已知限制

- 行级比较只去掉公共前后缀，再按行集合比较中间区；不是最小编辑距离，大段改动时报告的区间会偏宽。
- “仅行顺序变化”不等于安全：拼接构建中后加载的同名函数会覆盖前面的，顺序变化可能改变覆盖结果，仍需人工确认（审查清单第 3 条）。
- 源文件归因按整行文本匹配，长度不足 12 个字符的行或构建生成的行标为“无对应源码行”。
- 在慢速挂载盘上解包基准提交约需 1 分钟，组装本身约 10 秒。
- #40 第 2 项（视觉与计算样式回归）、第 3 项（API 金样本）不在本次范围。
