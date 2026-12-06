# DeepChuni (`CHUNI_RECORD`) 项目交接与架构说明 · v126

- **当前正式版**：`v126`（2026-11-22）
- **生产地址**：
  - 正式站：`https://deepchuni.xyz`（管理后台：`https://deepchuni.xyz/admin`）
  - Cloudflare Workers 默认域名：`https://deepchuni.qimusi.workers.dev`（旧 `deepchuni.example.workers.dev` 已停用）
- **Cloudflare 部署信息**：
  - Worker：`deepchuni` · 当前 Version ID：`7793e776-eacb-499b-9c73-21527901bd57`
  - 回滚基线（`v125`）：`81b73d31-94ea-4c5b-ba7d-ee086b13aa11`
  - D1 数据库：`deepchuni-v71`（`v126` 无数据库迁移）
  - R2 存储桶：`deepchuni-social-images`
- **三端统一运行产物 SHA-256**：`5fc8477112d865b5be48946f655ed43ec5edd60f99f84360891c608afd9ccc7d`
- **构建指纹**：`appRevision: 5dc9e120637c2d3e` · `cssRevision: 3ea24533edf502d7` · `interfaceRevision: fc7b3c28b734c770`
- **回归测试状态**：`112/112` 组全量回归通过（`node scripts/test.mjs`）

---

## 一、三端统一构建与发布链路

源码位于 `src/`，通过 `scripts/compose.mjs` 组装出三份字节完全一致（SHA-256 严格相同）的服务端运行产物：
1. `worker/index.js`（开发与测试入口）
2. `dist/server/index.js`（通用 ESM 产物）
3. `deploy/standalone/app.mjs`（独立 Node / Docker 自托管入口）

Cloudflare 生产部署包由 `scripts/build-cloudflare.mjs` 生成于 `deploy/cloudflare/`，自动将大体积图片/贴图素材切分至 `deploy/cloudflare/public/_bundled/<sha256>` 与 `deploy/cloudflare/public/_jackets/` 由静态资源 CDN 托管，避免 Worker 脚本超限。

常用命令（在仓库根目录执行）：
```bash
# 1. 全量三端构建与一致性校验
node scripts/compose.mjs
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs

# 2. 全量 112 组自动化测试（含 Playwright 浏览器回归）
node scripts/test.mjs

# 3. 发布至 Cloudflare 生产环境（需本机已登录 wrangler）
cd deploy/cloudflare && npx wrangler deploy
```

---

## 二、核心模块与源码索引

### 1. 领域算法与数据结构
- `src/app.js` / `src/domain.js`：单曲 Rating 分段线性计算（支持现代 `1,009,000` SSS+ `+2.15` 封顶及 `PARADISE LOST 15500` SSS `1,007,500` `+2.00` 封顶 / `15.00` 虹档）、0.01 向下截断、`OLD 30 + NEW 20` 官方 B50 / 历史 B30 计算、玩家 OP 与理论 OP 上限、称号达成进度。
- `src/merge-domain.js` / `src/insights-domain.js` / `src/refactor-domain.js`：多数据源合并、推 Rating / 补 OP 建议、B50 模拟沙盒、段位认定（Course）与同分强弱雷达算法。
- `src/community-domain.js` / `src/leaderboard-domain.js` / `src/score-domain.js`：站内匿名样本聚合、排行榜、手动修订与成绩模型。
- `src/theme-assets.json`：全站主题背景、Logo、段位徽章、角色与 77 枚 SEGA 官方 Profile Maker 贴图映射清单。

