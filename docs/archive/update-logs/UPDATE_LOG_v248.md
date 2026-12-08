# DeepChuni v248 更新日志（QQ 机器人 Browser Run 无头浏览器保活时间由 5 分钟降至 10 秒）

日期：2026-12-08  
基线：`v247`（`c9a2307`）  
生产 Worker：`503903d4-ad66-4a52-ad5b-ba0348a2e0f1`（回滚 v247 `7b400ca5-12a6-449c-a664-b7d5a23b721d`）  
三端 SHA-256：`d3b5ede1b4b3b463b6e8653b75ecdea74025fad0c67fa77a70eaed3ef34d9df8`  
D1 迁移：无

## 核心变更

- **降低 Cloudflare Browser Run 闲置时长与费用**（`src/qqbot149.js`）：
  - 将 `QQ199_BROWSER_KEEP_ALIVE_MS` 从 `300_000`（5 分钟）调整为 **`10_000`（10 秒）**，`QQ199_BROWSER_REUSE_WINDOW_MS` 同步调整为 **`9_000`（9 秒）**。
  - 为 `puppeteer.launch(env.BROWSER, { keep_alive: 10_000 })` 增加参数回退兜底（若边缘节点不支持 `< 60s` 的 `keep_alive` 参数则自动回退默认启动，保证 QQ 机器人出图 100% 稳定）。

## 验证结果

- `tests/qqbot132.mjs`、`dx:doctor`、`verify-release.mjs` 与双域名线上验收全绿（见 `docs/validation/v248/online-check.json`）。
