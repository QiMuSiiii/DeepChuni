# v103 曲师与谱师检索对照

本表是搜索用别名，不改曲库原始署名，也不将中文俗称标为官方译名。联名与装饰名通过原署名片段匹配；未知身份不推测。

| 字段 | 原署名 | 检索别名示例 |
| --- | --- | --- |
| 曲师 | sasakure.UK（含空格、大小写变体） | sskr、sasakure、ささくれP |
| 曲师 | TJ.hangneil | 天津红牛、天津紅牛、tianjinhongniu |
| 谱师 | ぴちネコ / ぴちねこ | 桃子猫、桃子貓、taozimao、pichineko |
| 谱师 | ロシェ / ペンギン | 企鹅、企鵝、qie、penguin、roche |
| 谱师 | じゃこレモン / Lem Nemesis | 柠檬、檸檬、ningmeng、jakolemon |

五个主要中文/缩写检索词来自用户本轮要求；原始署名核对src/catalog-24000.json以及现有各版本曲库的artist、difficulty.note_designer字段。sskr和天津红牛分别匹配对应署名，搜索并不自动合并同一人的全部其他活动名。更名、联名与未显示原署名的特殊马甲只在已知文字对应时匹配。

查阅资料（2026-11-16）：[sasakure.UK本人网站](https://sasakure.uk.com/)使用相应艺名及SSKR唱片编号；[sasakure.UK资料表](https://moegirl.icu/TJ.hangneil)记录天津红牛俗称；[玩家的工作狂手元说明](https://www.bilibili.com/video/BV1Z9MMzoEd5/)同时列出ペンギン变体和ロシェ署名；[玩家的アプリコット说明](https://www.bilibili.com/video/BV1WGHJzaEbr/)列出じゃこレモン与柠檬称呼；[Iudicium手元说明](https://www.bilibili.com/video/BV1tQagzgE4k/)同时列出Lem Nemesis与じゃこレモン。后几项属于玩家资料，不声称为官方作者身份公示。

公开chunirec编号为哈希，与本站数字曲目ID分开；只在曲名、难度与曲库资料可映射时补充署名检索。同名曲映射到多个ID且字段冲突时，不臆测该字段；原曲名/别名/拼音检索继续可用。本站样本和个人成绩按具体谱面保存的署名检索，缺少谱师时不借用另一难度。
