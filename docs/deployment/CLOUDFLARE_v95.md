# DeepChuni v95 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台 /admin。发布 `82a96145-6fda-422d-a99a-ded45b059302`；前端 `0e761793a98e58e3`，界面 `5ccf5ca91a0038d5`，运行程序SHA-256 `906164beb6283d258b50be5328f63b9c89383b1baba1a42c3c4b734c8bb7e826`。

## 已有站点升级

先核对/api/build，私有保存D1 Time Travel恢复点，保留原D1、Secrets、授权应用、域名与回调。v95没有新增迁移，不重导入快照。整个程序、管理模块及public目录一同更新，原DB/ASSETS绑定保持。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包从项目根运行。Cloudflare专用包已构建，从包根使用wrangler.jsonc部署。Node >=22.13；浏览器验证需要Chrome/Playwright，可指定PLAYWRIGHT_MODULE。共80组回归。

样本读取接口在admin-console.mjs中，管理员鉴权沿用原实现；不得只替换公开前端文件。账号中心的新选择器复用已有/api/account/quick-sync，不新增设置表。原1738张曲绘及v93登录优化保持。

## 验收

/api/build应为v95。后台“群体样本”能显示用户名、版本、Rating和谱面数，点击用户可查看资料卡；普通账号与未登录访问应拒绝。

登录后打开账号中心，可切换在线优先源并自动保存，与编辑资料中的设置一致。离线导入不应可选，未保存的显示名不会因切换丢失。主页读取时间与优先提示同排，提示靠右位于快捷同步下方。

手机打开推Rating/补OP，三个按钮各自可点击；切换、换一批和排序仍正常。正式站已验证12组推荐布局及只读后台；真实账号的优先设置写入与同步在隔离测试中验证。发布前后账号/源/样本/谱面为80/78/13/20997，本次验收无真实玩家写入。

## 回滚

回滚Worker到v94 `11b4672d-f340-4df3-882b-b512338976d8`。保留D1、Secrets及域名，不整库恢复以免撤销发布后玩家操作。没有需要回退的数据库结构。

新站基础部署继续参考CLOUDFLARE_v87.md、LXNS_v79.md与FISH_v77.md；Node独立运行见STANDALONE_v95.md。
