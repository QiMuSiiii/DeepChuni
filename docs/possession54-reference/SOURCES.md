# Rating Possession 官方 NET 底板素材核验

检索日期：2026-11-10。此目录只保存公开官方图片与设计核验记录，未改源码或部署。

## 已获得的原图

以下八个官方图片 URL 均返回 HTTP 200、Content-Type `image/png`，经 PIL 解码和逐张视觉检查，均为 **420×264**。

| 档位 | 日服原图 | 国际服原图 | 本地文件 |
| --- | --- | --- | --- |
| 银 | https://new.chunithm-net.com/chuni-mobile/html/mobile/images/profile_silver.png | https://chunithm-net-eng.com/mobile/images/profile_silver.png | `jp-silver.png` / `intl-silver.png` |
| 金 | https://new.chunithm-net.com/chuni-mobile/html/mobile/images/profile_gold.png | https://chunithm-net-eng.com/mobile/images/profile_gold.png | `jp-gold.png` / `intl-gold.png` |
| 白金 | https://new.chunithm-net.com/chuni-mobile/html/mobile/images/profile_platina.png | https://chunithm-net-eng.com/mobile/images/profile_platina.png | `jp-platina.png` / `intl-platina.png` |
| 虹 | https://new.chunithm-net.com/chuni-mobile/html/mobile/images/profile_rainbow.png | https://chunithm-net-eng.com/mobile/images/profile_rainbow.png | `jp-rainbow.png` / `intl-rainbow.png` |

下载请求和响应摘要见 `net-download-results.json`、`jp-download-results.json`。后者包含三个日服文件的 SHA-256。文件保持下载时的 PNG 字节，未转换、裁切、重绘或生成。

## 视觉特征（直接观察，不涉及领取规则）

- 四档使用同一套平面的玩家资料底板结构：左上占据至全高的斜切色面，斜边约从 x=273/y=0 延伸至 x=150/y=264；不带另外的金属外框、宝石、奖章或翅膀。
- 银：中等饱和的青蓝底色；斜切左半部较暗、偏灰蓝，右半部较亮、偏青。
- 金：醒目的浓金黄色；左半部偏赭金、右半部接近纯亮黄。
- 白金：很浅的香槟金/奶油色；左部带浅橙金，右部浅黄白。与金底的主要区别是整体明显更浅、更低饱和。
- 虹：整块大面积连续渐变；左上粉紫，右上偏蓝紫/青色，右下鲜绿；左下接近白。仍保留同位置斜切色面，深浅很柔和。
- 上方队伍提示条为半透明浅色圆角横条，下方三条称号槽为半透明灰暗圆角横框；下半部为 `Lv.`、`RATING`、`OVER POWER`、最近游玩等信息及白色细横线。
- 日服与国际服的底色、渐变、斜切面和信息栏位置相同。日服左下额外有 `BATTLE RANK` 及浅色方框，文字分别为日文/英文。下载的两服原图均已逐张查看。
- 这些 PNG 含 NET 页面固定文字及槽位，是整个资料卡的背景图，不是纯色空白底，也不是角色等级头像框。若仅作为新版页面风格参考，应据此提取色面和色彩关系，不能直接把固定字样叠到另一个资料卡上。

## 与已有项目资料的关系

`src/profile-assets.json` 已记录国际服上述四个 URL 及 `beer-psi/chuni-penguin` 的 `player_data.html` / parser 作为关联来源；当时标记服务器不可用。本次重新请求已成功，不能继续把这些具体 URL 描述为未能下载。

已有 `src/assets/profile-possession-reference.webp` 是官方早期 Possession 功能介绍图：
https://chunithm.sega.jp/storage/play/system/photo11.webp

它可以说明原版游戏内视觉位置，但没有完整展示四档 NET 底板。本次八张原图提供了更直接的四档外观证据。

本轮按任务限制，未调查或修改任何获取条件、OP 门槛或 Rating 判定。
