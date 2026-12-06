# v71 X-VERSE 定数补录与重现

本轮290个空缺全有数值：289档案确认、1历史参考。完整逐项证据v71-completions.json；原始缺失列表v71-original-missing.json；原24000压缩快照v71-baseline-24000.json.gz；其他版本原哈希和元数据v71-baseline-hashes.json。

285条来自2025-09-03/10-08两份arcade-songs公开存档，均非null的internalLevel；不采用默认internalLevelValue。标题、难度、显示等级、作者、音符数逐项一致。来源流水线会保留此前确认值，因此这是在XV时期发布的归档证据，不能说每条在XV重新测量。

3条来自XV作者表的明确改定和2025年测量行，1条来自Here the Our MIRAI!明确覆盖XV的历史范围。最后群青EXP10.1由LMNP作者测量与XV时期最后更新的OP记录交叉核对，详情明示历史参考；不能称为新鲜官方测量。没有用默认10.0、当前其他版本数字或搜索摘要替代确认资料。

脚本scripts/repair-constants71.py接受 --sheet（XV作者表）、--archive-september、--archive-october、--here-wiki、--luminous-sheet、--public-op-record。存档可传json或json.gz，脚本验证固定SHA-256和内置更新时间。作者表可从completions文件所列公开链接导出xlsx。需要openpyxl，仅重导入使用；站点运行无需Python。完整记录和源链接在v71-research-report.md。

脚本只补指定290项并拒绝已知值冲突，保留所有其他版本；重复运行仍核对290个原始键。测试data71.mjs比较原始快照并验证查询端来源标记。原始玩家网页不随发行包分发，也不导入真实样本，仅保留定数核对所需的数值、来源与哈希。
