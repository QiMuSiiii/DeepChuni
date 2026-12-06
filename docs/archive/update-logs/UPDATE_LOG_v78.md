# v78 更新日志：新账号水鱼授权修复

日期：2026-11-13。基于 v77，仅修复授权入口的浏览器兼容问题。

## 问题与原因

新注册账号点击“绑定水鱼成绩”后，页面显示 `请在本站页面提交操作 / ORIGIN`，无法进入水鱼授权页。该问题同样可能影响已有账号重新授权，并非新账号缺少权限。

v77 将授权入口改为明确点击的 POST 表单，但页面仍使用 `Referrer-Policy: no-referrer`。原生浏览器表单因此发送 `Origin: null`，被站点严格的同源校验拒绝。此前测试替换了表单请求并手动补 Origin，未覆盖真实浏览器提交，遗漏了该问题。

另外，页面的 `form-action 'self'` 会拦截表单后续前往水鱼的跨站授权跳转。本次一并修正。

## 修改后的行为

- 首页和独立授权页使用 `Referrer-Policy: same-origin`：本站表单提交保留正确来源；前往外部网站仍不发送来源地址。
- 表单跳转白名单仅加入官方授权域 `https://auth.diving-fish.com`，允许进入水鱼登录页。
- 保留原有同源校验：缺失、null、其他网站来源及跨站请求继续拒绝，未放宽操作权限。
- 回调和 JSON 响应继续使用 no-referrer；GET 预览不创建授权，重复成功回调不重复交换授权码。
- 账号密码、现有档案、OP / Rating 规则、数据库结构和线上 Secrets 不变，不重导入旧数据。

## 验证与发布

- **57 / 57 组回归通过**，构建可独立加载。
- 新注册账号在 **320 / 390 / 430 / 768 / 1440px** 全部通过；15 次原生表单提交均由浏览器自行提供正确 Origin，测试不拦截或补写本站 POST。
- 隔离成绩服务完成授权回调、本人档案显示、刷新保持、手动同步、同源再次绑定保持档案 ID；测试成绩明确为夹具，不代表真实玩家授权。
- 正式站使用临时新账号通过网页实际注册，并分别点击手机账号面板、绑定窗口、独立授权页及电脑账号面板；四次均返回 302 并实际进入官方水鱼登录页，未替换正式站请求，也未代替真实玩家同意授权。
- 正式站测试账号已删除；前后均为 71 个真实账号、66 份成绩源、12 个群体样本、19821 条样本谱面，现有账号与成绩数未改变。
- 已于 **2026-11-13** 发布 [DeepChuni](https://deepchuni.xyz)，Cloudflare 版本 `34590905-ac2b-4bbb-b209-25084ff5ef95`。
- 详细证据见 `docs/validation/v78/`，当前部署与构建见 `DEPLOYMENT_STATUS.json`。真实用户新账号的最终同意授权及读取成绩仍由用户本人完成，不能用上述临时账号入口验证代替。

## 使用方式

刷新 DeepChuni，登录新账号，在账号面板点击“绑定水鱼成绩”，再在水鱼完成登录并同意授权。若仍停留在旧的 JSON 错误页，返回首页刷新后重新点击入口。

## 部署与交付

仅发布 deepchuni.xyz，不修改 WorkBuddy 和历史 ChatGPT 站点。完整包不包含真实用户数据库、密钥或授权令牌。新账号正式站入口检查已通过，专门创建的测试账号已清理。

- 完整源码及独立部署包：`releases/CHUNI_RECORD_v78_complete.zip`。
- Cloudflare 部署包：`releases/CHUNI_RECORD_v78_cloudflare.zip`。
- 原 v77 完整包和部署记录已保留于 `backups/v77/`。
- 回滚仅回滚程序，保留原 D1 和 Secrets；不要重导入旧用户快照。

## 参考

- [MDN：Referrer-Policy 与原生表单 Origin](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy)
- [MDN：CSP form-action](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/form-action)
