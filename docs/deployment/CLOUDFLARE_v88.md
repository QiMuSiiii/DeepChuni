# DeepChuni v88 部署与回滚

正式域 https://deepchuni.xyz，后台 /admin；已发布版本 `11809338-5e6e-4f0e-a878-dfb78b6e9bb2`。前端 `354b3f8fc4f031bd`，界面 `bfaeaa0dd772f57b`，主程序 SHA-256 `a9b8cc18cd69b9a4d8fb759b8b446355cb67d0859703a76cd107ee492e33b1a2`。

## 更新现有 v87

1. 核对当前 /api/build，避免覆盖其他更新；私有保存 D1 Time Travel 恢复点并只读记录用户总数。
2. 构建并检查：

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
```

Node >=22.13，浏览器测试需 Playwright 与 Chrome，可设置 PLAYWRIGHT_MODULE 指向本机安装。本版 70 组回归。

3. **没有新增迁移，不导入快照，不重新运行 bound_at 的 ALTER TABLE。** 已有 v87 的 D1 与 Secrets 原样保留。
4. 发布：

```powershell
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

5. 核对正式站构建/脚本、水印、灰色称号、手机设置和原导出预览；再次只读核对数据库。本次前后账号/源/样本/样本谱面为 78/75/13/20997。

Cloudflare 专用包从包根使用 wrangler.jsonc；完整包从项目根使用 deploy/cloudflare/wrangler.jsonc。

## 回滚与新站

回滚程序到 v87：`a87d1e95-7a52-4d16-9f57-39c691361bac`，保留原 D1、Secrets、域名；本版不需要数据库回滚。不要为界面回滚恢复整库，以免撤销玩家后续操作。

全新 Cloudflare/D1 的基础表、管理员和 Secrets 配置沿用 CLOUDFLARE_v87.md；Node 独立运行见 STANDALONE_v88.md。新账号部署应使用自己的 Cloudflare 账号、数据库、域名和应用配置，不能沿用生产身份。发行包不包含真实用户库或密钥。

验收见 docs/validation/v88。默认折叠设置是手机布局的一部分；测试次要选项前须先展开设置。称号颜色只依据实际成绩是否满足全部条件，MASTER 确认单独显示。
