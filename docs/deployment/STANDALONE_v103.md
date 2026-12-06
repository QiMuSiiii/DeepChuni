# DeepChuni v103 · 独立部署

沿用deploy/standalone/原Node/HTTPS环境，更新程序、静态资源和管理界面。从v102升级无需数据库迁移；保留SQLite、DATA_KEY/encryption.key与data/social-images/，不使用发行包覆盖这些私有数据。

新增曲师/谱师及别名检索、按具体谱面匹配和可选字段前缀；导出FC绿/AJ黄/AJC粉。公开缩略图清单返回现有public/_jackets中的不可变文件路径，需随包保留完整目录。清单和曲绘导出不使用D1或私有图片存储。

检查sskr、天津红牛、桃子猫、企鹅、柠檬与原曲名/拼音；13+仍为完整分层单张PNG，曲绘逐项加载及失败重试；关闭/切换导出应停止旧队列。真实无曲绘的谱面保留占位并显示数量。

数据库ZIP仍不含上传图片，独立备份data/social-images/且不映射为公开静态目录。恢复步骤沿用STANDALONE_v100.md。最终构建和验证结果见根目录日志与docs/validation/v103/。

97/97组回归及正式站验收通过，app 2a079d4ebf38d8c8，interface 85512d253b3a32cd；完整运行文件SHA256 eb91b3199660d12850eeeac9ce6c44e68c4aec05d6db3be9673fbbf3f2cf31e3。
