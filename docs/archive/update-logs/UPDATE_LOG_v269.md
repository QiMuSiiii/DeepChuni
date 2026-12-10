# v269 更新日志 · 直连代理转发 NET 主页，取得 NET 超越之力与底板诊断

日期：2026-12-10，基线：v268

## 变更

- **修复：微信直连（云代理）同步取不到 NET 超越之力**。v268 修了网站的主页解析器，但微信直连走的是独立的 Go 代理（`tools/deepchuni-cloud-proxy`，部署在 `proxy.deepchuni.xyz`）。它自己解析玩家信息，只把结果传给网站，不传主页 HTML，所以网站解析器根本没拿到页面，`player.net` 和诊断样本都是空的。
  - 代理现在把 NET 主页（去掉脚本、样式和注释，最多 256 KiB）作为 `html.home` 一并传给网站。网站用同一套解析器（`parseChunithmHomeHtml224`）取超越之力、OP% 和最后游玩时间；底板识别不出时存下诊断样本（`meta.netHomeSample268`）。玩家名、等级等仍以代理解析结果为准。
- **新增 CI**：`.github/workflows/cloud-proxy.yml` 在改动代理代码的 PR 上运行 `go vet`、`go test` 并编译 Linux 二进制。

## 验证

代理新增 `TestHomeHTMLForSite`（去脚本、保留玩家块、256 KiB 上限、UTF-8 完整）；`tests/v267-synced-op.mjs` 新增代理格式载荷（`player` + `html.home`）解析出 `player.net` 的断言。

## 部署

2026-12-10T11:36:00Z 经 PR 合并（`c8a23af`），GitHub Actions 自动部署成功（run 48536731846）：生产 Worker `f42dfef5-310a-4016-a7e1-1fb6ffa36a0b`，回滚目标 `d456e403-10d3-4ea4-ad27-d33b06ab22ed`。两个域名 `/healthz` 正常、`/api/build` 为 v269。代理由用户在服务器上手动重新编译并部署，之后直连同步取得 NET 超越之力。

## 已知限制

代理不随 Cloudflare 自动部署，需要在腾讯云服务器上重新编译、安装并重启 `deepchuni-cloud-proxy.service`（步骤见 `tools/deepchuni-cloud-proxy/README.md`）。部署后再次直连同步，才能拿到诊断样本、写准底板解析。电脑端同步工具 `tools/deepchuni-sync` 未改。
