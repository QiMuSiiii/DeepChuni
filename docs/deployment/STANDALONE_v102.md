# DeepChuni v102 · 独立部署

沿用deploy/standalone/的Node/HTTPS环境，更新程序、静态资源和管理界面。从v101升级无新数据库迁移；保留SQLite、DATA_KEY/encryption.key及data/social-images/，不要使用发行包覆盖私有数据。

本轮调整手机筛选工具行，统一分数列表入口并加入工具箱；分类OP每个等级可直接导出该等级完整分数列表。原OP构成、B50、动效与社区图片接口保持。

检查手机与桌面工具行没有交叠，筛选抽屉操作正常；等级卡片13+入口固定13+，按定数分层、含全部谱面，可保存PNG。工具箱通用入口可自由更换等级，首页快捷项可选择分数列表。保留第三方同步与原通知/R2或本地图片权限。

数据库ZIP不含图片，本地data/social-images/应另行备份且不得映射为公开静态目录。详细恢复步骤沿用STANDALONE_v100.md。最终构建指纹、回归与线上验收见根目录记录和docs/validation/v102/。

94/94组回归与正式站验收通过，app d01ebca0545dd99b，interface a91cf4aae1d42004。完整运行文件SHA256 142f14a2efae87eab9155712cd006ae637fa9cce151a468f864fc4f495b001da。
