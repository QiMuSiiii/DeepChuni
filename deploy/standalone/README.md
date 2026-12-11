# DeepChuni | 深度查分 独立运行包

本目录只跟踪手写文件（`server.mjs`、`package.json`、`Dockerfile`、`compose.yaml`、`Caddyfile`、`.env.example`）。运行所需的其余文件（`app.mjs`、`admin*.mjs`、`db.mjs`、`drizzle/`、`public/`、`build-info.json`、`CHANGELOG.md` 等）由仓库根目录的构建生成：

```bash
npm ci
npm run build && npm run package:selfhost
```

然后在本目录用 Node.js 22.13 或以上运行 `node server.mjs`，或 `docker compose up -d`。升级时保留 `data/`、原密钥和授权配置。部署说明见仓库根目录 `README.md`。
