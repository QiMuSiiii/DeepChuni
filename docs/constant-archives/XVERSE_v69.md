# v69 X-VERSE 历史定数修复

原 24000 历史快照为国服接口返回值，与 24500 的共有已知定数完全重复。v69 将其替换为维护者独立冻结的 X-VERSE 最终档案，国服可用曲库仍使用 src/catalog-24000.json，两个职责分开。

主来源为 OTOGE DB 作者维护的 music-ex-xverse-final.json，固定提交 6a8ae4be9e9de009b9d8cc0a33310931b1fa1fd8；首次冻结提交 29c2959679e987737e39ff313e449c62f9c7d712。作者表为 https://docs.google.com/spreadsheets/d/1wewufZZ9iOy-3To6ITc_vwbUpfMhEVlGUKAmse2JgSs/edit 。原始输入 SHA-256、来源时间与链接保存在 sources.json 24000 项。

导入脚本 scripts/repair-xverse-archive69.py 接受 --snapshot 和 --sheet（作者表 xlsx）两个路径，导入时需要 openpyxl；项目运行不需要 Python。脚本精确匹配标题、难度和等级范围，作者表补充 7 项，冲突 0 项；HECATONCHEIR EXP 等级按对应作者表为 11+。低于 10 的整数等级按该版刻度处理，其余未知精确定数保持 null。

结果 1546 曲／6280 普通谱面，5990 已知／290 未知；当前国服交集 276 张未知。完整未知清单 unknown-24000.json，补充记录 sheet-values-24000.json，冲突清单 sheet-conflicts-24000.json。v69-xverse-diff.json 列出国服共有已知谱面中 XV 对比 XVX 的 42 项差异。

前端、服务端与测试共用选中定数下的计算规则。未知历史值不借用其他版本；只有历史档案完全没有的新谱面才允许明确标注初出定数补充，本次计数为 0。其余历史档案未改写。档案仅为玩家参考数据，并非 SEGA 官方公布的精确定数。
