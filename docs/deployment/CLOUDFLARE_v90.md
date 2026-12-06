# DeepChuni v90 部署与回滚

正式站 https://deepchuni.xyz，管理入口 /admin。发布版本 `257988ac-7ed9-4048-a0a9-cda3823ee483`；前端 `47333afd9d736d2b`，界面 `5ddd0bfb8e718f61`，主程序 SHA-256 `24ee1bccfe3dd45db1b9ab251f163078ea6afcc3bb26f18e99c223cebd028101`。

## 从 v89 更新

核对当前 /api/build，私有保存 D1 Time Travel 恢复点，并保留原 D1、Secrets 和授权配置。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Node >=22.13；浏览器测试需要 Playwright 和 Chrome，可通过 PLAYWRIGHT_MODULE 指定本机安装。本版 73 组回归。

**本轮没有新增迁移。不重跑旧版 ALTER TABLE，不导入旧快照。** 必须把程序和 `deploy/cloudflare/public/_jackets/` 的 1,738 张曲绘同时发布；配置中的 ASSETS 绑定不可省略。只替换程序会回到外站兜底，失去常用曲绘加速。构建时会验证每张图片的哈希和字节数。

完整包从项目根使用上述路径；Cloudflare 专用包从包根使用 wrangler.jsonc，无需再运行源码构建。普通构建和部署使用随包曲绘，不需要 Python 或重新下载图片。

发布后核对 /api/build 与脚本修订，打开 /jacket/683?v=90，检查 Content-Type 为 image/webp、X-Jacket-Source 为 bundled，带 ETag 重试应返回304。深滚动分表，检查曲绘真实解码；不计入OP标签应保持实底白字，仅成绩内容变淡。两套主题、手机和桌面均需检查。

本次前后只读核对账号/源/样本/样本谱面为 78/75/13/20997。私有恢复点不入发行包。

## 回滚

回滚 Worker 到 v89：`53c1374c-a60a-4dfa-b08f-cc89f629bab6`。保留原数据库、Secrets 和域名；不要恢复整库撤销发布后玩家的正常操作。

## 新站与独立运行

新站基础表、管理员、Secrets 继续参考 CLOUDFLARE_v87.md。Node 见 STANDALONE_v90.md；曲绘素材重建见 JACKETS_v90.md。新站使用自己的数据库、域名和应用凭据，发行包没有真实生产库或密钥。

曲绘静态文件通过 Workers Assets 读取，未知编号保留原网络兜底。参考官方 [Assets 绑定](https://developers.cloudflare.com/workers/static-assets/binding/)。验证证据见 docs/validation/v90。
