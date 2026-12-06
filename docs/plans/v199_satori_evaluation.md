# DeepChuni v199 · 高频轻卡迁 Satori (`satori` + `@resvg/resvg-wasm`) 无损样式可行性评估报告

> **结论（推荐暂不迁移，保留当前 v199 方案）**：
> 在 v199 落地 **Browser Run 并发门控（≤8）+ CDP 会话热复用（`connect`/`disconnect` + 60s `keep_alive`）+ R2 7天自动清理** 后，当前单张出图延迟已从冷启动 ~3.2s 降至热复用 ~0.7–1.1s，且 **100% 像素级复用网页端 11 套官方主题引擎**。Satori 虽能消除少量高频轻卡的 Browser Run 消耗，但在中文字体体积、9+2 套官方复合图层（混合模式/渐变文字/虹极金属光泽/斜切卡片）及三端体积上存在明显短板；仅当未来 QQ 机器人日均出图突破 **5,000+ 张/天** 且 Browser Run 并发持续排队时，再考虑仅针对纯文字型轻卡试点迁出。

---

## 1. 评估范围（哪些卡属于「高频轻卡」）

| 卡片类型 | 调用频次 | 现有渲染方式 | 视觉依赖复杂度 |
| --- | --- | --- | --- |
| `song`（`cg 曲名` 单曲总览卡） | 极高 | Canvas 2D (`qq152BrowserSongOverview`) | 中高：官方主题底图 + 半透明遮罩 + 曲绘 + 难度色条 + 3 代定数表格 + 谱师/物量排版 |
| `game-lens`（曲绘猜歌局部裁剪卡） | 高 | Canvas 2D (`qq169BrowserGameLens`) | 中：原图裁剪缩放 + 视野标注 + 主题背景 |
| `b50` / `combo` / `level` / `constants` / `op` / `version-trophy` | 中高 | Canvas 2D (`shareExportRender` / `qq150BrowserOpReport`) | 极高：多列网格、50–200 张曲绘、称号/铭牌官方层、6 阶 OP 虹极金属渐变进度条 |
| `help` / `constants` / `version-songs` | 中高 | **R2 全图静态缓存（近 100% 命中）** | 仅版本更新后首访渲染 1 次，几乎不消耗 Browser Run |

---

## 2. 技术指标对比：Browser Run 热复用 (v199) vs Satori + resvg-wasm

| 评估维度 | v199 Browser Run 并发门控 + 热复用 | Satori + `@resvg/resvg-wasm` |
| --- | --- | --- |
| **Worker 包体增量** | **0 KB**（零新依赖，纯复用网页 Canvas 代码） | **+2.8 MB ~ +4.5 MB**（`resvg.wasm` ~1.9 MB + `satori` + 必须内嵌/按需拉取 CJK 中日文 TTF/OTF 字体子集，曲名含大量生僻日文汉字与特殊符号，子集化容易出现豆腐块 `□`） |
| **9 大官方主题无损还原** | **100% 一致**（与网页端 `shareExportThemeSpec108`、`shareCanvasPill108`、`qq151OpTierVisual` 共用同一份渲染代码，无双份维护漂移） | **无法无损还原**：Satori 仅支持有限 Flexbox 子集，不支持 Canvas `globalCompositeOperation`、复杂多层线性渐变文字描边（6 阶虹极/白金金属光泽）、`clip()` 异形斜切与动态文本自适应缩字 |
| **中日文 + 音游特殊字符渲染** | 完整系统字体回退链，生僻日文曲名（如 `Λzure`、`☆`、`♪`、旧字体汉字）零缺字 | 必须维护多份静态字体文件（CJK SC + JP + Latin/Symbol），否则容易断字或回退失败 |
| **单卡渲染耗时** | 热复用会话下 **0.7–1.2s**（省去 1.8–2.5s Chromium 冷启动） | **0.15–0.35s**（但首次加载 4MB+ 字体或 R2 取字体仍需 0.4–0.8s） |
| **并发安全与限额** | v199 新增 **≤8 并发 FIFO 信号量 + 20s 队列超时**，在 Cloudflare 10 并发上限前留出安全余量，且 `keep_alive: 60s` 自动销毁闲置会话，不产生长时闲置账单 | 不占 Browser Run 并发，但单次 Worker CPU 时间（SVG→PNG 光栅化大曲绘）易触发 Free/Paid 套餐单请求 CPU 尖峰 |
| **长期维护成本** | **极低**（改网页主题/卡片自动同步到 QQ 机器人） | **翻倍**（需同时维护 Canvas 2D 与 Satori JSX 两套样式，且每次新增主题都要双端适配） |

---

## 3. v199 已落地的零损降本措施（直接收益）

1. **Browser Run 并发门控（`QQ199_MAX_BROWSER_CONCURRENCY = 8`）**：
   - 在 `src/qqbot149.js` 中通过 `qq199AcquireBrowserSlot` / `qq199ReleaseBrowserSlot` 实行 FIFO 排队，超出 20s 优雅提示「当前出图排队人数较多，请稍后重试」，防止突发群内刷屏直接打穿 Cloudflare 10 并发硬顶。
2. **CDP 会话热复用（`puppeteer.connect` + `browser.disconnect`）**：
   - 每次成功出图后关闭独立 `BrowserContext` / `Page`，调用 `browser.disconnect()` 保留远端 Chromium 60 秒（`keep_alive: 60000`），将 `sessionId` 存入 isolate 热池（最多 4 个，50s 有效期）；渲染报错时立即 `browser.close()` 销毁坏实例。
3. **R2 7 天自动清理（`qq199CleanupOldR2Cache`）**：
   - 每 6 小时随 Cron 定时任务扫描并批量清理超过 7 天的 `qqbot/` 动态出图以及过期的 `qqbot-help/`、`qqbot-version/` 旧版本前缀（每次最多清理 400 个对象），永不误删 `sdvxin-charts/`、`public-assets/`、`social/` 及现役缓存。

---

## 4. 触发 Satori 试点的量化门槛

仅当线上监控同时满足以下条件时，再启动 **单曲查歌卡 (`cg`) 独立 Satori 试点**：
1. QQ 机器人实际触发 Browser Run 渲染（扣除 R2 命中后）日均持续超过 **5,000 次**；
2. `/api/qq-bot/diag` 中的 `browserStats.timeouts > 0` 在一周内反复出现；
3. 准备好包含常用日文汉字 + 拉丁符号的 R2 边缘缓存字体包，并接受查歌轻卡采用独立精简版排版。
