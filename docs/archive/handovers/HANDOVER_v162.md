# DeepChuni v162 交接

2026-11-28，已部署生产 Worker `6e78103b-e1f8-4d8d-8bf8-77d2bc9d305e`。回滚基线 v161 `950cc509-731e-4c3e-98b4-b0f155f3c5bf`。三端 SHA-256 `a4d228a39b3c9d3fb0656a56cd377429b9f1020bafa862088928a0894b5878c8`。

## 日服曲库

- 以 SEGA 当前公开名单逐一核对日服 MATE 普通曲 ID 和谱面等级。11 月 26 日的 9 首新曲已在 v161 生产曲库，当前仍为 1,711 首。生产 v161 实际返回 6,957 张普通谱面，加上先行解禁的《星界のプレアデス》ULT 后为 6,958 张。同步 71 张在库 WORLD'S END 元数据至日服独立列表，含新加入的 `8333`、`8334` 和 `8335`，WE 不参加 OP 或 Rating。[SEGA 曲目名单](https://chunithm.sega.jp/storage/json/music.json) · [SEGA 更新公告](https://info-chunithm.sega.jp/13043/)
- 《星界のプレアデス》于 11 月 26 日作为 Mate ep. SHADE 区域 3 课题曲登场。MAS 13.0、ULT 15.6。绿、黄、红谱保留官方等级 1、4、9，精确定数暂标待确认。EXP 谱师「ミストルティン」和 1,250 物量，MAS「エンディング」和 2,500 物量，ULT「譜面ボーイズからの挑戦状」和 2,500 物量。同步补上同批《PEACE BREAKER》《Blur ℃ircuit》《EVERYTHING I CAN LAYER》的 EXP、MAS 谱师及物量。[活动与课题曲](https://info-chunithm.sega.jp/13050/) · [乐曲资料](https://wikiwiki.jp/chunithmwiki/星界のプレアデス) · [谱师和物量](https://sdvx.in/chunithm/_/json/songs11.json)
- EXP／MAS 的两张公开谱面已镜像到现有谱面存储。ULT 仍为先行解禁谱面，当前图源只有难度记录。「谱面查看」可选 ULT，通过已有的「手元」和谱面区域链接查看完整实机。SEGA 公布该谱面在 12 月 10 日开放普通解禁，高清长图可在图源发布后补齐。[官方解禁公告](https://info-chunithm.sega.jp/13218/) · [ULT 实机](https://www.youtube.com/watch?v=M09U3Zt79sQ)
- 乐曲情报保持 2,000 条曲目索引，详情覆盖 2,120 个 ID，包含新的先行谱面信息以及 27 条日服 WE 记录。

## QQ 查谱

公开查谱支持 `查谱 狂命`、`查谱 outrage` 与原有 `查歌 狂命 MAS` 等用法。「查谱」省略难度时打开 MASTER，支持给出 EXP／MAS／ULT／WE。省略区服时优先匹配国服，国服没有准确候选时检查日服，日服默认 MATE。指定的区服、定数版本以及个人查分的数据范围照常生效。

## 构建与发布

`scripts/refresh-mate162.mjs` 以 SEGA 名单、OTOGE DB 快照和公开谱面索引核查并更新 `25000` 资产，来源和校验值见 `docs/constant-archives/sources.json`。高清图可用 `scripts/mirror-sdvxin-charts152.py --song-id 3078 --no-upload` 定向更新本地文件。使用既有 Cloudflare Worker 配置和私有谱面存储，无数据库迁移。构建、运行质量与实际发布记录见 `docs/validation/v162/` 和 `DEPLOYMENT_STATUS.json`。

## 验证结果

- 本地和生产的 390 × 844 Chrome 检查均通过。检查了 3 张新增 WE 的等级与曲绘、本曲 EXP／MAS 本站高清谱、ULT 实机入口以及乐曲情报。
- QQ 签名回调测试覆盖《狂命》《OUTRAGE》《星界のプレアデス》的查谱指令、图片消息和明确指定国服时的范围。Chrome 使用这三首的实际谱面文件生成了三张完整 JPEG，均低于 QQ 4.5 MB 出图限制。通过模拟回调和本地渲染验证 QQ，生产群聊发信未纳入测试。
- 三端构建 SHA-256 一致。HTML 比对仅有 JS 版本号差异，CSS SHA-256 与线上 v161 一致。
- 回归 136/141 组通过。`upgrade35` 的删曲导入断言与 v153 记录一致。`v81_features`、`v82_features`、`footer135-browser` 和 `v140-chara-stories-ui-browser` 分别检查旧 B50 文案、B50 渐变、窄屏页脚及旧工具箱高度，使用生产 v161 页面和脚本在本地均可复现。详见 [回归报告](docs/validation/v162/test-results.json)。
