# 主页与成绩筛选更新验收（第15版）

## 界面与统计

- 玩家主页卡片由约690×425px收紧为600×316px（桌面金底演示实测）。头像、称号、Rating、OP和操作按钮一并收紧，保留底板材质与流光。
- 乐曲成绩的「全部成绩」显示OP、FC/AJ/AJC、评级三组进度。统计与当前等级、难度、收录版本、风格、游玩状态、评级、标记、分数、OP、搜索条件同步。
- 默认紫黑范围保留按歌曲取最高值的个人OP；增加其他筛选时切换按谱面累计的分类OP。空筛选范围不显示虚假满进度。
- 浏览器验收：金底演示的默认紫黑范围1496张；LV15后列表与进度均为137张，SSS筛选后为25张。
- 定数版本下拉只保留下表六项，使用独立版本档案。账号数据源的同步地区、同步版本、登录隔离策略不变。

## 版本资料覆盖

|版本|歌曲|谱面|未知精确定数|资料范围|
|---|---:|---:|---:|---|
|LUMINOUS|1301|5059|0|落雪国服版本档案|
|LUMINOUS PLUS|1392|5634|289|日服版本参考|
|VERSE|1464|5701|0|落雪国服版本档案|
|X-VERSE|1466|5790|0|落雪国服版本档案|
|X-VERSE-X|1629|6620|0|日服版本参考|
|MATE|1691|6876|514|日服版本参考|

LUMINOUS PLUS缺项为276张EXPERT、10张ADVANCED、3张MASTER；MATE缺项为497张EXPERT、17张ADVANCED。MATE和X-VERSE-X紫黑精确定数均已覆盖。缺项逐张记录在constant-archives/unknown-*.json。日服参考档案中，10级以下按显示整数/加号半级标准化，页面显式提示；不将这些标准化数值描述为独立查证的精确小数。

未知精确定数保留null，显示「未知」，不借用其他版本的数值。Rating、目标分数反推和OP只使用有限数值；部分OP统计标注「仅计已知定数」，所有定数未知时显示—。FC与评级统计仍包含这些谱面。历史定数回算与官方Rating分开标注。

## 数据与可重复导入

- 来源URL、下载SHA256和资料范围在constant-archives/sources.json。三个落雪原始接口各自按版本读取；三个OTOGE档案独立适配，LUMINOUS PLUS和X-VERSE-X使用对应版本末期前的固定提交。
- 对应版本作者定数表补充X-VERSE-X原有351条缺项和2条异常资料，LUMINOUS PLUS修复2条异常资料，精确标题、难度和显示等级区间必须同时匹配；不覆盖通过等级区间校验的已有值。应用的源单元格保存在sheet-values-*.json。Flower MASTER（LUMINOUS PLUS）修正为12.6，Agitation！MASTER（X-VERSE-X）修正为11.3；两份档案的HECATONCHEIR EXPERT显示等级由11修正为11+，与11.8精确定数及版本表一致。
- 导入脚本：python scripts/import-constant-archives.py --input-dir <原始文件目录>；接着python scripts/supplement-constant-archives.py --input-dir <原始文件目录>。第二个步骤需要openpyxl；两步应按此顺序执行，原始下载文件名见脚本。运行网站无需Python或openpyxl。
- 六份gzip档案内嵌，无需浏览器访问外部数据源即可切换；未知历史版本不回退到别的版本。
- 自动校验真实差异：怒槌MASTER，LUMINOUS PLUS 15.1 / VERSE 15.4；ラヴィULTIMA，X-VERSE-X 14.5 / MATE 14.4。

## 验证

npm run build、npm test、npm run validate通过。回归包含账号与数据源隔离、服务端鉴权、OP和Rating边界、六份版本档案、不同筛选条件进度同步、未知定数传播保护、分类等级降序、手机吉祥物文本样式。

浏览器使用未登录演示档案验收。没有使用真实账号凭据做新一次线上登录测试；账号功能由现有服务端与前端VM回归覆盖。

360px手机预览的实际内容宽345px，页面scrollWidth同为345px；金底卡片实测321×289.5px，无横向溢出。手机全部成绩的三组进度可见，默认1496张与桌面一致。
