# v90 曲绘构建与来源

普通部署直接使用随包 src/assets/jackets90（源码）、deploy/cloudflare/public/_jackets 和 deploy/standalone/public/_jackets，无需重新下载。

## 收录范围与来源

scripts/collect-jackets90.mjs 查询实际运行程序的国服、日服各六个定数选项，合并曲目id及谱面origin_id；本版共1,738个编号。素材来自项目已使用的 assets2.lxns.net/备用assets.lxns.net公共素材与new.chunithm-net.com官方曲绘，不使用生成图片。游戏素材版权属于SEGA及相关权利人。

src/jacket-thumbs90.sources.json 逐张记录来源URL、原始尺寸/字节数与压缩结果；src/jacket-thumbs90.json 是运行查找表，记录256px内保持比例的WebP内容哈希、尺寸、字节数。质量82，Pillow LANCZOS缩放，文件名为内容SHA-256。

## 增补或重新生成

先保证当前worker/index.js对应最新曲库。仅素材维护者重建时需要联网、Python、requests和Pillow：

```powershell
node scripts/collect-jackets90.mjs
python scripts/prepare-jackets90.py
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
```

下载中间结果位于.work/jackets90，不进入发行包。程序使用最多六路并发、超时与大小限制，验证TLS和真实图片后压缩；错误或缺失会使构建失败，不以别的歌曲图片冒充。重新生成已有图片时需由维护者先核对该编号的缓存记录，避免继续复用旧素材。不要误删已发布曲绘。

重新发布变更的已有曲绘时应同步升级app.js、refactor.js、share-export.js中的曲绘查询版本（当前?v=90），因为浏览器缓存最长30天。资源分发必须连同全部声明文件上传；构建复制器会核对哈希、WebP签名和字节数。未知编号与静态读取失败保留原网络兜底。

验证数据与本次前后实测见docs/validation/v90。脚本不读取或导出真实用户数据。
