# DeepChuni 测试站规范与合作开发手册

`dev.deepchuni.xyz` 是面向协作者与人工验收的**公网匿名可访问**测试环境，目标是提供尽可能贴近正式站（`deepchuni.xyz`）的真实数据与全功能交互体验，同时通过独立资源绑定与架构级隔离确保测试站的任何改动绝不反向影响正式站或上游平台。

| 目标 | 怎么发布 | 怎么确认 |
| --- | --- | --- |
| [测试站](https://dev.deepchuni.xyz) | 推送到 `dev`，每次自动构建 | [Deploy Dev](https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-dev.yml) 的 `publish` 通过 |
| [正式站](https://deepchuni.xyz) | 业务代码合入 `main`，自动发布 | [Auto Deploy Production](https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-prod.yml) 通过 |

**正式站没有额外的人工审批。** 直接推送业务代码到 `main` 也会触发正式发布，请按仓库约定走 PR。测试站部署成功不会自动把任何内容合入 `main`。

---

## 一、测试站定位与防收录规范

- **公网匿名访问**：不加 Cloudflare Access 门禁，方便跨设备（手机竖屏/横屏、平板、桌面）直接打开验收。
- **明确且非侵入的测试标识**：
  - 页面 `<title>` 自动带 `【测试站】` 前缀；
  - 顶栏品牌旁显示紧凑 `DEV` 徽章（桌面/移动端/Clean 皮肤全视口可见，悬停提示当前提交号与数据隔离说明）；
  - 响应头始终带 `X-DeepChuni-Dev: <40位完整SHA>`。
- **严格防搜索引擎收录**：全站响应头带 `X-Robots-Tag: noindex, nofollow`，HTML 注入 `<meta name="robots" content="noindex, nofollow">`，并提供 `/robots.txt`（`Disallow: /`）；非 `https://dev.deepchuni.xyz` 的 Host 一律返回 `421`。

---

## 二、隔离矩阵：什么必须隔离 vs 什么不隔离

所有安全边界优先由**独立资源绑定、独立密钥集合和边缘包装器（`.github/dev/runtime.mjs`）**强制保证，而非仅靠业务条件判断。

### 1. 绝对必须隔离（红线）

| 维度 | 强制实现方式 |
| --- | --- |
| **Worker / D1 / R2 / DO** | 独立 `deepchuni-dev`、`deepchuni-dev-db`、`deepchuni-dev-images`、`MP_ROOMS_DO`；绝不绑定生产 D1/R2 |
| **加密与会话密钥** | 独立 `DEV_DATA_KEY`；绝不复用生产 `DATA_KEY`、`SESSION_SECRET`、`ADMIN_TOKEN`、`PASSWORD_PEPPER` |
| **生产用户隐私与凭据** | 严禁复制到测试库：`users.password_hash/salt`、`users.qq`、`sessions`、`sources.credentials`、`identities`、私密心愿（`is_public=0`）、已设为「不参与排名」或匿名的真实身份、生产管理员权限 |
| **QQ Bot / Partner API** | `/qq-bot`、`/api/qq-bot/*`、`/api/partner/*`、`/api/admin/console/qqbot*` 边缘层直接 `403`，且不注入任何 `QQ_BOT_*` / `PARTNER_BOTS` 密钥 |
| **香港渲染器部署** | `/api/internal/*` 边缘层 `403`，不注入 `RENDER_*` 密钥，不触发香港容器滚动发布 |
| **定时任务与 Workflow** | `devConfig` 禁止声明 `triggers.crons`、`workflows`（`CHUNISUPPORT_REFRESH`）与私服密钥（`RINNET_*` / `SHIRONET_*`） |
| **反向写回落雪（`syncWriteLxns`）** | 双重硬禁用：边缘包装器强制改写 `POST /api/direct-sync/push` 请求体 `syncWriteLxns=false`，且后端 `DEV_SITE=1` / `DISABLE_LXNS_WRITEBACK=1` 下拒绝持久化或执行落雪写回 |
| **正式站镜像只读保护** | 镜像自正式站的公开帖子统一映射至虚拟 ID（`id > 1,000,000,000`），对其点赞/评论/删除返回 `403`，防止任何跨站写操作 |

### 2. 已开放的拟真功能与数据来源

| 模块 | 实现路径 | 隐私与成本控制 |
| --- | --- | --- |
| **排行榜（OP / Rating / 单曲 / 角色）** | 默认展示正式站匿名请求得到的公示榜；「我的排名」只按测试站计算，可切换本地榜。保留各自排序、并列和总人数，不跨库猜身份或未公开名次 | 仅读取正式站公开匿名/公示输出，严格遵守正式站用户隐私设置；不转发任何 Cookie/Auth |
| **站内群体统计 / ChuniSupport / 拟合定数 / 谱面图** | `mirror.mjs` 只读复用正式站公开预计算响应（`/api/community` 精确分段 15m TTL、`/api/community/chunisupport` 与 `/api/fitted-constants` 30m TTL、`/api/chart-sheet/*` 24h TTL 回落） | 零 PII；复用正式站 R2 预计算分桶与高清谱面，免去在测试站重复建桶或全量复制 R2 |
| **看板角色全身图 / 企鹅素材** | 测试站私有 R2 缺图时本地返回 HTTP 200 回落图：`/theme/<id>`（含 `?head=1` / `?mid=1`）仅当本地返回不可变缓存的非 webp 图（r2V244 角色的 LXNS/SEGA 源回落）、`/penguin-asset/{tex,base,icon}/<id>`（保留 `?v=`）仅当带 `X-Penguin-Placeholder: 1` 时，只读镜像正式站同路径，24h TTL；`?download=1` 不镜像 | 只读公开游戏素材，不转发 Cookie；不复制正式站 R2，与曲绘共用回源预算 |
| **公开许愿箱与公告** | `mirror.mjs` 混合叠加：各页先列本地互动帖，再列同页正式站公开只读帖；一侧到末页后不再重复 | 仅读取公开帖子；测试交互完全留在 `deepchuni-dev-db` |
| **公开个人展柜（`/u/:handle`）与劲敌 1v1** | 本地优先，本地 404 时只读镜像正式站主动开启的公开展柜（附完整 CSP/XFO/nosniff 安全响应头）；同时内置合成种子 `@dev-rival-ace` 与 `@dev-edge-ui` 覆盖长文本/高分/劲敌 1v1 边界 | 仅展示本人主动开启公开开关的展柜；本地劲敌与修改完全隔离 |
| **正式站账号一键授权登录测试站** | PKCE S256 单向快照交接（`POST /api/dev-handoff/start` 按 IP 限流 → `https://deepchuni.xyz/dev-authorize` 明确同意 → 60 秒一次性 Code → `POST /api/dev-handoff/exchange`），快照以 `snap-*` 独立键落库并采用原子 `json_each` 增量同步 | 结构化白名单脱敏：绝不传递密码、Cookie、QQ、管理员权限、原始好友码、私服卡号或任何上游 Token；绝不覆盖测试站已有的个人实时数据源；新账号默认不上榜（正式站匿名则保持匿名），隐藏等级，展柜与劲敌默认关闭，后续以测试站独立设置为准 |
| **个人实时成绩导入与同步** | 放开：`POST /api/public/preview-b50`（水鱼公开用户名）、`POST /api/sources` & `/api/sync`（仅白名单 `mode ∈ {'fish', 'personal'}` 个人令牌）、直连本地 HTML/书签推分（禁落雪写回）、CSV/JSON 文件导入、手工改分 | 继续 `403` 拦截私服卡号（`rinnet`/`shironet`/`munet`）、落雪开发者密钥、云端代理链接（`cloud-ticket`/`clash.yaml`）与未配置的 OAuth |
| **测试站独立后台（`/admin`）** | 支持在 GitHub `development` Environment 配置独立的 `DEV_ADMIN_TOKEN` 与测试管理员账号变量（与生产完全隔离） | 测试站 `/admin` 仅操作 `deepchuni-dev-db`；涉及生产监控的 `qqbot`/`cloudflare`/`resync-rinnet` 仍被边缘层 `403` |

---

## 三、Cloudflare 资源消耗与运行时安全策略

- **零生产 D1 导出 / 零定时全量重建**：不跑 Cron、不跑 Workflow、不把正式站全量 D1 或 R2 反复复制到测试环境，测试库只保存协作者自己的测试数据和 3 条极小体量的幂等合成边界种子（`.github/dev/seed.mjs`）。
- **按需读取**：只对允许公开缓存的统计、拟合、`/api/catalog/query` 和游戏素材采用 Cache API；聚合和曲库接口可加 `localOnly=1` 验证测试站后端。曲库缓存 5 分钟，曲绘与谱面图本地优先；服务端计算仍基于测试站曲库。可撤回的榜单、社区、展柜、头像不在镜像层缓存，未命中 404 负缓存 30 秒。每个 isolate 每分钟最多 120 次回源、每 IP 最多 60 次，属于尽力限制，不是账号全局上限。超时、限流或不可用时回落本地；不跨请求共享 I/O。
- **授权与容量**：请先退出不相关的本地账号，不按用户名合并。开始授权每 IP 每 15 分钟 20 次，状态 10 分钟，取消会消费状态；正式站确认页只在 `deepchuni.xyz` 输入正式站密码。仅登录不复制成绩，也不删除先前快照。勾选导入复制页面列出的最多 4 个非手工档案，含最近 50 条、每源最多 8,000 称号、最多 200 条待打与展柜草稿。用户自填的名称、签名、备注也可能包含个人信息；协作者维护测试站，切勿导入机密或复用密码。首次升级将替换旧格式快照及其本地修订，未再次授权的旧数据不会自动清理。单源预算 170 万字节，交换总计 320 万字节，超限整批拒绝，可取消勾选后仅登录。
- **事务与排错**：一次 `DB.batch()` 写入身份、所有源、索引、称号、待打、展柜与会话；失败不落部分数据，重新授权再试。指纹一致跳过源与索引更新，榜单按原刷新周期生效。只记录固定错误码；`STATE_*` 检查过期或取消，`ACCOUNT_CHANGED` 退出再登录，`EXCHANGE_HTTP_413` 检查容量，`EXCHANGE_TIMEOUT` / `EXCHANGE_RUNTIME` / `EXCHANGE_REDIRECT` 检查回源，`IMPORT_FAILED` 核对 dev D1 迁移。勿上传回调 URL、Cookie、请求体或密钥。
- **不引入付费附加服务**：零新增 KV、Queue、Analytics Engine 或付费代理；CI 内置真实 `workerd`（`compatibility_date: 2026-11-10`）运行时门禁（`Dev Worker Runtime`）。

---

## 四、GitHub `development` Environment 可选配置清单（需仓库所有者按需设置）

基础部署（含正式站只读镜像、正式站账号 PKCE 授权登录、个人 Token / 直连 HTML / CSV 导入、合成种子）仅需已有 3 个 Secret（`CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`、`DEV_DATA_KEY`），**无需新增配置即可工作**。

若需在测试站额外测试 `/admin` 管理后台或一键第三方 OAuth 按钮，所有者可在仓库 **Settings → Environments → `development`** 按需补充以下**独立于生产的**测试专用项：

| 类型 | 名称 | 用途（严禁填正式站密钥） |
| --- | --- | --- |
| Secret（可选） | `DEV_ADMIN_TOKEN` | 测试站 `/admin` 登录令牌（至少 24 位随机字符串），仅作用于 `deepchuni-dev-db` |
| Variable（可选） | `DEV_ADMIN_USER_ID` / `DEV_ADMIN_USERNAME` / `DEV_EXTRA_ADMIN_USERS` | 绑定测试站自己的管理员账号（需先在 `dev.deepchuni.xyz` 注册或授权登录生成本地账号后取其 dev `user.id`） |
| Secret（可选） | `DEV_LXNS_CLIENT_ID` / `DEV_LXNS_CLIENT_SECRET` | 仅回调 `https://dev.deepchuni.xyz/oauth/lxns/callback` 的独立落雪测试 OAuth 应用（仅申请只读 scope） |
| Secret（可选） | `DEV_FISH_CLIENT_ID` / `DEV_FISH_CLIENT_SECRET` | 仅回调 `https://dev.deepchuni.xyz/oauth/fish/callback` 的独立水鱼测试 OAuth 应用 |

> 注意：`deploy-dev.yml` 的 `publish` 阶段始终从 `main` 检出 `.github/dev/` 配置和脚本，因此上述规则随 `main` 合入立即对后续所有 `dev` 部署生效；`dev` 分支的 `build` 阶段依然零密钥运行。

---

## 五、协作开发与发布流程

### 第一次检出共享测试分支

```sh
git fetch origin main dev
git switch --track origin/dev
```

已有本地 `dev` 时改用 `git switch dev && git pull --ff-only origin dev`。

### 推送试用，单独上线

1. 从最新正式版开功能分支：

```sh
git fetch origin main dev
git switch -c feat/song-search origin/main
npm ci
```

2. 在功能分支完成开发与本地核查（需要进入正式站的改动按 [工程规则](ENGINEERING.md) 与 `AGENTS.md` 升版本并更新 `CHANGELOG.md`）：

```sh
git add -- <本次修改的文件路径>
git diff --cached --check
node scripts/debt-check.mjs
git commit -m "feat: 改进乐曲检索"
git fetch origin main dev
git push -u origin feat/song-search
```

3. 合并到共享 `dev` 推送测试：

```sh
git switch dev
git pull --ff-only origin dev
git merge feat/song-search
git push origin dev
```

4. 等待 **Deploy Dev** 变绿后，打开 [dev.deepchuni.xyz](https://dev.deepchuni.xyz) 验收：
   - 点右上角「登录 / 注册」→「使用正式站 DeepChuni 账号登录 ↗」，即可导入自己的真实成绩只读快照；
   - 查看排行榜、群体统计、拟合定数、许愿墙与公开公告（来自正式站公开镜像 + 本地叠加）；
   - 访问 `/u/dev-rival-ace`、`/u/dev-edge-ui` 或在劲敌 1v1 中添加 `@dev-rival-ace` 验证展柜、劲敌与边界 UI。
5. 正式上线前切回功能分支，用 `git merge origin/main` 同步最新正式版，再开 PR（**base: `main` ← compare: 功能分支**），CI 通过后合并。

---

## 六、如何判断上线与排错

- [测试站健康检查](https://dev.deepchuni.xyz/healthz) 返回 `ok`，[构建信息](https://dev.deepchuni.xyz/api/build) 显示版本；响应头 `X-DeepChuni-Dev` 为完整提交号，镜像接口带 `X-DeepChuni-Mirror` 头（如 `prod-public`、`prod-community`、`hybrid-social`）。
- 若要单独排查测试站本地 D1 数据而不叠加正式站镜像，可在请求 URL 后加 `?localOnly=1`（支持 `/api/leaderboard`、`/api/community`、`/api/feedbacks`、`/api/announcements`）。
- 撤回测试改动时在 `dev` 上执行 `git revert <提交号>` 并推送；已执行的 D1 迁移不会自动回滚，需要另写兼容迁移。
- 正式发布完成后核查 [deepchuni.xyz/healthz](https://deepchuni.xyz/healthz) 与 [deepchuni.xyz/api/build](https://deepchuni.xyz/api/build)。
