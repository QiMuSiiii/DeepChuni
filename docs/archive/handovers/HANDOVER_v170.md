# DeepChuni v170 交接与验证记录

- 版本：`v170`（2026-12-01）
- 生产 Worker：`61dac7e3-a03e-4783-94e0-090cb29a9dcb`（启动 20 ms，上传 10698.07 KiB / gzip 4062.62 KiB）
- 回滚基线：`v169`（`d13ae0ba-3e71-4a63-b1f8-168c535280ed`）
- 三端一致 SHA-256：`32eda3e56b94e117d73ddaffd88551de5b1ee06b9d2804d36ba55a959b3e9707`
- 数据库迁移：无
- 线上验活记录：`docs/validation/v170/online-check.json`

## 改动清单
1. `src/features107.css`、`src/evolution.css`、`src/polish164.css`、`src/encyclopedia158.css`、`src/design-system114.css`、`src/theme-star142.css`、`src/theme-origin164.css`、`src/admin73.css`：
   - 普通称号（`title-color-normal` / `color-normal`）全端与 11 主题统一改为纯白底 `#ffffff` + `#cbd5e1` 边框 + `#18181b` 黑字，移除彩虹渐变、流光与灰色底遮罩。
   - ULTIMA 称号（`title-color-ultima` / `color-ultima`）重构为官方 CHUNITHM-NET 究极称号牌（深炭黑外框、`124deg`/`304deg` 双翼深炭黑角 + 切面玫红斜纹、纯白渐暖金中心底与 `#111116` 纯黑字），并修正暗夜三主题下 `.title-color-ultima` 文字反白规则。
2. `src/share-export.js`（`shareCanvasTrophyPlate108`）：同步更新 Canvas 导图普通称号为纯白底、ULTIMA 称号为官方斜纹双翼 + 纯白暖金中心 + 纯黑字（覆盖 B50、分数列表、OP 报表、名片工坊及 QQ 导图）。
3. `src/encyclopedia158.js`（`renderRelatedTrophies160`）：相关称号列表按稀有度色阶升序稳定排序（`normal → copper/bronze → silver → gold → platina → rainbow → ultima → special → image`）。
4. `tests/v164-mega-upgrade-browser.mjs`：新增 `v170` 纯白普通称号、官方斜纹 ULTIMA 称号（DOM + Canvas）及查看乐曲相关称号升序排序断言与截图验收。
