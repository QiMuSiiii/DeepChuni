# v67 独立部署

## 新建 Node 服务

解压 `CHUNI_RECORD_v67_standalone.zip`，进入含 `server.mjs` 的目录。需要支持 `node:sqlite` 的 Node.js（至少 22.13；本次在随环境提供的 Node 24.22.1 验收）。运行时无需额外 npm 包。

```powershell
$env:PORT='3000'
$env:PUBLIC_ORIGIN='https://你的域名'
$env:ADMIN_TOKEN='自行生成并妥善保管的管理密钥'
node server.mjs
```

首次启动自动创建 `data/chuni.sqlite`、本机加密密钥与三份既有迁移。部署环境提供 DATA_KEY 时使用环境值；否则必须持久保存自动生成的 `data/encryption.key`。密钥与数据库配套备份，不能丢弃或随版本替换。

域名应指向服务，按实际反向代理设置 HTTPS；使用受控代理时设置 `TRUST_PROXY=1`。`PUBLIC_ORIGIN` 必须匹配外部 HTTPS 来源，避免绑定、登录及成绩保存被来源校验拒绝。

管理后台要求 ADMIN_TOKEN，发行包没有预设管理密码。未配置时后台不启用。落雪 OAuth、QQ 互联仍需运营者配置已有文档所列应用凭据；个人密钥、文件导入等入口维持原功能。

## Docker

随包提供 Dockerfile、compose.yaml 与 Caddyfile。按 README.md 设置 PUBLIC_DOMAIN、PUBLIC_ORIGIN 与 ADMIN_TOKEN，保留 `data/` 持久化卷，然后启动容器。上线前保存数据库及密钥备份。

## 从源码重建

完整包根目录运行：

```text
node scripts/build.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
```

浏览器验收另运行 `node tests/interface67-browser.mjs`，需要 Playwright 和 Chrome。可设置 `PLAYWRIGHT_MODULE` 指向已安装模块，`PLAYWRIGHT_CHANNEL` 选择已安装浏览器。该测试启动仅用于验收的本机内存数据库，结束即关闭，不连接生产账号库。

`worker/index.js`、`dist/server/index.js` 与 `deploy/standalone/app.mjs` 应有相同 SHA-256。`/api/build` 应与随包 build-info.json 一致。

## 已有 WorkBuddy 服务

请遵循 WORKBUDDY_UPDATE_v67.md，仅使用专用 app.mjs 升级包。通用独立部署入口与官方后台不能替换原站的增强文件。
