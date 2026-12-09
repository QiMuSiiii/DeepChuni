# DeepChuni 香港独立 Chromium 渲染器 · 仓库持有者一次性配置指南

本文档仅包含 **DeepChuni GitHub 仓库与生产 Cloudflare 账号持有者** 需要执行的一次性配置与上线验收步骤。  
**无需修改代码、无需重新研究架构、无需登录香港服务器。** 香港服务器侧目录、容器隔离、自动更新器、systemd 定时任务、加密密钥与 `cloudflared` 均已由服务器所有者预装完成。

> **安全提醒**：本文档不含任何明文密钥。所有密钥与令牌仅通过双方私密加密渠道一次性交接，切勿粘贴到公开 Issue/PR、群聊或提交进 Git。

---

## 0. 凭据一次性交接约定（共 4 项，不涉及服务器 SSH）

| 方向 | 凭据名称 | 用途 |
| --- | --- | --- |
| **香港服务器所有者 → 你** | `RENDER_SHARED_SECRET` | Worker ↔ 香港渲染器 HMAC-SHA256 鉴权与 Scheme A 曲库同步（**香港端零 R2 密钥**） |
| **香港服务器所有者 → 你** | `RENDER_MANIFEST_SIGNING_KEY` | GitHub Actions 签发正式镜像发布清单（`desired.json` / `stable.json`） |
| **你 → 香港服务器所有者** | `CF_TUNNEL_TOKEN` | 香港服务器 `cloudflared` 单向出站连接至 Cloudflare（零新增公网入站端口） |
| **你 → 香港服务器所有者** | `GHCR_READ_TOKEN`（+ 对应 GitHub 用户名） | 仅具 `read:packages` 权限的只读 PAT，供香港服务器拉取私有 GHCR 镜像 |

---

## 阶段 A：准备配置与首次自动部署（全程零影响现役 QQ Bot）

> 本阶段 **不设置** `RENDER_TRAFFIC_ENABLED=1`。现役 QQ Bot 仍走原有通道，绝不会提前切流导致中断；但可以通过管理员诊断接口实测香港渲染器。

### 步骤 A1：合并 PR #3（上线 `v252` 基础设施与性能优化）

1. 打开 **PR #3**：https://github.com/QiMuSiiii/DeepChuni/pull/3
2. 确认 2 项 GitHub Actions CI 均为绿色通过后点击 **Merge pull request**（合并至 `main`）。
3. 打开 Actions 查看 `Auto Deploy Production` 自动部署 `v252` 完成：  
   https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-prod.yml
4. 核验接口已升级至 `v252`：访问 `https://deepchuni.xyz/api/build`，确认返回 `"version": "v252"` 且包含 `"renderProtocolVersion": 1` 与 `"renderRevision"`。

> **说明**：首次合并 PR #3 时，工作流会自动跳过香港镜像构建并先部署 Worker，避免首次发布循环依赖。

---

### 步骤 A2：创建 Cloudflare Tunnel 与 Zero Trust Access（生产 Cloudflare 账号）

1. **创建专属 Tunnel**：
   - 进入 Cloudflare Zero Trust 控制台：https://one.dash.cloudflare.com/
   - 路径：**Networks → Tunnels → Create a tunnel → Cloudflared**
   - 名称填：`deepchuni-hk-renderer`
   - 在安装页复制生成的 **Tunnel Token**（即 `CF_TUNNEL_TOKEN`，稍后交给香港服务器所有者）
   - 在 **Public Hostname** 标签添加路由：
     - **Subdomain**：`render-hk-internal`（Domain 选 `deepchuni.xyz`，完整域名即 `https://render-hk-internal.deepchuni.xyz`）
     - **Service Type**：`HTTP`
     - **URL**：`127.0.0.1:18080`
2. **创建 Access Service Token（边缘层访问控制）**：
   - 路径：**Access → Service Auth → Service Tokens → Create Service Token**
   - 名称填：`deepchuni-worker-renderer`
   - 复制保存 **`CF-Access-Client-Id`** 与 **`CF-Access-Client-Secret`**（页面关闭后不可再查看）
3. **为内部域名绑定 Access 应用策略**：
   - 路径：**Access → Applications → Add an application → Self-hosted**
   - Application domain：`render-hk-internal.deepchuni.xyz`
   - 添加 Policy：
     - **Action**：`Service Auth`（注意选 `Service Auth`，不要选 `Allow`）
     - **Include**：`Service Token` → 选中刚创建的 `deepchuni-worker-renderer`

---

### 步骤 A3：准备私有 GHCR 只读拉取令牌

