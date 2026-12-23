// DeepChuni v143 · Complete 50-designer (179 chart overrides) & 269-artist (12 collab units) creator alias search engine.
// Credit aliases are scoped to their field; they never turn one chart's designer into a song-wide credit.
const CREATOR_TOKEN_SPLIT143=/[\s/／\\×+＋&＆,、;:：()（）[\]「」『』《》〈〉"'“”†|｜・~～]+/u;
const CREATOR_ARTISTS143=[[["sasakure.UK","sasakure. UK","TJ.hangneil"],[],["sasakure.UK","sskr","sasakure","sasakureuk","ささくれP","ささくれ夕雁","有形ランペイジ","有形兰佩吉","天津红牛","天津紅牛","tianjinhongniu","tjhangneil","飒飒酷热","颯颯酷熱","倒刺英国","倒刺英國","麻婆豆腐P","Team:SASAKURATION","chocolate max"]],[["onoken","owl＊tree","owl*tree"],[],["onoken / owl＊tree","猫头鹰","貓頭鷹","猫头鹰树","貓頭鷹樹","owltree","maotouying","猫树","貓樹","ani"]],[["かめりあ","Camellia","李 龟琍椏"],[],["かめりあ / Camellia","山茶花","shanchahua","花花","kameria","cametek","大箭将也","大箭將也","大箭マサヤ","かめるかめりあ","Quarks","李龟琍桠","李龜琍椏"]],[["削除","Sakuzyo"],[],["削除 / Sakuzyo","删除","刪除","shanchu","sakujo","少爷","少爺","吉田光贵","吉田光貴"]],[[],["xi"],["xi","石渡祐亮","石渡佑亮","石渡佑介","姥爷","姥爺","サイ"]],[["cosMo＠暴走P","cosMo@暴走P","cosMo＠暴走AlterEgo","Storyteller"],["cosMo"],["cosMo＠暴走P","暴走P","暴走p","cosmo","cosmobousoup","CHEMICAL SYSTEM","空読無白眼","空读无白眼","bousoup"]],[["BlackY","WAiKURO"],[],["BlackY / WAiKURO","黑y","黑Y","heiy","blacky","waikuro","白黑","野生YOSHITAKA"]],[["Team Grimoire"],[],["Team Grimoire","魔导书","魔導書","猫书","貓書","魔书","魔書","grimoire","DJ Grimoire","光吉猛修の兄","TG","modaoshu"]],[["Spiegel","Æsir","光吉猛修の弟"],["Ice"],["Ice / Spiegel","Wilson Lam","小冰","冰叔","aesir","spiegel","ice"]],[["Yukino"],[],["Yukino","雪乃"]],[["Katzeohr"],["3R2"],["3R2 / Katzeohr","猫耳","貓耳","Kevin Tseng","曾冠宇"]],[["siromaru","INNOCENT NOIZE"],[],["siromaru / INNOCENT NOIZE","白丸","baiwan","坂田涼","坂田凉","innocentnoize"]],[["モリモリあつし","Morimori Atsushi","ガリガリさむし"],[],["モリモリあつし / ガリガリさむし","森森厚","森森","morimori","garigari","garigarisamushi","瘦瘦冷"]],[["Cranky","Queen P.A.L."],[],["Cranky / Queen P.A.L.","cranky","queenpal","渡辺洋","渡边洋","VILA","Pico","羊驼","羊駝","老C"]],[[],["LeaF"],["LeaF","叶子","葉子","草先生","yezi","Optie","魔女","Sasaki Aya","leaf"]],[["Feryquitous"],[],["Feryquitous","fq","费里","費里","フェリキタス","fery"]],[["藍月なくる"],[],["藍月なくる","蓝月なくる","蓝月","藍月","Aitsuki Nakuru","nakuru","lanyue"]],[["sky_delta"],[],["sky_delta","skydelta","天三角"]],[[],["Aoi"],["Aoi","demaescape","隣の庭は青い","邻家之庭","鄰家之庭"],["Aoi Sumito"]],[["Aoi Sumito"],[],["Aoi Sumito / あおいひと","あおいひと","蒼井純人","苍井纯人","蓝人","藍人"]],[["庭師"],[],["庭師","庭师","tingshi","niwashi","园丁","園丁"]],[["黒魔"],[],["黒魔 / Chroma","黑魔","heimo","Chroma","kuroma","じたばたP","関川聖城","关川圣城"]],[["Silentroom"],[],["Silentroom / polycube","静音室","靜音室","静室","靜室","polycube","jingyinshi"]],[["Frums"],[],["Frums","鼓先生","Drums","frums"]],[["BilliumMoto"],[],["BilliumMoto","比留木","bmoto","billium"]],[["Se-U-Ra"],[],["Se-U-Ra","せゆーら","seura","塞拉"]],[["かねこちはる"],[],["かねこちはる / Kaneko Chiharu","Kaneko Chiharu","Chiharu Kaneko","金子千春","金子","kaneko"]],[[],["ETIA."],["ETIA.","イーシャ","エティア","エチア","etia"]],[["EBIMAYO"],[],["EBIMAYO","虾蛋黄酱","蝦蛋黃醬","虾酱","蝦醬","好先生","GOOD系列","ebimayo","AB-Sounds"]],[["HiTECH NINJA"],[],["lapix / HiTECH NINJA","lapix","ラピス","高科技忍者","ハイテク忍者","hitechninja"]],[["orangentle","Yu_Asahina","papyrus"],[],["Yu_Asahina / orangentle","朝比奈優","朝比奈优","橘绅士","橘紳士","橙绅士","橙紳士","yuasahina","KLAMNOP"]],[["ルゼ","DETRO"],[],["ルゼ / DETRO / LuzeriA","Luze","LuzeriA","纵连王","縱連王","儿也","兒也","纵连党","縱連黨","ruze"]],[["しーけー"],["CK"],["しーけー / CK","shike","shiikee","ck"]],[["SAMBA MASTER 佐藤"],["Lime"],["Lime / SAMBA MASTER 佐藤","Kankitsu","青柠","青檸","柑橘","桑巴大师","桑巴大師","sambamaster","lime"]],[["s-don","Dualcast"],[],["s-don / Dualcast","すうどん","Iriss","Frantzz","sdon"]],[["D-Cee"],[],["D-Cee / C-Show","C-Show","cshow","シショー","デシ","师匠","師匠","道下朗","dcee"]],[["ぺのれり","YATAGARASU"],[],["ぺのれり / YATAGARASU","penoreri","三好啓太","三好启太","Keita Miyoshi","八咫乌","八咫烏"]],[["paraoka","麹町養蚕館"],[],["paraoka / 麹町養蚕館","麹町养蚕馆","麴町養蠶館","koujimachi","harunya"]],[["烏屋茶房","青島探偵事務所器楽捜査部B担"],[],["烏屋茶房 / 青島探偵事務所器楽捜査部B担","乌屋茶房","カラスヤサボウ","Karasuyasabou","青岛侦探事务所","青島偵探事務所"]],[["void (Mournfinale)"],[],["void (Mournfinale)","Mournfinale","voidmournfinale","黑void","终曲void"]],[["Nhato"],[],["Nhato","ナハト","福室達也","福室达也","Otographic"]],[["Taishi"],[],["Taishi / 河合泰志","河合泰志","河合泰誌"]],[["MYUKKE."],[],["MYUKKE.","myukke","缪克","繆克"]],[["Blacklolita"],[],["Blacklolita","黑萝莉","黑蘿莉","黑洛丽塔","黑洛麗塔","blolita"]],[["nora2r"],[],["nora2r","ノラツーアール","野良2r","Notebook Records"]],[["Sobrem","Widowmaker"],[],["Sobrem / Widowmaker","w_tre","黑百合","寡妇制造者","寡婦製造者"]],[["Sound piercer","Espitz"],[],["Sound piercer / Espitz","soundpiercer","音穿"]],[["Rigel Theatre","Grand Thaw"],[],["Rigel Theatre / Grand Thaw","Rigël Theatre","ライジェルシアター","グランドソー","井上⊿","大融解"]],[["Normal1zer","Broken Nerdz"],[],["Supa7onyz / Normal1zer / Broken Nerdz","Supa7onyz","supa","苏帕","蘇帕"]],[["yukitani","ゴリライザー制作委員会"],[],["yukitani / ゴリライザー制作委員会","雪谷","大猩猩","ゴリライザー","gorillaizer"]],[["Nanoru Naganai","ずんずんサファリ"],[],["名乗る名が無い / Nanoru Naganai / ずんずんサファリ","名乗る名が無い","名乘无名","名乘無名","无名氏","無名氏","Naganai Nanoru","Designant"]],[[],["SHIKI"],["SHIKI","四季","shiki"],["wotaku feat. SHIKI","Len feat.SHIKI"]],[[],["wa."],["wa.","轮","輪"]],[[],["Sta"],["Sta","番茄","妹尾泰隆","THE SHAFT","Crolul","Tone Sphere"]],[[],["-45"],["-45 / 裏吉川","まいなすしこう","裏吉川","里吉川","负45","負45","minus45"]],[["ああああ"],[],["ああああ","aaaa","四个a","四個a","啊啊啊啊","ほしかけ"]],[["翡乃イスカ"],[],["翡乃イスカ","Hino Isuka","isuka","翡乃"]],[["梅干茶漬け"],[],["梅干茶漬け","梅干茶泡饭","梅干茶泡飯","梅子茶泡饭","umeboshi"]],[["打打だいず"],[],["打打だいず","D-D-Dice","dddice","打打大豆","大大豆","dadadaizu"]],[["Snail's House"],[],["Snail's House / Ujico*","Ujico*","Ujico","蜗牛屋","蝸牛屋","氏家慶太郎","氏家庆太郎","snailshouse"]],[["Maozon"],[],["Maozon / Scarfaith","Scarfaith"]],[[],["Junk"],["Junk / 定額P","定額P","定额P"]],[[],["uma"],["uma","ゆうま","yuuma"]],[[],["M2U"],["M2U","申东辉","申東輝","Shin Dong-hwi"]],[[],["ESTi"],["ESTi","朴振培","Park Jin-bae"]],[[],["eoll"],["eoll / 江口孝宏","江口孝宏","emoll","Takahiro Eguchi"]],[["dawn-system"],[],["dawn-system / うしろぎよあ","うしろぎよあ","yoa","アオヤギ幸汰","dawnsystem"]],[["Morrigan"],[],["Morrigan / WAVE","WAVE","Feline Groove","莫里甘"]],[["立秋"],[],["立秋","Risshu","rishu","立秋ちょこ"]],[["黒皇帝"],[],["黒皇帝 / Kurokotei","黑皇帝","Kurokotei","heihuangdi"]],[["Mameyudoufu"],[],["Mameyudoufu / 豆湯豆腐","豆湯豆腐","豆汤豆腐"]],[[],["Zekk"],["Zekk / 絶句","絶句","绝句"]],[["kamome sano"],[],["kamome sano / 沙野カモメ","沙野カモメ","沙野海鸥","沙野海鷗","kamomesano"]],[[],["NOMA","ノマ"],["NOMA / ノマ","脑力","腦力","noma"]],[["mommy"],[],["mommy / TM〈K〉RM","モミー","TMKRM"]],[["cybermiso"],[],["cybermiso / さばみそ","さばみそ","赛博味噌","賽博味噌"]],[["Virtual Cat"],[],["Virtual Cat / バーチャルねこ","バーチャルねこ","虚拟猫","虛擬貓","virtualcat"]],[["Atomic Sphere"],[],["Atomic Sphere / ARMYTOM","ARMYTOM","ATM","軍人","军人","atomicsphere"]],[["KURORAK"],[],["KURORAK / Haruba","Haruba"]],[["STREME REVERIE"],["KIEN"],["KIEN / STREME REVERIE","Kwon Oh-seong","StaticSphere"]],[["Reku Mochizuki"],[],["Reku Mochizuki","望月れく","望月"]],[["Capchii"],[],["Capchii","卡普奇"]],[[],["pan"],["pan","pαn"]],[["Ponchi♪"],[],["Ponchi♪","ponchi","ぽんち"]],[["MisoilePunch♪"],[],["MisoilePunch♪","味增拳","味噌拳","みそみぃる","MisomyL","坪井リヒト","misoilepunch"]],[["Black Box"],[],["Black Box / Ingolk","Ingolk","黑盒"]],[["Bo-Xun Lin","林柏勲"],[],["Bo-Xun Lin / 林柏勲","林柏勋","boxunlin"]],[["Shi Kuang Lee"],[],["Shi Kuang Lee / 李世光","李世光","shikuanglee"]],[["空氣載體","The AirCarrier"],[],["空氣載體 / The AirCarrier","空气载体","aircarrier","Triodust","KillerBlood"]],[["happy machine"],[],["happy machine / LUCAS","LUCAS","happymachine"]],[["technoplanet"],[],["technoplanet / ハセガワシュン","ハセガワシュン","科技星球"]],[[],["Norn"],["Norn","ノルン"],["Nornis"]],[["ak+q"],[],["ak+q","akq"]],[["naotyu-"],[],["naotyu- / 千葉\"naotyu-\"直樹","千葉直樹","千叶直树","naotyu"]],[["Osamu Kubota"],[],["Osamu Kubota / 久保田修","久保田修","osamukubota"]],[["GRATEC MOUR"],[],["GRATEC MOUR / KATSUYA MOURI","KATSUYA MOURI","nouvo nude","グラテックムール"]],[["t+pazolite"],[],["t+pazolite","tpz","兔拍子","tupaizi","tpazolite","トパゾライト","浜田知幸","滨田知幸","濱田知幸","C.H.S","CHS","黄榴石","黃榴石"]],[["Kobaryo"],[],["Kobaryo","小林","xiaolin","古葉玲","古叶玲","HiTNEX TRAX","Matatabi Sound System","DJ NECOJITA","Shinonome Interface","Shinonome","Srezcat","blaxervant","蛇塚透花","Nyankovsky","Persian Groovies","窓壁九真好キ","窗壁九真好キ"]],[[],["USAO"],["USAO","兔王","tuwang","兔子","乌萨奥","Shandy Kubota","DJ Nanashi","Caladborg","usao"]],[[],["Laur"],["Laur","劳尔","勞爾","大劳","大勞","老二","ラウル","劳鲁","勞魯","laoer","dalao","laur"]],[["REDALiCE"],[],["REDALiCE","红爱丽丝","紅愛麗絲","小红","小紅","赤さん","赤の人","DJ NAGAI","永井良和","ALiCE'S EMOTiON","ALiCE'S EMOTION","hongailisi","redalice"]],[["DJ Genki"],["Gram"],["Gram / DJ Genki","彦田元気","彦田元气","元气","元氣","格拉姆","djgenki","genki","gram"]],[["P*Light","八王子P"],[],["P*Light / 八王子P","plight","八王子","Hachioji-P","hachiojip","bawangzip","皮灯","皮燈"]],[["Massive New Krew","篠崎あやと","橘亮祐"],[],["Massive New Krew / 篠崎あやと・橘亮祐","MNK","Javelin","Tachibana","寿司","壽司","massivenewkrew"]],[[],["aran"],["aran","音之贵公子","音之貴公子","音の貴公子","おときこ","阿兰","阿蘭"]],[["DJ Noriken"],[],["DJ Noriken","Noriken","大泉研人","诺里肯","諾里肯","海苔拳"]],[["DJ Myosuke"],[],["DJ Myosuke","Myosuke","明助","妙助"]],[["Yuta Imai","Qlarabelle"],[],["Yuta Imai / Qlarabelle","今井雄太","yutaimai"]],[["Getty"],[],["Getty","伊月衛","伊月卫","盖蒂","蓋蒂"]],[["Srav3R"],[],["Srav3R","スレイバー","Slaver"]],[["HARDCORE TANO*C","TANO*C Sound Team"],[],["HARDCORE TANO*C","TANOC","TANO*C","快乐核","快樂核"]],[["光吉猛修","光吉 猛修"],[],["光吉猛修","光吉","猛修","mitsuyoshi","Takenobu Mitsuyoshi","カリスマン","卡里斯曼","光吉大叔","最会唱歌的上班族","最會唱歌的上班族","光吉熊","guangji"],["光吉猛修の弟"]],[[],["Hiro"],["Hiro / 川口博史","川口博史","Hiro師匠","Hiro师匠","Hiroshi Kawaguchi","宮内博史","宫内博史","SEGA Sound Unit[H.]","SEGA Sound Unit"]],[["穴山大輔"],[],["穴山大輔","穴山大辅","穴山","Daisuke Anayama","anayama","xueshan"]],[["大国奏音"],[],["大国奏音 / 華火職人","大國奏音","Kanon Oguni","oguni","奏音","華火職人","华火职人","daguozouyin"]],[[],["Kai"],["Kai / 甲斐孝博","甲斐孝博","甲斐考博","Takahiro Kai","kai"]],[["水野健治"],[],["水野健治","Kenji Mizuno","水野","mizuno","shuiye"]],[["rintaro soma"],[],["rintaro soma / 相馬琳太郎","相馬琳太郎","相马琳太郎","相马","相馬","rintarosoma"]],[["Shoichiro Hirata"],[],["Shoichiro Hirata / 平田祥一郎","平田祥一郎","Shoichiro Sak Hirata","S.S.D.","平田"]],[["Tomoko Sasaki"],[],["Tomoko Sasaki / ササキトモコ","ササキトモコ","佐々木朋子","佐佐木朋子"]],[["Tatsh","世阿弥"],[],["Tatsh / 世阿弥","清水達也","清水达也","清水大爷","清水大爺","白虎","Tatsuya Shimizu","zeami","tatsh"]],[["NAOKI MAEDA","NAOKI underground"],["NAOKI"],["NAOKI / NAOKI MAEDA","前田尚紀","前田尚纪","脑基","腦基","DDR之父","Reven-G","DE-SIRE","naokimaeda"],["GUILTY GEAR"]],[["DJ YOSHITAKA"],[],["DJ YOSHITAKA / 西村宜隆","西村宜隆","西村社长","西村社長","朱雀","Lucky Vacuum","4C","yoshitaka","djyoshitaka"]],[["dj TAKA"],[],["dj TAKA / 石川貴之","石川貴之","石川贵之","D.J.Amuro","Amuro","安室","金獅子","金狮子","djtaka"]],[[],["Ryu☆"],["Ryu☆ / 青龍","青龍","青龙","藍龍","蓝龙","桜龍","樱龙","中原龍太郎","中原龙太郎","ryustar","龙星","龍星"]],[["virkato","少年ラジオ"],[],["wac / virkato / 少年ラジオ","wac","脇田潤","胁田润","玄武","Virkato Wakhmaninov","马甲王","馬甲王","少年收音机","少年收音機","DJ.W"]],[["紅色リトマス"],[],["TOMOSUKE / 紅色リトマス","TOMOSUKE","舟木智介","Zektbach","红色石蕊","紅色石蕊","tomosuke"]],[["夏色ビキニのPrim"],[],["L.E.D. / 夏色ビキニのPrim","L.E.D.","LED","角田利之","T.Kakuta","森永真由美","Prim"]],[[],["TAG"],["TAG / 田口康裕","田口康裕","SUPER STAR 満","BEMANI Sound Team TAG","tag"]],[["Sampling Masters MEGA","Hosoe Shinji"],[],["Sampling Masters MEGA / 細江慎治","細江慎治","细江慎治","Shinji Hosoe","megaten","采样大师MEGA","採樣大師MEGA"]],[["Sampling Masters AYA"],[],["Sampling Masters AYA / 佐宗綾子","佐宗綾子","佐宗绫子","Ayako Saso"]],[["黒沢ダイスケ"],[],["黒沢ダイスケ / 96","黑泽大佑","黑澤大佑","黒沢大佑","96ちゃん","Daisuke Kurosawa","kurosawa"]],[["AKIRA YAMAOKA","笑う角を曲がる"],[],["AKIRA YAMAOKA / 山岡晃 / 笑う角を曲がる","山岡晃","山冈晃","寂静岭","寂靜嶺","akirayamaoka","yamaoka"]],[["Godspeed"],[],["Masahiro \"Godspeed\" Aoki / 青木征洋","青木征洋","Masahiro Aoki","G.O.D.","光速青木"]],[["EarBreaker"],["EB"],["EarBreaker / EB","earbreaker"]],[["Aiko Oi"],[],["Aiko Oi / 大井藍子","大井藍子","大井蓝子","aikooi"]],[["山本真央樹"],[],["山本真央樹 / winddrums","Maoki Yamamoto","winddrums","山本真央树"]],[["AJURIKA"],[],["AJURIKA / 遠山明孝","遠山明孝","远山明孝","Akitaka Tohyama"]],[["TAKU INOUE"],[],["TAKU INOUE / 井上拓","井上拓","イノタク","MC TC","takuinoue","inotaku"]],[["MASAKI（ZUNTATA）","MASAKI(ZUNTATA)"],["MASAKI"],["MASAKI (ZUNTATA)","森正樹","森正树","ZUNTATA","masaki"]],[["COSIO"],[],["COSIO","小塩広和","小盐广和","Hirokazu Koshio"]],[["Toby Fox"],[],["Toby Fox","托比福克斯","烦人的狗","煩人的狗","狗子","UNDERTALE","DELTARUNE","tobyfox"]],[["Yoko Shimomura"],[],["Yoko Shimomura / 下村陽子","下村陽子","下村阳子","shimomura"]],[["植松 伸夫","植松伸夫"],[],["植松伸夫","Nobuo Uematsu","ノビヨ","uematsu"]],[["光田 康典","光田康典"],[],["光田康典","Yasunori Mitsuda","mitsuda"]],[["目黒 将司","目黒将司"],[],["目黒将司","目黑将司","目黑將司","Shoji Meguro","meguro"]],[["古代 祐三","古代祐三"],[],["古代祐三","Yuzo Koshiro","koshiro"]],[["伊藤 賢治","伊藤賢治"],[],["伊藤賢治","伊藤贤治","Kenji Ito","イトケン","itoken"]],[["浜渦 正志","浜渦正志"],[],["浜渦正志","浜涡正志","濱渦正志","Masashi Hamauzu","hamauzu"]],[["石渡太輔"],[],["石渡太輔","石渡太辅","Daisuke Ishiwatari","ishiwatari"]],[["長沼 英樹","長沼英樹"],[],["長沼英樹","长沼英树","Hideki Naganuma","naganuma"]],[["折戸伸治"],[],["折戸伸治","折户伸治","折戶伸治","Shinji Orito","orito"]],[["麻枝 准","麻枝准"],[],["麻枝准","Jun Maeda","大魔王","maeda"]],[[],["MONACA"],["MONACA","岡部啓一","冈部启一","田中秀和","広川恵一","广川惠一"],["monaca:factory"]],[["ヒゲドライバー"],[],["ヒゲドライバー","Hige Driver","higedriver","胡子司机","鬍子司機","大胡子","大鬍子"]],[["MOSAIC.WAV"],[],["MOSAIC.WAV","马赛克乐队","馬賽克樂隊","柏森進","み～こ","mosaicwav"]],[["柏木るざりん","電開製作所"],["Chu☆"],["柏木るざりん / 電開製作所","电开制作所","柏木","ruzarin"]],[["ave;new","あべにゅうぷろじぇくと"],[],["ave;new / あべにゅうぷろじぇくと","avenew","a.k.a.dRESS","佐倉紗織","佐仓纱织"]],[["葉月ゆら","Drop＆祇羽"],[],["清風明月 / Drop / 葉月ゆら","清風明月","清风明月","叶月由罗","葉月由羅","Hazuki Yura"]],[["片霧烈火"],[],["片霧烈火","片雾烈火","Rekka Katagiri","烈火"]],[["霜月はるか"],[],["霜月はるか","霜月遥","霜月遙","Haruka Shimotsuki","霜月"]],[["茶太"],[],["茶太","Chata","chata"]],[["電気式華憐音楽集団"],[],["電気式華憐音楽集団","电气式华怜音乐集团","電氣式華憐音樂集團","デンカレ","denkare","电华"]],[["Gt. えば"],["eba"],["eba / えば","えば"]],[["ビートまりお","COOL&CREATE","COOL＆CREATE"],[],["ビートまりお / COOL&CREATE","beatMARIO","beatmario","马里奥","馬里奧","酷创","酷創","クークリ","coolcreate","ビートマリオ"]],[["fallen shepherd","ARM＋夕野ヨシミ","ARM (IOSYS)","Dr. ARM"],["ARM"],["ARM (IOSYS) / fallen shepherd","fallenshepherd","arm"]],[[],["uno"],["uno (IOSYS) / RoughSketch","RoughSketch","roughsketch","Nothing But Requiem","Notebook Records","宇野将平","宇野將平","ラフスケッチ","草稿"]],[["D.watt","七条レタス"],[],["D.watt / 七条レタス","七条生菜","七條生菜","レタスP","渡辺大輔","渡边大辅","dwatt"]],[["コバヤシユウヤ","void＋夕野ヨシミ (IOSYS)"],[],["コバヤシユウヤ / void (IOSYS)","小林勇也","Yuya Kobayashi","void(IOSYS)","白void","IOSYS void"]],[["IOSYS","七条レタスグループ"],[],["IOSYS","イオシス","电波组","電波組","iosystrax"]],[["Masayoshi Minoshima","Alstroemeria Records"],[],["Masayoshi Minoshima / Alstroemeria Records","箕島正佳","箕岛正佳","ALR","水仙社","alstroemeria","minoshima","darkvirus"]],[["RD-Sounds","凋叶棕"],[],["RD-Sounds / 凋叶棕","凋葉棕","ティアオイエツォン","rdsounds","diaoyezong"]],[["石鹸屋","ゼッケン屋"],[],["石鹸屋 / ゼッケン屋","石碱屋","肥皂屋","秀三","sekkenya"]],[["幽閉サテライト","少女フラクタル"],[],["幽閉サテライト / 少女フラクタル","幽闭星光","幽閉星光","幽闭卫星","幽閉衛星","少女分形","Yuuhei Satellite","senya","Iceon","嵯峨飛鳥"]],[["森羅万象"],[],["森羅万象","森罗万象","Shinra-Bansho","senluowanxiang","Kaztora"]],[["Liz Triangle"],[],["Liz Triangle","梨子三角","莉兹三角","莉茲三角","lily-an","Kaztora"]],[["A-One","ELEMENTAS"],[],["A-One / ELEMENTAS","aone","越田Rute隆人"]],[["Halozy","sumijun"],[],["Halozy / sumijun","すみじゅん","halozy"]],[["あ～るの～と","いえろ～ぜぶら"],[],["あ～るの～と / いえろ～ぜぶら","R-Note","Yellow Zebra","黄斑马","黃斑馬","arunoto"]],[["魂音泉"],[],["魂音泉","TamaOnsen","hunyinquan","Coro","ytr"]],[["豚乙女"],[],["豚乙女","猪乙女","豬乙女","Butaotome","ランコ","コンプ"]],[["暁Records"],[],["暁Records","晓Records","曉Records","晓社","曉社","Akatsuki Records","Stack"]],[["Silver Forest"],[],["Silver Forest","银森","銀森","银色森林","銀色森林","NYO"]],[["SOUND HOLIC"],[],["SOUND HOLIC","音中毒","soundholic","Nana Takahashi","709sec"]],[["岸田教団"],[],["岸田教団&THE明星ロケッツ","岸田教团","岸田教團","明星火箭","Kishida Kyoudan"]],[["発熱巫女～ず"],[],["発熱巫女～ず","发热巫女","發熱巫女","Hatsunetsu Mikos","Tim Vegas"]],[["溝口ゆうま"],[],["溝口ゆうま / ユマエル","沟口雄马","溝口雄馬","ユマエル","Yuma Mizonokuchi"]],[["米津玄師"],["ハチ"],["米津玄師 / ハチ","米津玄师","八爷","八爺","Hachi","Kenshi Yonezu","yonezu","baye","mijinxuanshi"]],[["Ayase","YOASOBI"],[],["Ayase / YOASOBI","夜游","夜遊","ikura","幾田りら","几田莉拉","绫濑","綾瀨","ayase","yoasobi"]],[["n-buna","ヨルシカ"],[],["n-buna / ヨルシカ","ナブナ","nabuna","拿不拿","夜鹿","Yorushika","suis","nbuna"]],[["バルーン"],[],["バルーン / 須田景凪","須田景凪","须田景凪","气球","氣球","Balloon","Keina Suda","sudakeina","qiqiu"]],[["DECO*27"],[],["DECO*27","deco27","deco","火锅P","火鍋P","烤鸭P","烤鴨P","爹扣","デコニーナ","寺山幸助","OTOIRO","huoguop"]],[["wowaka"],[],["wowaka / ヒトリエ","ヒトリエ","Hitorie","現実逃避P","现实逃避P","現實逃避P","ヲワカ","现逃P","現逃P"]],[["じん"],[],["じん / 自然の敵P","自然の敵P","自然之敌P","自然之敵P","阳炎","陽炎","カゲロウプロジェクト"]],[["稲葉曇"],[],["稲葉曇","稻叶昙","稻葉曇","inabakumori","因幡云","因幡雲","daoyetan"]],[["いよわ"],[],["いよわ","iyowa","胃弱","衣弱"]],[["きくお"],[],["きくお","Kikuo","菊男","喜久男","kikuo"]],[["supercell"],["ryo"],["ryo / supercell","超级细胞","超級細胞","ryo(supercell)"]],[["ギガ","GigaReol"],["Giga"],["Giga / ギガ / Reol","GigaP","ギガP","Reol","れをる","REOL","giga","gigap","吉嘎"]],[["Kanaria"],[],["Kanaria","金丝雀","金絲雀","カナリア","kanaria"]],[["ぬゆり"],[],["ぬゆり / Lanndo","Lanndo","nulut","nuyuri","努尤里","ヌルット"]],[["まふまふ"],[],["まふまふ / After the Rain","mafumafu","mafu","麻呼","After the Rain","AtR"]],[["堀江晶太"],["kemu"],["kemu / 堀江晶太","Shota Horie","PENGUIN RESEARCH","kemu voxx","kemuvoxx"]],[["和田たけあき","くらげP"],[],["和田たけあき / くらげP","水母P","和田武明","Takeaki Wada","kuragep","shuimup"]],[["まらしぃ","marasy"],[],["まらしぃ / marasy","触手猴","觸手猴","marasy8","chushouhou"]],[["ラマーズP","LamazeP"],[],["ラマーズP / LamazeP","拉马兹P","拉馬茲P","ゴジマジP","lamaze"]],[["PolyphonicBranch","ぽりふぉ"],[],["PolyphonicBranch / ぽりふぉ","多声部","多聲部","polypho"]],[["ゆよゆっぺ","ゆよゆっペ","DJ'TEKINA//SOMETHING"],[],["ゆよゆっぺ / DJ'TEKINA//SOMETHING","Yuyoyuppe","DJ TEKINA","tekina","ゆっぺ"]],[["livetune"],["kz"],["livetune / kz","kz(livetune)"]],[[],["Eve"],["Eve","いぶ","夏娃","eve"]],[[],["Ado"],["Ado","阿多","ado"]],[["ピノキオピー"],[],["ピノキオピー / PinocchioP","ピノキオP","PinocchioP","Pinocchio-P","匹诺曹P","匹諾曹P","工藤大発見","pinocchiop"]],[["ナユタン星人"],[],["ナユタン星人","那由他星人","外星人P","NayutalieN","ナユタセイジ","nayutan"]],[["かいりきベア"],[],["かいりきベア","怪力熊","Kairiki Bear","kairikibear","guailixiong"]],[["みきとP"],[],["みきとP","MikitoP","mikito","爱岛","愛島"]],[["40mP"],[],["40mP / イナメトオル","40㍍P","四十米P","イナメトオル","稻目透","40mp"]],[["OSTER project"],[],["OSTER project","ふわふわシナモン","软绵绵肉桂","oster"]],[["れるりり"],[],["れるりり","rerulili","当社比P","脑浆P","腦漿P"]],[["Orangestar"],[],["Orangestar / 蜜柑星P","蜜柑星P","蜜柑星","橘子星","橙星","mikansei"]],[["蝶々P"],[],["蝶々P / papiyon","蝶蝶P","蝴蝶P","papiyon","一之瀬ユウ","一之濑悠","chouchop"]],[["じーざすP","じーざす（ワンダフル☆オポチュニティ！）"],[],["じーざすP","耶稣P","耶穌P","JesusP","Wonderful Opportunity","ワンオポ"]],[["ガルナ","オワタP"],[],["ガルナ / オワタP","完了P","Garuna","OwataP","owatap"]],[["カルロス袴田","サイゼP"],[],["カルロス袴田 / サイゼP","萨莉亚P","薩莉亞P","卡洛斯袴田","Carlos Hakamada","ダイナミック自演ズ"]],[["TOKOTOKO","西沢さんP"],[],["TOKOTOKO / 西沢さんP","西泽P","西澤P","西沢さん"]],[["Powerless"],[],["Powerless / 無力P","無力P","无力P","muryokup"]],[["Crusher-P","CIRCRUSH"],[],["Crusher-P / CIRCRUSH","Crusher","Circus-P"]],[["原口沙輔"],[],["原口沙輔 / SASUKE","原口沙辅","SASUKE","Sasuke Haraguchi"]],[["サツキ"],[],["サツキ / 32ki","32ki","satsuki"]],[["さつき が てんこもり"],[],["さつき が てんこもり","满载五月","滿載五月","Satsuki ga Tenkomori"]],[["ゆうゆ","篠螺悠那"],[],["ゆうゆ / 篠螺悠那","Yuuyu","悠悠P","ゆーゆ"]],[["ゆこぴ"],[],["ゆこぴ","Yukopi","强风P","強風P"]],[["マサラダ"],[],["マサラダ","Masarada","玛沙拉达","馬沙拉達"]],[["もちうつね"],[],["もちうつね","Mochiutsune","当然郁呢","當然鬱呢"]],[["吉田夜世"],[],["吉田夜世 / Yasson","Yasei Yoshida","Yasson","夜世"]],[["柊マグネタイト"],[],["柊マグネタイト","柊磁铁矿","柊磁鐵礦","Hiiragi Magnetite"]],[["柊キライ"],[],["柊キライ","柊嫌","Hiiragi Kirai"]],[["すりぃ"],[],["すりぃ","Surii","三哥"]],[["ツミキ"],[],["ツミキ","Tsumiki","积木","積木","NOMELON NOLEMON"]],[["煮ル果実"],[],["煮ル果実","煮果","煮果实","煮果實","Nilfruits","Niru Kajitsu"]],[["ユリイ・カノン"],[],["ユリイ・カノン","Yurry Canon","月詠み","月咏み","尤里卡农","尤里卡農"]],[["うたたP"],[],["うたたP","UtataP","幸福P","假寐P"]],[["鬱P"],[],["鬱P","郁P","Utsu-P","utsup"]],[["黒うさP"],[],["黒うさP","黑兔P","黑兎P","KurousaP","WhiteFlame"]],[["椎名もた"],[],["椎名もた / ぽわぽわP","ぽわぽわP","powapowaP","椎名mota","Siinamota"]],[["蜂屋ななし"],[],["蜂屋ななし / 栗山夕璃","栗山夕璃","Van de Shop","Hachiya Nanashi","蜂屋"]],[["ツユ"],[],["ツユ / TUYU","TUYU","梅雨","ぷす","pusu"]],[["ずっと真夜中でいいのに。"],[],["ずっと真夜中でいいのに。","ZUTOMAYO","真夜中","永远是深夜有多好","永遠是深夜有多好","ACAね"]],[["Official髭男dism"],[],["Official髭男dism","胡子男","鬍子男","髭男","higedan"]],[["結束バンド"],[],["結束バンド","团结乐队","團結樂隊","结束乐队","結束樂隊","孤独摇滚","孤獨搖滾","Kessoku Band"]],[["Tom-H@ck"],[],["Tom-H@ck","大嶋文博","tomhack"]],[["fhána","佐藤純一"],[],["fhána / 佐藤純一","fhana"]],[["ぬぬぬぬぬぬ"],[],["ぬぬぬぬぬぬ...","ぬぬぬ","66个ぬ","66個ぬ","nunununu"]],[[],["MaiR"],["MaiR / 星乃めあ","星乃めあ","星乃梅亚","星乃梅亞"]],[["遼遼"],[],["遼遼 / ルワン","ルワン","辽辽","Haruka Ryo"]],[[],["A4。"],["A4。 / Tadano Kaede","Tadano Kaede","只野楓","只野枫"]],[["monaca:factory"],[],["monaca:factory / 10日P","10日P","十日P"]],[["盛るP"],[],["盛るP / 園山モル","園山モル","园山莫尔","MOLP"]],[[],["yksb"],["yksb / Bit-z","ヤキソバ","Bit-z","炒面P","炒麵P"]],[["タケノコ少年"],[],["タケノコ少年","竹笋少年","竹筍少年","Takenoko Shounen"]],[[],["Yaca"],["Yaca / YACA IN DA HOUSE","YACA IN DA HOUSE","ワニのヤカ"]],[["周防パトラ"],[],["周防パトラ","周防帕特拉","帕特拉","Patra Suou","patra"]],[["星街すいせい"],[],["星街すいせい","星街彗星","彗星","Suisei","Hoshimachi Suisei","suichan"]],[["宝鐘マリン"],[],["宝鐘マリン","宝钟玛琳","寶鐘瑪琳","船长","船長","Houshou Marine"]],[["しぐれうい"],[],["しぐれうい","时雨羽衣","時雨羽衣","羽衣妈妈","羽衣媽媽","Shigure Ui"]],[["花譜"],[],["花譜","花谱","KAF"]],[["ななひら","娜娜苤來"],[],["ななひら / 娜娜苤來","Nanahira","七平","娜娜平","Confetto"]],[["Sennzai","せんざい"],[],["Sennzai / せんざい","千岁","千歲"]],[["めらみぽっぷ","Meramipop"],[],["めらみぽっぷ / Meramipop","美拉米"]],[["綾倉盟","Mei Ayakura"],[],["綾倉盟 / Mei Ayakura","绫仓盟"]]];
const CREATOR_COLLABS143=[[["Project Grimoire"],[7,8]],[["Edelritter"],[40,41],["高贵骑士","高貴騎士"]],[["Endorfin."],[17,16],["内啡肽","內啡肽"]],[["P3-Studio"],[10],["PYKAMIA","皮卡米亚","皮卡米亞"]],[["ああ…翡翠茶漬け…"],[55,56,57],["翡翠茶漬け","翡翠茶泡饭","翡翠茶泡飯"]],[["からとPαnchii少年"],[81,82,258],["からとP","karatoP"]],[["MisoilePunch♪"],[83]],[["SEGA Sound Unit[H.]"],[112,111,115],["SEGA Sound Unit"]],[["ひーちゃんとあーちゃんとたーちゃん"],[132,111],["ザ・ヒーナキャット"]],[["EGOIST"],[197],["chelly"]],[["OxT / MYTH & ROID","OxT","MYTH & ROID"],[249],["大石昌良","オーイシマサヨシ"]],[["Spiegel vs Ice"],[9]]];
const CREATOR_DESIGNERS143=[[["じゃこレモン","じゃこレ","ジャコレモ","じゃコメモン","じゃンこラボックス","じゃこみるく","じゃこぺったん","じゃこーレット","じゃこだね","じゃこっとる","じゃこ回レ","じЯこレゐモン","ざぁこレモン","洋食のじゃこや","冬の窓辺に、じゃこ一尾","少年じゃこ","dj JAKO","Jako Remon","jako lemons","J4K0 L5M0N","レモン","檸檬","れもんなよ","れもしゃま","レモーション","レーモンスパーク","Lemon","stylemon","Komplemon","Lemmoon","Lem Nemesis","MONSTER","Monster"],["[<>I7&:]\\/[<><\\>57&12","[＜＞|7&:]\\/[＜＞＜\\＞57&12","」ДΚ〇 <ε∈〇И","⌋ДΚΟ＜ε∈ΟИ","ι″ャ⊇∠E･/","ι”ャ⊇∠E・/","J.K.L.","J.J.L.L.J.L.L.","SEGA Fumen Man","BELiZHEL & MANJi Man","Monster -FINAL JUDGMENT-","Monster -FINAL JUDGEMENT-","XXX:THE MONSTER","MONSTER vs Violetta","Violetta vs MONSTER","Violetta VS MONSTER","[MONSTER] VS [MORPHO]","MTO-XXX:Lem Nemesis","巫女みcosmos"],["じゃこレモン","檸檬","柠檬","小杂鱼柠檬","杂鱼柠檬","炸鱼柠檬","ningmeng","nm","jakolemon","jakoremon","jako","lemon","MONSTER","CODE:MONSTER","Monster -FINAL JUDGMENT-","Monster -FINAL JUDGEMENT-","Lem Nemesis","MANJi Man","SEGA Fumen Man"]],[["ぴちネコ","ぴちねこ","ピチネコ","ピチピチキャット","ぴちぴち♪ネコ","ぴ.ち.ネ.コ.","Pizzicat","PizziCAT","pizziCAT","PIZ2ICAT","P1221C4T","ロシアンブラック","ロシアンブラッ","Russianblack","Яussianblack","Russian Black","RussianB1ack","CatastroPhe","CatastropPhe","カタストロフィ","Panther","MSИ-00100","FREEDOM CAT","Freedom C.A.T.","FREEDOM↑FLYHIGH↑CAT","GOODCAT","P-CAT","DJ CaT","Black CaT","NeKOTECH NYANJA","R-BLACKJACK","Nyan NyaNyan Nyang","もふもふブラック","メルティンブラック","お絵描きネコ","監視員ネコ","ネコタン","ネコニャン星人","猫魚亭","黒猫、旧支配者","黒き弐匹ノ猫","猫の名は","ネコ祭り","ふつうのねこ","ねこぺったん","むしとりキャット","幸福は全ての市民と猫の義務です","動物楽団(イヌ＆ペンギン＆ネコ)"],[".__. .. __.. __.. .. _._. ._ _","MSИ-00100","R-BLACKJACK","CODE:CatastroPhe","CatastroPhe\"-UNIVERSE-\"","CatastroPhe \"-UNIVERSE-\"","CatastroPhe VS Damnation","ミストルティン vs MILD:CatastroPhe","紅き鳳凰伝説を語り継ぎしカタストロフィ","紅き鳳凰伝説を語り継しカタストロフィ","Panther Zero","Panther Rampage","Panther vs Pizzicat","Panther+Black","Pizzicat a.k.a. Russianblack","Pizzicat MX","PizziCAT Electronic","Ruby vs DJ CaT","Black CaT Darkside","黒猫、旧支配者","NeKOTECH NYANJA","#FR33D0MP1221C4T","#FR33DOMP1221C4T","FREEDOM \"over-Over-OVERDRIVE\" CAT!!!!!"],["ぴちネコ","ぴちねこ","桃子猫","桃子貓","桃猫","桃貓","拨弦猫","黑猫","俄罗斯黑猫","taozimao","taomao","tzm","pichineko","pizzicat","ロシアンブラック","russianblack","CatastroPhe","CODE:CatastroPhe","大灾难","Panther","黑豹","MSИ-00100","MSN-00100","R-BLACKJACK"]],[["ロシェ","ペンギン","ぺんぎん","rocher","ROCHER","Cyberocher","Rochesthésie","Emperor","пингвин","匿名R＠P","匿名R@P"],["CODE:Emperor","Emperor vs Ataraxia","пингвин","R.@.P.","匿名R＠P","Cyberocher","Rochesthésie","Synesthésie","ROCHER GALACTIC STRIKE","ROCHER+++ Season 3","ロシェ@ぺンギン","SINGLE CHALLENGE","徳の力","Cosmic Velocity","○ソ譜面三銃士を連れてきたよ","◯ソ譜面三銃士を連れてきたよ","『パーリナイ2(祭)』でお披露目した譜面だよ","光る汗が弾け飛ぶ"],["ロシェ＠ペンギン","ロシェ@ペンギン","企鹅","企鵝","中二企鹅","中二企鵝","罗谢","罗谢企鹅","qie","qe","penguin","roche","rocher","Emperor","CODE:Emperor","皇帝企鹅"],["Revo@LC respect for ロシェ＠ペンギン","Revo＠LC respect for ロシェ＠ペンギン"]],[["アミノハバキリ","アキノハバキリ","アミノホワァ","アミノハバスター","あみのきゃはばないことばきり","ハバキリ","habakiri","habaqili","リキバハノミア","羅破々斬","羅波露斯","羅叢雲剣","羅・ハBぁ斬i","羅雷切","葉 芭穐莉","斬っぽいな","爆仙破々","剣技「気炎万丈の刃」","HABaKURO","AMN feat.空色かりん","そらいろカリン feat.Hba","Piercing Blade","The Tempest Blade","Mystery Blade","INFiNiTE BLADE","Blade of Justice","Blade of Witch","Junk Blade","Remnants of Blade","Elastic Blade","APOCALYPSIS ENSIS","βλαδε"],["Piercing Blade","Dual Piercing Blade","Piercing Blade -For KOP5th-","Piercing Blade -For KoP5th-","Piercing Blade 'Sharp Eyes'","The Tempest Blade","Mystery Blade","INFiNiTE BLADE -Overforge-","Blade of Justice","Blade of Witch","Junk Blade","Remnants of Blade","Elastic Blade","APOCALYPSIS ENSIS","βλαδε","羅破々斬","羅破々斬　★★","羅破々斬 -焔乱撃鱗-","羅破々斬 + écologie","羅破々斬+ écologie","羅破々斬＋écologie","羅波露斯","羅叢雲剣","羅・ハBぁ斬i","羅雷切","葉 芭穐莉","爆仙破々","斬っぽいな","リキバハノミア","剣技「気炎万丈の刃」","SukiyakY fused with HABaKURO","AMN feat.空色かりん","AMN feat. 空色かりん","そらいろカリン feat.Hba","アキノハバキリ","ハバキリ@LIFETIME is BUBBLII"],["アミノハバキリ","羽羽斩","羽羽斬","天羽羽斩","氨基羽羽斩","氨基酸","罗破破斩","羅破々斬","锐刃","yuyuzhan","yyz","aminohabakiri","habakiri","Piercing Blade","Blade","βλαδε"]],[["ミストルティン","み・す・と・る・て・ぃん","ミストのアトリエ","Mistilteinn","Mistillteinn","MistilteinN","M*st*lte*nn"],["Mistilteinn","Sacred key \"Mistilteinn\"","Sacred key \"Mistillteinn\"","-DestroyeR:MistilteinN-","NOteS Crashed. May we meet again in CHUNITHM. -M*st*lte*nn-","Welcome to CHUNITHM 10th anniv!","緑化委員長・改 supported by †M†","ミストのアトリエ"],["ミストルティン","Mistilteinn","槲寄生","米斯托尔汀","米斯特汀","圣剑","聖劍","圣枪","チーフノーツデザイナー","hujisheng","hjs","misituoerting","mistilteinn","mist"]],[["みぞれヤナギ","みぞれやなぎ","みぞれ堕ナギ","みぞれとやなぎ","みぞれとレモン","わるいことするみぞれ","この譜面はみぞれの提供","「みぞれ","ヤナギ・リコイル","前方不注意ヤナギ","柳の枝に霙なし","Mizore","Mizo[r]e","mizoRequiem","nelge-fondue"],["salix","MIZ","nelge-fondue","\"M.Y.\" heartbeat is spinning around my head.","“M.Y.” heartbeat is spinning around my head.","mizoRequiem...","mizoRequiem…","Mizo[r]e -Trinity-","「みぞれ","ヤナギ・リコイル","前方不注意ヤナギ","柳の枝に霙なし","\"Goodbye\" - Morpho, Mizore"],["みぞれヤナギ","霙柳","雪柳","雨夹雪柳","柳","yingliu","xueliu","mizoreyanagi","mizore","yanagi","salix","nelge-fondue","MIZ"]],[["そらいろカリン","空色かりん","空色バーニングラブ☆Karin","ぱくぱくカリン"],["AMN feat.空色かりん","AMN feat. 空色かりん","空色バーニングラブ☆Karin","ぱくぱくカリン","千夏ふるぱわーーー！","-Shining Notes of the SeelischScore-"],["そらいろカリン","空色卡琳","空色花梨","天蓝卡琳","小彩","卡琳","kongsekalin","kalin","sorairokarin","sorairo","karin"]],[["ミニミライト","ミニミリーダー","ピリ辛勇者ミニミ","上から見たミニミ","†ミニミ","みにみとあろえ","MinimiLight","Minimi Light","Twinrook","TwinDeaD LighT","ずんだライト","嵐を呼ぶみーちゃん","obj:mnnn","THE IVORY LIGHT","Adverse Light","残業!!!!譜面ボーイ"],["Twinrook","Twinrook.","Twinrook Xrodiena","Twinrook -Live Happy!!-","BELiZHEL & Twinrook","CODE:Twinrook vs CODE:Ragnarok","TwinDeaD LighT@Revenge Bash","MinimiLight vs BlackSoft","obj:mnnn","ずんだライト","嵐を呼ぶみーちゃん","THE IVORY LIGHT","Adverse Light","残業!!!!譜面ボーイは帰れま1000!!!!","残業!!!!譜面ボーイズは帰れま1000!!!!","全世界共通押し直し選手権","パンケーキの山…!?","ニャーーーッ！！！","逆風オールバック","横風オールバック","痛風オールバック","MSИ-006"],["ミニミライト","迷你光","米尼米","323","三二三","sanersan","双塔","雙塔","双车","miniguang","mnm","minimi","minimilight","Twinrook","CODE:Twinrook","obj:mnnn","BlackSoft"]],[["Techno Kitchen","Techno kitchen","Techno Kithen","Techno K!tchen","techno*kitchen","TEKNOKITCHEN","テクノ★キッチン","テクノキッチン","ひとりでキッチン","イーグルキッチン","wonder*","Technologie","Die Kuche","Die kuche","Die Küche","てーちゃんとくーちゃんとのーちゃん"],["wonder*","Techno Kitchen vs wonder*","wonder* vs Techno Kitchen","wonder* vs Techno kitchen","Die Kuche","Die kuche","Die Küche","Die Küche†","てーちゃんとくーちゃんとのーちゃん","Technologie","Techno Kithen","TEKNOKITCHEN 1796","ひとりでキッチン","イーグルキッチン","【せーい","Bad Tapple!!","The Concept of Bomb","ダメージノーツが来たら避けよう！","DJ-BOMB","HOLDから指を離すな！"],["Techno Kitchen","科技厨房","科技廚房","电音厨房","厨房","廚房","TK","kejichufang","chufang","technokitchen","kitchen","wonder*"]],[["すきやき","奉行","吸きや鬼奉行","すき山 誠十行","す き や き 奉 行","Sukiyaki","SukiyakY","SUKIYAKI","SUKIYAKY","5UK1Y4KI","A Lucidness","Magistrate","Magistr4te","ETARTSIGAM","Sacrifice","SacrIfIce","Sacrlflce"],["A Lucidness","A Lucidness vs すきやき奉行","Magistrate vs A Lucidness","The Magistrate","The Magistrate vs SUKIYAKI","Magistrate -for KoP2020-","Magistrate -For KoP2020-","[THE_MAGISTRATE]","Magistr4te","【Ex】Magistr4te","ETARTSIGAM","SacrIfIce","CODE:SacrIfIce","CODE:Sacrlflce","SacrIfIce vs Ragnarok","Sacrifice vs Ragnarok","5UK1Y4KI Magistrate","SUKIYAKYPSIS JOHANNIS","SukiyakY fused with HABaKURO","吸きや鬼奉行","すき山 誠十行","自然の脅威が君に襲い掛かる！","｜とう｜たく｜うつ｜べし｜","from EMOTIONAL SENSE","割るしかない、このWAVEに","真・タオルの準備はOK?","ワリワリパッションSP(超上級)","TAPの脅威が君に襲い掛かる！","蟹からの挑戦状"],["すきやき奉行","寿喜烧奉行","壽喜燒奉行","寿喜烧","奉行","shouxishao","fengxing","sukiyaki","sukiyakibugyou","bugyou","A Lucidness","Magistrate","Sacrifice","CODE:Sacrifice","ETARTSIGAM"]],[["Moon Strix","MOON STRIX","MOON STRiX","Moon StriX","Moon*Strix","Moon Striq","Moon StriGX","mnooze strix","Moonも無ェ Strixも無ェ","ムーンストリックス","すとりっくす","月梟","謎の金髪梟","フクロウ","ふくろう","六次元モーター","Six Dimensio'N' Motor","Damnation","Luna Nemesis"],["六次元モーター","Six Dimensio'N' Motor","月梟 as 六次元モーター","黒き翼Moon Strix vs 白き翼六次元モーター","六次元モーター vs Moon Strix","CatastroPhe VS Damnation","MTO-XXX:Luna Nemesis","∋○○И ＄＋Я１><","∈〇〇И $+Я1><","M■o◆ S■r◆x","mnooze strix","Moon Striq","Moon StriGX-04","月梟","音楽的同位体 月梟","月梟 -Moon Strix-","堕天使《月梟》†vs† 熾天使《月梟》","えころじがやってきたぞっ with 謎の金髪梟","食う寝るふくろう","炎のフクロウ","わくわくフクロウ探検隊","フクロウとダイナミック自演ズ","フクロウ饅頭号","ふくろう大家族","二代目支配人フクロウ","CHUNITHM第16話 殺人レコード恐怖のMASTER"],["Moon Strix","月枭","月梟","猫头鹰","貓頭鷹","六次元马达","六次元馬達","六次元","yuexiao","yx","maotouying","moonstrix","strix","六次元モーター","Six Motor","Damnation","Luna Nemesis"]],[["Redarrow","redarrow","REDARROW","レッドアロー","レドアロ","赤矢","赤い矢","Rockarrow","Devil Arrow","Rainbow:Arrow","Red→→→Arrow","RED IMPACT","Red+Lemon"],["Rockarrow","Devil Arrow","Little Devil Arrow","Rainbow:Arrow","Red→→→Arrow","RED IMPACT","Red+Lemon","dj JAKO meets DJ REDARROW","謎を呼ぶ赤い矢","物凄いULTIMAで赤矢が物凄い譜面","ひと目で尋常でない赤い矢だと見抜いたよ","レドアロせんせえ","【HARMONY奏でよう","私と勝負だよ！","遊んであげるわ","覚悟しなさい！！"],["Redarrow","红箭","紅箭","红箭头","紅箭頭","赤矢","hongjian","hongjiantou","chishi","redarrow","red"]],[["Revo@LC","Revo＠LC","Re:vo@LC","Revo2LC","Revo★LC","Revo☆MYK","Revo☆梨沙P","Revo@ぽか旦那","Revo@充電切れ","Revo＠充電切れ","Revo@雪","Revo@六天場","Revoプロデューサー","RevorioN","覚醒者Revo","れぼしゃま","レヴォ・アット・エルシィ"],["CLoveR","れぼしゃま","RevorioN","覚醒者Revo","Revoプロデューサー","レヴォ・アット・エルシィ・煌","しばらくお待ち下さい。"],["Revo@LC","Revo","四叶草","四葉草","Clover","CLoveR","れぼ","revo","revolc","clover","siyecao"]],[["rioN","rio -N-","rioNNNNNN","RevorioN","Hype-rioN","りお松"],["rio -N-","Hype-rioN","Help me, rioNNNNNN!!","RevorioN","墨染のrioN","少し楽しくなるrioN","りお松"],["rioN","rion","里昂"],["じゃこレモン respect for rioN"]],[["Jack","JaCk","Queen J.A.Q.","BlazinG JAQ","切裂きジャック","じゃっく組長"],["Jack","Jack TP","Jack Assault X","[!!DataJaCk!!]","[SS4]Jack＠フルHGG蛇","[SS4]Jack@フルHGG蛇","Phantom Jack",".jack//Roots","Queen J.A.Q.","Queen J.A.Q. VS Freedom C.A.T.","BlazinG JAQ","切裂きジャック◆","じゃっく組長＆猫魚亭ぴちねこ","Ruby vs Jack","Revo@LC vs Jack","Jack vs Moon Strix","すきやき奉行 ＋ Jack","すきやき奉行 + Jack","某S氏(Hr) vs Jack(Hr)","Jack supported by ロシェ@ペンギン","Jack supported by écologie"],["Jack","杰克","傑克","南野優樹","南野优树","JAQ","Queen J.A.Q.","じゃっく","jieke","jack","jaq"],["R-BLACKJACK","JACKY LEMON"]],[["小鳥遊","小鳥 遊","たかなし","たけなしさん","TAKANASHI","Phoenix","PhOEnIx","PhOEnlx","PhoeniX","phoenix","PHOENIX","Queen P.H.X.","フェニックスレッド"],["⊥∀K∀И∀2HI2∀И","Op.hx","Phoenix","PhOEnIx","PhOEnlx","t+phoenix","with Phoenix","PhoeniX JAPAN","Queen P.H.X.","FIGHT ACT ITEM ♥PHOENIX","Phoenix vs Redarrow","Mistilteinn -Phoenix-","[チュウニ学園] フェニックスレッド","【暴龍天","【CHUNITHM","たかなしさん","たかなし!!","たか☆なし","たけなしさん"],["小鳥遊さん","小鸟游","小鳥遊","不死鸟","不死鳥","凤凰","鳳凰","xiaoniaoyou","xny","takanashi","Phoenix","phx"]],[["譜面-100","国道-100","大入道-100","遊び-100","-100号ちゃん","譜百ボーイズ","通信売百号","通信売□■","Op.-C","Opus Negativus Centum","C0DE FF9C","Hyphen Hecto","DJ #-100"],["Op.-C","Opus Negativus Centum","C0DE FF9C","Hyphen Hecto Philharmonic Orchestra","DJ #-100","通信売百号","通信売□■","国道-100号","大入道-100号","譜面-100ミ","譜面-100ンゴ","譜面-100号号号","譜面-100号ですから","譜百ボーイズからの挑戦状","食う寝る遊ぶ-100号ちゃん","全国共通リズム感テスト",".K.K.B.K.K.B.B"],["譜面-100号","谱面-100号","100号","100號","负100号","負100號","-100号","百号","糟谷将吾","糟谷將吾","100hao","yibaihao","fumen100","fumen-100","Op.-C","C0DE FF9C","Hyphen Hecto"]],[["はっぴー","ハっぴー","ぱっぴー","ルンパッピー","は！っぴー","はッとしてぴー源郷","イヌハッピー","イヌリアン","イヌイヌ","イヌネリ","いぬいぬ","いぬなのに","いぬううう","Sampling Beginners いぬ","犬は！","犬の譜面","犬の大きい方","犬のバーゲンセール","自然の犬","身の丈知った犬","ぶった切る犬","指押苦手犬","犬はAIR","舞う犬","H.P.犬","UP DOG","↑B↓AY↑L犬","犬川ぶくぶ","狛犬(幸)","駄犬","漆黒の犬","Petit Dog","ワンマーニ","Hiroyuki Cucumber Harada","動物楽団(イヌ＆ペンギン＆ネコ)"],["Happy Party!","VIVA HAPPY","egoistic happy","FUME.N>sleeping happy_","happi- ha syaberenai","happi- ha shaberenai","Hiroyuki Cucumber Harada works","Hiroyuki Cucumber Harada Works","【自称","（締切を）ぶった切る","イヌネリ","ワンマーニ","Petit Dog's","狛犬(幸)","アナタ駄犬デスね？","島中作家　犬川ぶくぶ","SSR煉獄より生まれし漆黒の犬","はッとしてぴー源郷","魔法少犬ぱっぴー☆","頭お菓子なるは！っぴー"],["はっぴー","哈皮","狗","狗狗","小狗","犬","快乐狗","原田ひろゆき","原田博之","緑風 犬三郎","绿风犬三郎","hapi","gou","happy","happi","harada","inu"]],[["ものくろっく","もの♂くろっく","もの☆くろっく","ものくろとあそぼ","ものぽんず","モノクロデイズ","白黒時計","スケベクロックちゃん","monoclock","Gigalomonoclocks","xmxoxnxoxcxlxoxcxkx","Δ.LIZ"],["一ノ瀬 リズ","一ノ瀬リズ","Δ.LIZ","|v|0/V0<[_0<|X","xmxoxnxoxcxlxoxcxkx","白黒時計の貴重な〇〇シーン","ものぽんず＊","モノクロデイズ","スケベクロックちゃん","ものくろとあそぼ!!","Gigalomonoclocks"],["ものくろっく","黑白钟","黑白鐘","黑白时钟","单色时钟","一之濑莉兹","一ノ瀬 リズ","heibaizhong","hbz","monoclock","ichinoseliz","liz"]],[["サファ太","サファタ","超サファ的","譜面戦士サフ","SaFaRi"],["ZONE:SaFaRi vs. CODE:Ragnarok","譜面戦士サフ","超サファ的譜面記","ずんずんサファタ"],["サファ太","萨法太","薩法太","萨法里","沙法太","safata","safari","ZONE:SaFaRi","sft"]],[["某S氏","某♥S氏","某S「シー」","某C氏","某R氏","某愚氏","某神S郎","某⑨氏","エスシ・プリズムリバー","聖S氏","半人半霊のS氏","S氏の煙","S氏独尊","S氏が物凄い","いたS氏"],["某C氏「らんしゃまあああああああ」","某R氏「ちぇえええええええん」","某愚氏","某神S郎","某⑨氏","某S「シー」","某♥S氏","エスシ・プリズムリバー","聖S氏","半人半霊のS氏","月まで届け、S氏の煙","天上天下S氏独尊！","物凄いスライドでS氏が物凄い譜面","その辺にいたS氏"],["某S氏","某s氏","某S","S氏","s氏","mousshi","bousshi","bous"]],[["écologie","ecologie","écologle","éco3r","écoroだー","えころじがやってきたぞっ","Technologie"],["écologle","éco3r","écoroだー！","えころじがやってきたぞっ with 謎の金髪梟","Technologie"],["écologie","ecologie","生态","生態","环保","環保","én","shengtai","huanbao","ecoro"]],[["イノシカ提灯","inoshika-Morpho","bloody-morpho","tachyonic-Morph∅","転生したら提灯だった"],["inoshika-Morpho","bloody-morpho","tachyonic-Morph∅","[MONSTER] VS [MORPHO]","\"Goodbye\" - Morpho, Mizore","はぁ「転生したら提灯だった」"],["イノシカ提灯","猪鹿提灯","豬鹿提燈","提灯","提燈","猪鹿蝶","闪蝶","zhulutideng","tideng","inoshika","morpho"]],[["夕凪アロエ","アロエちゃん","レモンとアロエ","みにみとあろえ","aloe.chr","Aloe Arborescens","Data41o3"],["aloe.chr","Aloe Arborescens","[!!Data41o3!!]","レモンとアロエ","みにみとあろえ","物凄いじゃこっとるアロエちゃん"],["夕凪アロエ","夕凪芦荟","夕凪蘆薈","芦荟","蘆薈","luhui","xizhiluhui","yunagialoe","aloe"]],[["Emerald","エメラルド","エメリャルド","eme*rald","eme＊rald","譜人エメーラ"],["エメラルド星人","エメラルド温泉","エメリャルド","プレミアムエメラルデー","eme*rald","eme＊rald","【CHUNITHM】譜人エメーラ【Emerald】"],["Emerald","祖母绿","祖母綠","翡翠","绿宝石","綠寶石","zumulv","feicui","emerald"]],[["如月 ゆかり","如月ゆかり","狂気のゆかり","永遠のゆかり","Club Yukari","食う寝る遊ぶゆかりちゃん"],["如月ゆかりの消失","狂気のゆかり","永遠のゆかり","Club Yukari in Oh Hit Lucky","食う寝る遊ぶゆかりちゃん"],["如月 ゆかり","如月ゆかり","如月缘","如月緣","如月紫","ruyueyuan","kisaragiyukari","yukari"]],[["LabiLabi","lAbilabI","ラビラビホリック","Labi師匠","ascribable ALL","Baa Deb Fee Hot Silk Nil Tor"],["ascribable ALL it","ascribable ALL It","Baa Deb Fee Hot Silk Nil Tor","Labi師匠[小鳥遊.]","ラビラビホリック","右肩が激しく鼓動するLabiLabi","右肩が激しく鼓舞するLabiLabi"],["LabiLabi","拉比拉比","兔子","Flat","labilabi","labi"]],[["玉子豆腐","玉子どうふ","玉子が豆腐","タマゴのお考え","玉子星からの物体","たまごのーと"],["タマゴのお考え","タマゴのお考え、","玉子星からの物体ＴＯＦＵ","＋ 玉子どうふ EX","NOTES DESIGNER＋ 玉子どうふ EX","玉子が豆腐れしゅごいぃのぉおおょぉぉぅ!!","たまごのーと"],["玉子豆腐","鸡蛋豆腐","雞蛋豆腐","日本豆腐","蛋豆腐","yuzidoufu","jidandoufu","tamagodofu","tamago"]],[["DP皆伝"],["チャン@DP皆伝","チャン@DP皆伝からのメリークリスマス","チャン＠ちっちゃなドキドキ皆伝","チャン@ちっちゃなドキドキ皆伝","チャン@16kf.゜ω゜","チャン@16kf.° ω°"],["チャン@DP皆伝","DP皆传","DP皆傳","陈皆传","昌皆传","dpkaiden","chandp","chan"]],[["翠楼屋","SUILOUYA","ス゜イロ゜ウヤ゜","ス°イロ°ウヤ°"],["SUILOUYA　COLORS","SUILOUYA COLORS","ス゜イロ゜ウヤ゜","ス°イロ°ウヤ°","翠楼屋 Re:Dive"],["翠楼屋","翠樓屋","suilouya","slw"]],[["みそかつ侍","MiSOKATSU","ウムウム侍","cotelette samurai"],["cotelette samurai","ウムウム侍","MiSOKATSUもそう思います"],["みそかつ侍","味噌猪排武士","味噌豬排武士","猪排武士","炸猪排武士","zhupaiwushi","misokatsu","misokatsusamurai"]],[["緑化委員長","緑鹿委員長","緑化グリーンマウンテン","緑化支配人代行","りょっかとレモン"],["緑鹿委員長","緑化グリーンマウンテン","緑化支配人代行","りょっかとレモン","緑化委員長・改 supported by †M†"],["緑化委員長","绿化委员长","綠化委員長","绿化","绿鹿委员长","lvhuawyz","lvhua","ryokka"]],[["透明絵具","透明ゾンビ・デ・ダンス"],["透明ゾンビ・デ・ダンス"],["透明絵具","透明颜料","透明顏料","透明画具","toumingyanliao","toumeienogu"]],[["鳩ホルダー","鳩鳩鳩のホル連単"],["鳩鳩鳩のホル連単"],["鳩ホルダー","鸽子","鴿子","鸽子支架","鸽夹","gezi","hatoholder","hato"]],[["Luxizhel","BELiZHEL"],["BELiZHEL & Twinrook","BELiZHEL & MANJi Man"],["Luxizhel","BELiZHEL","ルシエル","路西耶尔","卢西埃尔","luxizhel","belizhel","rushieru"]],[["Clematis"],[],["Clematis","铁线莲","鐵線蓮","克莱玛蒂斯","tiexianlian","clematis"]],[["mai-Star"],[],["mai-Star","maistar","舞萌之星"]],[["鈴木さん"],[],["鈴木さん","铃木","鈴木","铃木先生","lingmu","suzuki","suzukisan"]],[["うさぎランドリー"],[],["うさぎランドリー","兔子洗衣","兔子洗衣店","兔洗衣","tuzixiyi","usagilaundry","laundry"]],[["ウミウシぷりん"],[],["ウミウシぷりん","海牛布丁","海兔布丁","hainiubuding","umiushipurin"]],[["あまくちジンジャー"],[],["あまくちジンジャー","甜姜","甜薑","甘口姜","甜味姜","tianjiang","amakuchiginger","ginger"]],[["シチミヘルツ"],[],["シチミヘルツ","七味赫兹","七味赫茲","七味","qiweihezi","qiwei","shichimihz","shichimi"]],[["Meteian"],[],["Meteian","メティアン","梅蒂安","meteian"]],[["Ruby"],["Ruby supported by ミストルティン","Ruby vs Jack","Ruby vs DJ CaT"],["Ruby","红宝石","紅寶石","hongbaoshi","ruby"]],[["ぷれあらんす"],[],["ぷれあらんす","purearansu"]],[["ちょむ"],[],["ちょむ","tyomu","chomu"]],[["羽田の白い彗星","原D"],["制作・ロシェ 監修・原D ＆ Nameless One"],["原D(羽田の白い彗星)","原D","原俊史","羽田の白い彗星","羽田的白色彗星","白彗星","yuand","harad"]],[["Violetta","VIoletta","violetta"],["CODE:Violetta","VIoletta","violetta","Violetta + ω","Violetta+ω","MONSTER vs Violetta","Violetta vs MONSTER","Violetta VS MONSTER","Ragnarok vs Violetta","Violetta vs Ataraxia"],["Violetta","CODE:Violetta","ヴィオレッタ","紫罗兰","紫羅蘭","维奥莱塔","ziluolan","violetta"]],[["Ragnarok","Raararok"],["Ragnarok","Ragnarok vs Violetta","ZONE:SaFaRi vs. CODE:Ragnarok","SacrIfIce vs Ragnarok","Sacrifice vs Ragnarok","CODE:Twinrook vs CODE:Ragnarok","Ataraxia vs Ragnarok","Ataraxia vs Raararok"],["Ragnarok","CODE:Ragnarok","ラグナロク","诸神黄昏","諸神黃昏","拉格纳洛克","zhushenhuanghun","ragnarok"]],[["Ataraxia","Atarixia"],["Ataraxia","Ataraxia -For KoP7th-","Atarixia -For KOP 7th-","Emperor vs Ataraxia","Violetta vs Ataraxia","Ataraxia beyond the horizon","Ataraxia vs Ragnarok","Ataraxia vs Raararok"],["Ataraxia","アタラクシア","不动心","不動心","阿塔拉克西亚","ataraxia"]]];
const CREATOR_CHART_OVERRIDES143={"59:4":[[4],[],"Welcome to CHUNITHM 10th anniv!"],"63:3":[[2,12,8],[],"譜面ボーイズからの挑戦状"],"90:3":[[16],[],"Op.-C"],"105:3":[[17],[],"【自称"],"159:4":[[1,11,2,4,0,3],[],"SEGA Fumen Unit[B.]"],"180:3":[[2,8,12,1],[],"譜面ボーイズからの挑戦状"],"201:3":[[2,8,25,12,1],[],"譜面ボーイズからの挑戦状"],"219:3":[[16,8,10,12,2,25,1],[],"譜百ボーイズからの挑戦状"],"226:3":[[13,20,36,14,17,28],[],"maimai譜面ボーイズ"],"248:3":[[8],[],"Die kuche"],"256:3":[[8],[],"てーちゃんとくーちゃんとのーちゃん"],"258:3":[[1],[],"CODE:CatastroPhe"],"298:4":[[16],[],"通信売百号"],"318:4":[[23],[],"[!!Data41o3!!]"],"331:4":[[1],[],"紅き鳳凰伝説を語り継しカタストロフィ"],"383:3":[[2,14,10,8,1,16],[],"チュウマイコラボユニット"],"407:3":[[4,2,18,8,10],[],"譜面ボーイズからの挑戦状"],"433:3":[[17],[],"（締切を）ぶった切る犬"],"464:3":[[14,12,1,15,8],[],"譜面ボーイズからの挑戦状"],"465:3":[[1],[],"CatastroPhe \"-UNIVERSE-\""],"466:3":[[10],[],"MTO-XXX:Luna Nemesis"],"471:3":[[15],[],"【暴龍天"],"472:3":[[26],[],"ascribable ALL It"],"499:3":[[20,28,14,17,27,26,15],[],"maimai譜面ボーイズからの挑戦ﾝ|犬"],"502:3":[[12],[],"CLoveR"],"548:3":[[15],[],"⊥∀K∀И∀2HI2∀И"],"552:3":[[10,26,9,18,1,4],[],"譜面ボーイズからの挑戦状"],"559:3":[[1],[],"MSИ-00100"],"615:3":[[10],[],"MTO-XXX:Luna Nemesis"],"618:3":[[8,10,1,15],[],"譜面ボーイズからの挑戦状 -新約譜面創世記-"],"637:3":[[17],[],"Hiroyuki Cucumber Harada works"],"669:3":[[26],[],"Baa Deb Fee Hot Silk Nil Tor"],"676:3":[[1],[],".__. .. __.. __.. .. _._. ._ _"],"678:4":[[3],[],"APOCALYPSIS ENSIS"],"713:3":[[0,9,24,4],[],"譜面ボーイズからの挑戦状"],"784:3":[[2,18,12,16],[],"奏坂学園 音撃譜面部からの挑戦状"],"787:3":[[4,9],[],"【Fires"],"788:3":[[1,8,4,21,0,10],[],"チュウニ譜面ボーイズの反逆"],"831:3":[[16,1],[],"DJ #-100"],"852:3":[[16],[],"Hyphen Hecto Philharmonic Orchestra"],"890:3":[[17],[],"ワンマーニ"],"964:3":[[10],[],"CHUNITHM第16話 殺人レコード恐怖のMASTER"],"974:3":[[8],[],"【せーい"],"982:3":[[1,10],[],"CatastroPhe VS Damnation"],"997:3":[[1],[],"黒猫、旧支配者"],"1012:3":[[1],[],"R-BLACKJACK"],"1040:3":[[11],[],"【HARMONY奏でよう"],"1055:3":[[3],[],"羅波露斯"],"1063:3":[[3],[],"葉 芭穐莉"],"1079:3":[[0],[],"[＜＞|7&:]\\/[＜＞＜\\＞57&12"],"1085:3":[[46,8,9,11,21,10,4,3,19,1,12,0,15,2],[],"ゲキ*チュウマイ Fumen Team"],"1086:3":[[8,3,2,11,0,15],[],"譜面ボーイズからの祈り -Pray for \"JUSTICE\"-"],"2039:3":[[18],[],"|v|0/V0<[_0<|X"],"2041:3":[[3],[],"羅叢雲剣"],"2064:3":[[10],[],"∈〇〇И $+Я1><"],"2065:3":[[16],[],"Op.-C"],"2099:3":[[0,2,3,8],[],"Don't Fight Chuni Fumen Boys"],"2132:3":[[15],[],"【CHUNITHM"],"2134:3":[[0],[],"MTO-XXX:Lem Nemesis"],"2140:3":[[15],[],"Op.hx"],"2142:2":[[18]],"2142:3":[[15,11,4]],"2161:3":[[2,0,3,11,15],[],"SHOW ME YOUR \"POTENTIAL\" -For KoP The 3rd-"],"2183:3":[[3],[],"羅波露斯"],"2208:3":[[9],[],"ETARTSIGAM"],"2236:3":[[2],[],"R.@.P."],"2240:3":[[8,10,4,2],[],"譜面ボーイズからの挑戦状 -Legends-"],"2241:3":[[15,0,3,11],[],"譜面ボーイズからの挑戦状 -Revolutions-"],"2263:3":[[3],[],"斬っぽいな"],"2283:3":[[18],[],"白黒時計の貴重な〇〇シーン"],"2286:3":[[3],[],"爆仙破々"],"2290:3":[[31,4],[],"緑化委員長・改 supported by †M†"],"2333:3":[[0],[],"J.J.L.L.J.L.L."],"2353:3":[[30],[],"cotelette samurai"],"2354:3":[[16],[],"Opus Negativus Centum"],"2358:3":[[4,15,8,10,2,12,11,0,3],[],"watch?v=HiSAVRDX3c0"],"2384:3":[[0],[],"XXX:THE MONSTER"],"2397:3":[[16],[],"C0DE FF9C"],"2399:3":[[3],[],"羅雷切"],"2400:3":[[4,11,2,0],[],"譜面ボーイズからの挑戦状"],"2407:3":[[0,47],[],"MONSTER vs Violetta"],"2413:3":[[7,0,4,2],[],"ミニミライト"],"2416:4":[[0,4],[],"WHITE WINTER NOTES"],"2450:3":[[2,7,4,3,0],[],"合作だよ"],"2477:3":[[7,2,4,0,5],[],"One øf Chuni Fumen Boys"],"2486:3":[[0],[],"⌋ДΚΟ＜ε∈ΟИ"],"2497:2":[[0],[],"じゃこレモン"],"2497:3":[[33],[],"鳩ホルダー"],"2498:2":[[5],[],"みぞれヤナギ"],"2498:3":[[0],[],"天才科学者じゃこレモン"],"2499:2":[[6],[],"そらいろカリン"],"2499:3":[[18],[],"ものくろっく"],"2521:3":[[5],[],"salix"],"2525:3":[[3],[],"Blade of Justice"],"2531:3":[[0],[],"SEGA Fumen Man"],"2534:2":[[2],[],"ロシェ@ペンギン"],"2534:3":[[5],[],"みぞれヤナギ"],"2535:3":[[7],[],"obj:mnnn"],"2545:3":[[19],[],"譜面戦士サフ"],"2568:3":[[17],[],"イヌネリ"],"2570:3":[[2],[],"CODE:Emperor"],"2580:3":[[5],[],"“M.Y.” heartbeat is spinning around my head."],"2582:3":[[47,0],[],"Violetta VS MONSTER"],"2586:3":[[32],[],"透明ゾンビ・デ・ダンス"],"2589:3":[[18],[],"xmxoxnxoxcxlxoxcxkx"],"2611:3":[[2],[],"匿名R＠P"],"2620:3":[[3],[],"Remnants of Blade"],"2621:3":[[3],[],"Mystery Blade"],"2635:3":[[0],[],"J.K.L."],"2648:3":[[2,49],[],"Emperor vs Ataraxia"],"2651:3":[[0],[],"Monster -FINAL JUDGMENT-"],"2652:3":[[7,2,35,4,23,0,5,3],[],"譜面ボーイズからの挑戦状"],"2673:3":[[7],[],"嵐を呼ぶみーちゃん"],"2688:3":[[5],[],"MIZ"],"2692:3":[[3],[],"剣技「気炎万丈の刃」"],"2695:3":[[7],[],"Adverse Light"],"2696:3":[[3],[],"The Tempest Blade"],"2704:3":[[0],[],"ι”ャ⊇∠E・/"],"2722:3":[[7],[],"残業!!!!譜面ボーイは帰れま1000!!!!"],"2782:3":[[3],[],"Elastic Blade"],"2802:3":[[3,2,0,4,5],[],"譜面ボーイズからの挑戦状"],"2804:3":[[3],[],"Blade of Witch"],"2817:4":[[6,0,3,2],[],"ポコポコヘルメット団"],"2826:3":[[7],[],"THE IVORY LIGHT"],"2831:3":[[3],[],"βλαδε"],"2849:3":[[2],[],"пингвин"],"2905:3":[[7],[],"obj:mnnn"],"2906:3":[[3],[],"Junk Blade"],"2907:3":[[23],[],"Aloe Arborescens"],"2913:3":[[18],[],"Δ.LIZ"],"2917:3":[[5],[],"nelge-fondue"],"2926:3":[[3],[],"リキバハノミア"],"2945:2":[[6],[],"そらいろカリン"],"2946:2":[[5],[],"みぞれヤナギ"],"2947:2":[[2],[],"ロシェ＠ペンギン"],"2949:3":[[1,23],[],"Thank you for 10 years of CHUNITHM"],"2955:2":[[2],[],"ロシェ＠ペンギン"],"2967:0":[[22,3]],"2972:3":[[34,0],[],"BELiZHEL & MANJi Man"],"2978:3":[[7],[],"MinimiLight vs BlackSoft"],"2999:0":[[22,3]],"3025:3":[[22],[],"tachyonic-Morph∅"],"3046:3":[[0,22],[],"[MONSTER] VS [MORPHO]"],"3051:2":[[19],[],"?"],"3051:3":[[0],[],"?"],"3057:3":[[23],[],"aloe.chr"],"3058:3":[[22],[],"bloody-morpho"],"3067:2":[[0],[],"?"],"8020:5":[[16],[],".K.K.B.K.K.B.B"],"8024:5":[[2,12,16,1,37,8],[],"チュウニ譜面ボーイズ"],"8025:5":[[1,2],[],"せりなとなずながあーりんに助けを求める話"],"8053:5":[[2,10,8,25,12],[],"チュウニ譜面ボーイズ"],"8078:5":[[1],[],"わしがつるぺったんな話"],"8084:5":[[16],[],"全国共通リズム感テスト"],"8091:5":[[2],[],"『パーリナイ2(祭)』でお披露目した譜面だよ"],"8116:5":[[1],[],"イロドリミドリで一番強いやつの話"],"8124:5":[[9],[],"自然の脅威が君に襲い掛かる！"],"8146:5":[[1],[],"イロドリミドリ・ラジオドラマ第101話"],"8180:5":[[1],[],"イロドリミドリ セカンドシーズン・第13.1話"],"8198:5":[[0],[],"巫女みcosmos"],"8204:5":[[9],[],"from EMOTIONAL SENSE"],"8215:5":[[11],[],"私と勝負だよ！"],"8220:5":[[2],[],"○ソ譜面三銃士を連れてきたよ"],"8230:5":[[9],[],"｜とう｜たく｜うつ｜べし｜"],"8233:5":[[2],[],"Cosmic Velocity"],"8251:5":[[6],[],"千夏ふるぱわーーー！"],"8254:5":[[2],[],"■■■■■■■■■■■■"],"8255:5":[[2],[],"SINGLE CHALLENGE"],"8256:5":[[6],[],"-Shining Notes of the SeelischScore-"],"8257:5":[[2],[],"徳の力"],"8263:5":[[7],[],"全世界共通押し直し選手権"],"8274:5":[[7,1],[],"©2024 CHUNITHM"],"8282:5":[[7,1],[],"MSИ-006"],"8283:5":[[7],[],"逆風オールバック"],"8284:5":[[7],[],"横風オールバック"],"8285:5":[[7],[],"痛風オールバック"],"8289:5":[[2],[],"光る汗が弾け飛ぶ"],"8297:5":[[7],[],"パンケーキの山…!?"],"8302:5":[[7],[],"ニャーーーッ！！！"]};
const SHORT_EXACT_TOKENS143=new Set(["3r2","45","a4","ado","aoi","aran","arm","chu","ck","cosmo","eb","eba","eoll","esti","etia","eve","giga","gram","hiro","ice","junk","kai","kemu","kien","kz","laur","leaf","lime","m2u","mair","masaki","miz","monaca","naoki","nm","noma","norn","pan","ryo","ryu","shiki","sta","sysf","tag","tg","uma","uno","usao","wa","wac","xi","yaca","yksb","zekk","zun"]);

function creatorName103(value){return String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');}
function creatorTokens143(value){
 const raw=String(value||'').normalize('NFKC').trim();
 if(!raw)return [];
 const out=[];
 for(const part of raw.split(CREATOR_TOKEN_SPLIT143)){
  const n=creatorName103(part);
  if(n)out.push(n);
 }
 return out;
}

// Pre-compile normalized indexes once at module load for O(1)/sub-millisecond search across 5,700+ charts.
let CREATOR_ARTIST_IDX143=[];
const CREATOR_ARTIST_EXACT_MAP143=new Map();
let CREATOR_COLLAB_IDX143=[];
let CREATOR_DESIGNER_IDX143=[];
const CREATOR_DESIGNER_EXACT_MAP143=new Map();
let CREATOR_PROTECT_TERMS222=[];
let CREATOR_NUMERIC_ALIASES222=[];

function buildCreatorIndexes222(creatorOverrides=null){
 const items=creatorOverrides&&typeof creatorOverrides==='object'?(creatorOverrides.items||creatorOverrides):{};
 CREATOR_ARTIST_EXACT_MAP143.clear();
 CREATOR_DESIGNER_EXACT_MAP143.clear();
 const splitArtistIdentities=(rawList,baseExactSet)=>{
  const names=[],exact=[];
  for(const raw of rawList){
   const n=creatorName103(raw);
   if(!n)continue;
   if(baseExactSet.has(n)||(/^[a-z0-9]+$/.test(n)&&(n.length<=3||SHORT_EXACT_TOKENS143.has(n))))exact.push(n);
   else names.push(n);
  }
  return {names,exact};
 };
 CREATOR_ARTIST_IDX143=CREATOR_ARTISTS143.map((rec,idx)=>{
  const ov=items['artist:'+idx];
  if(ov?.deleted)return {idx,names:[],exact:[],excludes:[],allTerms:[]};
  const baseExactSet=new Set((rec[1]||[]).map(creatorName103).filter(Boolean));
  const rawIdentities=Array.isArray(ov?.identities)?ov.identities:[...(rec[0]||[]),...(rec[1]||[])];
  const rawAliases=Array.isArray(ov?.aliases)?ov.aliases:(rec[2]||[]);
  const {names,exact}=ov?.identities?splitArtistIdentities(rawIdentities,baseExactSet):{names:(rec[0]||[]).map(creatorName103).filter(Boolean),exact:(rec[1]||[]).map(creatorName103).filter(Boolean)};
  const excludes=(rec[3]||[]).map(creatorName103).filter(Boolean);
  const allTerms=[...rawIdentities,...rawAliases,...(ov?.name?[ov.name]:[])];
  return {idx,names,exact,excludes,allTerms};
 });
 CREATOR_COLLAB_IDX143=CREATOR_COLLABS143.map((rec,idx)=>{
  const ov=items['penname:collab:'+idx];
  if(ov?.deleted)return {names:[],members:[],aliases:[]};
  return {
   names:(Array.isArray(ov?.identities)?ov.identities:(rec[0]||[])).map(creatorName103).filter(Boolean),
   members:rec[1]||[],
   aliases:Array.isArray(ov?.aliases)?ov.aliases:(rec[2]||[])
  };
 });
 CREATOR_DESIGNER_IDX143=CREATOR_DESIGNERS143.map((rec,idx)=>{
  const ov=items['designer:'+idx];
  if(ov?.deleted)return {idx,names:[],exact:[],excludes:[],allTerms:[]};
  const baseSubSet=new Set((rec[0]||[]).map(creatorName103).filter(Boolean));
  const baseExactOnlySet=new Set((rec[1]||[]).map(creatorName103).filter(n=>n&&!baseSubSet.has(n)));
  const rawIdentities=Array.isArray(ov?.identities)?ov.identities:[...(rec[0]||[]),...(rec[1]||[])];
  const rawAliases=Array.isArray(ov?.aliases)?ov.aliases:(rec[2]||[]);
  const names=ov?.identities
   ?rawIdentities.map(creatorName103).filter(n=>n&&!baseExactOnlySet.has(n)&&(n.length>=2||/\p{Script=Han}/u.test(n)))
   :(rec[0]||[]).map(creatorName103).filter(Boolean);
  const exact=ov?.identities?rawIdentities:(rec[1]||[]);
  const excludes=(rec[3]||[]).map(creatorName103).filter(Boolean);
  const allTerms=[...rawIdentities,...rawAliases,...(ov?.name?[ov.name]:[])];
  return {idx,names,exact,excludes,allTerms};
 });
 // Append admin-created custom artist / designer / pen-name groups
 for(const [cid,ov] of Object.entries(items||{})){
  if(!ov||ov.deleted||cid.startsWith('artist:')||cid.startsWith('designer:')||cid.startsWith('penname:collab:'))continue;
  const rawIdentities=Array.isArray(ov.identities)?ov.identities:[];
  const rawAliases=Array.isArray(ov.aliases)?ov.aliases:[];
  const allTerms=[...(ov.name?[ov.name]:[]),...rawIdentities,...rawAliases];
  if(!allTerms.length)continue;
  const role=ov.role||'penname';
  if(role==='artist'||role==='penname'){
   const {names,exact}=splitArtistIdentities(rawIdentities.length?rawIdentities:[ov.name],new Set());
   CREATOR_ARTIST_IDX143.push({idx:CREATOR_ARTIST_IDX143.length,names,exact,excludes:[],allTerms});
  }
  if(role==='designer'||role==='penname'){
   const ids=rawIdentities.length?rawIdentities:[ov.name];
   CREATOR_DESIGNER_IDX143.push({idx:CREATOR_DESIGNER_IDX143.length,names:ids.map(creatorName103).filter(Boolean),exact:ids,excludes:[],allTerms});
  }
 }
 for(const g of CREATOR_ARTIST_IDX143){
  for(const tok of g.exact){
   let list=CREATOR_ARTIST_EXACT_MAP143.get(tok);
   if(!list){list=[];CREATOR_ARTIST_EXACT_MAP143.set(tok,list);}
   list.push(g);
  }
 }
 for(const g of CREATOR_DESIGNER_IDX143){
  for(const raw of g.exact){
   const k=String(raw||'').trim();
   if(!k)continue;
   let list=CREATOR_DESIGNER_EXACT_MAP143.get(k);
   if(!list){list=[];CREATOR_DESIGNER_EXACT_MAP143.set(k,list);}
   list.push(g);
  }
 }
 // Pre-index active creator aliases/identities (including live admin audit overrides) for combo parser protection.
 const protSet=new Set(),numSet=new Set();
 const collectTerm=raw=>{
  const s=String(raw||'').normalize('NFKC').trim().toLowerCase();
  if(s.length<2)return;
  protSet.add(s);
  if(/^\d{2,4}$/.test(s))numSet.add(s);
 };
 for(const g of CREATOR_DESIGNER_IDX143)for(const t of g.allTerms||[])collectTerm(t);
 for(const g of CREATOR_ARTIST_IDX143)for(const t of g.allTerms||[])collectTerm(t);
 for(const g of CREATOR_COLLAB_IDX143)for(const t of [...(g.aliases||[])])collectTerm(t);
 CREATOR_PROTECT_TERMS222=[...protSet].sort((a,b)=>b.length-a.length);
 CREATOR_NUMERIC_ALIASES222=[...numSet].sort((a,b)=>b.length-a.length);
}
buildCreatorIndexes222(typeof window!=='undefined'&&window.__dcPendingCreatorOverrides222?window.__dcPendingCreatorOverrides222:null);

function getCreatorProtectTerms222(){return CREATOR_PROTECT_TERMS222;}
function getCreatorNumericAliases222(){return CREATOR_NUMERIC_ALIASES222;}

function applyCreatorAliasOverrides222(creatorOverrides){
 buildCreatorIndexes222(creatorOverrides);
 creatorTermsCache103.clear();
 creatorRows104=new WeakMap();
}

const creatorTermsCache103=new Map();
let creatorRows104=new WeakMap();

function creatorQuery103(query){
 if(typeof prepareMusicQuery104==='function')return prepareMusicQuery104(query).scoped;
 const m=String(query||'').match(/^\s*(曲师|曲師|artist|composer|谱师|譜師|charter|designer)\s*[:：]\s*(.*?)\s*$/i);
 return m?{role:/^(曲师|曲師|artist|composer)$/i.test(m[1])?'artist':'designer',value:m[2]}:null;
}

// The same alias terms recur in the credits of many songs.
const creatorTermCache143=new Map();
function creatorTerm143(s){
 let t=creatorTermCache143.get(s);
 if(!t){t={name:creatorName103(s),tokens:creatorTokens143(s),han:/\p{Script=Han}/u.test(s)};if(creatorTermCache143.size>16384)creatorTermCache143.clear();creatorTermCache143.set(s,t);}
 return t;
}
function buildCreatorEntry143(credit,terms,excludedQueries){
 const plainParts=[],tokenSet=new Set(),hanSources=[],hanSeen=new Set();
 const addTerm=t=>{
  const s=String(t||'').trim();
  if(!s)return;
  const {name,tokens,han}=creatorTerm143(s);
  if(name){
   plainParts.push(name);
   tokenSet.add(name);
  }
  for(const tok of tokens)tokenSet.add(tok);
  if(han&&!hanSeen.has(s)){hanSeen.add(s);hanSources.push(s);}
 };
 if(credit&&credit.trim())addTerm(credit);
 for(const t of terms)addTerm(t);
 return {
  plain:plainParts.length?'\0'+plainParts.join('\0')+'\0':'',
  tokens:tokenSet,
  excluded:excludedQueries&&excludedQueries.size?excludedQueries:null,
  roman:null,
  sources:hanSources
 };
}

function resolveChartOverride143(row,credit){
 if(!row||row.id==null)return null;
 const diff=row.level_index??row.difficulty;
 if(diff==null)return null;
 const ov=CREATOR_CHART_OVERRIDES143[Number(row.id)+':'+Number(diff)];
 if(!ov)return null;
 const trimmed=String(credit||'').trim();
 const expectedRaw=ov[2]||'';
 // Protect synthetic test fixtures that mutate note_designer to an unrelated string while reusing a catalog songId.
 if(trimmed&&expectedRaw&&expectedRaw!=='?'&&trimmed!=='?'&&trimmed!==expectedRaw&&creatorName103(trimmed)!==creatorName103(expectedRaw)){
  // Allow truncated historical snapshot credits or credits sharing a prefix/substring with expectedRaw.
  const cNorm=creatorName103(trimmed),eNorm=creatorName103(expectedRaw);
  if(cNorm&&eNorm&&!eNorm.includes(cNorm)&&!cNorm.includes(eNorm))return null;
 }
 return ov;
}

function creatorEntry104(row,role){
 if(role==='all'){
  const rId=row?.id??null,rDiff=row?.level_index??row?.difficulty??null;
  const prior=creatorRows104.get(row);
  if(prior&&prior.id===rId&&prior.diff===rDiff&&prior.artist===row?.artist&&prior.designer===row?.note_designer)return prior;
  const a=creatorEntry104(row,'artist'),d=creatorEntry104(row,'designer');
  const mergedTokens=new Set(a.tokens);for(const t of d.tokens)mergedTokens.add(t);
  let mergedEx=null;
  if(a.excluded||d.excluded){
   mergedEx=new Set();
   if(a.excluded)for(const t of a.excluded)if(!d.tokens.has(t))mergedEx.add(t);
   if(d.excluded)for(const t of d.excluded)if(!a.tokens.has(t))mergedEx.add(t);
   if(!mergedEx.size)mergedEx=null;
  }
  const entry={id:rId,diff:rDiff,artist:row?.artist,designer:row?.note_designer,plain:a.plain+d.plain,tokens:mergedTokens,excluded:mergedEx,roman:null,parts:[a,d]};
  creatorRows104.set(row,entry);
  return entry;
 }
 const credit=String(role==='artist'?row?.artist||'':row?.note_designer||'');
 const trimmed=credit.trim();
 const ov=role==='designer'?resolveChartOverride143(row,credit):null;
 const cacheKey=ov?(role+'\0'+Number(row.id)+':'+Number(row.level_index??row.difficulty)+'\0'+credit):(role+'\0'+credit);
 let entry=creatorTermsCache103.get(cacheKey);
 if(entry)return entry;

 const compact=creatorName103(credit);
 const terms=[],excludedQueries=new Set();
 const recordExcluded=g=>{
  for(const n of g.names)if(n)excludedQueries.add(n);
  for(const n of (g.exact||[])){const c=creatorName103(n);if(c)excludedQueries.add(c);}
 };

 if(role==='artist'){
  if(compact){
   const matchedIds=new Set();
   const creditTokens=creatorTokens143(credit);
   const isExcluded=g=>{
    if(g.excludes.length>0&&g.excludes.some(ex=>compact.includes(ex))){recordExcluded(g);return true;}
    return false;
   };
   // 1. Exact token matches via O(1) inverted map
   for(const tok of creditTokens){
    const hitList=CREATOR_ARTIST_EXACT_MAP143.get(tok);
    if(!hitList)continue;
    for(const g of hitList){
     if(matchedIds.has(g.idx)||isExcluded(g))continue;
     matchedIds.add(g.idx);
     terms.push(...g.allTerms);
    }
   }
   // 2. Substring-safe names matches
   for(const g of CREATOR_ARTIST_IDX143){
    if(matchedIds.has(g.idx)||!g.names.length||isExcluded(g))continue;
    if(g.names.some(n=>compact.includes(n))){
     matchedIds.add(g.idx);
     terms.push(...g.allTerms);
    }
   }
   // 3. One-way collabUnits inheritance (collab songs inherit member terms; solo songs never cross-pollute)
   for(const cu of CREATOR_COLLAB_IDX143){
    if(cu.names.some(n=>compact.includes(n))){
     if(cu.aliases.length)terms.push(...cu.aliases);
     for(const mIdx of cu.members){
      if(matchedIds.has(mIdx))continue;
      matchedIds.add(mIdx);
      const mg=CREATOR_ARTIST_IDX143[mIdx];
      if(mg)terms.push(...mg.allTerms);
     }
    }
   }
  }
 }else{
  const matchedIds=new Set();
  // Priority 1: Exact (songId, difficulty) chartOverrides
  if(ov){
   for(const gIdx of (ov[0]||[])){
    if(matchedIds.has(gIdx))continue;
    matchedIds.add(gIdx);
    const dg=CREATOR_DESIGNER_IDX143[gIdx];
    if(dg)terms.push(...dg.allTerms);
   }
   if(Array.isArray(ov[1])&&ov[1].length)terms.push(...ov[1]);
  }
  // Priority 2: Exact raw trimmed credit match
  if(trimmed){
   const exactHits=CREATOR_DESIGNER_EXACT_MAP143.get(trimmed);
   if(exactHits){
    for(const g of exactHits){
     if(matchedIds.has(g.idx))continue;
     matchedIds.add(g.idx);
     terms.push(...g.allTerms);
    }
   }
  }
  // Priority 3: Normalized substring names match with excludeCredits guard
  if(compact){
   for(const g of CREATOR_DESIGNER_IDX143){
    if(matchedIds.has(g.idx)||!g.names.length)continue;
    if(g.excludes.length&&g.excludes.some(ex=>compact.includes(ex))){recordExcluded(g);continue;}
    if(g.names.some(n=>compact.includes(n))){
     matchedIds.add(g.idx);
     terms.push(...g.allTerms);
    }
   }
  }
 }

 entry=buildCreatorEntry143(credit,terms,excludedQueries);
 if(creatorTermsCache103.size>8192)creatorTermsCache103.clear();
 creatorTermsCache103.set(cacheKey,entry);
 return entry;
}

function creatorRoman104(entry){
 if(entry.roman!==null)return entry.roman;
 // Keep nothing until the pinyin library is there, or its results would be missing for the rest of the visit.
 if(!globalThis.pinyinPro?.pinyin)return '';
 if(entry.parts)return entry.roman=entry.parts.map(creatorRoman104).join('');
 const parts=[];
 for(const text of entry.sources){
  const r=typeof romanMusicText104==='function'?romanMusicText104(text):globalThis.pinyinPro?.pinyin?creatorName103(globalThis.pinyinPro.pinyin(text,{toneType:'none'})+' '+globalThis.pinyinPro.pinyin(text,{pattern:'first',toneType:'none'})):'';
  if(r)parts.push(r);
 }
 entry.roman=parts.length?'\0'+parts.join('\0')+'\0':'';
 return entry.roman;
}

function creatorSearchTerms103(row,role='all',romanize=true){
 const entry=creatorEntry104(row,role);
 return entry.plain+(romanize?creatorRoman104(entry):'');
}

function isShortExactQuery143(credit){
 return /^[a-z0-9]+$/.test(credit)&&(credit.length<=2||SHORT_EXACT_TOKENS143.has(credit));
}

function creatorSearchMatch103(row,query,role='all',prepared=null){
 const q=prepared||(typeof prepareMusicQuery104==='function'?prepareMusicQuery104(query):{credit:creatorName103(query),latin:/[a-z]/i.test(String(query||''))});
 if(!q.credit)return false;
 const entry=creatorEntry104(row,role);
 if(entry.excluded&&entry.excluded.has(q.credit))return false;
 if(isShortExactQuery143(q.credit)){
  if(entry.tokens.has(q.credit))return true;
  if(q.latin){
   const rom=creatorRoman104(entry);
   if(rom.includes('\0'+q.credit+'\0'))return true;
  }
  return false;
 }
 return entry.plain.includes(q.credit)||(q.latin&&creatorRoman104(entry).includes(q.credit));
}
