# DeepChuni v249 更新日志（修复企鹅换装「保存装扮」及「同步企鹅装扮」开关未真正提交云端的问题）

日期：2026-12-09  
基线：`v248`（`24a653e`）  
生产 Worker：`d1a137ae-47d6-4cc8-bd1c-b4b80b1d2ce5`（回滚 v248 `503903d4-ad66-4a52-ad5b-ba0348a2e0f1`）  
三端 SHA-256：`874c1436cf2001c48f5f6e0f4e04b927a9dbdd70b5dd523edd0d26645166f0d6`  
D1 迁移：无

## 核心修复

- **修复企鹅换装点击「保存装扮」未保存的根因**（`src/penguin-dressup244.js`、`src/features.js`）：
  - **根因**：主站 `api(path, options)` 接收 2 参数（第二个参数是 `fetch` options 对象），此前 `savePenguinOutfit244()` 与直连「同步企鹅装扮」开关误按后台 3 参数格式调用了 `api('/api/account/preferences', 'PUT', ...)`，导致实际发出的是 `GET /api/account/preferences`，不仅没有把新装扮写入 D1，还将返回的旧云端偏好覆写了前端状态。
  - **修复**：两处均修正为标准 `api('/api/account/preferences', { method: 'PUT', body: JSON.stringify(...) })`，补写 `source: 'manual'` 与 `syncedAt` 并移除静默吞错 `catch{}`，全库核查确认前台零同类错用。

## 验证结果

- `tests/v245-avatar-perf-penguin-sync.mjs` 新增登录态真实浏览器端到端回归：点击「保存装扮」实测发出 `PUT /api/account/preferences`（HTTP 200）→ 完整刷新整页后穿搭 100% 保留；切换「同步企鹅装扮」复选框同样实测发出 `PUT` 并云端持久化。
- `tests/v247-cf-split-penguin-sync.mjs`、`tests/v244-avatars-trophies-penguin.mjs`、`dx:doctor`、`verify-release.mjs` 与双域名线上验收全绿（见 `docs/validation/v249/online-check.json`）。