1. 首次运行部署工作流时，GitHub Actions 会使用 `GITHUB_TOKEN` 自动推送镜像至 `ghcr.io/qimusiiii/deepchuni-renderer`。
2. 为香港服务器创建一个**最小权限只读 PAT**：
   - 打开：https://github.com/settings/tokens/new （Classic PAT）
   - 仅勾选 **`read:packages`**（不勾选 `repo`、`write:packages` 或其他任何权限）
   - 生成并记录该令牌（即 `GHCR_READ_TOKEN`，连同你的 GitHub 用户名一并交给香港服务器所有者）
3. （若希望确保镜像包严格私有）首次镜像推送后，在 https://github.com/QiMuSiiii?tab=packages 找到 `deepchuni-renderer` → **Package settings**，确认：
   - 可见性为 **Private**；
   - **Manage Actions access** 中已关联 `QiMuSiiii/DeepChuni` 仓库为 **Write** 权限。

---

### 步骤 A4：与香港服务器所有者完成一次性凭据交接并等待对方激活

1. 从香港服务器所有者处接收：`RENDER_SHARED_SECRET`、`RENDER_MANIFEST_SIGNING_KEY`。
2. 向香港服务器所有者发送：`CF_TUNNEL_TOKEN`、`GHCR_READ_TOKEN`（及对应 GitHub 用户名）。
3. 等待香港服务器所有者回复「`cloudflared` 与 `deepchuni-renderer-updater.timer` 已激活」（在 Zero Trust Tunnels 页面会看到 `deepchuni-hk-renderer` 状态变为 **HEALTHY**）。

---

### 步骤 A5：配置 Cloudflare Worker 生产 Secrets（暂不开切流开关）

- 打开 Cloudflare Dashboard：https://dash.cloudflare.com/
- 路径：**Workers & Pages → `deepchuni` → Settings → Variables and Secrets → Add**（全部选 **Secret**）
- 依次新增以下 **5 个 Secrets**（**注意：此时先不要添加 `RENDER_TRAFFIC_ENABLED`**）：

| Secret 名称 | 值来源 |
| --- | --- |
| `RENDER_SERVICE_URL` | `https://render-hk-internal.deepchuni.xyz`（步骤 A2 创建的 Tunnel 域名，末尾不带 `/`） |
| `RENDER_SHARED_SECRET` | 香港服务器所有者交接提供 |
| `RENDER_MANIFEST_SIGNING_KEY` | 香港服务器所有者交接提供 |
| `RENDER_CF_ACCESS_CLIENT_ID` | 步骤 A2 创建的 `CF-Access-Client-Id` |
| `RENDER_CF_ACCESS_CLIENT_SECRET` | 步骤 A2 创建的 `CF-Access-Client-Secret` |

> 若 Worker 尚未配置 `QQ_BOT_DIAG_TOKEN`，可顺手确认已存在（供部署后自动冒烟验证真图）。

---

### 步骤 A6：配置 GitHub Actions Secrets

- 打开仓库 Secrets 页面：https://github.com/QiMuSiiii/DeepChuni/settings/secrets/actions
- 点击 **New repository secret**，新增以下 **6 个 Secrets**（与上一步完全一致，**无需配置任何 R2 密钥**）：

| GitHub Secret 名称 | 值来源 |
| --- | --- |
| `RENDER_SERVICE_URL` | `https://render-hk-internal.deepchuni.xyz` |
| `RENDER_SHARED_SECRET` | 同 Worker Secret |
| `RENDER_MANIFEST_SIGNING_KEY` | 同 Worker Secret |
| `RENDER_CF_ACCESS_CLIENT_ID` | 同 Worker Secret |
| `RENDER_CF_ACCESS_CLIENT_SECRET` | 同 Worker Secret |
| `QQ_BOT_DIAG_TOKEN` | 同 Worker 现役 `QQ_BOT_DIAG_TOKEN`（用于部署后自动实测出图） |

---

### 步骤 A7：触发首次自动构建、拉取与香港容器冷启动

1. 打开 Actions 工作流页面：  
   https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-prod.yml
2. 点击右上角 **Run workflow**：
   - Branch：`main`
   - 勾选 **`force_renderer_build`** = **`true`**
   - 点击 **Run workflow**
3. **首次部署过程与耗时预期**（全自动，无需人工干预）：
   - GitHub Actions 构建 `linux/amd64` 镜像并推送至私有 GHCR（约 2–4 分钟）；
   - 签发 `desired.json` 至 Worker；
   - 香港服务器 20s 轮询检测到新清单，在 12 Mbps 链路首次拉取完整压缩镜像（`~398 MiB`，约 5–9 分钟），自动启动容器并通过本地真图自检；
   - GitHub Actions `Wait for HK renderer readiness gate` 检测到香港 `/readyz` 就绪且 `renderRevision` + `imageDigest` 一致；
   - Worker 冒烟通过 **`/api/qq-bot/diag?render=1&kind=help&theme=xvx&engine=hk`** 实测香港端真图输出；
   - 自动将 `desired` 晋升为 `stable`。
