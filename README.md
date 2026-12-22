# DeepChuni | 深度查分

**CHUNITHM 专用全栈查分台、Rating / OverPower 精算引擎、社区拟合定数系统与 QQ 机器人平台**

- 在线站点：[https://deepchuni.xyz](https://deepchuni.xyz)
- 当前版本：见 [`VERSION.json`](VERSION.json) 与 [`CHANGELOG.md`](CHANGELOG.md)（Cloudflare Workers、Node.js 独立版、香港常驻 Chromium 渲染节点与 SQLite / D1）
- 开源协议：**[MIT License](LICENSE)**（源码采用 MIT；第三方游戏素材与数据归属见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）

---

## 核心功能

| 模块 | 能力概览 |
| :--- | :--- |
| **精确查分与多源同步** | 支持落雪咖啡屋（LXNS）OAuth / 好友码、水鱼（Diving-Fish）OAuth / 用户名、CSV / JSON 导入与手动成绩管理；支持多源合并、国服 / 日服曲库切换与同步增量追踪（`今日出勤战报`） |
| **22 代定数与 Rating / OP 精算** | 覆盖 `ORIGINAL` 至 `X-VERSE-X / MATE` 全 **22 代**（`10000–24527`）曲库与历史定数变迁图；严格按官方分段线性插值计算单曲 Rating 与 OverPower（支持按等级、定数、种类、版本、自定义定数范围统计与「OP 构成 / 全谱面」切换） |
| **三口径拟合定数体系** | 每日无状态自动重算并发布至 R2（混合 / 站内 / 站外三口径，覆盖 MAS / ULT / EXP ≥ 12 / WORLD'S END 及 374 首冻结删曲），支持拟合 B50、干货 / 水分档位分析、拟合定数表与拟合分数列表导出 |
| **11 套官方主题 + 单骨架极简模式** | 完整还原 `X-VERSE-X`、`MATE`、`LUMINOUS`、`SUN`、`NEW`、`PARADISE LOST`、`CRYSTAL`、`AMAZON`、`STAR`、`AIR`、`ORIGIN` 11 套官方视觉主题 + 单骨架浅/暗极简皮肤，配合 CSS/JS 按需拆包与 Cookie SSR 首字节零闪烁 |
| **高分辨率 Canvas 导图工坊** | 浏览器端本地与服务端渲染 B50 / 拟合 B50 / 竖版社交 B50 / OP 进度长图 / 分数列表 / 定数表 / 玩家名片 / 今日出勤战报，适配 iOS 显存封顶与微信/QQ 长按保存 |
| **社区、劲敌与小游戏** | 站内排行榜（多源去重 + 匿名角色上榜）、1v1 劲敌踩头散点对比、默认关闭的 `/u/{handle}` 公开个人展柜、每日全球同题三联（Daily DeepChallenge）、看谱猜歌（DeepChartle）及基于 Cloudflare Durable Objects + WebSocket 的多人联机房间 |
| **QQ 机器人与合作方网关** | 官方 QQ 群机器人「大肥鹅」（支持多 AppID 托管、1 步绑定、`union_openid` 跨群互通、免 `@` 指令与 R2 预渲染长图），并提供 **[NapCat / NoneBot 合作方 HTTP 网关](docs/PARTNER_NAPCAT_API.md)**（`POST /api/partner/v1/event`） |

---

## 1 分钟本地启动（零密钥、无需配置 Cloudflare）

只需要 **Node.js ≥ 22**，无需任何第三方 OAuth / Cloudflare / R2 密钥即可在本地启动完整站点（含本地 SQLite、模拟 R2、模拟管理后台、测试成绩源与 QQ 机器人验签模拟器）：

```bash
# 1. 安装开发依赖
npm install

# 2. 启动热更新本地开发工作台（监听 src/*，~180ms 内存热重编，不污染发布产物）
npm run dx:dev
```

启动后打开浏览器：
- 主站预览：`http://127.0.0.1:5173/`
- 交互调试室：`http://127.0.0.1:5173/__dx`（一键登录 140 条虹底测试成绩源、切换桌面/移动端多视口、三主题同屏对比、本地模拟 QQ 机器人指令）

常用开发与体检命令：

```bash
npm run dx:doctor        # 工作区全维度体检 + 内存试编译（约 0.6s）
npm run dx:test:unit     # 运行核心单元测试
npm run dx:test:recent   # 运行最近 15 组回归测试
npm run build            # 构建 worker/index.js 与 dist/server/index.js
npm run build:cloudflare # 构建 Cloudflare Workers 静态拆分包（deploy/cloudflare/）
npm run package:selfhost # 构建独立 Node.js / Docker 部署包（deploy/standalone/）
```

> 详细开发工具说明见 [docs/DEV_TOOLKIT.md](docs/DEV_TOOLKIT.md)。

---

## 仓库目录结构

```text
.
├── src/                      # 全部前后端源码、CSS 主题、嵌入式曲库/定数/头像数据与静态视觉素材
├── scripts/                  # 组合构建（compose.mjs）、Cloudflare/独立版打包、dx:* 开发工具、数据与 R2 同步脚本
├── tests/                    # 单元、接口、拟合模型、QQ 机器人及浏览器视觉回归测试
├── drizzle/                  # Drizzle ORM SQLite 迁移文件与单调 _journal.json
├── deploy/
│   ├── cloudflare/           # Cloudflare Workers 入口（workflow-entry.mjs）、D1 迁移与脱敏模板 wrangler.jsonc
│   └── standalone/           # 独立 Node.js / Docker / Caddy 自托管入口与 Dockerfile
├── docs/
│   ├── ARCHITECTURE_MAP.md   # 模块架构与构建管线导航图
│   ├── API_REFERENCE.md      # 公开只读接口与认证/合作方 API 总览
│   ├── PARTNER_NAPCAT_API.md # NapCat / NoneBot 合作方机器人完整接入文档
│   ├── DEV_TOOLKIT.md        # dx:* 本地开发、调试室与巡检工具说明
│   ├── art-sources.md        # 视觉素材来源与版权说明
│   ├── validation/           # 各版本构建与验收 JSON 报告
│   └── archive/              # v294 及以前的更新日志（update-logs/）、交接文档（handovers/）与开发进度历史
├── .github/                  # GitHub Actions CI 工作流、PR 与 Issue 模板
├── AGENTS.md                 # 协作入口：文档索引、Git 授权、版本与安全规则
├── CONTRIBUTING.md           # 协作者上手指南、PR 规范与核心铁律
├── VERSION.json              # 当前版本元数据
├── CHANGELOG.md              # 各版本发布说明（唯一一处）
├── DEVELOPMENT_PROGRESS.md   # 当前状态：未决事项与已知问题
├── LICENSE                   # MIT License（纯标准 MIT，自动触发 GitHub 协议识别）
└── THIRD_PARTY_NOTICES.md    # 第三方游戏素材（© SEGA）与社区数据版权声明
```

> **说明**：编译产物（`worker/`、`dist/`、`deploy/cloudflare/app.mjs`、`deploy/standalone/app.mjs`）和生产私有配置（`.env`、`deploy/cloudflare/wrangler.prod.jsonc`）均已被 `.gitignore` 排除，首次拉取仓库后运行 `npm run build` 或 `npm run dx:dev` 即可生成。

---

## 协作开发切入点

欢迎通过 Issue / PR 共同完善 DeepChuni！以下是几条最清晰的协作方向：

1. **前端 UI / 视觉主题 / 导图体验**：
   - 查看 [docs/ARCHITECTURE_MAP.md](docs/ARCHITECTURE_MAP.md) 中的主题 CSS 与 Canvas 渲染器清单，用 `npm run dx:dev` 实时预览。
2. **曲库、定数与社区数据**：
   - 曲库与 22 代历史定数位于 `src/catalog-24000.json`、`src/history-snapshots.json`、`src/deleted-songs-jp.json`、`src/region-availability164.json`；拟合定数模型位于 `src/fitted-model221.js` 与 `src/fitted-refresh221.js`。
3. **QQ 机器人 / NapCat / NoneBot 接入**：
   - 无需重写业务逻辑，直接接入 [docs/PARTNER_NAPCAT_API.md](docs/PARTNER_NAPCAT_API.md) 提供的 `POST /api/partner/v1/event`；官方机器人源码在 `src/qqbot132.js`、`src/qqbot149.js` 与 `src/qqbot-render150.js`。
4. **移动端 App / 第三方客户端**：
   - 查看 [docs/API_REFERENCE.md](docs/API_REFERENCE.md) 获取公开曲库、定数变迁、拟合定数、排行榜、免登录 B50 预览与公开展柜接口规范。

提交 PR 前请先阅读 **[CONTRIBUTING.md](CONTRIBUTING.md)**。

---

## 生产部署

### 方式 A：Cloudflare Workers（推荐）

仓库内 `deploy/cloudflare/wrangler.jsonc` 为脱敏后的结构模板（用于本地测试与 CI）。部署自有实例时：

1. 复制模板为本地私有配置（已被 `.gitignore` 忽略）：
   ```bash
   cp deploy/cloudflare/wrangler.jsonc deploy/cloudflare/wrangler.prod.jsonc
   ```
2. 在 `deploy/cloudflare/wrangler.prod.jsonc` 中填入你自己的 `account_id`、D1 `database_id`、R2 `bucket_name`、自定义域名与 `vars`。
3. 通过 `wrangler secret put` 写入敏感密钥（参考 `.env.example` 中的 `DATA_KEY`、`PASSWORD_PEPPER`、`ADMIN_TOKEN`、OAuth / Bot 密钥等）。
4. 构建并执行无损部署：
   ```bash
   npm run build:cloudflare
   npm run package:selfhost
   node scripts/verify-release.mjs
   npx wrangler deploy --config deploy/cloudflare/wrangler.prod.jsonc --keep-vars
   ```

### 方式 B：独立 Node.js / Docker 自托管

```bash
npm run build
npm run package:selfhost
cp .env.example deploy/standalone/.env
# 编辑 deploy/standalone/.env 填入密钥后启动：
cd deploy/standalone && node server.mjs
# 或使用 Docker Compose：
cd deploy/standalone && docker compose up -d --build
```

---

## 文档导航

- 协作者指南与工程铁律：[CONTRIBUTING.md](CONTRIBUTING.md)
- 代码模块与构建管线：[docs/ARCHITECTURE_MAP.md](docs/ARCHITECTURE_MAP.md)
- HTTP API 接口参考：[docs/API_REFERENCE.md](docs/API_REFERENCE.md)
- NapCat / NoneBot 合作方接入：[docs/PARTNER_NAPCAT_API.md](docs/PARTNER_NAPCAT_API.md)
- 本地开发调试工具箱：[docs/DEV_TOOLKIT.md](docs/DEV_TOOLKIT.md)
- 协作入口（文档索引、Git 授权、版本与安全规则）：[AGENTS.md](AGENTS.md)
- 工程规则、测试策略与审查：[docs/ENGINEERING.md](docs/ENGINEERING.md)
- 历史归档日志：[docs/archive/update-logs/](docs/archive/update-logs/) · [docs/archive/handovers/](docs/archive/handovers/) · [开发进度历史](docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md)

---

## 鸣谢与免责声明

- 本项目为 CHUNITHM 非官方爱好者开源工具，与 **SEGA** 官方无任何隶属或授权关系；所有游戏曲绘、角色立绘、称号、评级徽章与商标版权归 © SEGA 所有。
- 感谢 **LXNS（落雪咖啡屋）**、**Diving-Fish（水鱼查分器）**、**chunirec**、**ChuniSupport**、**sdvx.in**、**chuni-const** 及 CHUNITHM 社区玩家的数据与工具支持。
