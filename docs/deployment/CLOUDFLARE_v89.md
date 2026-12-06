# DeepChuni v89 部署与回滚

正式站 https://deepchuni.xyz，管理入口 /admin。发布版本 `53c1374c-a60a-4dfa-b08f-cc89f629bab6`；前端 `a82f4da786fcc7d7`，界面 `fea7307cddff38ca`，主程序 SHA-256 `3236d04f88f3ea34c498926174f8ec42d55f353fdeb42445fddec9b9e5eb81f2`。

## 从 v88 更新

核对当前 /api/build，并私有保存 D1 Time Travel 恢复点。按顺序构建与检查：

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
```

Node >=22.13，浏览器测试需 Playwright 和 Chrome；PLAYWRIGHT_MODULE 可指向本机安装。本版 71 组回归。

**无新数据库迁移，不重跑 v87 的 ALTER TABLE，不导入旧快照。** 保留原 D1、Secrets 和授权配置后发布：

```powershell
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包从项目根使用上述配置路径；Cloudflare 专用包从包根使用 wrangler.jsonc。

发布后核对 /api/build 与脚本修订，展开手机设置检查三项同行；在 B50 查看 SSS 白金和 SSS+ 彩虹数字；进入分类 OP 检查总览、连击和评级条。检查实际位置变化，不只检查动画名称。网站/系统动效开关应停止动画，屏外仍暂停。

本次发布前后账号/源/样本/样本谱面为 78/75/13/20997。私有恢复点不入发行包。

## 回滚

回滚 Worker 到 v88：`11809338-5e6e-4f0e-a878-dfb78b6e9bb2`。保留数据库、Secrets、域名，不恢复整库，以免撤销发布后玩家的正常操作。

## 新站与独立运行

新建 Cloudflare/D1 的基础表、管理员、Secrets 配置沿用 CLOUDFLARE_v87.md；Node 独立部署见 STANDALONE_v89.md。新站使用自己的账号、数据库、域名和应用授权，发行包不含真实用户库和生产密钥。

原 OP/Rating、称号和数据兼容规则不改。v85 固定分数背景位置的优先级已解除，分数流动由 motion89.js 按视口管理；不要只覆盖 CSS 而漏掉该脚本。源码构建会自动包含两者。

完整验证位于 docs/validation/v89。