4. **成功判据**：工作流全绿，且 `Post-deploy Smoke Check` 日志出现 `Live HK render smoke PASS`。

> **若首次在 `Build & Push` 推送私有 GHCR 后提示香港拉取鉴权失败**：检查步骤 A3 的 `GHCR_READ_TOKEN` 权限与包访问设置，修复后重新点一次 `Run workflow` 即可（不会影响现役 QQ Bot）。

---

## 阶段 B：正式生产切流与真实 QQ Bot 验收

仅在 **步骤 A7 工作流全绿** 后执行：

### 步骤 B1：开启生产切流（1 步完成）

1. 打开 Cloudflare Dashboard：**Workers & Pages → `deepchuni` → Settings → Variables and Secrets**
2. 新增 1 条 Variable（Plaintext 或 Secret 均可）：
   - 名称：**`RENDER_TRAFFIC_ENABLED`**
   - 值：**`1`**
3. 保存生效。**从这一刻起，100% 正式出图流量直切香港常驻 Chromium，不再回退至 Cloudflare Browser Rendering。**

### 步骤 B2：真实 Bot 出图验收

1. **官方 QQ Bot & 合作方 NapCat Bot 实测发送**：
   - `help 主题:mystery`（验证神秘主题特效）
   - `b50` 与 `b200`（验证常规 B50 与极限 200 卡长图）
   - `op 主题:mystery`（验证 6 阶虹极进度条与复杂字体）
   - `cg 祈` 与 `ds 14+`（验证查歌总览卡与定数表）
2. **后台与账单确认**：
   - 打开 DeepChuni `/admin` → QQ 机器人控制台，确认状态显示 **`渲染引擎：HK Chromium (已切流)`**；
   - 观察 Cloudflare Dashboard → **Browser Rendering** 用量，确认新的出图请求 **不再产生任何 Browser Run 计费时长**。

---

## 阶段 C：彻底退役 Cloudflare Browser Rendering（收尾清理）

确认阶段 B 连续运行正常（建议观察 24–48 小时无异常）后执行：

1. **移除生产配置中的 `BROWSER` 绑定**：
   - 解码并编辑你的本地 `deploy/cloudflare/wrangler.prod.jsonc`，删除 `"browser": {"binding": "BROWSER"},` 一行；
   - 重新 Base64 编码并更新 GitHub Secret **`WRANGLER_PROD_JSONC_B64`**（https://github.com/QiMuSiiii/DeepChuni/settings/secrets/actions）。
2. **合并 Draft PR #4（彻底清除代码与依赖）**：
   - 打开 **PR #4**：https://github.com/QiMuSiiii/DeepChuni/pull/4
   - 确认目标分支已自动切回 `main`、点击 **Ready for review**，待 CI 全绿后点击 **Merge pull request**。
   - `Auto Deploy Production` 将自动部署不含 `BROWSER` 绑定与 `@cloudflare/puppeteer` 依赖的最终版本。
3. （可选）清理步骤 B1 的 `RENDER_TRAFFIC_ENABLED` 变量（PR #4 合并后香港 Chromium 已成为唯一无条件引擎，是否保留该变量均无影响）。

---

## 异常处理与快速回滚

| 异常现象 | 快速处理方式 |
| --- | --- |
| **阶段 B 切流后想临时紧急回退（PR #4 合并前）** | 在 Cloudflare Worker 将 `RENDER_TRAFFIC_ENABLED` 改为 `0` 并保存，秒级切回旧通道 |
| **后续某次渲染代码发版冒烟失败** | `Auto Deploy Production` 会自动执行 `wrangler rollback` 并将 `desired` 恢复为 `stable`，香港服务器 20 秒内自动滚回上一稳定不可变镜像 |
| **单次部署因 12 Mbps 波动超时** | 香港 `updater.py` 会在后台继续拉取并按签名清单收敛；待拉取完成后在 Actions 重跑该次工作流即可，不会中断现役服务 |
| **后续普通前端/API 更新（未改绘图代码）** | 自动跳过镜像构建与香港容器重启，仅快速部署 Worker（约 50 秒） |
| **后续修改图片模板 / 主题 / 新增生图类型** | 按 `docs/RENDERER_OPERATIONS.md` 在 `src/render-registry.js` 与 `src/qqbot-render150.js` 修改并提 PR 合并，CI/CD 自动构建约 `233 KB` 增量层并完成香港自动滚动更新，**全程无需再碰服务器** |