### 2. 前端页面与核心交互
- `src/design-system114.css`：统一设计系统与三大官方主题（`X-VERSE-X`、`MATE`、`PARADISE LOST` 烟熏黑曜石暗色玻璃）、`动效 OFF` 静态模式、主页名片排版、收藏品进度与第 17 节 `v126` 统计数据重构样式。
- `src/interface87.js` / `src/interface88.js` / `src/interface102.js`：乐曲成绩工具栏、筛选抽屉、「分数列表」与「导出定数表」入口按钮。
- `src/profile-card-art.js` / `src/profile-card-maker.js` / `src/profile-card-maker.css`：制作名片工作室（77 枚 SEGA 官方贴图、4 列缩略图选择器、边缘泛洪自动去白底与透明半身裁切、1280×720 PNG 导出）。
- `src/level-export99.js` / `src/share-export.js`：B50 成绩分表、美化版「导出分数列表」（8 列卡片）与「导出定数表」（按曲库/11 版本/等级的左栏定数柱 + 9 列曲绘矩阵 PNG）。
- `src/community.js` / `src/features.js` / `src/features105.js`：统计数据页面（`外部数据` ChuniSupport 512 谱 + chunirec 科学混合统计并优先显示 ChuniSupport 平均分、`站内统计` 累计评级与撤回管理、`同分强弱雷达`「外部数据同分段对比」合并 ChuniSupport + chunirec 并按真实官方 B50 `Old 30 + New 20` 匹配分段）、待打清单 To-Do、B50 沙盒、段位认定。
- `src/calculator.js` / `src/versions.js` / `src/categories.js` / `src/leaderboard.js` / `src/maps107.js` / `src/social100.js`：推分/企鹅突破计算器、收藏品进度（版本称号/段位进度/地图奖励）、分类 OP、排行榜、许愿箱与通知系统。

### 3. 服务端、同步与管理后台
- `src/server.js` / `src/auth93.js` / `src/lxns79.js` / `src/fish77.js` / `src/avatar-server.js` / `src/social100-server.js` / `src/chunisupport107-server.js`：账号认证、落雪（LXNS）与水鱼（Diving-Fish）OAuth/API 同步、角色代理、R2 图片接口、ChuniSupport & chunirec 分段统计 API。
- `deploy/cloudflare/entry.mjs` / `deploy/cloudflare/admin-console.mjs` / `deploy/cloudflare/admin-assets.mjs` / `deploy/cloudflare/wrangler.jsonc`：Cloudflare Worker 路由入口、`/admin` 独立管理控制台与 D1/R2 绑定配置。
- `deploy/standalone/server.mjs` / `deploy/standalone/db.mjs` / `deploy/standalone/Dockerfile` / `deploy/standalone/compose.yaml`：Node.js / SQLite 本地独立部署与 Docker 编排。
- `drizzle/` 与 `deploy/cloudflare/migrations/`：D1 / SQLite 表结构与迁移 SQL。

---

## 三、近期关键版本演进（v120 → v126）

- **`v120`**：修复 `PARADISE LOST` 暗色对比度与水印重叠；接入 `PARADISE LOST` 单曲 Rating 分段公式与 `15.00` 虹档；重构高冲击紧凑 B50 导出；新增角色等级企鹅突破计算与 SEGA 官方分层段位图标。
- **`v121`–`v122`**：修复版本称号选中透明遮挡；主页名片去横线、Rating 与段位纵向居中、隐藏/显示等级零高度抖动；定数版本与段位降序排列。
- **`v123`–`v125`**：上线并系统重构「制作名片」50 图层工作室；主页名片视觉重排与官方段位图标居中放大（`0.00px` 偏移）；在【收藏品进度】新增「地图奖励」子栏；Workers 子域名迁移至 `qimusi.workers.dev`。
- **`v126`**（当前线上）：制作名片全部换用 SEGA 官方 77 枚贴图（无文字音符）与全角色透明去白底；乐曲成绩新增按版本/等级导出高清定数表 PNG 并美化分数列表；系统重构「统计数据」三主题通透玻璃界面，ChuniSupport 扩充至 512 谱且混合统计高亮显示平均分，同分强弱雷达升级为合并 ChuniSupport + chunirec 且按真实 B50（`Old 30 + New 20`）对比的「外部数据同分段对比」。

---

## 四、部署与安全红线

1. 任何发布包均**严禁**包含 `.env`、`.work/cloudflare-private/*`、真实 OAuth Secret、`ADMIN_TOKEN`、`DATA_KEY` 或 `.db`/`.sqlite*` 本地运行库。
2. 修改 `src/` 代码后必须完整执行三端构建与 `node scripts/verify-release.mjs`，确保 `worker/index.js`、`dist/server/index.js` 与 `deploy/standalone/app.mjs` SHA-256 完全一致。
3. D1 生产库为现有线上用户资产，无必要禁止 destructive 变更；生产静态曲绘与贴图经 `deploy/cloudflare/public/` 自动增量上传。
