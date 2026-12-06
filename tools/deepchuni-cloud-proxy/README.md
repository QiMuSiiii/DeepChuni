# DeepChuni 方案 B：手机免证书微信直连代理 (`deepchuni-cloud-proxy`)

无需安装任何 CA 根证书、无需电脑，手机设置 Wi-Fi 代理或导入 Clash/小火箭单域名分流规则后，在微信打开 DeepChuni 生成的 10 分钟一次性直连链接即可自动同步全 6 难度成绩 + 全部已拥有角色真实等级 + 全部已拥有称号。

## 工作原理与安全承诺
- 仅拦截 `http://tgk-wcaime.wahlap.com` 下的 DeepChuni 授权入口与华立明文 OAuth 回调，**严禁充当通用开放代理**（`CONNECT` 仅白名单放行微信授权与 DeepChuni 443 端口，并拦截一切内网/环回 IP）。
- 玩家华立 Cookie、微信一次性 `code` 与同步令牌**仅在内存中短暂存在，任务完成即刻销毁，绝不落盘**。

## 构建与部署（Ubuntu 24.04）
```bash
go mod tidy
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o deepchuni-cloud-proxy .
sudo install -Dm755 deepchuni-cloud-proxy /opt/deepchuni-cloud-proxy/deepchuni-cloud-proxy
sudo install -Dm644 deepchuni-cloud-proxy.service /etc/systemd/system/deepchuni-cloud-proxy.service
sudo systemctl daemon-reload
sudo systemctl enable --now deepchuni-cloud-proxy
```
