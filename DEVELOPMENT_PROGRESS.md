# 开发进度（当前状态）

本页只写当前状态，原地更新，不按版本追加。当前版本见 `VERSION.json`，各版本的变更、验证、部署与已知限制见 `CHANGELOG.md`。v294 及以前的逐版进度见 [docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md](docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md)。

## 未决事项

- 本机同步器（`tools/deepchuni-sync`）可按需重新打包发布以同步 `v294` 的 `playlog` 抓取（云端代理已于 `v294/v295` 重新编译上线，支持 `playlog`、`playerData` 与 RinNET 只读中转）。
- 单元测试排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实数据。
- 仓库治理项以 GitHub 上标签为 `tech-debt` 的 issue 为准。需要所有者决定的：#38、`main` 的 Ruleset 与 CODEOWNERS。
- `dev` 分支前端 UI 调整（Stage 3 之后的用户验收轮）进行中，只推 `dev` 看测试站，尚未合入 `main`、未升版本号。已完成：侧栏玩家卡头像与名字间距；看板角色卡去掉「隐藏看板角色」「分类进度」和系列名，只在有角色等级时显示 RANK；工具箱去掉重复的极简模式开关；乐曲成绩折叠的 OVER POWER 摘要复用展开态的进度轨与分档配色，展开后「收起」移到标题旁；谱面筛选折叠行垂直居中、折叠时保留已选条件、FULL COMBO / FULL CHAIN 改为整行等分；绑定数据源弹窗直连区按钮间距与复选框对齐；首页称号目标文案；企鹅部件缺失时的占位图（原为半透明绿色）改为透明并回退到内置企鹅图。
- 测试站缺 R2 素材：`dev.deepchuni.xyz` 的 `/theme/<角色>` 只有 LXNS 128px 大头，`/penguin-asset/*` 全部是占位图，所以测试站看板角色显示大头、企鹅为内置图，正式站正常。修复需在 `main` 的 `.github/dev/mirror.mjs` 增加对这两类路径的正式站只读镜像（测试站发布从 `main` 读取该目录）。

## 已知问题

- 全部纯 Node 测试（108 项）已通过 CI 的 `Pure-Node Tests (1/2, 2/2)` 升级为阻塞门禁；完整 6 分片浏览器测试（`Full npm test`）因偶发 Chromium runner 耗时波动暂保持非阻塞（#48）。
- 开放 API 鉴权 `authenticateOpenApi228` 查询 `users.qq_verified`，但没有任何迁移创建这一列，真实 D1 上持有效 `dc_api_` 的请求可能一律 502（`tests/auth-hardening.mjs` 临时补列绕过）。尚未在线上核实。
