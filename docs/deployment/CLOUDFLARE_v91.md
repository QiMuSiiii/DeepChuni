# DeepChuni v91 部署与回滚

正式站 https://deepchuni.xyz；管理入口 /admin。发布版本 `fe9888a1-ece6-4c5f-9876-a5c57668c808`，前端 `de6b3f73cf8d49a8`，界面 `d5d0a26a88184aa6`。运行程序SHA-256 `ac3a7331d14efa171f8bc9d0a224637d5f3624e647f98a9b4ef6b138d1c3b1cf`。

## 从v90更新

先核对 /api/build 和原D1绑定，私有保存Time Travel恢复点。保留原Secrets与授权配置，不导入旧快照。本版没有数据库迁移。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Node >=22.13；浏览器测试需要Playwright与Chrome，可用PLAYWRIGHT_MODULE指定本机安装。75组回归。源码构建自动包含tools91.js、interface91.css和chunirec-search91.json；不要只替换CSS。

继续把public/_jackets全部曲绘与程序一起发布，不删除ASSETS绑定。Cloudflare专用包从包根使用wrangler.jsonc，无需再次构建。普通构建不需要Python或重新下载曲绘。

## 发布验收

检查/api/build与浏览器脚本修订。使用演示档案，分别打开推Rating/补OP，选择收益排序，切换正反序并分页；点查看谱面，确认封面。进入计算器，选谱面后自动带入物量，未选时允许手填；1000物量/1009000目标应为100赤J/1Attack/0Miss。chunirec搜索怒锤/nuchui应找到怒槌。本站样本轨道随格子宽度铺满且分段比例保持。确认SSS香槟流光、SSS+彩虹、原开关/屏外暂停与后台可用。

本次发布前后只读账号/源/样本/样本谱面：78/75/13/20997。无真实玩家测试写入。

## 曲名映射维护

`src/chunirec-search91.json`连接规范曲名和真实数字曲目ID，共1737个曲名。更新曲库并构建当前worker后，可运行`node scripts/prepare-search91.mjs`再构建，重新收集六版国服/日服数据；脚本不访问用户成绩。不要用chunirec哈希ID替代数字ID。别名/拼音异步加载后会清理搜索缓存。

## 回滚与新站

回滚到v90：`257988ac-7ed9-4048-a0a9-cda3823ee483`。保留D1、Secrets和域名，不恢复整库撤销发布后的玩家操作。

新站基础表和管理员/Secrets参考CLOUDFLARE_v87.md；Node独立运行见STANDALONE_v91.md。v90曲绘维护仍见JACKETS_v90.md。发行包没有真实账号库和密钥。验证见docs/validation/v91。
