# CHUNITHM 拟合定数表 · 站外统计版

- **生成日期**：2026-12-03 ｜ **基准曲库**：CHUNITHM X-VERSE-X（国服 2027）+ MATE（日服 25000）现行在库谱面
- **收录范围**：共 **2,277** 张谱面 —— `MAS` 全量（1,711）+ `ULT` 全量（114）+ `EXP Lv.12+`（373）+ `WE`（79）
- **数据口径**：全量 2,277 张谱面 100% 采用外部公开统计数据：高难与新曲优先采用 ChuniSupport 28 个 0.1 Rating 分段分布（793 张全分段覆盖），结合 chunirec 全谱面多阈值达成统计（3,383 张）联合校准；国服未收录谱面标注 `[日服]`。
- **统计模型**：Samejima 多阈值等级反应模型（Graded Response IRT，联合 `<SS / SS / SS+ / SSS / SSS+` 有序分布与 `AJ` 精度项）+ 能力前沿窗口加权与历史陈旧成绩去偏 + PAVA 保序同级中位数对齐 + 经验贝叶斯收缩。各定数档中位数严格对齐官方定数标尺，保留真实诈称/逆诈称差距并抑制极端外推失真。

## 一、代表性偏差速览（升格 / 降格 Top 15）

### 1. Lv.15 及以上 · 升格（难点 / 诈称）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Lips XTC -Sorist Remix- `[日服]` | MAS | 15.1 | **15.38** | 15.4 | +0.28 | 6,007 | CS+chunirec |
| エンドマークに希望と涙を添えて | MAS | 15.0 | **15.20** | 15.2 | +0.20 | 29,994 | CS+chunirec |
| グラウンドスライダー協奏曲第一番「風唄」 | MAS | 15.6 | **15.80** | 15.8 | +0.20 | 18,074 | CS+chunirec |
| Verse X `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 10,575 | CS+chunirec |
| PANDORA PARADOXXX `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 7,184 | CS+chunirec |
| 宛城、炎上！！ | MAS | 15.0 | **15.17** | 15.2 | +0.17 | 24,572 | CS+chunirec |
| Aleph-0 | ULT | 15.4 | **15.57** | 15.6 | +0.17 | 18,174 | CS+chunirec |
| Reverberate | MAS | 15.2 | **15.37** | 15.4 | +0.17 | 19,448 | CS+chunirec |
| Garakuta Doll Play | MAS | 15.0 | **15.16** | 15.2 | +0.16 | 26,697 | CS+chunirec |
| Acid God | MAS | 15.4 | **15.56** | 15.6 | +0.16 | 14,086 | CS+chunirec |
| ジングルベル | ULT | 15.0 | **15.15** | 15.1 | +0.15 | 16,020 | CS+chunirec |
| Devastating Blaster | MAS | 15.0 | **15.15** | 15.2 | +0.15 | 22,008 | CS+chunirec |
| 神威 (NAOKI × ZPP MIX) | MAS | 15.0 | **15.15** | 15.2 | +0.15 | 21,187 | CS+chunirec |
| Sweet & Sour `[日服]` | MAS | 15.6 | **15.75** | 15.8 | +0.15 | 7,611 | CS+chunirec |
| 脳漿炸裂ガール | ULT | 15.0 | **15.14** | 15.1 | +0.14 | 15,161 | CS+chunirec |

### 2. Lv.15 及以上 · 降格（逆诈称 / 吃分向）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| hyperreality `[日服]` | MAS | 15.2 | **14.95** | 15.0 | -0.25 | 12,035 | CS+chunirec |
| Tachy∅n `[日服]` | MAS | 15.3 | **15.06** | 15.1 | -0.24 | 4,492 | ChuniSupport |
| Marigold `[日服]` | MAS | 15.2 | **14.97** | 15.0 | -0.23 | 7,617 | CS+chunirec |
| ALTER EGO `[日服]` | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 8,182 | CS+chunirec |
| Parousia `[日服]` | ULT | 15.1 | **14.89** | 14.9 | -0.21 | 7,894 | CS+chunirec |
| OUTRAGE `[日服]` | MAS | 15.4 | **15.19** | 15.2 | -0.21 | 11,921 | CS+chunirec |
| Deep Blue `[日服]` | MAS | 15.5 | **15.30** | 15.3 | -0.20 | 11,603 | CS+chunirec |
| Singularity | MAS | 15.1 | **14.92** | 14.9 | -0.18 | 16,275 | CS+chunirec |
| 零號車輛 `[日服]` | MAS | 15.2 | **15.02** | 15.0 | -0.18 | 4,879 | ChuniSupport |
| E.V.E `[日服]` | MAS | 15.0 | **14.83** | 14.8 | -0.17 | 4,752 | ChuniSupport |
| Aiolos | MAS | 15.0 | **14.84** | 14.8 | -0.16 | 16,388 | CS+chunirec |
| Re:Still `[日服]` | MAS | 15.0 | **14.84** | 14.8 | -0.16 | 4,349 | ChuniSupport |
| 創 -汝ら新世界へ歩む者なり- `[日服]` | MAS | 15.7 | **15.55** | 15.5 | -0.15 | 10,129 | CS+chunirec |
| YOUNITHM `[日服]` | MAS | 15.5 | **15.35** | 15.3 | -0.15 | 6,413 | CS+chunirec |
| Synthesis. | MAS | 15.0 | **14.86** | 14.9 | -0.14 | 18,434 | CS+chunirec |

### 3. Lv.14 / 14+ · 升格（难点 / 诈称）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Alma | MAS | 14.0 | **14.48** | 14.5 | +0.48 | 22,173 | CS+chunirec |
| もぺもぺ | MAS | 14.2 | **14.67** | 14.7 | +0.47 | 14,411 | chunirec |
| My First Phone | MAS | 14.0 | **14.46** | 14.5 | +0.46 | 26,066 | CS+chunirec |
| Pastel Party | MAS | 14.0 | **14.46** | 14.5 | +0.46 | 16,667 | chunirec |
| チューリングの跡 | EXP | 14.0 | **14.46** | 14.5 | +0.46 | 7,696 | chunirec |
| チルノのパーフェクトさんすう教室　⑨周年バージョン | MAS | 14.0 | **14.45** | 14.4 | +0.45 | 24,757 | CS+chunirec |
| 人マニア | MAS | 14.2 | **14.65** | 14.6 | +0.45 | 11,155 | chunirec |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 24,497 | CS+chunirec |
| luminoid love PART2 | MAS | 14.2 | **14.62** | 14.6 | +0.42 | 9,717 | chunirec |
| Mr. Wonderland | MAS | 14.0 | **14.40** | 14.4 | +0.40 | 20,287 | CS+chunirec |
| セガサターン起動音[H.][Remix] | MAS | 14.0 | **14.39** | 14.4 | +0.39 | 9,360 | chunirec |
| Blue Noise | MAS | 14.5 | **14.88** | 14.9 | +0.38 | 23,991 | CS+chunirec |
| PRAGMATISM -RESURRECTION- | MAS | 14.3 | **14.68** | 14.7 | +0.38 | 14,683 | chunirec |
| Love's Theme of BADASS ～バッド・アス 愛のテーマ～ | MAS | 14.4 | **14.78** | 14.8 | +0.38 | 10,809 | chunirec |
| ギガンティックO.T.N | MAS | 14.1 | **14.47** | 14.5 | +0.37 | 26,507 | CS+chunirec |

### 4. Lv.14 / 14+ · 降格（逆诈称 / 吃分向）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| OUTRAGE `[日服]` | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,319 | chunirec |
| HeinousЯeaper | EXP | 14.0 | **13.45** | 13.4 | -0.55 | 6,151 | chunirec |
| Starlight★Limited `[日服]` | MAS | 14.0 | **13.45** | 13.4 | -0.55 | 4,217 | chunirec |
| Phantom Crisis `[日服]` | EXP | 14.1 | **13.55** | 13.5 | -0.55 | 3,673 | chunirec |
| DESTRUCTION 3,2,1 `[日服]` | EXP | 14.1 | **13.55** | 13.6 | -0.55 | 2,981 | chunirec |
| ☆をつなぐシュトラール `[日服]` | MAS | 14.4 | **13.86** | 13.9 | -0.54 | 8,218 | chunirec |
| 月葬 `[日服]` | EXP | 14.3 | **13.77** | 13.8 | -0.53 | 2,012 | chunirec |
| All Over Again `[日服]` | MAS | 14.8 | **14.27** | 14.3 | -0.53 | 4,413 | ChuniSupport |
| Burn!!! | MAS | 14.0 (国14.1) | **13.48** | 13.5 | -0.52 | 8,371 | chunirec |
| glory MAX -to the MAXimum- `[日服]` | MAS | 14.8 | **14.28** | 14.3 | -0.52 | 7,660 | CS+chunirec |
| イーヴィルガール | MAS | 14.0 | **13.49** | 13.5 | -0.51 | 10,336 | chunirec |
| Your Reality (Kenji Mizuno Remix) `[日服]` | MAS | 14.6 | **14.10** | 14.1 | -0.50 | 4,111 | ChuniSupport |
| Change Our MIRAI！ `[日服]` | ULT | 14.5 | **14.01** | 14.0 | -0.49 | 5,179 | chunirec |
| サドマミホリック | MAS | 14.2 | **13.71** | 13.7 | -0.49 | 30,781 | CS+chunirec |
| Tuatha Dé Danann | EXP | 14.0 | **13.51** | 13.5 | -0.49 | 11,659 | CS+chunirec |

## 二、常规谱面全量拟合定数表（MAS / ULT / EXP ≥ 12，共 2,198 张）

### Lv.15+ 拟合区（≥ 15.50）（共 30 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Melodiniq `[日服]` | ULT | 16.0 | **15.92** | 15.9 | -0.08 | 3,470 | ChuniSupport |
| YOUNITHM `[日服]` | ULT | 15.8 | **15.88** | 15.9 | +0.08 | 4,633 | CS+chunirec |
| The Metaverse -First story of the SeelischTact- | MAS | 15.7 | **15.80** | 15.8 | +0.10 | 21,751 | CS+chunirec |
| グラウンドスライダー協奏曲第一番「風唄」 | MAS | 15.6 | **15.80** | 15.8 | +0.20 | 18,074 | CS+chunirec |
| Verse X `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 10,575 | CS+chunirec |
| PANDORA PARADOXXX `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 7,184 | CS+chunirec |
| Sweet & Sour `[日服]` | MAS | 15.6 | **15.75** | 15.8 | +0.15 | 7,611 | CS+chunirec |
| Chaotic Ørder | MAS | 15.6 | **15.74** | 15.7 | +0.14 | 15,532 | CS+chunirec |
| Forsaken Tale | MAS | 15.7 | **15.67** | 15.7 | -0.03 | 13,272 | CS+chunirec |
| Crossmythos Rhapsodia | MAS | 15.7 | **15.66** | 15.7 | -0.04 | 12,938 | CS+chunirec |
| Aether Crest: Celestial | MAS | 15.6 (国15.5) | **15.66** | 15.7 | +0.06 | 15,615 | CS+chunirec |
| MALKUTH -The Last Ruler of Terrestrials- | MAS | 15.6 | **15.65** | 15.6 | +0.05 | 16,178 | CS+chunirec |
| Ultimate Force | MAS | 15.6 | **15.64** | 15.6 | +0.04 | 15,134 | CS+chunirec |
| 業 -善なる神とこの世の悪について- | MAS | 15.6 | **15.63** | 15.6 | +0.03 | 23,372 | CS+chunirec |
| DA'AT -The First Seeker of Souls- | MAS | 15.6 | **15.60** | 15.6 | 0.00 | 19,076 | CS+chunirec |
| Daphnis | MAS | 15.6 | **15.60** | 15.6 | 0.00 | 17,679 | CS+chunirec |
| 祈 -我ら神祖と共に歩む者なり- | MAS | 15.7 | **15.57** | 15.6 | -0.13 | 24,954 | CS+chunirec |
| 混沌を越えし我らが神聖なる調律主を讃えよ | MAS | 15.5 | **15.57** | 15.6 | +0.07 | 25,184 | CS+chunirec |
| Aleph-0 | ULT | 15.4 | **15.57** | 15.6 | +0.17 | 18,174 | CS+chunirec |
| ラストピースに祝福と栄光を | MAS | 15.5 | **15.56** | 15.6 | +0.06 | 18,239 | CS+chunirec |
| Acid God | MAS | 15.4 | **15.56** | 15.6 | +0.16 | 14,086 | CS+chunirec |
| 創 -汝ら新世界へ歩む者なり- `[日服]` | MAS | 15.7 | **15.55** | 15.5 | -0.15 | 10,129 | CS+chunirec |
| ピアノ協奏曲第１番”蠍火” | MAS | 15.5 | **15.55** | 15.6 | +0.05 | 21,890 | CS+chunirec |
| μ3 `[日服]` | MAS | 15.5 | **15.55** | 15.6 | +0.05 | 7,344 | CS+chunirec |
| Phantom Crisis `[日服]` | MAS | 15.5 | **15.54** | 15.5 | +0.04 | 7,938 | CS+chunirec |
| Melodiniq `[日服]` | MAS | 15.6 | **15.53** | 15.5 | -0.07 | 3,415 | ChuniSupport |
| World Vanquisher | MAS | 15.5 | **15.53** | 15.5 | +0.03 | 25,593 | CS+chunirec |
| Garakuta Doll Play (sasakure.UK clutter remix) `[日服]` | MAS | 15.6 | **15.51** | 15.5 | -0.09 | 3,906 | ChuniSupport |
| 怒槌 | MAS | 15.4 | **15.51** | 15.5 | +0.11 | 26,445 | CS+chunirec |
| 星界のプレアデス `[日服]` | ULT | 15.6 | **15.50** | 15.5 | -0.10 | 813 | ChuniSupport |

### Lv.15 拟合区（15.00 – 15.49）（共 168 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Makear | MAS | 15.5 | **15.48** | 15.5 | -0.02 | 16,506 | CS+chunirec |
| Λzure Vixen | MAS | 15.5 | **15.47** | 15.5 | -0.03 | 18,843 | CS+chunirec |
| 神鳴 | MAS | 15.6 | **15.46** | 15.5 | -0.14 | 10,220 | CS+chunirec |
| 宿星審判 | MAS | 15.5 | **15.46** | 15.5 | -0.04 | 25,111 | CS+chunirec |
| macrocosmos | MAS | 15.4 | **15.46** | 15.5 | +0.06 | 22,862 | CS+chunirec |
| DESTRUCTION 3,2,1 `[日服]` | MAS | 15.4 | **15.46** | 15.5 | +0.06 | 7,233 | CS+chunirec |
| MegiddØ | MAS | 15.5 | **15.45** | 15.4 | -0.05 | 12,609 | CS+chunirec |
| 月葬 `[日服]` | MAS | 15.5 | **15.45** | 15.5 | -0.05 | 6,647 | CS+chunirec |
| Rebellion | MAS | 15.4 | **15.45** | 15.5 | +0.05 | 22,553 | CS+chunirec |
| Tru'nembra | MAS | 15.5 (国15.6) | **15.44** | 15.4 | -0.06 | 10,265 | CS+chunirec |
| 玩具狂奏曲 -終焉- | MAS | 15.3 | **15.44** | 15.4 | +0.14 | 25,593 | CS+chunirec |
| X7124 | MAS | 15.3 | **15.42** | 15.4 | +0.12 | 19,005 | CS+chunirec |
| Theatore Creatore | ULT | 15.3 | **15.42** | 15.4 | +0.12 | 15,254 | CS+chunirec |
| POTENTIAL | MAS | 15.3 | **15.41** | 15.4 | +0.11 | 22,308 | CS+chunirec |
| βlαnoir | MAS | 15.4 | **15.40** | 15.4 | 0.00 | 17,495 | CS+chunirec |
| Crush the Dystopia | MAS | 15.4 | **15.40** | 15.4 | 0.00 | 14,147 | CS+chunirec |
| DOMiNUS_GRAiL `[日服]` | MAS | 15.4 | **15.40** | 15.4 | 0.00 | 10,753 | CS+chunirec |
| To：Be Continued | MAS | 15.5 | **15.39** | 15.4 | -0.11 | 20,902 | CS+chunirec |
| ENDYMION | MAS | 15.4 | **15.39** | 15.4 | -0.01 | 21,391 | CS+chunirec |
| parvorbital | MAS | 15.3 | **15.39** | 15.4 | +0.09 | 19,611 | CS+chunirec |
| Trrricksters!! | MAS | 15.3 | **15.38** | 15.4 | +0.08 | 23,971 | CS+chunirec |
| Lips XTC -Sorist Remix- `[日服]` | MAS | 15.1 | **15.38** | 15.4 | +0.28 | 6,007 | CS+chunirec |
| Tuatha Dé Danann | MAS | 15.5 | **15.37** | 15.4 | -0.13 | 14,314 | CS+chunirec |
| luna blu `[日服]` | ULT | 15.3 | **15.37** | 15.4 | +0.07 | 9,534 | CS+chunirec |
| Reverberate | MAS | 15.2 | **15.37** | 15.4 | +0.17 | 19,448 | CS+chunirec |
| 轆轤首 `[日服]` | MAS | 15.4 | **15.36** | 15.4 | -0.04 | 8,682 | CS+chunirec |
| Stardust:RAY | MAS | 15.3 | **15.36** | 15.4 | +0.06 | 16,000 | CS+chunirec |
| YOUNITHM `[日服]` | MAS | 15.5 | **15.35** | 15.3 | -0.15 | 6,413 | CS+chunirec |
| Everything Will Be One | MAS | 15.4 | **15.33** | 15.3 | -0.07 | 10,929 | CS+chunirec |
| Killing Rhythm | MAS | 15.3 | **15.33** | 15.3 | +0.03 | 24,364 | CS+chunirec |
| sølips | MAS | 15.3 | **15.32** | 15.3 | +0.02 | 17,218 | CS+chunirec |
| LibrariA | MAS | 15.3 (国15.2) | **15.32** | 15.3 | +0.02 | 13,453 | CS+chunirec |
| ANU | MAS | 15.3 | **15.31** | 15.3 | +0.01 | 24,567 | CS+chunirec |
| Deep Blue `[日服]` | MAS | 15.5 | **15.30** | 15.3 | -0.20 | 11,603 | CS+chunirec |
| HeinousЯeaper | MAS | 15.3 | **15.30** | 15.3 | 0.00 | 13,327 | CS+chunirec |
| EVERYTHING I CAN LAYER `[日服]` | MAS | 15.3 | **15.30** | 15.3 | 0.00 | 1,432 | ChuniSupport |
| Dengeki Tube | MAS | 15.2 | **15.30** | 15.3 | +0.10 | 25,271 | CS+chunirec |
| Strange Love | MAS | 15.3 | **15.29** | 15.3 | -0.01 | 19,839 | CS+chunirec |
| Vampire | ULT | 15.2 | **15.29** | 15.3 | +0.09 | 13,409 | CS+chunirec |
| 《破滅》 ～ Rhapsody for The End | MAS | 15.2 | **15.29** | 15.3 | +0.09 | 23,416 | CS+chunirec |
| Invisible Frenzy | MAS | 15.2 | **15.29** | 15.3 | +0.09 | 18,998 | CS+chunirec |
| PEACE BREAKER `[日服]` | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 2,112 | ChuniSupport |
| [IMPERIALDISORDER] `[日服]` | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 3,493 | ChuniSupport |
| 輪廻玲々 `[日服]` | MAS | 15.4 | **15.27** | 15.3 | -0.13 | 10,049 | CS+chunirec |
| Disruptor Array | MAS | 15.3 | **15.27** | 15.3 | -0.03 | 18,277 | CS+chunirec |
| LAMIA | MAS | 15.3 | **15.27** | 15.3 | -0.03 | 19,408 | CS+chunirec |
| HAELEQUIN (Original Remaster) `[日服]` | MAS | 15.2 | **15.27** | 15.3 | +0.07 | 24,602 | CS+chunirec |
| 蜘蛛の糸 | MAS | 15.2 | **15.27** | 15.3 | +0.07 | 24,382 | CS+chunirec |
| TiamaT:F minor | MAS | 15.3 | **15.25** | 15.2 | -0.05 | 25,593 | CS+chunirec |
| The Devil Incarnate | MAS | 15.3 | **15.25** | 15.3 | -0.05 | 14,803 | CS+chunirec |
| Scythe of Death | MAS | 15.2 | **15.25** | 15.2 | +0.05 | 16,861 | CS+chunirec |
| ★LittlE HearTs★ | MAS | 15.2 | **15.24** | 15.2 | +0.04 | 24,809 | CS+chunirec |
| 神威 | MAS | 15.2 | **15.24** | 15.2 | +0.04 | 26,502 | CS+chunirec |
| Love & Justice | MAS | 15.2 | **15.24** | 15.2 | +0.04 | 24,198 | CS+chunirec |
| A c i - L | MAS | 15.1 | **15.24** | 15.2 | +0.14 | 13,145 | CS+chunirec |
| リ・フィクション・O | MAS | 15.3 | **15.23** | 15.2 | -0.07 | 14,984 | CS+chunirec |
| キミとボクへの葬送歌 | MAS | 15.3 | **15.23** | 15.2 | -0.07 | 16,641 | CS+chunirec |
| Air | ULT | 15.2 | **15.23** | 15.2 | +0.03 | 17,714 | CS+chunirec |
| Viyella's Scream | MAS | 15.1 | **15.23** | 15.2 | +0.13 | 20,997 | CS+chunirec |
| 幻想即興曲 | MAS | 15.1 | **15.23** | 15.2 | +0.13 | 17,494 | CS+chunirec |
| What's up? Pop! | MAS | 15.3 | **15.21** | 15.2 | -0.09 | 18,415 | CS+chunirec |
| Finite | MAS | 15.2 | **15.21** | 15.2 | +0.01 | 23,771 | CS+chunirec |
| 脳天直撃 | MAS | 15.1 | **15.21** | 15.2 | +0.11 | 21,169 | CS+chunirec |
| MeteorSnow | MAS | 15.2 | **15.20** | 15.2 | 0.00 | 15,109 | CS+chunirec |
| DataErr0r `[日服]` | ULT | 15.1 | **15.20** | 15.2 | +0.10 | 7,454 | CS+chunirec |
| エンドマークに希望と涙を添えて | MAS | 15.0 | **15.20** | 15.2 | +0.20 | 29,994 | CS+chunirec |
| OUTRAGE `[日服]` | MAS | 15.4 | **15.19** | 15.2 | -0.21 | 11,921 | CS+chunirec |
| Contrapasso -inferno- | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 25,047 | CS+chunirec |
| otorii INNOVATED -[i]3- | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 23,649 | CS+chunirec |
| Galaxy Collapse `[日服]` | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 13,305 | CS+chunirec |
| Kaleidoscope `[日服]` | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 12,411 | CS+chunirec |
| Gate of Fate | ULT | 15.1 | **15.19** | 15.2 | +0.09 | 16,026 | CS+chunirec |
| Schrecklicher Aufstand | MAS | 15.1 | **15.19** | 15.2 | +0.09 | 23,241 | CS+chunirec |
| Xevel | MAS | 15.1 | **15.19** | 15.2 | +0.09 | 25,348 | CS+chunirec |
| GIGA DRIVE | MAS | 15.1 | **15.19** | 15.2 | +0.09 | 20,414 | CS+chunirec |
| SON OF SUN | ULT | 15.1 | **15.19** | 15.2 | +0.09 | 16,992 | CS+chunirec |
| A Man In The Mirror | MAS | 15.1 | **15.19** | 15.2 | +0.09 | 19,460 | CS+chunirec |
| ZegalltA | MAS | 15.2 | **15.18** | 15.2 | -0.02 | 15,759 | CS+chunirec |
| End Time | MAS | 15.1 | **15.18** | 15.2 | +0.08 | 26,043 | CS+chunirec |
| Armageddon | MAS | 15.1 | **15.18** | 15.2 | +0.08 | 20,543 | CS+chunirec |
| 患部で止まってすぐ溶ける～狂気の優曇華院 | ULT | 15.1 | **15.17** | 15.2 | +0.07 | 17,109 | CS+chunirec |
| 宛城、炎上！！ | MAS | 15.0 | **15.17** | 15.2 | +0.17 | 24,572 | CS+chunirec |
| MarbleBlue. | MAS | 15.2 | **15.16** | 15.2 | -0.04 | 20,365 | CS+chunirec |
| Halcyon | ULT | 15.1 | **15.16** | 15.2 | +0.06 | 14,664 | CS+chunirec |
| ERIS -Legend of Gaidelia- | ULT | 15.1 | **15.16** | 15.2 | +0.06 | 12,216 | CS+chunirec |
| Blur ℃ircuit `[日服]` | MAS | 15.1 | **15.16** | 15.2 | +0.06 | 1,515 | ChuniSupport |
| Garakuta Doll Play | MAS | 15.0 | **15.16** | 15.2 | +0.16 | 26,697 | CS+chunirec |
| ジングルベル | ULT | 15.0 | **15.15** | 15.1 | +0.15 | 16,020 | CS+chunirec |
| Devastating Blaster | MAS | 15.0 | **15.15** | 15.2 | +0.15 | 22,008 | CS+chunirec |
| 神威 (NAOKI × ZPP MIX) | MAS | 15.0 | **15.15** | 15.2 | +0.15 | 21,187 | CS+chunirec |
| ΩΩPARTS | MAS | 15.2 | **15.14** | 15.1 | -0.06 | 16,688 | CS+chunirec |
| I Wanna | MAS | 15.2 | **15.14** | 15.1 | -0.06 | 16,733 | CS+chunirec |
| 〚回帰〛 ～Scherzo ~フォルトゥーナの悪戯~ `[日服]` | MAS | 15.2 | **15.14** | 15.1 | -0.06 | 10,902 | CS+chunirec |
| BlythE | ULT | 15.1 | **15.14** | 15.1 | +0.04 | 13,783 | CS+chunirec |
| 脳漿炸裂ガール | ULT | 15.0 | **15.14** | 15.1 | +0.14 | 15,161 | CS+chunirec |
| 雪男 | MAS | 15.2 | **15.13** | 15.1 | -0.07 | 23,978 | CS+chunirec |
| AiAe `[日服]` | MAS | 15.2 | **15.13** | 15.1 | -0.07 | 13,870 | CS+chunirec |
| 並行天涯 | MAS | 15.1 | **15.13** | 15.1 | +0.03 | 14,193 | CS+chunirec |
| QZKago Requiem | MAS | 15.0 | **15.13** | 15.1 | +0.13 | 21,681 | CS+chunirec |
| neu | MAS | 15.0 | **15.13** | 15.1 | +0.13 | 16,011 | CS+chunirec |
| ニルヴの心臓 | MAS | 15.0 | **15.13** | 15.1 | +0.13 | 15,310 | CS+chunirec |
| とあちゃんのおもちゃ箱 | MAS | 14.9 | **15.13** | 15.1 | +0.23 | 17,867 | CS+chunirec |
| A Site De La Rue | MAS | 15.1 | **15.12** | 15.1 | +0.02 | 20,934 | CS+chunirec |
| 《創造》 ～ Cries, beyond The End | MAS | 15.1 | **15.12** | 15.1 | +0.02 | 16,174 | CS+chunirec |
| 魔理沙は大変なものを盗んでいきました | ULT | 15.0 | **15.12** | 15.1 | +0.12 | 16,856 | CS+chunirec |
| Oshama Scramble! | ULT | 15.0 | **15.12** | 15.1 | +0.12 | 16,086 | CS+chunirec |
| 竹 | MAS | 15.0 (国14.9) | **15.12** | 15.1 | +0.12 | 22,157 | CS+chunirec |
| L'épisode | MAS | 14.8 | **15.12** | 15.1 | +0.32 | 22,619 | CS+chunirec |
| Elemental Creation | ULT | 15.1 | **15.11** | 15.1 | +0.01 | 18,955 | CS+chunirec |
| Surveiller et punir | MAS | 15.1 | **15.11** | 15.1 | +0.01 | 22,224 | CS+chunirec |
| 小悪魔の遊園地 | MAS | 15.1 | **15.11** | 15.1 | +0.01 | 21,843 | CS+chunirec |
| Big Bang | MAS | 15.1 | **15.11** | 15.1 | +0.01 | 15,592 | CS+chunirec |
| 其のエメラルドを見よ | MAS | 15.1 | **15.11** | 15.1 | +0.01 | 15,265 | CS+chunirec |
| Megameteor | MAS | 15.0 | **15.11** | 15.1 | +0.11 | 22,026 | CS+chunirec |
| Gustav Battle | ULT | 14.9 | **15.11** | 15.1 | +0.21 | 14,137 | CS+chunirec |
| the EmpErroR | MAS | 14.9 | **15.11** | 15.1 | +0.21 | 24,754 | CS+chunirec |
| Rrhar'il | MAS | 15.1 | **15.10** | 15.1 | 0.00 | 17,339 | CS+chunirec |
| Re：End of a Dream | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 23,269 | CS+chunirec |
| 躯樹の墓守 | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 14,596 | CS+chunirec |
| RE:UNION -Duo Blade Against- `[日服]` | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 4,810 | ChuniSupport |
| SAN値直葬 `[日服]` | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 3,987 | ChuniSupport |
| Iudicium | MAS | 15.0 | **15.09** | 15.1 | +0.09 | 22,962 | CS+chunirec |
| 電光石火 | MAS | 15.0 | **15.09** | 15.1 | +0.09 | 21,937 | CS+chunirec |
| Aleph-0 | MAS | 14.9 | **15.09** | 15.1 | +0.19 | 22,015 | CS+chunirec |
| Yorugao | MAS | 14.9 | **15.09** | 15.1 | +0.19 | 13,934 | CS+chunirec |
| Mutation | MAS | 15.1 | **15.08** | 15.1 | -0.02 | 16,864 | CS+chunirec |
| ひつぎとふたご | MAS | 15.1 | **15.08** | 15.1 | -0.02 | 14,164 | CS+chunirec |
| FREEDOM DiVE | MAS | 15.0 | **15.08** | 15.1 | +0.08 | 28,597 | CS+chunirec |
| PRIVATE SERVICE | ULT | 15.0 (国14.9) | **15.08** | 15.1 | +0.08 | 10,192 | CS+chunirec |
| Glorious Crown (tpz over-Over-OVERCUTE REMIX) | MAS | 15.0 | **15.08** | 15.1 | +0.08 | 26,756 | CS+chunirec |
| Viyella's Tears | MAS | 15.1 | **15.07** | 15.1 | -0.03 | 25,685 | CS+chunirec |
| Blazing:Storm | MAS | 15.0 | **15.07** | 15.1 | +0.07 | 19,981 | CS+chunirec |
| Tachy∅n `[日服]` | MAS | 15.3 | **15.06** | 15.1 | -0.24 | 4,492 | ChuniSupport |
| 狂命 `[日服]` | MAS | 15.2 | **15.06** | 15.1 | -0.14 | 2,284 | ChuniSupport |
| 赤壁、大炎上！！ | MAS | 15.1 | **15.06** | 15.1 | -0.04 | 24,826 | CS+chunirec |
| 超最終鬼畜妹フランドール・S | MAS | 15.0 | **15.06** | 15.1 | +0.06 | 16,280 | CS+chunirec |
| Southern Cross | MAS | 14.9 | **15.06** | 15.1 | +0.16 | 13,792 | CS+chunirec |
| Odin | MAS | 15.1 | **15.05** | 15.1 | -0.05 | 17,704 | CS+chunirec |
| チュウニペンギンのテーマ～左下より愛をこめて～ `[日服]` | MAS | 15.1 | **15.05** | 15.1 | -0.05 | 4,531 | ChuniSupport |
| eden | MAS | 15.0 | **15.05** | 15.1 | +0.05 | 20,752 | CS+chunirec |
| PhenomenoN `[日服]` | MAS | 15.0 | **15.05** | 15.1 | +0.05 | 12,478 | CS+chunirec |
| Elemental Ethnic | MAS | 14.9 | **15.05** | 15.0 | +0.15 | 20,162 | CS+chunirec |
| 4月1日でございました | MAS | 14.8 | **15.05** | 15.0 | +0.25 | 15,245 | CS+chunirec |
| HERA | MAS | 15.1 (国15.0) | **15.04** | 15.0 | -0.06 | 20,413 | CS+chunirec |
| Beenden `[日服]` | MAS | 15.1 | **15.04** | 15.0 | -0.06 | 7,808 | CS+chunirec |
| Doppelganger | MAS | 14.9 | **15.04** | 15.0 | +0.14 | 22,917 | CS+chunirec |
| Philosopher `[日服]` | ULT | 15.1 | **15.03** | 15.0 | -0.07 | 3,502 | ChuniSupport |
| Giselle | MAS | 15.1 | **15.03** | 15.0 | -0.07 | 23,520 | CS+chunirec |
| Latent Kingdom | MAS | 15.1 | **15.03** | 15.0 | -0.07 | 16,294 | CS+chunirec |
| マシンガンポエムドール | MAS | 15.1 | **15.03** | 15.0 | -0.07 | 18,773 | CS+chunirec |
| Gate of Doom | MAS | 14.9 | **15.03** | 15.0 | +0.13 | 20,888 | CS+chunirec |
| ねぇ、壊れタ人形ハ何処へ棄テらレるノ？ | MAS | 14.9 | **15.03** | 15.0 | +0.13 | 23,790 | CS+chunirec |
| ÅMARA (大未来電脳) | MAS | 14.8 | **15.03** | 15.0 | +0.23 | 17,642 | CS+chunirec |
| 零號車輛 `[日服]` | MAS | 15.2 | **15.02** | 15.0 | -0.18 | 4,879 | ChuniSupport |
| YURUSHITE | MAS | 15.1 | **15.02** | 15.0 | -0.08 | 26,250 | CS+chunirec |
| アポカリプスに反逆の焔を焚べろ | MAS | 15.1 | **15.02** | 15.0 | -0.08 | 23,733 | CS+chunirec |
| GIGA BLAST | MAS | 15.1 | **15.02** | 15.0 | -0.08 | 17,235 | CS+chunirec |
| Unwelcome School | ULT | 15.0 | **15.02** | 15.0 | +0.02 | 16,233 | CS+chunirec |
| Adverse Gaff | MAS | 14.9 | **15.02** | 15.0 | +0.12 | 13,605 | CS+chunirec |
| シリウスの輝きのように | ULT | 14.9 | **15.02** | 15.0 | +0.12 | 15,611 | CS+chunirec |
| 超MANJIラッシュ `[日服]` | MAS | 14.9 | **15.02** | 15.0 | +0.12 | 7,550 | CS+chunirec |
| チューリングの跡 | MAS | 15.1 | **15.01** | 15.0 | -0.09 | 14,978 | CS+chunirec |
| きゅうくらりん `[日服]` | ULT | 15.0 | **15.01** | 15.0 | +0.01 | 3,769 | ChuniSupport |
| Yakumo >>JOINT STRUGGLE (2019 Update) | MAS | 14.9 | **15.01** | 15.0 | +0.11 | 21,491 | CS+chunirec |
| Gate of Fate | MAS | 14.7 | **15.01** | 15.0 | +0.31 | 23,959 | CS+chunirec |
| Angel dust | MAS | 15.0 | **15.00** | 15.0 | 0.00 | 25,446 | CS+chunirec |
| あの日、あの部屋で、あったこと | MAS | 15.0 | **15.00** | 15.0 | 0.00 | 14,353 | CS+chunirec |
| Dreadnought | ULT | 14.8 | **15.00** | 15.0 | +0.20 | 14,511 | CS+chunirec |

### Lv.14+ 拟合区（14.50 – 14.99）（共 251 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| L9 | ULT | 15.0 | **14.99** | 15.0 | -0.01 | 16,455 | CS+chunirec |
| 盟月 | MAS | 15.0 (国14.9) | **14.99** | 15.0 | -0.01 | 20,938 | CS+chunirec |
| ≠彡"/了→ | MAS | 15.0 | **14.99** | 15.0 | -0.01 | 15,149 | CS+chunirec |
| 淵底のグレイ・ユークロニア | MAS | 15.0 | **14.99** | 15.0 | -0.01 | 14,463 | CS+chunirec |
| Lapis | ULT | 14.9 | **14.99** | 15.0 | +0.09 | 9,963 | CS+chunirec |
| We Gonna Journey | ULT | 14.9 | **14.99** | 15.0 | +0.09 | 17,332 | CS+chunirec |
| tHE uNcontRollaBle ciNdeRella `[日服]` | MAS | 14.9 | **14.99** | 15.0 | +0.09 | 11,404 | CS+chunirec |
| 〚空虚〛 ～Pyrophilia | MAS | 14.8 | **14.99** | 15.0 | +0.19 | 14,033 | CS+chunirec |
| 黎命に殉ず | MAS | 15.1 | **14.98** | 15.0 | -0.12 | 14,909 | CS+chunirec |
| ARAIS `[日服]` | MAS | 15.1 | **14.98** | 15.0 | -0.12 | 3,102 | ChuniSupport |
| ビッグブリッヂの死闘 -シアトリズムFFAC Arrange- from FFV `[日服]` | MAS | 15.0 | **14.98** | 15.0 | -0.02 | 13,775 | CS+chunirec |
| Falsum Atlantis. | MAS | 15.0 | **14.98** | 15.0 | -0.02 | 19,960 | CS+chunirec |
| Cult future | MAS | 15.0 | **14.98** | 15.0 | -0.02 | 17,541 | CS+chunirec |
| Hainuwele | MAS | 14.9 | **14.98** | 15.0 | +0.08 | 23,002 | CS+chunirec |
| Exitium | MAS | 14.9 | **14.98** | 15.0 | +0.08 | 20,879 | CS+chunirec |
| Vallista | MAS | 14.8 | **14.98** | 15.0 | +0.18 | 24,445 | CS+chunirec |
| Marigold `[日服]` | MAS | 15.2 | **14.97** | 15.0 | -0.23 | 7,617 | CS+chunirec |
| Opfer | MAS | 15.0 | **14.97** | 15.0 | -0.03 | 25,254 | CS+chunirec |
| Black MInD | MAS | 15.0 | **14.97** | 15.0 | -0.03 | 16,144 | CS+chunirec |
| Surrogate Life | MAS | 14.9 | **14.97** | 15.0 | +0.07 | 19,978 | CS+chunirec |
| Don't Fight The Music | MAS | 14.9 | **14.97** | 15.0 | +0.07 | 27,353 | CS+chunirec |
| Sheriruth | MAS | 14.9 | **14.97** | 15.0 | +0.07 | 20,322 | CS+chunirec |
| DEvourER `[日服]` | MAS | 14.8 | **14.97** | 15.0 | +0.17 | 11,903 | CS+chunirec |
| Igallta | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 18,766 | CS+chunirec |
| 宵の平安京 Stargazer | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 12,504 | CS+chunirec |
| Ré：Ré `[日服]` | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 6,677 | CS+chunirec |
| hyperreality `[日服]` | MAS | 15.2 | **14.95** | 15.0 | -0.25 | 12,035 | CS+chunirec |
| タイガーランペイジ | ULT | 15.0 | **14.95** | 15.0 | -0.05 | 10,735 | CS+chunirec |
| Blackmagik Blazing | MAS | 15.0 | **14.95** | 15.0 | -0.05 | 24,287 | CS+chunirec |
| Caliburne ～Story of the Legendary sword～ | MAS | 14.9 | **14.95** | 15.0 | +0.05 | 24,617 | CS+chunirec |
| 真千年女王 | MAS | 14.9 | **14.95** | 15.0 | +0.05 | 23,340 | CS+chunirec |
| 幻想ロードオブキング | MAS | 14.9 | **14.95** | 14.9 | +0.05 | 15,311 | CS+chunirec |
| 7thSense | MAS | 14.9 | **14.95** | 14.9 | +0.05 | 9,456 | CS+chunirec |
| Burn it All | MAS | 14.8 | **14.95** | 14.9 | +0.15 | 15,548 | CS+chunirec |
| Spasmodic | MAS | 14.6 | **14.95** | 14.9 | +0.35 | 11,700 | chunirec |
| 化けの花 `[日服]` | ULT | 14.9 | **14.94** | 14.9 | +0.04 | 13,689 | CS+chunirec |
| サドマミホリック | ULT | 14.9 | **14.93** | 14.9 | +0.03 | 15,568 | CS+chunirec |
| BATTLE NO.1 | MAS | 14.9 | **14.93** | 14.9 | +0.03 | 24,323 | CS+chunirec |
| 閃鋼のブリューナク | MAS | 14.6 | **14.93** | 14.9 | +0.33 | 25,401 | CS+chunirec |
| Singularity | MAS | 15.1 | **14.92** | 14.9 | -0.18 | 16,275 | CS+chunirec |
| taboo tears you up | ULT | 15.0 | **14.92** | 14.9 | -0.08 | 13,239 | CS+chunirec |
| 封焔の135秒 | MAS | 15.0 | **14.92** | 14.9 | -0.08 | 23,681 | CS+chunirec |
| Tuk Tuk Boshi | MAS | 14.8 | **14.92** | 14.9 | +0.12 | 18,644 | CS+chunirec |
| Sparking Revolver | MAS | 14.7 | **14.92** | 14.9 | +0.22 | 23,626 | CS+chunirec |
| 月の光 | MAS | 14.7 | **14.92** | 14.9 | +0.22 | 19,421 | CS+chunirec |
| Teriqma `[日服]` | ULT | 14.9 | **14.91** | 14.9 | +0.01 | 9,775 | CS+chunirec |
| 猛進ソリストライフ！ | ULT | 14.8 | **14.91** | 14.9 | +0.11 | 12,290 | CS+chunirec |
| Cthugha | MAS | 14.8 | **14.91** | 14.9 | +0.11 | 16,888 | CS+chunirec |
| G e n g a o z o | MAS | 14.7 | **14.91** | 14.9 | +0.21 | 24,634 | CS+chunirec |
| Climax | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 27,856 | CS+chunirec |
| Ascension to Heaven | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 24,546 | CS+chunirec |
| The Music of Violent Eating `[日服]` | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 11,613 | CS+chunirec |
| ウニの歌(Nanoru Naganai Remix) `[日服]` | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 4,719 | ChuniSupport |
| Superbia | MAS | 14.9 | **14.90** | 14.9 | 0.00 | 17,173 | CS+chunirec |
| Parousia `[日服]` | ULT | 15.1 | **14.89** | 14.9 | -0.21 | 7,894 | CS+chunirec |
| ホーリーサンバランド | MAS | 15.0 | **14.89** | 14.9 | -0.11 | 20,173 | CS+chunirec |
| TEmPTaTiON | MAS | 15.0 | **14.89** | 14.9 | -0.11 | 22,825 | CS+chunirec |
| 夕焼けのRed Parade | MAS | 14.9 | **14.89** | 14.9 | -0.01 | 22,629 | CS+chunirec |
| Longinus | MAS | 14.9 | **14.89** | 14.9 | -0.01 | 18,550 | CS+chunirec |
| Melodiniq `[日服]` | EXP | 14.9 | **14.88** | 14.9 | -0.02 | 3,734 | ChuniSupport |
| Drift `[日服]` | MAS | 14.8 | **14.88** | 14.9 | +0.08 | 3,975 | ChuniSupport |
| 花と、雪と、ドラムンベース。 | MAS | 14.6 | **14.88** | 14.9 | +0.28 | 13,636 | chunirec |
| Blue Noise | MAS | 14.5 | **14.88** | 14.9 | +0.38 | 23,991 | CS+chunirec |
| MARENOL | MAS | 15.0 | **14.87** | 14.9 | -0.13 | 26,801 | CS+chunirec |
| Wizdomiot | MAS | 15.0 | **14.87** | 14.9 | -0.13 | 23,999 | CS+chunirec |
| Kattobi KEIKYU Rider | MAS | 14.9 | **14.87** | 14.9 | -0.03 | 27,303 | CS+chunirec |
| Everlasting Today | MAS | 14.8 | **14.87** | 14.9 | +0.07 | 23,035 | CS+chunirec |
| Synthesis. | MAS | 15.0 | **14.86** | 14.9 | -0.14 | 18,434 | CS+chunirec |
| 最終鬼畜妹フランドール・S (Chroma Remix) | MAS | 15.0 | **14.86** | 14.9 | -0.14 | 17,044 | CS+chunirec |
| Dark Falchion `[日服]` | MAS | 15.0 | **14.86** | 14.9 | -0.14 | 2,847 | ChuniSupport |
| 水晶世界 ～Fracture～ | MAS | 14.9 | **14.86** | 14.9 | -0.04 | 22,631 | CS+chunirec |
| ウルガレオン | MAS | 14.7 | **14.86** | 14.9 | +0.16 | 10,805 | chunirec |
| 《自戒》 ～ Paganelope | MAS | 14.6 | **14.86** | 14.9 | +0.26 | 16,477 | chunirec |
| Trackless wilderness | MAS | 14.9 | **14.85** | 14.9 | -0.05 | 22,748 | CS+chunirec |
| 〚献身〛 ～Paradox of Choice | MAS | 14.9 | **14.85** | 14.9 | -0.05 | 14,553 | CS+chunirec |
| Calamity Fortune | MAS | 14.8 | **14.85** | 14.8 | +0.05 | 27,005 | CS+chunirec |
| スピカの天秤 | MAS | 14.8 | **14.85** | 14.8 | +0.05 | 25,546 | CS+chunirec |
| MEGATON BLAST | MAS | 14.8 | **14.85** | 14.9 | +0.05 | 24,771 | CS+chunirec |
| Sound Chimera | MAS | 14.8 | **14.85** | 14.9 | +0.05 | 25,044 | CS+chunirec |
| Swift Swing | MAS | 14.8 | **14.85** | 14.8 | +0.05 | 8,967 | CS+chunirec |
| 田中 | MAS | 14.7 | **14.85** | 14.8 | +0.15 | 14,305 | chunirec |
| ウニの歌 | MAS | 14.6 | **14.85** | 14.8 | +0.25 | 12,827 | chunirec |
| Aiolos | MAS | 15.0 | **14.84** | 14.8 | -0.16 | 16,388 | CS+chunirec |
| Re:Still `[日服]` | MAS | 15.0 | **14.84** | 14.8 | -0.16 | 4,349 | ChuniSupport |
| AstrøNotes. | MAS | 14.9 | **14.84** | 14.8 | -0.06 | 20,273 | CS+chunirec |
| Metaverse Do Be Like This `[日服]` | MAS | 14.9 | **14.84** | 14.8 | -0.06 | 2,723 | ChuniSupport |
| GOLDEN RULE | MAS | 14.7 | **14.84** | 14.8 | +0.14 | 20,386 | CS+chunirec |
| BLUE ZONE | MAS | 14.7 | **14.84** | 14.8 | +0.14 | 14,347 | chunirec |
| FLUFFY FLASH | MAS | 14.7 | **14.84** | 14.8 | +0.14 | 15,082 | chunirec |
| E.V.E `[日服]` | MAS | 15.0 | **14.83** | 14.8 | -0.17 | 4,752 | ChuniSupport |
| Lemegeton -little key of solomon- | MAS | 14.9 | **14.83** | 14.8 | -0.07 | 20,769 | CS+chunirec |
| #SUP3RORBITAL | MAS | 14.9 | **14.83** | 14.8 | -0.07 | 19,318 | CS+chunirec |
| WE'RE BACK!! | MAS | 14.6 | **14.83** | 14.8 | +0.23 | 14,390 | chunirec |
| Elemental Creation | MAS | 14.5 | **14.83** | 14.8 | +0.33 | 25,273 | CS+chunirec |
| 初音ミクの激唱 | MAS | 14.8 | **14.82** | 14.8 | +0.02 | 29,309 | CS+chunirec |
| YOUNITHM `[日服]` | EXP | 14.8 | **14.82** | 14.8 | +0.02 | 6,340 | CS+chunirec |
| 《本能》 ～ ReCoda | MAS | 14.6 | **14.82** | 14.8 | +0.22 | 15,159 | chunirec |
| 雷切-RAIKIRI- | MAS | 14.9 | **14.81** | 14.8 | -0.09 | 17,341 | CS+chunirec |
| 8-EM | MAS | 14.8 | **14.81** | 14.8 | +0.01 | 23,913 | CS+chunirec |
| Aragami | MAS | 14.6 | **14.81** | 14.8 | +0.21 | 25,844 | CS+chunirec |
| JIGOKU STATION CENTRAL GATE | ULT | 14.9 | **14.80** | 14.8 | -0.10 | 13,421 | CS+chunirec |
| 骸骨楽団とリリア | ULT | 14.9 | **14.80** | 14.8 | -0.10 | 9,575 | CS+chunirec |
| Titania | MAS | 14.9 | **14.80** | 14.8 | -0.10 | 25,916 | CS+chunirec |
| Hyperion `[日服]` | ULT | 14.8 | **14.80** | 14.8 | 0.00 | 7,330 | CS+chunirec |
| Crimson Phoenix | MAS | 14.8 | **14.80** | 14.8 | 0.00 | 19,431 | CS+chunirec |
| 少女A | MAS | 14.5 (国14.3) | **14.80** | 14.8 | +0.30 | 9,913 | chunirec |
| 風仁雷仁 | ULT | 14.9 | **14.79** | 14.8 | -0.11 | 9,658 | CS+chunirec |
| 渦状銀河のシンフォニエッタ `[日服]` | MAS | 14.9 | **14.79** | 14.8 | -0.11 | 12,859 | CS+chunirec |
| Hardsync `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 12,218 | CS+chunirec |
| Angelic Layer `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 13,761 | CS+chunirec |
| 当たり前田の小野美苗 `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 13,357 | CS+chunirec |
| Tango Rouge | MAS | 14.5 | **14.79** | 14.8 | +0.29 | 22,190 | CS+chunirec |
| オンソクデイズ!! | MAS | 14.9 | **14.78** | 14.8 | -0.12 | 17,528 | CS+chunirec |
| AMAZING MIGHTYYYY!!!! | MAS | 14.8 | **14.78** | 14.8 | -0.02 | 25,393 | CS+chunirec |
| エータ・ベータ・イータ | MAS | 14.8 | **14.78** | 14.8 | -0.02 | 20,953 | CS+chunirec |
| Scarlet Lance | MAS | 14.7 | **14.78** | 14.8 | +0.08 | 22,796 | CS+chunirec |
| 空間創造理論 | MAS | 14.6 | **14.78** | 14.8 | +0.18 | 11,544 | chunirec |
| Love's Theme of BADASS ～バッド・アス 愛のテーマ～ | MAS | 14.4 | **14.78** | 14.8 | +0.38 | 10,809 | chunirec |
| ALTER EGO `[日服]` | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 8,182 | CS+chunirec |
| SINister Evolution | MAS | 14.9 | **14.77** | 14.8 | -0.13 | 21,490 | CS+chunirec |
| 旅星に渇く | MAS | 14.9 | **14.77** | 14.8 | -0.13 | 14,310 | CS+chunirec |
| Blessed Rain | MAS | 14.8 | **14.77** | 14.8 | -0.03 | 21,234 | CS+chunirec |
| 最終鬼畜妹フランドール・S (原口沙輔は鬼畜なのか？remix) `[日服]` | MAS | 14.7 | **14.77** | 14.8 | +0.07 | 4,809 | ChuniSupport |
| BUCHiGiRE Berserker | MAS | 14.8 | **14.76** | 14.8 | -0.04 | 22,185 | CS+chunirec |
| luna blu | MAS | 14.5 | **14.76** | 14.8 | +0.26 | 18,314 | chunirec |
| CELERITAS | MAS | 14.5 | **14.76** | 14.8 | +0.26 | 13,154 | chunirec |
| MuseDashを作っているPeroPeroGamesさんが倒産しちゃったよ～ | MAS | 14.5 | **14.76** | 14.8 | +0.26 | 10,276 | chunirec |
| Tempestissimo | MAS | 14.9 | **14.75** | 14.7 | -0.15 | 18,932 | CS+chunirec |
| 愛と煩悩と輪廻と常識の極彩世界 `[日服]` | MAS | 14.9 | **14.75** | 14.8 | -0.15 | 11,345 | CS+chunirec |
| 腐れ外道とチョコレゐト | ULT | 14.8 | **14.75** | 14.8 | -0.05 | 20,976 | CS+chunirec |
| Imperishable Night 2006 (2016 Refine) | MAS | 14.7 | **14.75** | 14.8 | +0.05 | 24,998 | CS+chunirec |
| Moon of Noon | MAS | 14.4 | **14.75** | 14.7 | +0.35 | 11,405 | chunirec |
| Excalibur ～Revived resolution～ | MAS | 14.8 | **14.74** | 14.7 | -0.06 | 23,190 | CS+chunirec |
| LiftOff | MAS | 14.7 | **14.74** | 14.7 | +0.04 | 11,553 | chunirec |
| Halcyon | MAS | 14.6 | **14.74** | 14.7 | +0.14 | 27,172 | CS+chunirec |
| Desperado Waltz | MAS | 14.6 | **14.74** | 14.7 | +0.14 | 13,446 | chunirec |
| 幽霊船戦 `[日服]` | MAS | 14.6 | **14.74** | 14.7 | +0.14 | 10,206 | chunirec |
| 愛して愛して愛して `[日服]` | MAS | 14.5 | **14.74** | 14.7 | +0.24 | 4,242 | ChuniSupport |
| うたかたのせかいで | MAS | 14.8 | **14.73** | 14.7 | -0.07 | 21,423 | CS+chunirec |
| Everlasting Liberty | MAS | 14.7 | **14.73** | 14.7 | +0.03 | 20,953 | CS+chunirec |
| 色彩過剰のダイアリーミュージック | MAS | 14.7 | **14.73** | 14.7 | +0.03 | 13,982 | chunirec |
| Sage | MAS | 14.7 | **14.73** | 14.7 | +0.03 | 19,543 | CS+chunirec |
| Dreadnought | MAS | 14.5 | **14.73** | 14.7 | +0.23 | 24,378 | CS+chunirec |
| Grievous Lady | MAS | 14.8 | **14.72** | 14.7 | -0.08 | 29,876 | CS+chunirec |
| Paqqin (tpz Despair Remix) | MAS | 14.8 | **14.72** | 14.7 | -0.08 | 22,702 | CS+chunirec |
| 極圏 | MAS | 14.6 | **14.72** | 14.7 | +0.12 | 26,023 | CS+chunirec |
| Genesis | MAS | 14.5 | **14.71** | 14.7 | +0.21 | 25,667 | CS+chunirec |
| MUSIC PЯAYER `[日服]` | ULT | 14.8 | **14.70** | 14.7 | -0.10 | 9,292 | CS+chunirec |
| Nhelv | MAS | 14.7 | **14.70** | 14.7 | 0.00 | 22,804 | CS+chunirec |
| GEOMETRIC DANCE | MAS | 14.7 | **14.70** | 14.7 | 0.00 | 10,050 | chunirec |
| ジングルベル | MAS | 14.6 | **14.70** | 14.7 | +0.10 | 27,344 | CS+chunirec |
| Walzer für das Nichts | MAS | 14.6 | **14.70** | 14.7 | +0.10 | 21,298 | CS+chunirec |
| 星の器～STAR OF ANDROMEDA | MAS | 14.5 | **14.70** | 14.7 | +0.20 | 22,561 | CS+chunirec |
| Therapeutic Hoedown | MAS | 14.4 | **14.70** | 14.7 | +0.30 | 15,952 | chunirec |
| B100d Hunter | MAS | 14.7 | **14.69** | 14.7 | -0.01 | 20,427 | CS+chunirec |
| PUPA | MAS | 14.6 | **14.69** | 14.7 | +0.09 | 26,907 | CS+chunirec |
| Daydreama | MAS | 14.6 | **14.69** | 14.7 | +0.09 | 7,536 | chunirec |
| 初音ミクの消失 | MAS | 14.5 | **14.69** | 14.7 | +0.19 | 30,489 | CS+chunirec |
| ずんずんサファリ | MAS | 14.8 | **14.68** | 14.7 | -0.12 | 14,215 | CS+chunirec |
| Evans | ULT | 14.7 | **14.68** | 14.7 | -0.02 | 14,923 | chunirec |
| ミュージック・リボルバー | MAS | 14.6 | **14.68** | 14.7 | +0.08 | 16,352 | chunirec |
| 本物のヒーローとの戦い | MAS | 14.6 | **14.68** | 14.7 | +0.08 | 15,356 | chunirec |
| PRAGMATISM -RESURRECTION- | MAS | 14.3 | **14.68** | 14.7 | +0.38 | 14,683 | chunirec |
| 創 -汝ら新世界へ歩む者なり- `[日服]` | EXP | 14.7 | **14.67** | 14.7 | -0.03 | 6,478 | chunirec |
| ハードコア・シンドローム | MAS | 14.6 | **14.67** | 14.7 | +0.07 | 23,583 | CS+chunirec |
| 管弦楽組曲 第3番 ニ長調「第2曲（G線上のアリア）」BWV.1068-2 | MAS | 14.5 | **14.67** | 14.7 | +0.17 | 23,271 | CS+chunirec |
| MegiddØ | EXP | 14.5 (国14.4) | **14.67** | 14.7 | +0.17 | 6,601 | chunirec |
| felys -final remix- | MAS | 14.4 | **14.67** | 14.7 | +0.27 | 21,490 | CS+chunirec |
| 「四季」より「冬」 | MAS | 14.4 | **14.67** | 14.7 | +0.27 | 13,708 | chunirec |
| Imprinting `[日服]` | MAS | 14.4 | **14.67** | 14.7 | +0.27 | 3,660 | ChuniSupport |
| もぺもぺ | MAS | 14.2 | **14.67** | 14.7 | +0.47 | 14,411 | chunirec |
| NightTheater | MAS | 14.5 | **14.66** | 14.7 | +0.16 | 23,545 | CS+chunirec |
| Crossmythos Rhapsodia | EXP | 14.6 | **14.65** | 14.7 | +0.05 | 10,549 | chunirec |
| Alexandrite | MAS | 14.4 | **14.65** | 14.6 | +0.25 | 13,970 | chunirec |
| 人マニア | MAS | 14.2 | **14.65** | 14.6 | +0.45 | 11,155 | chunirec |
| THE TRiANGLE `[日服]` | MAS | 14.9 | **14.64** | 14.6 | -0.26 | 9,307 | CS+chunirec |
| 勦滅 `[日服]` | MAS | 14.9 | **14.64** | 14.6 | -0.26 | 3,528 | ChuniSupport |
| ハイセンスナンセンス | MAS | 14.4 | **14.64** | 14.6 | +0.24 | 23,307 | CS+chunirec |
| チョウの標本 | MAS | 14.3 | **14.64** | 14.6 | +0.34 | 23,057 | CS+chunirec |
| larva | MAS | 14.7 | **14.63** | 14.6 | -0.07 | 25,904 | CS+chunirec |
| VALLIS-NERIA | MAS | 14.6 | **14.63** | 14.6 | +0.03 | 10,999 | chunirec |
| Random | MAS | 14.4 | **14.63** | 14.6 | +0.23 | 13,007 | chunirec |
| Sweet & Sour `[日服]` | EXP | 14.4 | **14.63** | 14.6 | +0.23 | 4,025 | chunirec |
| AttraqtiA | MAS | 14.9 | **14.62** | 14.6 | -0.28 | 26,359 | CS+chunirec |
| 内臓♡マニピ | MAS | 14.7 | **14.62** | 14.6 | -0.08 | 8,820 | chunirec |
| Nijirate Fanatics | MAS | 14.4 | **14.62** | 14.6 | +0.22 | 23,786 | CS+chunirec |
| luminoid love PART2 | MAS | 14.2 | **14.62** | 14.6 | +0.42 | 9,717 | chunirec |
| Stargazing Dreamer | MAS | 14.9 | **14.61** | 14.6 | -0.29 | 15,537 | CS+chunirec |
| Verse X `[日服]` | EXP | 14.5 | **14.61** | 14.6 | +0.11 | 5,342 | chunirec |
| The wheel to the right | MAS | 14.4 | **14.61** | 14.6 | +0.21 | 27,665 | CS+chunirec |
| Reverie ft. xia `[日服]` | MAS | 14.7 | **14.60** | 14.6 | -0.10 | 3,721 | ChuniSupport |
| Name of oath | MAS | 14.5 | **14.60** | 14.6 | +0.10 | 21,644 | CS+chunirec |
| U ARE | MAS | 14.5 | **14.60** | 14.6 | +0.10 | 20,687 | CS+chunirec |
| Disruptor Array | EXP | 14.4 | **14.60** | 14.6 | +0.20 | 14,058 | chunirec |
| Joe Fight | MAS | 14.3 | **14.60** | 14.6 | +0.30 | 10,287 | chunirec |
| †大闘士＝クライン・フォーゲル・シュピール＝えりか† | MAS | 14.6 | **14.59** | 14.6 | -0.01 | 13,675 | chunirec |
| Philosopher | MAS | 14.5 | **14.59** | 14.6 | +0.09 | 22,510 | CS+chunirec |
| 神鳴 | EXP | 14.5 | **14.59** | 14.6 | +0.09 | 6,595 | chunirec |
| conflict | MAS | 14.3 | **14.59** | 14.6 | +0.29 | 25,722 | CS+chunirec |
| Chaotic Ørder | EXP | 14.3 | **14.59** | 14.6 | +0.29 | 11,366 | chunirec |
| ヒュブリスの頂に聳えるのは | MAS | 14.9 | **14.58** | 14.6 | -0.32 | 17,177 | CS+chunirec |
| 初音天地開闢神話 | MAS | 14.8 | **14.58** | 14.6 | -0.22 | 26,273 | CS+chunirec |
| MORNINGLOOM `[日服]` | MAS | 14.6 | **14.58** | 14.6 | -0.02 | 8,986 | chunirec |
| ナイト・オブ・ナイツ (かめりあ’s“ワンス・アポン・ア・ナイト”Remix) | MAS | 14.4 | **14.58** | 14.6 | +0.18 | 22,725 | CS+chunirec |
| Iudicium “Apocalypsis Mix” | MAS | 14.4 | **14.58** | 14.6 | +0.18 | 16,095 | chunirec |
| Malleus Maleficarum | MAS | 14.8 | **14.57** | 14.6 | -0.23 | 14,972 | CS+chunirec |
| Valsqotch | MAS | 14.5 | **14.57** | 14.6 | +0.07 | 15,775 | chunirec |
| セイクリッド　ルイン | MAS | 14.4 | **14.57** | 14.6 | +0.17 | 26,265 | CS+chunirec |
| 花たちに希望を | MAS | 14.3 | **14.57** | 14.6 | +0.27 | 15,466 | chunirec |
| Chronomia | MAS | 14.9 | **14.56** | 14.6 | -0.34 | 20,030 | CS+chunirec |
| ZEUS | MAS | 14.5 | **14.56** | 14.6 | +0.06 | 21,521 | CS+chunirec |
| XL TECHNO -More Dance Remix- | MAS | 14.5 | **14.56** | 14.6 | +0.06 | 26,465 | CS+chunirec |
| 神々が恋した幻想郷 | MAS | 14.4 | **14.56** | 14.6 | +0.16 | 20,906 | CS+chunirec |
| 《偏愛》 ～ Shattered Memories | MAS | 14.4 | **14.56** | 14.6 | +0.16 | 20,599 | CS+chunirec |
| ouroboros -twin stroke of the end- | MAS | 14.8 | **14.55** | 14.5 | -0.25 | 26,399 | CS+chunirec |
| Ai Nov | MAS | 14.8 | **14.55** | 14.5 | -0.25 | 26,994 | CS+chunirec |
| Parad'ox | MAS | 14.7 | **14.55** | 14.5 | -0.15 | 23,011 | CS+chunirec |
| Warp Speed `[日服]` | MAS | 14.4 | **14.55** | 14.5 | +0.15 | 7,452 | chunirec |
| We Gonna Journey | MAS | 14.2 | **14.55** | 14.6 | +0.35 | 23,340 | CS+chunirec |
| Jack-the-Ripper◆ | MAS | 14.2 | **14.55** | 14.6 | +0.35 | 22,190 | CS+chunirec |
| Alea jacta est! | MAS | 14.8 | **14.54** | 14.5 | -0.26 | 26,136 | CS+chunirec |
| コンクエスト・チャレンジ `[日服]` | MAS | 14.7 | **14.54** | 14.5 | -0.16 | 2,735 | ChuniSupport |
| Good bye, Merry-Go-Round. | MAS | 14.6 | **14.54** | 14.5 | -0.06 | 25,525 | CS+chunirec |
| Destined Marionette | MAS | 14.5 | **14.54** | 14.5 | +0.04 | 9,057 | chunirec |
| 紅華刑 | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 18,327 | chunirec |
| jaQup | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 9,026 | chunirec |
| 超熊猫的周遊記（ワンダーパンダートラベラー） | MAS | 14.6 | **14.53** | 14.5 | -0.07 | 7,327 | chunirec |
| Dèfandour | MAS | 14.5 | **14.53** | 14.5 | +0.03 | 12,752 | chunirec |
| Supersonic Generation | MAS | 14.4 | **14.53** | 14.5 | +0.13 | 23,146 | CS+chunirec |
| Evans | MAS | 14.4 | **14.53** | 14.5 | +0.13 | 23,999 | CS+chunirec |
| 凛として咲く花の如く | ULT | 14.3 | **14.53** | 14.5 | +0.23 | 13,268 | chunirec |
| Fracture Ray | MAS | 14.7 | **14.52** | 14.5 | -0.18 | 31,335 | CS+chunirec |
| AXION | MAS | 14.7 | **14.52** | 14.5 | -0.18 | 24,049 | CS+chunirec |
| Destr0yer | MAS | 14.5 | **14.52** | 14.5 | +0.02 | 25,603 | CS+chunirec |
| Akasagarbha -reincarnate- | MAS | 14.5 | **14.52** | 14.5 | +0.02 | 16,004 | chunirec |
| アンサレステラー `[日服]` | MAS | 14.5 | **14.52** | 14.5 | +0.02 | 3,037 | ChuniSupport |
| 星界ちゃんと可不ちゃんのおつかい合騒曲 | MAS | 14.3 | **14.52** | 14.5 | +0.22 | 15,875 | chunirec |
| χρόνος | MAS | 14.8 | **14.51** | 14.5 | -0.29 | 15,137 | CS+chunirec |
| VERTeX | MAS | 14.7 | **14.51** | 14.5 | -0.19 | 26,358 | CS+chunirec |
| バカ通信 `[日服]` | MAS | 14.6 | **14.51** | 14.5 | -0.09 | 7,026 | chunirec |
| シャッキーーン！！ | MAS | 14.4 | **14.51** | 14.5 | +0.11 | 22,136 | CS+chunirec |
| Hydra | MAS | 14.4 | **14.51** | 14.5 | +0.11 | 11,605 | chunirec |
| ちゅ、お注射。 `[日服]` | MAS | 14.4 | **14.51** | 14.5 | +0.11 | 4,850 | ChuniSupport |
| GEMINI -C- | MAS | 14.2 | **14.51** | 14.5 | +0.31 | 21,977 | CS+chunirec |
| In the Straying Story `[日服]` | MAS | 14.7 | **14.50** | 14.5 | -0.20 | 7,590 | chunirec |
| J219 | MAS | 14.5 | **14.50** | 14.5 | 0.00 | 15,233 | chunirec |
| Black Lotus | MAS | 14.4 | **14.50** | 14.5 | +0.10 | 23,109 | CS+chunirec |
| Twilight | MAS | 14.4 | **14.50** | 14.5 | +0.10 | 19,834 | CS+chunirec |
| 輪廻玲々 `[日服]` | EXP | 14.4 | **14.50** | 14.5 | +0.10 | 5,264 | chunirec |
| DRAGONLADY | MAS | 14.2 | **14.50** | 14.5 | +0.30 | 24,633 | CS+chunirec |
| GODLINESS | MAS | 14.2 | **14.50** | 14.5 | +0.30 | 13,888 | chunirec |

### Lv.14 拟合区（14.00 – 14.49）（共 373 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Road to Aventura `[日服]` | MAS | 14.7 | **14.49** | 14.5 | -0.21 | 7,853 | chunirec |
| 白庭 | MAS | 14.3 | **14.49** | 14.5 | +0.19 | 12,945 | chunirec |
| Oracle | MAS | 14.8 | **14.48** | 14.5 | -0.32 | 17,704 | CS+chunirec |
| folern | MAS | 14.7 | **14.48** | 14.5 | -0.22 | 29,090 | CS+chunirec |
| deadeye | MAS | 14.7 | **14.48** | 14.5 | -0.22 | 18,552 | CS+chunirec |
| Ai C | MAS | 14.7 | **14.48** | 14.5 | -0.22 | 10,950 | chunirec |
| ENDYMION | EXP | 14.5 | **14.48** | 14.5 | -0.02 | 24,540 | CS+chunirec |
| MALKUTH -The Last Ruler of Terrestrials- | EXP | 14.5 | **14.48** | 14.5 | -0.02 | 15,289 | chunirec |
| SUPER AMBULANCE | MAS | 14.5 | **14.48** | 14.5 | -0.02 | 18,764 | CS+chunirec |
| Alma | MAS | 14.0 | **14.48** | 14.5 | +0.48 | 22,173 | CS+chunirec |
| 〚盲従〛 ～Fantasia Sonata Flower | MAS | 14.7 | **14.47** | 14.5 | -0.23 | 10,591 | chunirec |
| アルストロメリア | ULT | 14.6 | **14.47** | 14.5 | -0.13 | 14,487 | chunirec |
| きゅびびびびずむ | MAS | 14.5 | **14.47** | 14.5 | -0.03 | 10,680 | chunirec |
| Strahv | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 18,454 | chunirec |
| 8OROCHI | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 18,392 | chunirec |
| Ringed Genesis | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 12,749 | chunirec |
| 激烈!!!!ファミレスガールは帰しま1000!!!! | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 12,348 | chunirec |
| ヤババイナ `[日服]` | MAS | 14.3 | **14.47** | 14.5 | +0.17 | 6,267 | chunirec |
| MOMOCO68000 `[日服]` | MAS | 14.2 | **14.47** | 14.5 | +0.27 | 7,087 | chunirec |
| ギガンティックO.T.N | MAS | 14.1 | **14.47** | 14.5 | +0.37 | 26,507 | CS+chunirec |
| Alcyone | MAS | 14.6 | **14.46** | 14.5 | -0.14 | 9,306 | chunirec |
| Air | MAS | 14.5 | **14.46** | 14.5 | -0.04 | 27,107 | CS+chunirec |
| Luminous CANDY `[日服]` | MAS | 14.5 | **14.46** | 14.5 | -0.04 | 4,247 | ChuniSupport |
| 《投影》 ～ Oh My Baby Doll | MAS | 14.4 | **14.46** | 14.5 | +0.06 | 14,839 | chunirec |
| Regulus | MAS | 14.4 | **14.46** | 14.5 | +0.06 | 10,797 | chunirec |
| マツヨイナイトバグ | MAS | 14.3 | **14.46** | 14.5 | +0.16 | 12,224 | chunirec |
| Nyan Cat | MAS | 14.2 | **14.46** | 14.5 | +0.26 | 11,343 | chunirec |
| テトリス | MAS | 14.2 | **14.46** | 14.5 | +0.26 | 12,109 | chunirec |
| My First Phone | MAS | 14.0 | **14.46** | 14.5 | +0.46 | 26,066 | CS+chunirec |
| Pastel Party | MAS | 14.0 | **14.46** | 14.5 | +0.46 | 16,667 | chunirec |
| チューリングの跡 | EXP | 14.0 | **14.46** | 14.5 | +0.46 | 7,696 | chunirec |
| On And On!! `[日服]` | MAS | 14.8 | **14.45** | 14.4 | -0.35 | 4,678 | ChuniSupport |
| Earthly Light `[日服]` | MAS | 14.8 | **14.45** | 14.4 | -0.35 | 596 | ChuniSupport |
| Last Celebration | MAS | 14.7 | **14.45** | 14.5 | -0.25 | 27,879 | CS+chunirec |
| ノーライ | MAS | 14.5 | **14.45** | 14.5 | -0.05 | 9,488 | chunirec |
| Ultimate taste `[日服]` | MAS | 14.5 | **14.45** | 14.5 | -0.05 | 9,673 | chunirec |
| Satellite System ft.Diana Chiaki | MAS | 14.3 | **14.45** | 14.5 | +0.15 | 14,132 | chunirec |
| ピアノ協奏曲第１番”蠍火” | EXP | 14.2 | **14.45** | 14.4 | +0.25 | 22,824 | CS+chunirec |
| チルノのパーフェクトさんすう教室　⑨周年バージョン | MAS | 14.0 | **14.45** | 14.4 | +0.45 | 24,757 | CS+chunirec |
| Overhea[r]t | MAS | 14.6 | **14.44** | 14.4 | -0.16 | 11,497 | chunirec |
| TECHNOPOLIS 2085 | MAS | 14.5 | **14.44** | 14.4 | -0.06 | 25,579 | CS+chunirec |
| Aether Crest: Celestial | EXP | 14.2 (国14.3) | **14.44** | 14.4 | +0.24 | 11,308 | chunirec |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 24,497 | CS+chunirec |
| SQUAD-Phvntom- | MAS | 14.5 | **14.43** | 14.4 | -0.07 | 20,846 | CS+chunirec |
| AVALON | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 22,315 | CS+chunirec |
| Tidal Wave | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 21,318 | CS+chunirec |
| 月詠に鳴る | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 24,122 | CS+chunirec |
| プナイプナイたいそう | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 19,749 | CS+chunirec |
| DX超性能フルメタル少女 | MAS | 14.3 | **14.43** | 14.4 | +0.13 | 22,982 | CS+chunirec |
| Gustav Battle | MAS | 14.1 | **14.43** | 14.4 | +0.33 | 21,917 | CS+chunirec |
| きゅうりバーにダイブ | MAS | 14.3 | **14.42** | 14.4 | +0.12 | 26,245 | CS+chunirec |
| Pre Paid Pog Punk Panic | MAS | 14.2 | **14.42** | 14.4 | +0.22 | 14,681 | chunirec |
| コトバノ廃都 `[日服]` | MAS | 14.6 | **14.41** | 14.4 | -0.19 | 3,906 | ChuniSupport |
| Star Saveler | MAS | 14.5 (国14.4) | **14.41** | 14.4 | -0.09 | 9,042 | chunirec |
| 妖々跋扈　～ Who done it！！！ | MAS | 14.4 | **14.41** | 14.4 | +0.01 | 14,607 | chunirec |
| 無双の咆哮 Warcry Overload `[日服]` | MAS | 14.3 | **14.41** | 14.4 | +0.11 | 3,819 | chunirec |
| Colossus `[日服]` | MAS | 14.2 | **14.41** | 14.4 | +0.21 | 3,548 | ChuniSupport |
| 暗晦にハイライト | MAS | 14.5 | **14.40** | 14.4 | -0.10 | 23,738 | CS+chunirec |
| 最終鬼畜妹フランドール・S | ULT | 14.5 | **14.40** | 14.4 | -0.10 | 19,968 | CS+chunirec |
| 言ノ葉カルマ | ULT | 14.3 | **14.40** | 14.4 | +0.10 | 6,702 | chunirec |
| conflict(斉唱) | MAS | 14.3 | **14.40** | 14.4 | +0.10 | 23,455 | CS+chunirec |
| MAXRAGE | MAS | 14.3 | **14.40** | 14.4 | +0.10 | 12,696 | chunirec |
| The Metaverse -First story of the SeelischTact- | EXP | 14.2 | **14.40** | 14.4 | +0.20 | 23,251 | CS+chunirec |
| ベースラインやってる？笑 | MAS | 14.2 | **14.40** | 14.4 | +0.20 | 23,043 | CS+chunirec |
| INFiNiTE ENERZY -Overdoze- | MAS | 14.2 | **14.40** | 14.4 | +0.20 | 10,949 | chunirec |
| 88D | MAS | 14.1 | **14.40** | 14.4 | +0.30 | 13,808 | chunirec |
| Mr. Wonderland | MAS | 14.0 | **14.40** | 14.4 | +0.40 | 20,287 | CS+chunirec |
| Zitronectar `[日服]` | MAS | 14.7 | **14.39** | 14.4 | -0.31 | 1,030 | ChuniSupport |
| OMAKENO Stroke `[日服]` | MAS | 14.6 | **14.39** | 14.4 | -0.21 | 4,856 | ChuniSupport |
| おしゃまなプリンセス | MAS | 14.5 | **14.39** | 14.4 | -0.11 | 10,517 | chunirec |
| Sqlupp | MAS | 14.4 | **14.39** | 14.4 | -0.01 | 22,407 | CS+chunirec |
| Hyper Active | MAS | 14.3 | **14.39** | 14.4 | +0.09 | 20,812 | CS+chunirec |
| ロストワンの号哭 | ULT | 14.2 | **14.39** | 14.4 | +0.19 | 11,774 | chunirec |
| Crystallize | MAS | 14.2 | **14.39** | 14.4 | +0.19 | 11,619 | chunirec |
| セガサターン起動音[H.][Remix] | MAS | 14.0 | **14.39** | 14.4 | +0.39 | 9,360 | chunirec |
| Prismatic Theory `[日服]` | MAS | 14.6 | **14.38** | 14.4 | -0.22 | 3,375 | ChuniSupport |
| オーバーライド | ULT | 14.5 | **14.38** | 14.4 | -0.12 | 12,480 | chunirec |
| 蒼穹舞楽 | MAS | 14.4 | **14.38** | 14.4 | -0.02 | 15,633 | chunirec |
| Black Swan Lake | MAS | 14.3 | **14.38** | 14.4 | +0.08 | 22,087 | CS+chunirec |
| absolute rightness | MAS | 14.3 | **14.38** | 14.4 | +0.08 | 23,009 | CS+chunirec |
| ウィーアーピコピコハンマーズ!!!! `[日服]` | MAS | 14.3 | **14.38** | 14.4 | +0.08 | 6,712 | chunirec |
| 幻想のサテライト | MAS | 14.2 | **14.38** | 14.4 | +0.18 | 24,517 | CS+chunirec |
| 痛快リズムアクション「B.B.K.K.B.K.K.」 | MAS | 14.2 | **14.38** | 14.4 | +0.18 | 12,227 | chunirec |
| XL TECHNO -More Dance Remix- | EXP | 13.9 | **14.38** | 14.4 | +0.48 | 14,946 | chunirec |
| Qliphothgear | MAS | 14.5 | **14.37** | 14.4 | -0.13 | 22,533 | CS+chunirec |
| めっちゃ煽ってくるタイプの音ゲーボス曲ちゃんなんかに負けないが？？？？？ | MAS | 14.5 | **14.37** | 14.4 | -0.13 | 17,451 | CS+chunirec |
| Theatore Creatore | MAS | 14.4 | **14.37** | 14.4 | -0.03 | 15,083 | chunirec |
| 幾望の月 | ULT | 14.2 | **14.37** | 14.4 | +0.17 | 13,725 | chunirec |
| イナイイナイ依存症 | MAS | 14.2 | **14.37** | 14.4 | +0.17 | 11,685 | chunirec |
| モンダイナイトリッパー！ | ULT | 14.2 | **14.37** | 14.4 | +0.17 | 9,857 | chunirec |
| 頓珍漢の宴 | MAS | 14.1 | **14.37** | 14.4 | +0.27 | 24,204 | CS+chunirec |
| 足立オウフwwww | MAS | 14.0 | **14.37** | 14.4 | +0.37 | 21,317 | CS+chunirec |
| ASH | MAS | 14.0 | **14.37** | 14.4 | +0.37 | 13,284 | chunirec |
| 音弾超人ゴリライザー | MAS | 13.9 | **14.37** | 14.4 | +0.47 | 14,631 | chunirec |
| Wildfire | MAS | 14.5 | **14.36** | 14.4 | -0.14 | 18,205 | CS+chunirec |
| せかいせいふく！ゆりあちゃん！ | MAS | 14.4 | **14.36** | 14.4 | -0.04 | 21,927 | CS+chunirec |
| Killing Rhythm | EXP | 14.3 | **14.36** | 14.4 | +0.06 | 26,042 | CS+chunirec |
| トリスメギストス | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 20,343 | CS+chunirec |
| Twice up Scenery | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 16,426 | chunirec |
| Brightness | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 14,376 | chunirec |
| ぼくらの16bit戦争 | MAS | 14.1 | **14.36** | 14.4 | +0.26 | 27,843 | CS+chunirec |
| Galaxy Collapse `[日服]` | EXP | 13.9 | **14.36** | 14.4 | +0.46 | 2,735 | chunirec |
| [CRYSTAL_ACCESS] | MAS | 14.6 | **14.35** | 14.3 | -0.25 | 24,488 | CS+chunirec |
| メズマライザー | ULT | 14.5 | **14.35** | 14.4 | -0.15 | 14,300 | chunirec |
| オススメ☆♂♀☆でぃすとぴあ | MAS | 14.4 | **14.35** | 14.3 | -0.05 | 23,283 | CS+chunirec |
| ENERGY SYNERGY MATRIX | MAS | 14.2 | **14.35** | 14.3 | +0.15 | 12,565 | chunirec |
| 六兆年と一夜物語 | ULT | 14.1 | **14.35** | 14.3 | +0.25 | 16,368 | chunirec |
| 《真紅》 ～ Pavane Pour La Flamme | MAS | 14.1 | **14.35** | 14.4 | +0.25 | 10,315 | chunirec |
| Äventyr | MAS | 14.0 (国13.8) | **14.35** | 14.3 | +0.35 | 20,454 | CS+chunirec |
| BOUNCE & DANCE | MAS | 14.5 | **14.34** | 14.3 | -0.16 | 5,499 | chunirec |
| Amatsu `[日服]` | MAS | 14.5 | **14.34** | 14.3 | -0.16 | 3,978 | ChuniSupport |
| Parousia | MAS | 14.4 | **14.34** | 14.3 | -0.06 | 23,694 | CS+chunirec |
| Elusive Enforcer | MAS | 14.3 | **14.34** | 14.3 | +0.04 | 9,927 | chunirec |
| SILENT BLUE | MAS | 14.2 | **14.34** | 14.3 | +0.14 | 10,149 | chunirec |
| INTERNET YAMERO | MAS | 14.0 | **14.34** | 14.3 | +0.34 | 15,298 | chunirec |
| 〚隔絶〛 ～Flame of Determination | MAS | 14.0 | **14.34** | 14.3 | +0.34 | 10,509 | chunirec |
| ジェヘナ | MAS | 14.0 | **14.34** | 14.3 | +0.34 | 12,702 | chunirec |
| GERBERA | MAS | 14.6 | **14.33** | 14.3 | -0.27 | 28,183 | CS+chunirec |
| ゴールドビジョン | MAS | 14.3 | **14.33** | 14.3 | +0.03 | 20,854 | CS+chunirec |
| ナイト・オブ・ナイツ (USAO Remix) | MAS | 14.3 | **14.33** | 14.3 | +0.03 | 26,059 | CS+chunirec |
| 業 -善なる神とこの世の悪について- | EXP | 14.2 | **14.33** | 14.3 | +0.13 | 26,946 | CS+chunirec |
| ソレイユ `[日服]` | MAS | 14.2 | **14.33** | 14.3 | +0.13 | 5,558 | chunirec |
| 砂漠のハンティングガール♡ | ULT | 14.1 | **14.33** | 14.3 | +0.23 | 10,536 | chunirec |
| Wing:No.6223 | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 9,546 | chunirec |
| Knockout Ravebox `[日服]` | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 2,935 | ChuniSupport |
| Hello! My World!! `[日服]` | MAS | 14.6 | **14.32** | 14.3 | -0.28 | 4,855 | ChuniSupport |
| 祈 -我ら神祖と共に歩む者なり- | EXP | 14.5 | **14.32** | 14.3 | -0.18 | 26,792 | CS+chunirec |
| しとしとと `[日服]` | MAS | 14.5 | **14.32** | 14.3 | -0.18 | 6,097 | chunirec |
| 《運命》 ～ Ray of Hope | MAS | 14.3 | **14.32** | 14.3 | +0.02 | 23,215 | CS+chunirec |
| 患部で止まってすぐ溶ける～狂気の優曇華院 | MAS | 14.2 | **14.32** | 14.3 | +0.12 | 25,216 | CS+chunirec |
| WWW `[日服]` | ULT | 14.2 | **14.32** | 14.3 | +0.12 | 3,295 | ChuniSupport |
| What's up? Pop! | EXP | 14.1 | **14.32** | 14.3 | +0.22 | 11,550 | chunirec |
| 東方妖々夢 ～the maximum moving about～ | MAS | 14.0 | **14.32** | 14.3 | +0.32 | 20,673 | CS+chunirec |
| ノンブレス・オブリージュ | MAS | 14.0 | **14.32** | 14.3 | +0.32 | 11,393 | chunirec |
| SON OF SUN | MAS | 14.4 | **14.31** | 14.3 | -0.09 | 27,436 | CS+chunirec |
| スパイダーダンス `[日服]` | MAS | 14.4 | **14.31** | 14.3 | -0.09 | 9,969 | chunirec |
| Fidget Dancer | MAS | 14.3 | **14.31** | 14.3 | +0.01 | 18,325 | chunirec |
| 最終鬼畜妹・一部声 | MAS | 14.0 | **14.31** | 14.3 | +0.31 | 22,960 | CS+chunirec |
| bubble attack | MAS | 14.0 | **14.31** | 14.3 | +0.31 | 15,085 | chunirec |
| CITRUS MONSTER | MAS | 14.6 | **14.30** | 14.3 | -0.30 | 26,593 | CS+chunirec |
| マトリョシカ `[日服]` | ULT | 14.4 | **14.30** | 14.3 | -0.10 | 2,833 | ChuniSupport |
| 最終鬼畜妹フランドール・S | MAS | 14.4 | **14.30** | 14.3 | -0.10 | 29,866 | CS+chunirec |
| Brain Power | MAS | 14.3 | **14.30** | 14.3 | 0.00 | 27,043 | CS+chunirec |
| TOXIC | MAS | 14.3 | **14.30** | 14.3 | 0.00 | 9,616 | chunirec |
| Smell of the Game `[日服]` | MAS | 14.1 | **14.30** | 14.3 | +0.20 | 3,114 | ChuniSupport |
| MUSIC PЯAYER | MAS | 14.0 | **14.30** | 14.3 | +0.30 | 22,595 | CS+chunirec |
| キルミーのベイベー！ `[日服]` | MAS | 14.0 | **14.30** | 14.3 | +0.30 | 14,028 | chunirec |
| 混沌を越えし我らが神聖なる調律主を讃えよ | EXP | 14.4 | **14.29** | 14.3 | -0.11 | 28,502 | CS+chunirec |
| New York Back Raise | MAS | 14.3 | **14.29** | 14.3 | -0.01 | 9,810 | chunirec |
| On your mark (104期 Ver.) | ULT | 14.3 | **14.29** | 14.3 | -0.01 | 11,161 | chunirec |
| JACKY [Remix] `[日服]` | MAS | 14.3 | **14.29** | 14.3 | -0.01 | 2,938 | ChuniSupport |
| インビジブル | MAS | 14.2 | **14.29** | 14.3 | +0.09 | 26,293 | CS+chunirec |
| Sunlight Starlight | MAS | 14.1 | **14.29** | 14.3 | +0.19 | 8,305 | chunirec |
| スコーピオンガールの貴重な捕食シーン | MAS | 14.1 | **14.29** | 14.3 | +0.19 | 9,935 | chunirec |
| 鬼KYOKAN | MAS | 14.0 | **14.29** | 14.3 | +0.29 | 20,229 | CS+chunirec |
| フリーフォール | MAS | 14.0 | **14.29** | 14.3 | +0.29 | 13,519 | chunirec |
| 《紀律》 ～ As One | MAS | 13.9 | **14.29** | 14.3 | +0.39 | 13,953 | chunirec |
| snooze | MAS | 13.9 | **14.29** | 14.3 | +0.39 | 14,182 | chunirec |
| glory MAX -to the MAXimum- `[日服]` | MAS | 14.8 | **14.28** | 14.3 | -0.52 | 7,660 | CS+chunirec |
| おいでよ！ 高須らいむランド | ULT | 14.5 | **14.28** | 14.3 | -0.22 | 5,151 | chunirec |
| 房総★ミラクル☆てんたくる!? | MAS | 14.3 | **14.28** | 14.3 | -0.02 | 11,965 | chunirec |
| 唱 | ULT | 14.2 | **14.28** | 14.3 | +0.08 | 5,863 | chunirec |
| 《選別》 ～ Refuge | MAS | 14.1 | **14.28** | 14.3 | +0.18 | 14,834 | chunirec |
| Breakthrough | MAS | 13.9 | **14.28** | 14.3 | +0.38 | 9,404 | chunirec |
| All Over Again `[日服]` | MAS | 14.8 | **14.27** | 14.3 | -0.53 | 4,413 | ChuniSupport |
| Like the Wind [Reborn] | MAS | 14.4 | **14.27** | 14.3 | -0.13 | 23,112 | CS+chunirec |
| Snow Colored Score | ULT | 14.4 | **14.27** | 14.3 | -0.13 | 9,209 | chunirec |
| Cyberozar | MAS | 14.2 | **14.27** | 14.3 | +0.07 | 22,031 | CS+chunirec |
| アマツカミ | MAS | 14.2 | **14.27** | 14.3 | +0.07 | 12,013 | chunirec |
| The wheel to the Night ～インド人が夢に!?～ | MAS | 14.1 | **14.27** | 14.3 | +0.17 | 20,861 | CS+chunirec |
| Challenger!! | MAS | 14.1 (国14.0) | **14.27** | 14.3 | +0.17 | 8,598 | chunirec |
| Idoratrize World `[日服]` | MAS | 14.1 | **14.27** | 14.3 | +0.17 | 7,850 | chunirec |
| Makear | EXP | 14.0 | **14.27** | 14.3 | +0.27 | 11,195 | chunirec |
| SKYSCRAPER | MAS | 13.9 | **14.27** | 14.3 | +0.37 | 13,478 | chunirec |
| スカーレット警察のゲットーパトロール24時 | MAS | 13.9 | **14.27** | 14.3 | +0.37 | 11,669 | chunirec |
| Λzure Vixen | EXP | 13.8 | **14.27** | 14.3 | +0.47 | 10,568 | chunirec |
| ラヴィ | ULT | 14.4 (国14.5) | **14.26** | 14.3 | -0.14 | 10,549 | chunirec |
| Flap&Clap | MAS | 14.1 (国14.0) | **14.26** | 14.3 | +0.16 | 11,064 | chunirec |
| 《逃避》 ～ The Deserter | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 14,899 | chunirec |
| Inpaqq | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 12,329 | chunirec |
| Fire Engine73 | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 7,174 | chunirec |
| シル・ヴ・プレジデント `[日服]` | ULT | 14.5 | **14.25** | 14.3 | -0.25 | 2,435 | ChuniSupport |
| GOODTEK | MAS | 14.3 | **14.25** | 14.3 | -0.05 | 27,130 | CS+chunirec |
| 眠れぬ夜君を想フ | MAS | 14.3 | **14.25** | 14.2 | -0.05 | 21,990 | CS+chunirec |
| ぜったい！昇天★鎮魂歌♂ | MAS | 14.3 | **14.25** | 14.2 | -0.05 | 22,640 | CS+chunirec |
| NIGHTWAVE FRAGMENTS | MAS | 14.2 | **14.25** | 14.2 | +0.05 | 9,289 | chunirec |
| Tie me down gently | MAS | 14.1 | **14.25** | 14.2 | +0.15 | 11,397 | chunirec |
| Destination | MAS | 13.9 | **14.25** | 14.3 | +0.35 | 15,973 | chunirec |
| 四月の雨 | MAS | 13.9 | **14.25** | 14.2 | +0.35 | 9,006 | chunirec |
| neu | EXP | 13.8 | **14.25** | 14.2 | +0.45 | 4,506 | chunirec |
| volcanic | MAS | 14.4 | **14.24** | 14.2 | -0.16 | 27,138 | CS+chunirec |
| Theme of SeelischTact | ULT | 14.3 | **14.24** | 14.2 | -0.06 | 11,613 | chunirec |
| 電光刹歌 `[日服]` | MAS | 14.1 | **14.24** | 14.2 | +0.14 | 6,885 | chunirec |
| アプリコット | MAS | 13.9 | **14.24** | 14.2 | +0.34 | 8,983 | chunirec |
| Yume no hajimari | MAS | 13.8 | **14.24** | 14.2 | +0.44 | 15,787 | chunirec |
| Advance（CHUNITHM edit） `[日服]` | MAS | 13.8 | **14.24** | 14.2 | +0.44 | 10,987 | chunirec |
| Galaxy Blaster | MAS | 14.7 | **14.23** | 14.2 | -0.47 | 5,765 | chunirec |
| BIRTH `[日服]` | MAS | 14.7 | **14.23** | 14.2 | -0.47 | 4,819 | chunirec |
| Vibes 2k20 | MAS | 14.4 | **14.23** | 14.2 | -0.17 | 12,671 | chunirec |
| CHOCOLATE BOMB!!!! | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 20,481 | CS+chunirec |
| Pure Ruby | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 23,311 | CS+chunirec |
| Komplexe | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 14,286 | chunirec |
| 月光 | MAS | 14.1 | **14.23** | 14.2 | +0.13 | 9,126 | chunirec |
| 四次元跳躍機関 | MAS | 13.8 | **14.23** | 14.2 | +0.43 | 20,746 | CS+chunirec |
| 脳漿炸裂ガール | MAS | 13.8 | **14.23** | 14.2 | +0.43 | 27,238 | CS+chunirec |
| We Gonna Party -Feline Groove Mix- | MAS | 14.3 | **14.22** | 14.2 | -0.08 | 16,592 | chunirec |
| BlazinG AIR | MAS | 14.3 | **14.22** | 14.2 | -0.08 | 22,671 | CS+chunirec |
| Super Lovely (Heavenly Remix) | MAS | 14.3 | **14.22** | 14.2 | -0.08 | 15,972 | chunirec |
| モ°ルモ°ル | MAS | 14.1 | **14.22** | 14.2 | +0.12 | 18,580 | chunirec |
| 宙の隣 | MAS | 14.0 | **14.22** | 14.2 | +0.22 | 20,936 | CS+chunirec |
| 董卓討つべし | MAS | 14.0 | **14.22** | 14.2 | +0.22 | 15,550 | chunirec |
| Blessed | MAS | 13.8 | **14.22** | 14.2 | +0.42 | 14,586 | chunirec |
| QZKago Requiem | EXP | 13.7 | **14.22** | 14.2 | +0.52 | 9,334 | chunirec |
| Daphnis | EXP | 14.4 | **14.21** | 14.2 | -0.19 | 17,647 | CS+chunirec |
| Λlteration | MAS | 14.3 | **14.21** | 14.2 | -0.09 | 10,231 | chunirec |
| ラストピースに祝福と栄光を | EXP | 14.3 | **14.21** | 14.2 | -0.09 | 19,029 | CS+chunirec |
| カミサマネジマキ | MAS | 14.1 | **14.21** | 14.2 | +0.11 | 23,969 | CS+chunirec |
| サイバーサンダーサイダー | MAS | 14.1 | **14.21** | 14.2 | +0.11 | 20,392 | CS+chunirec |
| crazy (about you) | MAS | 14.1 | **14.21** | 14.2 | +0.11 | 12,463 | chunirec |
| 《慈雨》 ～ La Symphonie de Salacia: Agony Movement | MAS | 14.0 | **14.21** | 14.2 | +0.21 | 10,886 | chunirec |
| セツナトリップ | MAS | 13.8 | **14.21** | 14.2 | +0.41 | 26,997 | CS+chunirec |
| 少女幻葬戦慄曲　～　Necro Fantasia | MAS | 13.8 | **14.21** | 14.2 | +0.41 | 15,750 | chunirec |
| 幾四音-Ixion- | ULT | 14.3 | **14.20** | 14.2 | -0.10 | 18,552 | CS+chunirec |
| Sweet Requiem | MAS | 14.3 | **14.20** | 14.2 | -0.10 | 24,001 | CS+chunirec |
| X7124 | EXP | 14.3 | **14.20** | 14.2 | -0.10 | 15,913 | chunirec |
| Jade Star | MAS | 14.2 | **14.20** | 14.2 | 0.00 | 20,396 | CS+chunirec |
| Cyaegha | MAS | 14.2 | **14.20** | 14.2 | 0.00 | 28,836 | CS+chunirec |
| アイデンティティ（104期NEW Ver.） | MAS | 14.2 | **14.20** | 14.2 | 0.00 | 12,003 | chunirec |
| Fox Hunt `[日服]` | MAS | 14.0 | **14.20** | 14.2 | +0.20 | 3,439 | ChuniSupport |
| 風に乗せた願い | MAS | 13.9 | **14.20** | 14.2 | +0.30 | 15,282 | chunirec |
| ドライヴ・オン・ザ・レインボー | MAS | 13.8 | **14.20** | 14.2 | +0.40 | 13,159 | chunirec |
| YURUSHITE | EXP | 13.8 | **14.20** | 14.2 | +0.40 | 15,992 | chunirec |
| Nijirate Fanatics | EXP | 13.8 | **14.20** | 14.2 | +0.40 | 11,379 | chunirec |
| ジナ `[日服]` | MAS | 13.8 | **14.20** | 14.2 | +0.40 | 7,857 | chunirec |
| 《創造》 ～ Cries, beyond The End | EXP | 13.7 | **14.20** | 14.2 | +0.50 | 5,154 | chunirec |
| Longinus | EXP | 13.7 | **14.20** | 14.2 | +0.50 | 4,612 | chunirec |
| JIGOKU STATION CENTRAL GATE | MAS | 14.3 | **14.19** | 14.2 | -0.11 | 24,445 | CS+chunirec |
| 躯樹の墓守 | EXP | 13.7 | **14.19** | 14.2 | +0.49 | 3,366 | chunirec |
| のぼれ！すすめ！高い塔 | MAS | 14.3 | **14.18** | 14.2 | -0.12 | 25,706 | CS+chunirec |
| Blows Up Everything | MAS | 14.2 | **14.18** | 14.2 | -0.02 | 16,190 | chunirec |
| コモリの怪物 | MAS | 14.1 | **14.18** | 14.2 | +0.08 | 15,628 | chunirec |
| Vibrant Verve | MAS | 14.1 | **14.18** | 14.2 | +0.08 | 20,086 | CS+chunirec |
| まごころのカスクルゥト | MAS | 14.1 | **14.18** | 14.2 | +0.08 | 15,915 | chunirec |
| ヴンダーカンマー | MAS | 13.9 | **14.18** | 14.2 | +0.28 | 20,015 | CS+chunirec |
| ひれ伏せ愚民どもっ！ | MAS | 13.8 | **14.18** | 14.2 | +0.38 | 15,403 | chunirec |
| ちくわパフェだよ☆CKP | ULT | 14.4 | **14.17** | 14.2 | -0.23 | 12,751 | chunirec |
| ラクガキスト | MAS | 14.4 | **14.17** | 14.2 | -0.23 | 27,541 | CS+chunirec |
| ハートアタック | MAS | 14.4 | **14.17** | 14.2 | -0.23 | 24,104 | CS+chunirec |
| 分からない | MAS | 14.2 | **14.17** | 14.2 | -0.03 | 23,657 | CS+chunirec |
| Arcahv | MAS | 14.1 | **14.17** | 14.2 | +0.07 | 25,469 | CS+chunirec |
| Last Kingdom | MAS | 14.1 | **14.17** | 14.2 | +0.07 | 21,922 | CS+chunirec |
| 夢と幻想の終点にて | MAS | 14.1 | **14.17** | 14.2 | +0.07 | 14,962 | chunirec |
| EFX `[日服]` | MAS | 13.9 | **14.17** | 14.2 | +0.27 | 3,675 | chunirec |
| ANU | EXP | 13.7 | **14.17** | 14.2 | +0.47 | 14,553 | chunirec |
| ネトゲ廃人シュプレヒコール | ULT | 14.3 | **14.16** | 14.2 | -0.14 | 8,905 | chunirec |
| Warcry | MAS | 14.3 | **14.16** | 14.2 | -0.14 | 21,601 | CS+chunirec |
| StufeStern | MAS | 14.3 | **14.16** | 14.2 | -0.14 | 22,192 | CS+chunirec |
| メッちゅう殴打 | MAS | 14.2 | **14.16** | 14.2 | -0.04 | 14,469 | chunirec |
| Help me, ERINNNNNN!! | MAS | 14.1 | **14.16** | 14.2 | +0.06 | 10,294 | chunirec |
| MEGALOVANIA | MAS | 14.0 | **14.16** | 14.2 | +0.16 | 26,296 | CS+chunirec |
| Unwelcome School | MAS | 13.9 (国13.7) | **14.16** | 14.2 | +0.26 | 11,539 | chunirec |
| Echoes | MAS | 13.7 | **14.16** | 14.2 | +0.46 | 13,901 | chunirec |
| Singularity | EXP | 13.7 | **14.16** | 14.2 | +0.46 | 3,199 | chunirec |
| Technicians High | MAS | 14.2 | **14.15** | 14.1 | -0.05 | 14,084 | chunirec |
| ポーカーフェイス | MAS | 14.1 | **14.15** | 14.2 | +0.05 | 20,513 | CS+chunirec |
| ピュグマリオンの咒文 | MAS | 14.1 | **14.15** | 14.2 | +0.05 | 24,118 | CS+chunirec |
| Oshama Scramble! | MAS | 14.0 | **14.15** | 14.2 | +0.15 | 30,395 | CS+chunirec |
| CHAOS | MAS | 13.8 | **14.15** | 14.1 | +0.35 | 12,985 | chunirec |
| Altale | MAS | 13.7 | **14.15** | 14.1 | +0.45 | 23,923 | CS+chunirec |
| Aleph-0 | EXP | 13.7 | **14.15** | 14.1 | +0.45 | 19,620 | CS+chunirec |
| μ3 `[日服]` | EXP | 14.4 | **14.14** | 14.1 | -0.26 | 3,694 | chunirec |
| 燃えてもエンジョイ！宛城、炎上！！ | MAS | 14.3 | **14.14** | 14.1 | -0.16 | 27,433 | CS+chunirec |
| VIIIbit Explorer | MAS | 14.3 | **14.14** | 14.1 | -0.16 | 13,147 | chunirec |
| 熱異常 | MAS | 14.2 | **14.14** | 14.1 | -0.06 | 12,978 | chunirec |
| DataErr0r | MAS | 14.0 | **14.14** | 14.1 | +0.14 | 22,591 | CS+chunirec |
| 立川浄穢捕物帳 | MAS | 14.0 | **14.14** | 14.1 | +0.14 | 22,791 | CS+chunirec |
| パステル・シタイ！ `[日服]` | MAS | 13.8 | **14.14** | 14.1 | +0.34 | 5,254 | chunirec |
| DRE4M1N9 | MAS | 13.7 | **14.14** | 14.1 | +0.44 | 9,974 | chunirec |
| 〚回帰〛 ～Scherzo ~フォルトゥーナの悪戯~ `[日服]` | EXP | 13.7 | **14.14** | 14.1 | +0.44 | 1,956 | chunirec |
| Deep Blue `[日服]` | EXP | 14.5 | **14.13** | 14.1 | -0.37 | 5,645 | chunirec |
| Ultimate Force | EXP | 14.4 | **14.13** | 14.1 | -0.27 | 11,572 | chunirec |
| Guilty | ULT | 14.2 | **14.13** | 14.1 | -0.07 | 10,144 | chunirec |
| イカサマライフゲイム | ULT | 14.1 | **14.13** | 14.1 | +0.03 | 9,684 | chunirec |
| Crack | MAS | 14.0 | **14.13** | 14.1 | +0.13 | 15,713 | chunirec |
| タイガーランペイジ | MAS | 13.7 | **14.13** | 14.1 | +0.43 | 15,924 | chunirec |
| The Formula | MAS | 13.7 | **14.13** | 14.1 | +0.43 | 14,416 | chunirec |
| MarbleBlue. | EXP | 13.7 | **14.13** | 14.1 | +0.43 | 10,452 | CS+chunirec |
| PANDORA PARADOXXX `[日服]` | EXP | 14.5 | **14.12** | 14.1 | -0.38 | 3,677 | chunirec |
| Taiko Drum Monster | MAS | 14.3 | **14.12** | 14.1 | -0.18 | 26,334 | CS+chunirec |
| 大天使ユリア★降臨! | MAS | 14.3 | **14.12** | 14.1 | -0.18 | 20,548 | CS+chunirec |
| ハジマリノピアノ | MAS | 14.0 | **14.12** | 14.1 | +0.12 | 23,907 | CS+chunirec |
| ワンダーシャッフェンの法則 | MAS | 14.0 | **14.12** | 14.1 | +0.12 | 10,948 | chunirec |
| Scythe of Death | EXP | 13.9 | **14.12** | 14.1 | +0.22 | 7,434 | CS+chunirec |
| KILLER B | MAS | 13.7 | **14.12** | 14.1 | +0.42 | 13,059 | chunirec |
| R.I.P. | MAS | 14.1 | **14.11** | 14.1 | +0.01 | 18,550 | chunirec |
| Dual Fractal | MAS | 13.9 | **14.11** | 14.1 | +0.21 | 20,645 | CS+chunirec |
| エテルニタス・ルドロジー | MAS | 13.8 | **14.11** | 14.1 | +0.31 | 15,074 | chunirec |
| Jimang Shot | MAS | 13.7 | **14.11** | 14.1 | +0.41 | 13,870 | chunirec |
| Your Reality (Kenji Mizuno Remix) `[日服]` | MAS | 14.6 | **14.10** | 14.1 | -0.50 | 4,111 | ChuniSupport |
| キャンディークッキーチョコレート `[日服]` | ULT | 14.5 | **14.10** | 14.1 | -0.40 | 8,661 | chunirec |
| Oshama Scramble! (Cranky Remix) | MAS | 14.0 | **14.10** | 14.1 | +0.10 | 28,145 | CS+chunirec |
| Outlaw's Lullaby | MAS | 14.0 | **14.10** | 14.1 | +0.10 | 15,309 | chunirec |
| Pangaea | MAS | 14.0 | **14.10** | 14.1 | +0.10 | 20,361 | CS+chunirec |
| Tuning Rangers | MAS | 13.7 | **14.10** | 14.1 | +0.40 | 12,709 | chunirec |
| ゲシュタルト！テスト期間！！ | MAS | 13.7 | **14.10** | 14.1 | +0.40 | 14,351 | chunirec |
| きゅうくらりん | MAS | 13.7 | **14.10** | 14.1 | +0.40 | 22,674 | CS+chunirec |
| Tru'nembra | EXP | 14.3 (国14.4) | **14.09** | 14.1 | -0.21 | 6,571 | chunirec |
| #FairyJoke | MAS | 14.1 | **14.09** | 14.1 | -0.01 | 14,750 | chunirec |
| Seagull | MAS | 13.7 | **14.09** | 14.1 | +0.39 | 14,254 | chunirec |
| 逃げろ！サテライトキャンパス！！ | MAS | 13.7 | **14.09** | 14.1 | +0.39 | 13,609 | chunirec |
| Viyella's Scream | EXP | 13.6 | **14.09** | 14.1 | +0.49 | 11,145 | CS+chunirec |
| sølips | EXP | 13.6 | **14.09** | 14.1 | +0.49 | 10,222 | chunirec |
| ヒアソビ | MAS | 13.6 | **14.09** | 14.1 | +0.49 | 9,811 | chunirec |
| ソーシャルワンダーランド | MAS | 14.5 | **14.08** | 14.1 | -0.42 | 9,725 | chunirec |
| Forsaken Tale | EXP | 14.4 | **14.08** | 14.1 | -0.32 | 9,607 | chunirec |
| To：Be Continued | EXP | 14.3 | **14.08** | 14.1 | -0.22 | 21,902 | CS+chunirec |
| Little "Sister" Bitch | MAS | 13.9 | **14.08** | 14.1 | +0.18 | 11,526 | chunirec |
| フューチャー・イヴ | MAS | 13.9 | **14.08** | 14.1 | +0.18 | 19,229 | CS+chunirec |
| アンノウン・マザーグース | MAS | 13.8 | **14.08** | 14.1 | +0.28 | 18,557 | chunirec |
| Black Lair | MAS | 13.7 | **14.08** | 14.1 | +0.38 | 14,935 | chunirec |
| L9 | MAS | 13.6 | **14.08** | 14.1 | +0.48 | 16,639 | chunirec |
| 好きな惣菜発表ドラゴン | MAS | 13.6 | **14.08** | 14.1 | +0.48 | 12,915 | chunirec |
| IMPACT | MAS | 14.5 | **14.07** | 14.1 | -0.43 | 27,576 | CS+chunirec |
| こちら、幸福安心委員会です。 | MAS | 13.9 | **14.07** | 14.1 | +0.17 | 20,991 | CS+chunirec |
| チルドレンレコード | MAS | 13.7 | **14.07** | 14.1 | +0.37 | 23,221 | CS+chunirec |
| stella=steLLa | MAS | 13.7 | **14.07** | 14.1 | +0.37 | 18,579 | chunirec |
| 初音天地開闢神話 | EXP | 13.6 | **14.07** | 14.1 | +0.47 | 16,112 | CS+chunirec |
| 聖者の息吹 `[日服]` | MAS | 14.5 | **14.06** | 14.1 | -0.44 | 2,966 | chunirec |
| Glitch Street `[日服]` | MAS | 14.5 | **14.06** | 14.1 | -0.44 | 4,896 | ChuniSupport |
| 空威張りビヘイビア | ULT | 14.0 | **14.06** | 14.1 | +0.06 | 7,747 | chunirec |
| おこちゃま戦争 `[日服]` | MAS | 13.8 | **14.06** | 14.1 | +0.26 | 23,151 | CS+chunirec |
| Paqqin | MAS | 13.7 | **14.06** | 14.1 | +0.36 | 20,848 | CS+chunirec |
| チュルリラ・チュルリラ・ダッダッダ！ | MAS | 13.6 | **14.06** | 14.1 | +0.46 | 23,464 | CS+chunirec |
| Aiolos | EXP | 13.6 | **14.06** | 14.1 | +0.46 | 3,197 | chunirec |
| イガク | MAS | 13.9 | **14.05** | 14.0 | +0.15 | 10,251 | chunirec |
| 《狂乱》 ～ Cataclysm | MAS | 13.7 | **14.05** | 14.1 | +0.35 | 13,602 | chunirec |
| ALLNIGHT_DANCER `[日服]` | MAS | 14.5 | **14.04** | 14.0 | -0.46 | 3,394 | ChuniSupport |
| UltraNeon | MAS | 14.3 | **14.04** | 14.0 | -0.26 | 16,114 | chunirec |
| DOMiNUS_GRAiL `[日服]` | EXP | 14.3 | **14.04** | 14.0 | -0.26 | 4,636 | chunirec |
| 害虫 | MAS | 14.2 | **14.04** | 14.0 | -0.16 | 24,351 | CS+chunirec |
| ナイト・オブ・ナイツ (Cranky Remix) | MAS | 14.1 | **14.04** | 14.0 | -0.06 | 27,733 | CS+chunirec |
| Life | MAS | 14.1 | **14.04** | 14.0 | -0.06 | 21,040 | CS+chunirec |
| Bitter Juicy | MAS | 13.9 | **14.04** | 14.0 | +0.14 | 9,533 | chunirec |
| リ・フィクション・O | EXP | 13.8 | **14.04** | 14.0 | +0.24 | 4,046 | chunirec |
| SAMBISTA | MAS | 13.7 | **14.04** | 14.0 | +0.34 | 15,093 | chunirec |
| 幸せになれる隠しコマンドがあるらしい | MAS | 13.7 | **14.04** | 14.0 | +0.34 | 24,009 | CS+chunirec |
| 神威 (NAOKI × ZPP MIX) | EXP | 13.7 | **14.04** | 14.0 | +0.34 | 10,063 | chunirec |
| 《楽土》 ～ One and Only One | MAS | 13.6 | **14.04** | 14.0 | +0.44 | 9,713 | chunirec |
| RELOAD | MAS | 14.4 | **14.03** | 14.0 | -0.37 | 16,104 | chunirec |
| ケロ⑨destiny | MAS | 13.8 | **14.03** | 14.0 | +0.23 | 21,244 | CS+chunirec |
| Ignition | MAS | 13.8 | **14.03** | 14.0 | +0.23 | 12,057 | chunirec |
| Odin | EXP | 13.7 | **14.03** | 14.0 | +0.33 | 4,489 | chunirec |
| FLOWER | ULT | 14.2 | **14.02** | 14.0 | -0.18 | 14,535 | chunirec |
| 天火明命 | MAS | 14.0 | **14.02** | 14.0 | +0.02 | 16,018 | chunirec |
| ツクヨミステップ | MAS | 13.8 | **14.02** | 14.0 | +0.22 | 23,422 | CS+chunirec |
| BUCHiGiRE Berserker | EXP | 13.7 | **14.02** | 14.0 | +0.32 | 11,900 | CS+chunirec |
| レッド・ルーラー | MAS | 13.7 | **14.02** | 14.0 | +0.32 | 11,122 | chunirec |
| First Light | MAS | 13.7 | **14.02** | 14.0 | +0.32 | 7,042 | chunirec |
| Super Kitsch Mode | MAS | 13.6 | **14.02** | 14.0 | +0.42 | 12,628 | chunirec |
| MEGALOVANIA | EXP | 13.5 | **14.02** | 14.0 | +0.52 | 14,701 | CS+chunirec |
| Change Our MIRAI！ `[日服]` | ULT | 14.5 | **14.01** | 14.0 | -0.49 | 5,179 | chunirec |
| DA'AT -The First Seeker of Souls- | EXP | 14.3 | **14.01** | 14.0 | -0.29 | 23,014 | CS+chunirec |
| 白光に響く生命の叫び `[日服]` | MAS | 14.1 | **14.01** | 14.0 | -0.09 | 4,181 | ChuniSupport |
| 怒槌 | EXP | 14.0 | **14.01** | 14.0 | +0.01 | 28,984 | CS+chunirec |
| REL0VE REL1VE | MAS | 13.9 | **14.01** | 14.0 | +0.11 | 12,472 | chunirec |
| Insane Gamemode | MAS | 14.4 | **14.00** | 14.0 | -0.40 | 25,493 | CS+chunirec |
| Energizing Flame | MAS | 14.4 | **14.00** | 14.0 | -0.40 | 8,770 | chunirec |
| 拝啓ドッペルゲンガー | MAS | 14.1 | **14.00** | 14.0 | -0.10 | 29,664 | CS+chunirec |
| Rebellion | EXP | 14.1 | **14.00** | 14.0 | -0.10 | 24,453 | CS+chunirec |
| Baqeela | MAS | 14.1 | **14.00** | 14.0 | -0.10 | 15,668 | chunirec |
| 玩具狂奏曲 -終焉- | EXP | 13.9 | **14.00** | 14.0 | +0.10 | 23,687 | CS+chunirec |
| ロウワー | MAS | 13.7 | **14.00** | 14.0 | +0.30 | 13,071 | chunirec |
| Memories of Sun and Moon | MAS | 13.5 | **14.00** | 14.0 | +0.50 | 22,275 | CS+chunirec |

### Lv.13+ 拟合区（13.50 – 13.99）（共 348 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Prominence | MAS | 14.4 | **13.99** | 14.0 | -0.41 | 15,513 | CS+chunirec |
| Infantoon Fantasy | ULT | 14.2 | **13.99** | 14.0 | -0.21 | 12,253 | chunirec |
| 迷える音色は恋の唄 | MAS | 13.9 | **13.99** | 14.0 | +0.09 | 13,164 | chunirec |
| Be4Step | MAS | 13.8 | **13.99** | 14.0 | +0.19 | 11,290 | chunirec |
| 腐れ外道とチョコレゐト | MAS | 13.5 | **13.99** | 14.0 | +0.49 | 25,656 | CS+chunirec |
| SUPER AMBULANCE | EXP | 13.5 | **13.99** | 14.0 | +0.49 | 5,087 | chunirec |
| LAST PROPOZE `[日服]` | MAS | 14.4 | **13.98** | 14.0 | -0.42 | 6,750 | chunirec |
| Overturn | MAS | 14.3 | **13.98** | 14.0 | -0.32 | 8,708 | chunirec |
| God only knows `[日服]` | MAS | 14.1 | **13.98** | 14.0 | -0.12 | 3,185 | chunirec |
| とーきょー全域★アキハバラ？ (ver.にこる) | MAS | 13.8 | **13.98** | 14.0 | +0.18 | 20,061 | CS+chunirec |
| Pump!n | MAS | 13.8 | **13.98** | 14.0 | +0.18 | 15,260 | chunirec |
| VOLT | MAS | 13.8 | **13.98** | 14.0 | +0.18 | 7,476 | chunirec |
| Everything Will Be One | EXP | 13.8 | **13.98** | 14.0 | +0.18 | 4,706 | chunirec |
| ERIS -Legend of Gaidelia- | MAS | 13.5 | **13.98** | 14.0 | +0.48 | 16,503 | chunirec |
| Stronghold LandEater | MAS | 13.8 | **13.97** | 14.0 | +0.17 | 8,145 | chunirec |
| ラブリージャッジメント | MAS | 13.6 | **13.97** | 14.0 | +0.37 | 12,209 | chunirec |
| オーバーライド | MAS | 13.6 | **13.97** | 14.0 | +0.37 | 11,058 | chunirec |
| STAR | MAS | 13.5 | **13.97** | 14.0 | +0.47 | 22,413 | CS+chunirec |
| Amusing Flavor `[日服]` | MAS | 14.4 | **13.96** | 14.0 | -0.44 | 2,336 | ChuniSupport |
| すろぉもぉしょん | ULT | 14.0 | **13.96** | 14.0 | -0.04 | 8,452 | chunirec |
| Jörqer | MAS | 13.7 | **13.96** | 14.0 | +0.26 | 12,396 | chunirec |
| Hainuwele | EXP | 13.7 | **13.96** | 14.0 | +0.26 | 12,269 | chunirec |
| 閃鋼のブリューナク | EXP | 13.5 | **13.96** | 14.0 | +0.46 | 13,121 | chunirec |
| 電光石火 | EXP | 13.5 | **13.96** | 14.0 | +0.46 | 10,169 | chunirec |
| 英雄の証 `[日服]` | MAS | 14.3 | **13.95** | 13.9 | -0.35 | 4,559 | ChuniSupport |
| アスノヨゾラ哨戒班 | ULT | 14.0 | **13.95** | 14.0 | -0.05 | 10,836 | chunirec |
| M.L.V.G | MAS | 14.0 | **13.95** | 14.0 | -0.05 | 8,519 | chunirec |
| Quon | MAS | 13.8 | **13.95** | 13.9 | +0.15 | 10,568 | chunirec |
| XL TECHNO | MAS | 13.6 | **13.95** | 13.9 | +0.35 | 13,158 | chunirec |
| え？あぁ、そう。- 10th Anniversary Edition - | MAS | 14.0 | **13.94** | 13.9 | -0.06 | 9,236 | chunirec |
| Just You | MAS | 13.8 | **13.94** | 13.9 | +0.14 | 15,746 | chunirec |
| strelitzia | MAS | 13.7 | **13.94** | 13.9 | +0.24 | 13,638 | chunirec |
| Rush B | MAS | 13.7 | **13.94** | 13.9 | +0.24 | 8,277 | chunirec |
| U&iVERSE -銀河鸞翔- | MAS | 14.4 | **13.93** | 13.9 | -0.47 | 22,671 | CS+chunirec |
| ミラージュ・フレイグランス | MAS | 14.3 | **13.93** | 13.9 | -0.37 | 14,613 | chunirec |
| Pastel Sprinkles `[日服]` | MAS | 14.3 | **13.93** | 13.9 | -0.37 | 2,460 | ChuniSupport |
| アージェントシンメトリー | MAS | 14.2 | **13.93** | 13.9 | -0.27 | 9,970 | chunirec |
| Ωκεανος | MAS | 14.1 | **13.93** | 13.9 | -0.17 | 12,336 | chunirec |
| Bunny Bunny Carrot Carrot `[日服]` | MAS | 14.0 | **13.93** | 13.9 | -0.07 | 4,360 | ChuniSupport |
| なるとなぎのパーフェクトロックンロール教室 | MAS | 13.8 | **13.93** | 13.9 | +0.13 | 19,936 | CS+chunirec |
| Teriqma | MAS | 13.5 | **13.93** | 13.9 | +0.43 | 23,155 | CS+chunirec |
| PinqPiq | MAS | 13.5 | **13.93** | 13.9 | +0.43 | 15,042 | chunirec |
| モエチャッカファイア | ULT | 14.3 | **13.92** | 13.9 | -0.38 | 11,467 | chunirec |
| Knight Rider | MAS | 14.2 | **13.92** | 13.9 | -0.28 | 23,359 | CS+chunirec |
| Spiral Fortune `[日服]` | MAS | 13.9 | **13.92** | 13.9 | +0.02 | 12,640 | chunirec |
| P！P！P！P！がおー!! | MAS | 13.8 | **13.92** | 13.9 | +0.12 | 14,316 | chunirec |
| 封焔の135秒 | EXP | 13.7 | **13.92** | 13.9 | +0.22 | 14,283 | chunirec |
| 中学2年生のアンドロイド | MAS | 14.3 | **13.91** | 13.9 | -0.39 | 24,757 | CS+chunirec |
| HECATONCHEIR | MAS | 14.1 | **13.91** | 13.9 | -0.19 | 8,909 | chunirec |
| Blow My Mind | MAS | 14.0 | **13.91** | 13.9 | -0.09 | 9,101 | chunirec |
| Resolution | MAS | 13.9 | **13.91** | 13.9 | +0.01 | 11,078 | chunirec |
| キミとボクへの葬送歌 | EXP | 13.9 | **13.91** | 13.9 | +0.01 | 5,209 | chunirec |
| ゼイタクするまで抱きしめて `[日服]` | MAS | 14.3 | **13.90** | 13.9 | -0.40 | 5,663 | chunirec |
| お返事まだカナ？おじさん構文！ `[日服]` | ULT | 14.3 | **13.90** | 13.9 | -0.40 | 4,652 | ChuniSupport |
| ホイホイ☆幻想ホロイズム `[日服]` | MAS | 13.9 | **13.90** | 13.9 | 0.00 | 13,987 | chunirec |
| 《信仰》 ～ Eudaimonia | MAS | 13.8 | **13.90** | 13.9 | +0.10 | 12,909 | chunirec |
| マーシャル・マキシマイザー | MAS | 13.8 | **13.90** | 13.9 | +0.10 | 22,718 | CS+chunirec |
| トンデモワンダーズ | MAS | 13.7 | **13.90** | 13.9 | +0.20 | 23,071 | CS+chunirec |
| SOMA TONE `[日服]` | MAS | 14.3 | **13.89** | 13.9 | -0.41 | 4,281 | ChuniSupport |
| 電脳少女は歌姫の夢を見るか？ | MAS | 14.2 | **13.89** | 13.9 | -0.31 | 21,085 | CS+chunirec |
| 絶対一生これで生きていく！ `[日服]` | MAS | 13.9 | **13.89** | 13.9 | -0.01 | 4,173 | ChuniSupport |
| PAST | MAS | 13.8 | **13.89** | 13.9 | +0.09 | 15,337 | chunirec |
| ぷよぷよのうた ピコピコミックス | MAS | 13.7 | **13.89** | 13.9 | +0.19 | 12,286 | chunirec |
| 化けの花 `[日服]` | MAS | 13.7 | **13.89** | 13.9 | +0.19 | 7,831 | chunirec |
| テレパシ `[日服]` | ULT | 14.3 | **13.88** | 13.9 | -0.42 | 4,780 | ChuniSupport |
| Revived | MAS | 14.2 | **13.88** | 13.9 | -0.32 | 17,683 | CS+chunirec |
| ADAM | MAS | 14.1 | **13.88** | 13.9 | -0.22 | 15,750 | chunirec |
| Lostwizz | MAS | 14.0 | **13.88** | 13.9 | -0.12 | 8,005 | chunirec |
| Radiance | MAS | 13.9 | **13.88** | 13.9 | -0.02 | 16,548 | chunirec |
| 蜘蛛の糸 | EXP | 13.7 | **13.88** | 13.9 | +0.18 | 20,401 | CS+chunirec |
| バグ | MAS | 13.6 | **13.88** | 13.9 | +0.28 | 14,341 | chunirec |
| the EmpErroR | EXP | 13.4 | **13.88** | 13.9 | +0.48 | 11,299 | chunirec |
| A Man In The Mirror | EXP | 13.4 | **13.88** | 13.9 | +0.48 | 5,351 | chunirec |
| NAGAREBOSHI☆ROCKET | MAS | 14.1 | **13.87** | 13.9 | -0.23 | 7,176 | chunirec |
| POTENTIAL | EXP | 14.0 | **13.87** | 13.9 | -0.13 | 24,419 | CS+chunirec |
| I Wanna | EXP | 14.0 | **13.87** | 13.9 | -0.13 | 9,258 | chunirec |
| 男装女形表裏一体発狂小娘の詐称疑惑と苦悩と情熱。 | MAS | 13.9 | **13.87** | 13.9 | -0.03 | 15,805 | chunirec |
| さっきゅんライト（2025） `[日服]` | MAS | 13.9 | **13.87** | 13.9 | -0.03 | 1,685 | ChuniSupport |
| 六兆年と一夜物語 | MAS | 13.4 | **13.87** | 13.9 | +0.47 | 28,091 | CS+chunirec |
| Alexandrite | EXP | 13.4 | **13.87** | 13.9 | +0.47 | 3,626 | chunirec |
| ☆をつなぐシュトラール `[日服]` | MAS | 14.4 | **13.86** | 13.9 | -0.54 | 8,218 | chunirec |
| †渚の小悪魔ラヴリィ～レイディオ† `[日服]` | MAS | 14.3 | **13.86** | 13.9 | -0.44 | 3,431 | chunirec |
| Athlete Killer "Meteor" | MAS | 14.0 | **13.86** | 13.9 | -0.14 | 21,492 | CS+chunirec |
| Fighting My Way | MAS | 13.9 | **13.86** | 13.9 | -0.04 | 13,961 | chunirec |
| 命スクリプト `[日服]` | MAS | 13.7 | **13.86** | 13.9 | +0.16 | 3,369 | ChuniSupport |
| ラブカ？ | MAS | 13.5 | **13.86** | 13.9 | +0.36 | 8,879 | chunirec |
| モ°ルモ°ル | EXP | 13.4 | **13.86** | 13.9 | +0.46 | 7,803 | CS+chunirec |
| ふぁんぶる！ `[日服]` | MAS | 14.2 | **13.85** | 13.9 | -0.35 | 4,875 | chunirec |
| ビビデバ `[日服]` | ULT | 14.1 | **13.85** | 13.8 | -0.25 | 12,806 | chunirec |
| トレジャーガーデン `[日服]` | MAS | 14.1 | **13.85** | 13.9 | -0.25 | 6,910 | chunirec |
| ももいろの鍵 | MAS | 13.8 | **13.85** | 13.9 | +0.05 | 9,402 | chunirec |
| lucky omen | MAS | 13.5 | **13.85** | 13.9 | +0.35 | 7,942 | chunirec |
| HYPER SAMPLER `[日服]` | MAS | 14.2 | **13.84** | 13.8 | -0.36 | 1,997 | ChuniSupport |
| 僕らのFreedom DiVE↓ | MAS | 14.1 | **13.84** | 13.8 | -0.26 | 18,391 | CS+chunirec |
| 回レ！雪月花 `[日服]` | ULT | 14.0 | **13.84** | 13.8 | -0.16 | 12,162 | chunirec |
| MELtin' 17 | MAS | 14.0 | **13.84** | 13.8 | -0.16 | 21,626 | CS+chunirec |
| 二次元ドリームフィーバー | MAS | 14.0 | **13.84** | 13.8 | -0.16 | 15,421 | chunirec |
| REDRAVE | MAS | 14.0 | **13.84** | 13.8 | -0.16 | 13,965 | chunirec |
| BlythE | MAS | 14.1 | **13.83** | 13.8 | -0.27 | 21,548 | CS+chunirec |
| 物凄い狂っとるフランちゃんが物凄いうた `[日服]` | MAS | 14.1 | **13.83** | 13.8 | -0.27 | 2,273 | ChuniSupport |
| 紅き魔汁、闇より降りて天啓の響きを導く | MAS | 14.0 | **13.83** | 13.8 | -0.17 | 21,259 | CS+chunirec |
| Blur ℃ircuit `[日服]` | EXP | 13.9 | **13.83** | 13.8 | -0.07 | 271 | ChuniSupport |
| 〚献身〛 ～Paradox of Choice | EXP | 13.8 | **13.83** | 13.8 | +0.03 | 3,180 | chunirec |
| 最愛テトラグラマトン `[日服]` | ULT | 14.2 | **13.82** | 13.8 | -0.38 | 4,364 | chunirec |
| Dramatic…? | MAS | 14.2 | **13.82** | 13.8 | -0.38 | 7,409 | chunirec |
| おまかせ！！トラブルメイ娘☆とれびちゃん | MAS | 14.1 | **13.82** | 13.8 | -0.28 | 21,578 | CS+chunirec |
| BOW AND ARROW （アニメ・オープニングver.） `[日服]` | ULT | 14.1 | **13.82** | 13.8 | -0.28 | 8,239 | chunirec |
| BlackFlagBreaker!! | MAS | 14.0 | **13.82** | 13.8 | -0.18 | 22,208 | CS+chunirec |
| 乙女戦士☆あーし。 | MAS | 13.7 | **13.82** | 13.8 | +0.12 | 6,644 | chunirec |
| 創世のコンツェルティーナ | MAS | 13.4 | **13.82** | 13.8 | +0.42 | 14,194 | chunirec |
| 薄明のクオリア `[日服]` | MAS | 14.3 | **13.81** | 13.8 | -0.49 | 3,853 | chunirec |
| 白昼熱演 `[日服]` | MAS | 14.2 | **13.81** | 13.8 | -0.39 | 4,392 | ChuniSupport |
| Ave Mujica `[日服]` | MAS | 14.1 | **13.81** | 13.8 | -0.29 | 8,698 | chunirec |
| アイリちゃんは暗黒魔導士! | MAS | 14.0 | **13.81** | 13.8 | -0.19 | 24,520 | CS+chunirec |
| Over Heart | MAS | 13.9 | **13.81** | 13.8 | -0.09 | 11,382 | chunirec |
| Life is PIANO | MAS | 13.8 | **13.81** | 13.8 | +0.01 | 14,801 | chunirec |
| VALLIS-NERIA | EXP | 13.5 | **13.81** | 13.8 | +0.31 | 3,084 | chunirec |
| D-Birth | MAS | 13.5 | **13.81** | 13.8 | +0.31 | 8,962 | chunirec |
| 覚醒楽奏メタフィクション | MAS | 14.2 | **13.80** | 13.8 | -0.40 | 21,101 | CS+chunirec |
| Lovely Lovely Lover | MAS | 14.0 | **13.80** | 13.8 | -0.20 | 9,092 | chunirec |
| カルチャ `[日服]` | MAS | 14.0 | **13.80** | 13.8 | -0.20 | 7,607 | chunirec |
| ありふれたせかいせいふく | MAS | 13.9 | **13.80** | 13.8 | -0.10 | 8,958 | chunirec |
| ケモノガル | MAS | 13.8 | **13.80** | 13.8 | 0.00 | 14,557 | chunirec |
| つっぱれ！にゃんきー魂 | MAS | 13.8 | **13.80** | 13.8 | 0.00 | 11,323 | chunirec |
| Cheat Sheet `[日服]` | MAS | 13.8 | **13.80** | 13.8 | 0.00 | 9,250 | chunirec |
| 【東方ニコカラ】秘神マターラ feat.魂音泉【IOSYS】 | MAS | 13.7 | **13.80** | 13.8 | +0.10 | 14,016 | chunirec |
| 仙酌絶唱のファンタジア | MAS | 13.5 | **13.80** | 13.8 | +0.30 | 13,646 | chunirec |
| Steamed on the Beat | MAS | 14.0 | **13.79** | 13.8 | -0.21 | 8,524 | chunirec |
| いちげき！のテーマ `[日服]` | MAS | 14.0 | **13.79** | 13.8 | -0.21 | 2,522 | ChuniSupport |
| SNIPE WHOLE | MAS | 13.8 | **13.79** | 13.8 | -0.01 | 14,436 | chunirec |
| Hey Yeah!! | MAS | 13.8 | **13.79** | 13.8 | -0.01 | 14,052 | chunirec |
| はちみつアドベンチャー `[日服]` | ULT | 13.7 | **13.79** | 13.8 | +0.09 | 1,760 | ChuniSupport |
| PRIVATE SERVICE | MAS | 13.5 | **13.79** | 13.8 | +0.29 | 12,857 | chunirec |
| Armageddon | EXP | 13.3 | **13.79** | 13.8 | +0.49 | 7,055 | chunirec |
| Invisible Frenzy | EXP | 13.3 | **13.79** | 13.8 | +0.49 | 5,852 | chunirec |
| ÅMARA (大未来電脳) | EXP | 13.3 | **13.79** | 13.8 | +0.49 | 3,578 | chunirec |
| 裏表ラバーズ | ULT | 14.0 | **13.78** | 13.8 | -0.22 | 11,046 | chunirec |
| 壱雫空 | MAS | 14.0 | **13.78** | 13.8 | -0.22 | 11,435 | chunirec |
| パームカルマ | MAS | 13.9 | **13.78** | 13.8 | -0.12 | 14,093 | chunirec |
| ウサテイ | MAS | 13.8 | **13.78** | 13.8 | -0.02 | 20,552 | CS+chunirec |
| 【冒険】イングリット葛西降臨！【実況】 | MAS | 13.7 | **13.78** | 13.8 | +0.08 | 16,075 | chunirec |
| ラビットホール | MAS | 13.7 | **13.78** | 13.8 | +0.08 | 10,716 | chunirec |
| AiAe `[日服]` | EXP | 13.3 | **13.78** | 13.8 | +0.48 | 2,023 | chunirec |
| 月葬 `[日服]` | EXP | 14.3 | **13.77** | 13.8 | -0.53 | 2,012 | chunirec |
| レータイスパークEx | MAS | 14.2 | **13.77** | 13.8 | -0.43 | 26,693 | CS+chunirec |
| Jakarta PROGRESSION | MAS | 14.2 | **13.77** | 13.8 | -0.43 | 9,429 | chunirec |
| ぴるぐライド! `[日服]` | MAS | 14.2 | **13.77** | 13.8 | -0.43 | 1,687 | ChuniSupport |
| Unlimited Spark! | ULT | 14.1 | **13.77** | 13.8 | -0.33 | 8,781 | chunirec |
| C & B | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 20,576 | CS+chunirec |
| クロートーと星の観測者 | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 27,051 | CS+chunirec |
| 愛包ダンスホール | ULT | 14.0 | **13.77** | 13.8 | -0.23 | 12,869 | chunirec |
| バンバード ～Piano Version～ `[日服]` | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 3,464 | chunirec |
| Garakuta Doll Play (sasakure.UK clutter remix) `[日服]` | EXP | 13.8 | **13.77** | 13.8 | -0.03 | 1,096 | ChuniSupport |
| カゲロウデイズ | MAS | 13.8 | **13.77** | 13.8 | -0.03 | 23,490 | CS+chunirec |
| 恋伯色 `[日服]` | MAS | 13.8 | **13.77** | 13.8 | -0.03 | 8,450 | chunirec |
| アマノジャクリバース feat. ｙｔｒ `[日服]` | MAS | 13.8 | **13.77** | 13.8 | -0.03 | 5,493 | chunirec |
| 零號車輛 `[日服]` | EXP | 13.8 | **13.77** | 13.8 | -0.03 | 1,765 | ChuniSupport |
| JULIAN | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 13,702 | chunirec |
| Drivessover | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 15,004 | chunirec |
| 酔いどれ知らず | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 16,926 | CS+chunirec |
| 私の中の幻想的世界観及びその顕現を想起させたある現実での出来事に関する一考察 | MAS | 13.6 | **13.77** | 13.8 | +0.17 | 21,408 | CS+chunirec |
| 私たちは、花になる `[日服]` | MAS | 14.1 | **13.76** | 13.8 | -0.34 | 4,197 | ChuniSupport |
| ユメキキョウ | MAS | 14.0 | **13.76** | 13.8 | -0.24 | 22,343 | CS+chunirec |
| サンシャインサマー☆夏期講習 | MAS | 13.9 | **13.76** | 13.8 | -0.14 | 14,479 | chunirec |
| HiGHER | MAS | 13.9 | **13.76** | 13.8 | -0.14 | 9,561 | chunirec |
| STAGER | MAS | 13.7 | **13.76** | 13.8 | +0.06 | 15,900 | chunirec |
| ARROW RAIN feat. Ayame | MAS | 13.7 | **13.76** | 13.8 | +0.06 | 14,242 | chunirec |
| Phantasm Brigade | MAS | 14.1 | **13.75** | 13.7 | -0.35 | 24,556 | CS+chunirec |
| CO5M1C R4ILR0AD | MAS | 14.1 | **13.75** | 13.7 | -0.35 | 24,256 | CS+chunirec |
| インパアフェクシオン・ホワイトガアル | MAS | 14.1 | **13.75** | 13.8 | -0.35 | 23,186 | CS+chunirec |
| ロキ | ULT | 14.0 | **13.75** | 13.8 | -0.25 | 8,456 | chunirec |
| LaVI-Bavellabion `[日服]` | MAS | 13.9 | **13.75** | 13.7 | -0.15 | 3,255 | ChuniSupport |
| 驚異の魔法 | MAS | 13.8 | **13.75** | 13.7 | -0.05 | 10,217 | chunirec |
| B.B.K.K.B.K.K. | ULT | 13.7 | **13.75** | 13.7 | +0.05 | 12,438 | chunirec |
| Superbia | EXP | 13.5 | **13.75** | 13.8 | +0.25 | 4,540 | chunirec |
| ナラク・オン・エア `[日服]` | MAS | 14.2 | **13.74** | 13.7 | -0.46 | 9,148 | chunirec |
| EVERYTHING I CAN LAYER `[日服]` | EXP | 14.2 | **13.74** | 13.7 | -0.46 | 504 | ChuniSupport |
| LAMIA | EXP | 14.1 | **13.74** | 13.7 | -0.36 | 18,399 | CS+chunirec |
| The Devil Incarnate | EXP | 14.1 | **13.74** | 13.7 | -0.36 | 8,619 | chunirec |
| 奏者はただ背中と提琴で語るのみ | MAS | 14.0 | **13.74** | 13.7 | -0.26 | 22,431 | CS+chunirec |
| I'll make you Super Rock Star | MAS | 14.0 | **13.74** | 13.7 | -0.26 | 17,231 | CS+chunirec |
| Servant of Love | MAS | 13.7 | **13.74** | 13.7 | +0.04 | 14,212 | chunirec |
| 宵闇の月に抱かれて | MAS | 14.0 | **13.73** | 13.7 | -0.27 | 18,410 | CS+chunirec |
| 寡黙なるフォール | MAS | 14.0 | **13.73** | 13.7 | -0.27 | 12,862 | chunirec |
| ゴーストルール | MAS | 13.7 | **13.73** | 13.7 | +0.03 | 27,738 | CS+chunirec |
| 《混乱》 ～ Muspell | MAS | 13.7 | **13.73** | 13.7 | +0.03 | 15,667 | chunirec |
| Hyperion | MAS | 13.5 | **13.73** | 13.7 | +0.23 | 14,360 | chunirec |
| La Flesvelka | MAS | 13.3 | **13.73** | 13.7 | +0.43 | 14,388 | chunirec |
| ハイボルテージガール `[日服]` | MAS | 14.1 | **13.72** | 13.7 | -0.38 | 2,536 | ChuniSupport |
| 再生不能 | MAS | 14.0 | **13.72** | 13.7 | -0.28 | 24,064 | CS+chunirec |
| Death Doll | MAS | 14.0 | **13.72** | 13.7 | -0.28 | 8,767 | chunirec |
| Summer is over | MAS | 13.8 | **13.72** | 13.7 | -0.08 | 14,509 | chunirec |
| Secret Sleuth | MAS | 13.7 | **13.72** | 13.7 | +0.02 | 12,504 | chunirec |
| アンヘル | MAS | 13.7 | **13.72** | 13.7 | +0.02 | 16,481 | chunirec |
| E.V.E `[日服]` | EXP | 13.7 | **13.72** | 13.7 | +0.02 | 1,008 | ChuniSupport |
| サドマミホリック | MAS | 14.2 | **13.71** | 13.7 | -0.49 | 30,781 | CS+chunirec |
| ストリーミングハート | ULT | 14.1 | **13.71** | 13.7 | -0.39 | 8,137 | chunirec |
| Innocent Truth | MAS | 14.0 | **13.71** | 13.7 | -0.29 | 22,872 | CS+chunirec |
| KiLLKiSS `[日服]` | MAS | 14.0 | **13.71** | 13.7 | -0.29 | 8,499 | chunirec |
| Here We Go | MAS | 13.9 | **13.71** | 13.7 | -0.19 | 18,428 | CS+chunirec |
| 輪廻転生 `[日服]` | MAS | 13.8 | **13.71** | 13.7 | -0.09 | 16,732 | chunirec |
| 一世嬉遊曲‐ディヴェルティメント‐ | MAS | 13.8 | **13.71** | 13.7 | -0.09 | 13,086 | chunirec |
| 《種子》 ～ Set You Free | MAS | 13.8 | **13.71** | 13.7 | -0.09 | 13,259 | chunirec |
| アンドロイドガール | MAS | 13.7 | **13.71** | 13.7 | +0.01 | 20,478 | CS+chunirec |
| ドルオタ忍道！楠子ノ巻 | MAS | 13.5 | **13.71** | 13.7 | +0.21 | 13,534 | chunirec |
| 脳天直撃 | EXP | 13.3 | **13.71** | 13.7 | +0.41 | 7,560 | chunirec |
| A c i - L | EXP | 13.3 | **13.71** | 13.7 | +0.41 | 1,646 | chunirec |
| Cinderella Story [BlackY Remix] | MAS | 14.1 | **13.70** | 13.7 | -0.40 | 14,117 | chunirec |
| ヒバナ `[日服]` | ULT | 14.0 | **13.70** | 13.7 | -0.30 | 20,209 | CS+chunirec |
| ガチ恋ラビリンス | MAS | 14.0 | **13.70** | 13.7 | -0.30 | 21,650 | CS+chunirec |
| 萌豚♥功夫♥大乱舞 | MAS | 13.9 | **13.70** | 13.7 | -0.20 | 13,218 | chunirec |
| アンハッピーリフレイン | MAS | 13.7 | **13.70** | 13.7 | 0.00 | 18,553 | chunirec |
| 黒塗り世界宛て書簡 | MAS | 13.6 | **13.70** | 13.7 | +0.10 | 9,339 | chunirec |
| 純情-SAKURA- `[日服]` | MAS | 13.5 | **13.70** | 13.7 | +0.20 | 15,250 | chunirec |
| Stellar Stellar `[日服]` | MAS | 13.9 | **13.69** | 13.7 | -0.21 | 12,479 | chunirec |
| elegante | ULT | 13.8 | **13.69** | 13.7 | -0.11 | 9,498 | chunirec |
| あいのうた | MAS | 13.6 | **13.69** | 13.7 | +0.09 | 10,013 | chunirec |
| ジャンキーナイトタウンオーケストラ | MAS | 13.4 | **13.69** | 13.7 | +0.29 | 13,425 | chunirec |
| ウルガレオン | EXP | 13.3 | **13.69** | 13.7 | +0.39 | 2,321 | chunirec |
| Survive | MAS | 13.8 | **13.68** | 13.7 | -0.12 | 7,409 | chunirec |
| Opfer | EXP | 13.7 | **13.68** | 13.7 | -0.02 | 13,918 | chunirec |
| イロトリドリのメロディ | MAS | 13.5 | **13.68** | 13.7 | +0.18 | 15,375 | chunirec |
| Campus mode!! `[日服]` | ULT | 14.1 | **13.67** | 13.7 | -0.43 | 4,928 | chunirec |
| BOKUTO | MAS | 14.0 | **13.67** | 13.7 | -0.33 | 27,238 | CS+chunirec |
| デンパラダイム | MAS | 14.0 | **13.67** | 13.7 | -0.33 | 22,382 | CS+chunirec |
| Rule the World!! | MAS | 14.0 | **13.67** | 13.7 | -0.33 | 20,043 | CS+chunirec |
| We Are Us(IOSYS TRAX Remix) | MAS | 13.9 | **13.67** | 13.7 | -0.23 | 7,295 | chunirec |
| ROAD TO DREAM | MAS | 13.7 | **13.67** | 13.7 | -0.03 | 15,265 | chunirec |
| エバ | MAS | 13.7 | **13.67** | 13.7 | -0.03 | 11,972 | chunirec |
| The Darkness of Valhalla | MAS | 13.5 | **13.67** | 13.7 | +0.17 | 15,338 | chunirec |
| 匿名M | MAS | 13.4 | **13.67** | 13.7 | +0.27 | 8,809 | chunirec |
| 晴る | ULT | 14.1 | **13.66** | 13.7 | -0.44 | 12,875 | chunirec |
| PEACE BREAKER `[日服]` | EXP | 13.8 | **13.66** | 13.7 | -0.14 | 388 | ChuniSupport |
| 幾望の月 | MAS | 13.6 | **13.66** | 13.7 | +0.06 | 23,322 | CS+chunirec |
| Blows Up Everything | EXP | 13.6 | **13.66** | 13.7 | +0.06 | 8,374 | CS+chunirec |
| ずんだシェイキング `[日服]` | MAS | 13.6 | **13.66** | 13.7 | +0.06 | 7,062 | chunirec |
| Chasing destiny `[日服]` | MAS | 14.0 | **13.65** | 13.7 | -0.35 | 5,625 | chunirec |
| 単位がない！ | MAS | 13.9 | **13.65** | 13.7 | -0.25 | 9,116 | chunirec |
| 最愛テトラグラマトン | MAS | 13.7 | **13.65** | 13.6 | -0.05 | 15,475 | chunirec |
| oboro `[日服]` | MAS | 13.7 | **13.65** | 13.6 | -0.05 | 627 | ChuniSupport |
| Last Moments | MAS | 13.5 | **13.65** | 13.6 | +0.15 | 13,612 | chunirec |
| 物凄い勢いでけーねが物凄いうた | ULT | 13.5 | **13.65** | 13.6 | +0.15 | 9,019 | chunirec |
| The Pursuit of Speed | MAS | 13.4 | **13.65** | 13.6 | +0.25 | 12,962 | chunirec |
| Exitium | EXP | 13.4 | **13.65** | 13.7 | +0.25 | 7,140 | chunirec |
| Blazing Break | MAS | 13.6 | **13.64** | 13.6 | +0.04 | 15,546 | chunirec |
| Her Majesty `[日服]` | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 13,395 | chunirec |
| 絶対トキメキデリバリー | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 15,058 | chunirec |
| Valsqotch | EXP | 13.5 | **13.64** | 13.6 | +0.14 | 8,719 | CS+chunirec |
| ローリンガール | MAS | 13.4 | **13.64** | 13.6 | +0.24 | 15,906 | chunirec |
| ネ！コ！ | ULT | 14.0 | **13.63** | 13.6 | -0.37 | 12,361 | chunirec |
| taboo tears you up | MAS | 13.8 | **13.63** | 13.6 | -0.17 | 16,403 | chunirec |
| 偉大なる悪魔は実は大天使パトラちゃん様なのだ！ `[日服]` | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 3,396 | ChuniSupport |
| レトロマニア狂想曲 | MAS | 13.5 | **13.63** | 13.6 | +0.13 | 14,676 | chunirec |
| Find Your One Way `[日服]` | MAS | 14.0 | **13.62** | 13.6 | -0.38 | 3,009 | ChuniSupport |
| 聖少女サクリファイス | MAS | 13.9 | **13.62** | 13.6 | -0.28 | 16,601 | chunirec |
| グリーンライツ・セレナーデ | MAS | 13.8 | **13.62** | 13.6 | -0.18 | 24,565 | CS+chunirec |
| 正体判明ネームレスガール | MAS | 13.8 | **13.62** | 13.6 | -0.18 | 11,424 | chunirec |
| 本能的 Survivor | MAS | 13.8 | **13.62** | 13.6 | -0.18 | 6,766 | chunirec |
| -OutsideR:RequieM- | MAS | 13.7 | **13.62** | 13.6 | -0.08 | 14,953 | chunirec |
| EXECUTOR | MAS | 13.7 | **13.62** | 13.6 | -0.08 | 13,500 | chunirec |
| Honey Bear `[日服]` | MAS | 13.6 | **13.62** | 13.6 | +0.02 | 1,903 | ChuniSupport |
| Papyrus | MAS | 13.5 | **13.62** | 13.6 | +0.12 | 12,343 | chunirec |
| Sakura Fubuki | MAS | 13.3 | **13.62** | 13.6 | +0.32 | 15,815 | chunirec |
| 神威 | EXP | 13.8 | **13.61** | 13.6 | -0.19 | 23,919 | CS+chunirec |
| 碧き孤島のアングゥィス | MAS | 13.8 | **13.61** | 13.6 | -0.19 | 15,522 | chunirec |
| エンドマークに希望と涙を添えて ～イロドリミドリアレンジ～ | MAS | 13.8 | **13.61** | 13.6 | -0.19 | 24,234 | CS+chunirec |
| 崩壊歌姫 -disruptive diva- | MAS | 13.8 | **13.61** | 13.6 | -0.19 | 10,054 | chunirec |
| Funny Funky Freaky | MAS | 13.7 | **13.61** | 13.6 | -0.09 | 13,137 | chunirec |
| 夜咄ディセイブ | MAS | 13.5 | **13.61** | 13.6 | +0.11 | 21,004 | CS+chunirec |
| ヴィラン | MAS | 13.2 | **13.61** | 13.6 | +0.41 | 13,170 | chunirec |
| グラウンドスライダー協奏曲第一番「風唄」 | EXP | 14.0 | **13.60** | 13.6 | -0.40 | 14,659 | chunirec |
| Bang Babang Bang!!! | MAS | 13.8 | **13.60** | 13.6 | -0.20 | 14,235 | chunirec |
| 最愛人生ランナー `[日服]` | MAS | 13.5 | **13.60** | 13.6 | +0.10 | 6,397 | chunirec |
| No Life Queen [DJ Command Remix] | MAS | 13.4 | **13.60** | 13.6 | +0.20 | 11,828 | chunirec |
| メズマライザー | MAS | 13.3 | **13.60** | 13.6 | +0.30 | 13,436 | chunirec |
| キラメケ→Shoot it Now! | MAS | 13.9 | **13.59** | 13.6 | -0.31 | 22,146 | CS+chunirec |
| folern | EXP | 13.7 | **13.59** | 13.6 | -0.11 | 16,475 | chunirec |
| Axium Crisis | MAS | 13.7 | **13.59** | 13.6 | -0.11 | 27,247 | CS+chunirec |
| Tachy∅n `[日服]` | EXP | 13.7 | **13.59** | 13.6 | -0.11 | 1,422 | ChuniSupport |
| 010 | MAS | 13.5 | **13.59** | 13.6 | +0.09 | 13,058 | chunirec |
| Crimson Phoenix | EXP | 13.1 | **13.59** | 13.6 | +0.49 | 5,335 | chunirec |
| ドーナツホール `[日服]` | ULT | 14.0 | **13.58** | 13.6 | -0.42 | 2,861 | ChuniSupport |
| 彩祭ワンダーワン！ `[日服]` | MAS | 14.0 | **13.58** | 13.6 | -0.42 | 5,203 | chunirec |
| カモンゴー！ | MAS | 13.8 | **13.58** | 13.6 | -0.22 | 9,426 | chunirec |
| AstrøNotes. | EXP | 13.6 | **13.58** | 13.6 | -0.02 | 8,040 | CS+chunirec |
| The Cursed Doll `[日服]` | MAS | 13.6 | **13.58** | 13.6 | -0.02 | 709 | ChuniSupport |
| 無間嫉妬劇場『666』 | MAS | 13.5 | **13.58** | 13.6 | +0.08 | 12,116 | chunirec |
| 新人類 | MAS | 13.5 | **13.58** | 13.6 | +0.08 | 7,480 | chunirec |
| チルノおかんのさいきょう☆バイブスごはん | MAS | 13.4 | **13.58** | 13.6 | +0.18 | 12,767 | chunirec |
| Desperado Waltz | EXP | 13.3 | **13.58** | 13.6 | +0.28 | 2,984 | chunirec |
| GRÄNDIR | MAS | 13.8 | **13.57** | 13.6 | -0.23 | 8,712 | chunirec |
| 僕達のギャグマンガ日和 `[日服]` | MAS | 13.8 | **13.57** | 13.6 | -0.23 | 3,769 | chunirec |
| ミリオン／ワンズ | MAS | 13.7 | **13.57** | 13.6 | -0.13 | 14,678 | chunirec |
| 絶対にチョコミントを食べるアオイチャン | MAS | 13.7 | **13.57** | 13.6 | -0.13 | 19,643 | CS+chunirec |
| ザムザ | MAS | 13.7 | **13.57** | 13.6 | -0.13 | 7,912 | chunirec |
| ウニの歌(Nanoru Naganai Remix) `[日服]` | EXP | 13.7 | **13.57** | 13.6 | -0.13 | 1,168 | ChuniSupport |
| 札付きのワル　～マイケルのうた～ | MAS | 13.6 | **13.57** | 13.6 | -0.03 | 12,485 | chunirec |
| 《散華》 ～ EMBARK | MAS | 13.4 | **13.57** | 13.6 | +0.17 | 9,149 | chunirec |
| Blackmagik Blazing | EXP | 13.2 | **13.57** | 13.6 | +0.37 | 8,033 | chunirec |
| ZegalltA | EXP | 13.1 | **13.57** | 13.6 | +0.47 | 3,735 | chunirec |
| Cryogenic `[日服]` | MAS | 14.0 | **13.56** | 13.6 | -0.44 | 4,598 | ChuniSupport |
| SUPER RESULT BEAT vol.1 | MAS | 13.7 | **13.56** | 13.6 | -0.14 | 13,602 | chunirec |
| GranFatalité | MAS | 13.6 | **13.56** | 13.6 | -0.04 | 12,910 | chunirec |
| Fantasm | MAS | 13.6 | **13.56** | 13.6 | -0.04 | 12,913 | chunirec |
| eden | EXP | 13.4 | **13.56** | 13.6 | +0.16 | 7,305 | chunirec |
| The Concept of Love | MAS | 13.2 | **13.56** | 13.6 | +0.36 | 11,772 | chunirec |
| ボッカデラベリタ | MAS | 13.2 | **13.56** | 13.6 | +0.36 | 12,753 | chunirec |
| Phantom Crisis `[日服]` | EXP | 14.1 | **13.55** | 13.5 | -0.55 | 3,673 | chunirec |
| DESTRUCTION 3,2,1 `[日服]` | EXP | 14.1 | **13.55** | 13.6 | -0.55 | 2,981 | chunirec |
| 疾走あんさんぶる | MAS | 13.9 | **13.55** | 13.5 | -0.35 | 22,897 | CS+chunirec |
| ETERNAL DRAIN | MAS | 13.5 | **13.55** | 13.5 | +0.05 | 14,467 | chunirec |
| Lover's Trick | MAS | 13.4 | **13.55** | 13.6 | +0.15 | 15,886 | chunirec |
| Latent Kingdom | EXP | 13.4 | **13.55** | 13.5 | +0.15 | 3,291 | chunirec |
| トウキョウ・シャンディ・ランデヴ feat. 花譜, ツミキ `[日服]` | MAS | 13.3 | **13.55** | 13.6 | +0.25 | 10,818 | chunirec |
| 多重未来のカルテット -Quartet Theme- | MAS | 13.7 | **13.54** | 13.5 | -0.16 | 9,572 | chunirec |
| XING | MAS | 13.7 | **13.54** | 13.5 | -0.16 | 7,792 | chunirec |
| TEmPTaTiON | EXP | 13.5 | **13.54** | 13.5 | +0.04 | 12,490 | chunirec |
| D✪N’T ST✪P R✪CKIN’ ～[✪_✪] MIX～ | MAS | 13.3 | **13.54** | 13.5 | +0.24 | 13,190 | chunirec |
| DAZZLING♡SEASON | MAS | 13.8 | **13.53** | 13.5 | -0.27 | 14,361 | chunirec |
| マシンガンポエムドール | EXP | 13.8 | **13.53** | 13.5 | -0.27 | 14,295 | CS+chunirec |
| 千本桜 `[日服]` | ULT | 13.7 | **13.53** | 13.5 | -0.17 | 9,692 | chunirec |
| 天ノ弱 | ULT | 13.7 | **13.53** | 13.5 | -0.17 | 9,084 | chunirec |
| Energy Booster ～ 上海紅茶館 | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 15,677 | chunirec |
| エキセントリックコンコン | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 13,341 | chunirec |
| ここからはじまるプロローグ。 | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 15,577 | chunirec |
| 携帯恋話 | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 19,518 | CS+chunirec |
| Beautiful Future | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 7,654 | chunirec |
| Poppin' Dream | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 8,054 | chunirec |
| アニマル | MAS | 13.3 | **13.53** | 13.5 | +0.23 | 14,080 | chunirec |
| ブタサンダー | MAS | 13.3 | **13.53** | 13.5 | +0.23 | 7,511 | chunirec |
| 異星にいこうね | MAS | 13.2 | **13.53** | 13.5 | +0.33 | 10,705 | chunirec |
| あいたい星人 | MAS | 13.2 | **13.53** | 13.5 | +0.33 | 7,464 | chunirec |
| 人生リセットボタン | MAS | 13.8 | **13.52** | 13.5 | -0.28 | 25,404 | CS+chunirec |
| World Vanquisher | EXP | 13.8 | **13.52** | 13.5 | -0.28 | 26,034 | CS+chunirec |
| はたてのバッコイ殺人事件 | MAS | 13.7 | **13.52** | 13.5 | -0.18 | 10,972 | chunirec |
| 華麗なる死闘 | MAS | 13.6 | **13.52** | 13.5 | -0.08 | 11,932 | chunirec |
| 地獄の端にて君を待つ | MAS | 13.3 | **13.52** | 13.5 | +0.22 | 13,530 | chunirec |
| SQUAD-Phvntom- | EXP | 13.3 | **13.52** | 13.5 | +0.22 | 5,082 | chunirec |
| Tuatha Dé Danann | EXP | 14.0 | **13.51** | 13.5 | -0.49 | 11,659 | CS+chunirec |
| Crawler / Flyer `[日服]` | MAS | 13.7 | **13.51** | 13.5 | -0.19 | 10,370 | chunirec |
| Seyana. ～何でも言うことを聞いてくれるアカネチャン～ | MAS | 13.4 | **13.51** | 13.5 | +0.11 | 16,710 | chunirec |
| Reach For The Stars | MAS | 13.1 | **13.51** | 13.5 | +0.41 | 13,682 | chunirec |
| アンクローズ・ヒューマン | MAS | 13.7 | **13.50** | 13.5 | -0.20 | 13,109 | chunirec |
| I'm so Happy | MAS | 13.7 | **13.50** | 13.5 | -0.20 | 15,628 | chunirec |
| 花弁、それにまつわる音声 `[日服]` | MAS | 13.6 | **13.50** | 13.5 | -0.10 | 2,912 | ChuniSupport |
| RE:UNION -Duo Blade Against- `[日服]` | EXP | 13.6 | **13.50** | 13.5 | -0.10 | 1,563 | ChuniSupport |
| 《最愛》 ～ Curse | MAS | 13.5 | **13.50** | 13.5 | 0.00 | 15,730 | chunirec |
| エンヴィキャットウォーク | MAS | 13.2 | **13.50** | 13.5 | +0.30 | 14,375 | chunirec |

### Lv.13 拟合区（13.00 – 13.49）（共 319 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| イーヴィルガール | MAS | 14.0 | **13.49** | 13.5 | -0.51 | 10,336 | chunirec |
| モノクロトワイライト | MAS | 13.7 | **13.49** | 13.5 | -0.21 | 14,676 | chunirec |
| Strange Love | EXP | 13.7 | **13.49** | 13.5 | -0.21 | 12,485 | CS+chunirec |
| Glorious Crown (tpz over-Over-OVERCUTE REMIX) | EXP | 13.6 | **13.49** | 13.5 | -0.11 | 21,456 | CS+chunirec |
| Burning Hearts ～炎のANGEL～ | MAS | 13.5 | **13.49** | 13.5 | -0.01 | 12,109 | chunirec |
| Change me | MAS | 13.2 | **13.49** | 13.5 | +0.29 | 12,028 | chunirec |
| ロストワンの号哭 | MAS | 13.0 | **13.49** | 13.5 | +0.49 | 26,193 | CS+chunirec |
| The ether | MAS | 13.0 | **13.49** | 13.5 | +0.49 | 18,499 | chunirec |
| 《偏愛》 ～ Shattered Memories | EXP | 13.0 | **13.49** | 13.5 | +0.49 | 5,679 | chunirec |
| Falsum Atlantis. | EXP | 13.0 | **13.49** | 13.5 | +0.49 | 5,485 | chunirec |
| Burn!!! | MAS | 14.0 (国14.1) | **13.48** | 13.5 | -0.52 | 8,371 | chunirec |
| Rhythmic Ride | MAS | 13.8 | **13.48** | 13.5 | -0.32 | 6,569 | chunirec |
| Floating Darkness | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 12,924 | chunirec |
| リレイアウター `[日服]` | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 9,295 | chunirec |
| ぽっぴっぽー | MAS | 13.6 | **13.48** | 13.5 | -0.12 | 16,005 | CS+chunirec |
| ライトスピード・デイズ | MAS | 13.5 | **13.48** | 13.5 | -0.02 | 14,949 | chunirec |
| ずんだパーリナイ | MAS | 13.5 | **13.48** | 13.5 | -0.02 | 9,575 | chunirec |
| 超MANJIラッシュ `[日服]` | EXP | 13.2 | **13.48** | 13.5 | +0.28 | 1,278 | chunirec |
| Linked Tune `[日服]` | MAS | 13.5 | **13.47** | 13.5 | -0.03 | 3,082 | ChuniSupport |
| 儚きもの人間 | MAS | 13.2 | **13.47** | 13.5 | +0.27 | 13,853 | chunirec |
| 一触即発☆禅ガール | MAS | 13.0 | **13.47** | 13.5 | +0.47 | 20,296 | CS+chunirec |
| Infantoon Fantasy | MAS | 13.0 | **13.47** | 13.5 | +0.47 | 22,205 | CS+chunirec |
| 言ノ葉カルマ | MAS | 13.0 | **13.47** | 13.5 | +0.47 | 21,381 | CS+chunirec |
| FLOWER | MAS | 13.0 | **13.47** | 13.5 | +0.47 | 23,790 | CS+chunirec |
| 宿星審判 | EXP | 13.8 | **13.46** | 13.5 | -0.34 | 21,942 | CS+chunirec |
| ヒバナ `[日服]` | MAS | 13.7 | **13.46** | 13.5 | -0.24 | 29,222 | CS+chunirec |
| みなえをチェック！ | MAS | 13.7 | **13.46** | 13.5 | -0.24 | 14,195 | chunirec |
| JET | ULT | 13.5 | **13.46** | 13.5 | -0.04 | 9,374 | chunirec |
| とびだせ！TO THE COSMIC!! | MAS | 13.5 | **13.46** | 13.5 | -0.04 | 14,879 | chunirec |
| お空のニュークリアフュージョン道場 | MAS | 13.5 | **13.46** | 13.5 | -0.04 | 8,837 | chunirec |
| 名も無い鳥 | MAS | 13.4 | **13.46** | 13.5 | +0.06 | 14,149 | chunirec |
| しゅわスパ大作戦☆ | MAS | 13.4 | **13.46** | 13.5 | +0.06 | 11,947 | chunirec |
| とーきょー全域★アキハバラ？ | MAS | 13.2 | **13.46** | 13.5 | +0.26 | 19,797 | CS+chunirec |
| ニルヴの心臓 | EXP | 13.0 | **13.46** | 13.5 | +0.46 | 3,078 | chunirec |
| HeinousЯeaper | EXP | 14.0 | **13.45** | 13.4 | -0.55 | 6,151 | chunirec |
| Starlight★Limited `[日服]` | MAS | 14.0 | **13.45** | 13.4 | -0.55 | 4,217 | chunirec |
| 愛のシンギュラリティ | MAS | 13.7 | **13.45** | 13.4 | -0.25 | 12,754 | chunirec |
| 彩りキャンバス | MAS | 13.6 | **13.45** | 13.4 | -0.15 | 10,492 | chunirec |
| 命に嫌われている | MAS | 13.4 | **13.45** | 13.5 | +0.05 | 19,913 | CS+chunirec |
| ゴーゴー幽霊船 | MAS | 13.3 | **13.45** | 13.5 | +0.15 | 15,352 | chunirec |
| OUTRAGE `[日服]` | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,319 | chunirec |
| Metaverse Do Be Like This `[日服]` | EXP | 13.6 | **13.44** | 13.4 | -0.16 | 357 | ChuniSupport |
| G e n g a o z o | EXP | 13.5 | **13.44** | 13.4 | -0.06 | 15,753 | chunirec |
| まにまに | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 8,253 | chunirec |
| One with One (Eden ver.) `[日服]` | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 6,033 | chunirec |
| キスキツネ `[日服]` | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 3,411 | ChuniSupport |
| 舞高最強ドリームセッション!!!!! ～180秒一曲勝負～ | MAS | 13.4 | **13.44** | 13.4 | +0.04 | 9,766 | chunirec |
| 魔法に照らされたアンコール `[日服]` | MAS | 13.4 | **13.44** | 13.4 | +0.04 | 8,184 | chunirec |
| ヒビカセ `[日服]` | MAS | 13.3 | **13.44** | 13.4 | +0.14 | 21,193 | CS+chunirec |
| Lapis | MAS | 13.1 | **13.44** | 13.4 | +0.34 | 15,624 | chunirec |
| ブリキノダンス `[日服]` | MAS | 13.1 | **13.44** | 13.4 | +0.34 | 21,986 | CS+chunirec |
| 恋せよ乙女！ `[日服]` | MAS | 13.5 | **13.43** | 13.4 | -0.07 | 3,290 | ChuniSupport |
| 緋色のDance | MAS | 13.0 (国12.6) | **13.43** | 13.4 | +0.43 | 14,523 | chunirec |
| ばかみたい【Taxi Driver Edition】 | MAS | 13.0 | **13.43** | 13.4 | +0.43 | 9,078 | chunirec |
| ラヴィ | MAS | 13.0 | **13.43** | 13.4 | +0.43 | 9,066 | chunirec |
| 時の冒険者 | MAS | 13.6 | **13.42** | 13.4 | -0.18 | 20,624 | CS+chunirec |
| ロストワードクロニカル | MAS | 13.6 | **13.42** | 13.4 | -0.18 | 13,597 | chunirec |
| Rendezvous | MAS | 13.5 | **13.42** | 13.4 | -0.08 | 15,803 | chunirec |
| ダイダイダイダイダイキライ `[日服]` | MAS | 13.5 | **13.42** | 13.4 | -0.08 | 3,806 | ChuniSupport |
| ドーナツホール | MAS | 13.4 | **13.42** | 13.4 | +0.02 | 22,795 | CS+chunirec |
| ちゅんちゅちゅチューン | MAS | 13.3 | **13.42** | 13.4 | +0.12 | 13,968 | chunirec |
| 生きる | MAS | 13.1 | **13.42** | 13.4 | +0.32 | 13,233 | chunirec |
| キュートなカノジョ | MAS | 13.0 | **13.42** | 13.4 | +0.42 | 11,122 | chunirec |
| 魔法少女とチョコレゐト `[日服]` | MAS | 13.0 | **13.42** | 13.4 | +0.42 | 14,061 | chunirec |
| Say A Vengeance | MAS | 13.7 | **13.41** | 13.4 | -0.29 | 15,594 | chunirec |
| Re：End of a Dream | EXP | 13.4 | **13.41** | 13.4 | +0.01 | 9,437 | chunirec |
| ゆりかご | MAS | 13.3 | **13.41** | 13.4 | +0.11 | 7,310 | chunirec |
| 風仁雷仁 | MAS | 13.2 | **13.41** | 13.4 | +0.21 | 14,283 | chunirec |
| Beat Eater | MAS | 13.2 | **13.41** | 13.4 | +0.21 | 10,104 | chunirec |
| ここで一席！　Oshama Scramble! | MAS | 13.1 | **13.41** | 13.4 | +0.31 | 15,821 | chunirec |
| Pre Paid Pog Punk Panic | EXP | 13.0 | **13.41** | 13.4 | +0.41 | 4,263 | chunirec |
| コメクエスト | MAS | 13.5 | **13.40** | 13.4 | -0.10 | 8,534 | chunirec |
| 狂命 `[日服]` | EXP | 13.5 | **13.40** | 13.4 | -0.10 | 934 | ChuniSupport |
| 奇々解体 `[日服]` | MAS | 13.4 | **13.40** | 13.4 | 0.00 | 2,171 | ChuniSupport |
| 妖怪ですから `[日服]` | MAS | 13.2 | **13.40** | 13.4 | +0.20 | 11,786 | chunirec |
| お嫁にしなさいっ！ | MAS | 13.1 | **13.40** | 13.4 | +0.30 | 12,615 | chunirec |
| DDDD | MAS | 13.0 | **13.40** | 13.4 | +0.40 | 13,223 | chunirec |
| カオスが極まる | MAS | 13.5 | **13.39** | 13.4 | -0.11 | 8,067 | chunirec |
| ちがう!!! | MAS | 13.3 | **13.39** | 13.4 | +0.09 | 15,966 | chunirec |
| 光線チューニング ～なずな妄想海フェスイメージトレーニングVer.～ | MAS | 13.3 | **13.39** | 13.4 | +0.09 | 15,638 | chunirec |
| 明星ロケット | MAS | 13.3 | **13.39** | 13.4 | +0.09 | 11,664 | chunirec |
| チルノのパーフェクトさんすう教室 | MAS | 12.9 | **13.39** | 13.4 | +0.49 | 24,214 | CS+chunirec |
| 8OROCHI | EXP | 12.9 | **13.39** | 13.4 | +0.49 | 4,980 | chunirec |
| Starlight Vision | MAS | 13.2 | **13.38** | 13.4 | +0.18 | 14,500 | chunirec |
| Club Ibuki in Break All | MAS | 13.2 | **13.38** | 13.4 | +0.18 | 13,991 | chunirec |
| 厨病激発ボーイ `[日服]` | MAS | 13.2 | **13.38** | 13.4 | +0.18 | 13,750 | chunirec |
| My Dearest Song | MAS | 13.1 | **13.38** | 13.4 | +0.28 | 14,605 | chunirec |
| Fallin' Darlin' Rollin' | MAS | 13.0 | **13.38** | 13.4 | +0.38 | 9,954 | chunirec |
| 轆轤首 `[日服]` | EXP | 13.9 | **13.37** | 13.4 | -0.53 | 3,808 | chunirec |
| Giselle | EXP | 13.8 | **13.37** | 13.4 | -0.43 | 10,756 | chunirec |
| Charlatan | MAS | 13.3 | **13.37** | 13.4 | +0.07 | 12,557 | chunirec |
| STAIRWAY TO GENERATION | MAS | 13.2 | **13.37** | 13.4 | +0.17 | 11,078 | chunirec |
| アカリがやってきたぞっ | MAS | 13.0 | **13.37** | 13.4 | +0.37 | 16,324 | chunirec |
| Everything For A Reason | MAS | 13.7 | **13.36** | 13.4 | -0.34 | 12,122 | chunirec |
| We Are Us | MAS | 13.4 | **13.36** | 13.4 | -0.04 | 13,121 | chunirec |
| The Music of Violent Eating `[日服]` | EXP | 13.4 | **13.36** | 13.4 | -0.04 | 1,446 | chunirec |
| 神楽 | MAS | 13.2 | **13.36** | 13.4 | +0.16 | 11,382 | chunirec |
| Nhelv | EXP | 13.0 | **13.36** | 13.4 | +0.36 | 9,197 | chunirec |
| Acid God | EXP | 13.9 | **13.35** | 13.4 | -0.55 | 7,000 | chunirec |
| Jack the GAME | MAS | 13.8 | **13.35** | 13.3 | -0.45 | 17,787 | CS+chunirec |
| うたかたのせかいで | EXP | 13.4 | **13.35** | 13.3 | -0.05 | 7,276 | CS+chunirec |
| WARNING! | MAS | 13.3 | **13.35** | 13.3 | +0.05 | 13,000 | chunirec |
| チュウニペンギンのテーマ～左下より愛をこめて～ `[日服]` | EXP | 13.3 | **13.35** | 13.4 | +0.05 | 2,114 | ChuniSupport |
| サウンドプレイヤー | MAS | 13.0 | **13.35** | 13.3 | +0.35 | 14,364 | chunirec |
| Titania | EXP | 13.8 | **13.34** | 13.3 | -0.46 | 16,904 | CS+chunirec |
| TiamaT:F minor | EXP | 13.7 | **13.34** | 13.3 | -0.36 | 23,833 | CS+chunirec |
| Auxesia | MAS | 13.4 | **13.34** | 13.3 | -0.06 | 21,134 | CS+chunirec |
| アナタニナルノ | MAS | 13.4 | **13.34** | 13.3 | -0.06 | 12,605 | chunirec |
| Crazy ∞ nighT | MAS | 13.2 | **13.34** | 13.3 | +0.14 | 14,356 | chunirec |
| モア！ジャンプ！モア！ | MAS | 13.2 | **13.34** | 13.3 | +0.14 | 22,262 | CS+chunirec |
| ステラ | MAS | 13.1 | **13.34** | 13.3 | +0.24 | 15,212 | chunirec |
| デリヘル呼んだら君が来た `[日服]` | MAS | 13.0 | **13.34** | 13.3 | +0.34 | 13,949 | chunirec |
| ヤミツキ | MAS | 13.0 | **13.34** | 13.3 | +0.34 | 10,194 | chunirec |
| はいよろこんで | MAS | 12.9 | **13.34** | 13.3 | +0.44 | 8,005 | chunirec |
| Vampire | MAS | 13.4 | **13.33** | 13.3 | -0.07 | 14,409 | chunirec |
| Wake up Dreamer | MAS | 13.4 | **13.33** | 13.3 | -0.07 | 15,061 | chunirec |
| Doll Judgment | MAS | 13.4 | **13.33** | 13.3 | -0.07 | 15,720 | chunirec |
| Prismatic Theory `[日服]` | EXP | 13.4 | **13.33** | 13.3 | -0.07 | 385 | ChuniSupport |
| Anemone | ULT | 13.1 | **13.33** | 13.3 | +0.23 | 10,304 | chunirec |
| ロボットプラネットユートピア | MAS | 13.1 | **13.33** | 13.3 | +0.23 | 16,172 | chunirec |
| 後夜祭 | MAS | 13.0 | **13.33** | 13.3 | +0.33 | 13,638 | chunirec |
| 夢花火 | MAS | 13.0 | **13.33** | 13.3 | +0.33 | 13,539 | chunirec |
| INTERNET OVERDOSE | MAS | 13.0 | **13.33** | 13.3 | +0.33 | 16,345 | chunirec |
| Sweet Devil | MAS | 12.9 | **13.33** | 13.3 | +0.43 | 13,091 | chunirec |
| ビビデバ `[日服]` | MAS | 12.9 | **13.33** | 13.3 | +0.43 | 10,712 | chunirec |
| Catch Me If You Can | MAS | 13.5 | **13.32** | 13.3 | -0.18 | 8,211 | chunirec |
| フィクサー | MAS | 13.3 | **13.32** | 13.3 | +0.02 | 18,460 | CS+chunirec |
| BANG! `[日服]` | MAS | 13.3 | **13.32** | 13.3 | +0.02 | 3,012 | ChuniSupport |
| ブレス・ユア・ブレス | MAS | 13.2 | **13.32** | 13.3 | +0.12 | 13,946 | chunirec |
| Still | MAS | 13.1 | **13.32** | 13.3 | +0.22 | 14,842 | chunirec |
| キレキャリオン | MAS | 13.0 | **13.32** | 13.3 | +0.32 | 14,003 | chunirec |
| 君と夏色っ！～わんダフルバケーション～ | MAS | 12.9 | **13.32** | 13.3 | +0.42 | 11,936 | chunirec |
| オブソミート `[日服]` | MAS | 13.8 | **13.31** | 13.3 | -0.49 | 6,549 | chunirec |
| リンカーネイション | MAS | 13.3 | **13.31** | 13.3 | +0.01 | 13,706 | chunirec |
| 悪戯センセーション | MAS | 13.3 | **13.31** | 13.3 | +0.01 | 14,865 | chunirec |
| バイオレンストリガー | MAS | 13.3 | **13.31** | 13.3 | +0.01 | 16,159 | chunirec |
| Lemegeton -little key of solomon- | EXP | 13.2 | **13.31** | 13.3 | +0.11 | 5,556 | chunirec |
| 非実在系女子達はどうすりゃいいですか？ | MAS | 13.0 | **13.31** | 13.3 | +0.31 | 12,789 | chunirec |
| A-Yah-YAh-YaH-YAH! `[日服]` | MAS | 13.7 | **13.30** | 13.3 | -0.40 | 5,232 | chunirec |
| うたかたよいかないで `[日服]` | MAS | 13.3 | **13.30** | 13.3 | 0.00 | 3,086 | ChuniSupport |
| ホーリーサンバランド | EXP | 13.1 | **13.30** | 13.3 | +0.20 | 4,465 | chunirec |
| Kronos | MAS | 13.0 | **13.30** | 13.3 | +0.30 | 15,151 | chunirec |
| Memory of Beach | MAS | 13.8 | **13.29** | 13.3 | -0.51 | 12,688 | chunirec |
| We don't need tears! | MAS | 13.6 | **13.29** | 13.3 | -0.31 | 6,844 | chunirec |
| 天天天国地獄国 (feat. ななひら & P丸様。) `[日服]` | MAS | 13.3 | **13.29** | 13.3 | -0.01 | 2,248 | ChuniSupport |
| Dark Falchion `[日服]` | EXP | 13.3 | **13.29** | 13.3 | -0.01 | 242 | ChuniSupport |
| D.E.A.D.L.Y. | MAS | 12.9 | **13.29** | 13.3 | +0.39 | 13,280 | chunirec |
| エータ・ベータ・イータ | EXP | 12.8 | **13.29** | 13.3 | +0.49 | 3,651 | chunirec |
| ドキドキDREAM!!! | ULT | 13.8 | **13.28** | 13.3 | -0.52 | 6,278 | chunirec |
| Kattobi舞高Riders | MAS | 13.7 | **13.28** | 13.3 | -0.42 | 12,978 | chunirec |
| X.Y.Z. | MAS | 13.0 | **13.28** | 13.3 | +0.28 | 6,721 | chunirec |
| SON OF SUN | EXP | 13.8 | **13.27** | 13.3 | -0.53 | 19,888 | CS+chunirec |
| Ascension to Heaven | EXP | 13.8 | **13.27** | 13.3 | -0.53 | 16,347 | CS+chunirec |
| Utopithm `[日服]` | MAS | 13.7 | **13.27** | 13.3 | -0.43 | 11,740 | chunirec |
| 任せてJC陰陽師☆八雲ちゃん | MAS | 13.3 | **13.27** | 13.3 | -0.03 | 11,253 | chunirec |
| あの日、あの部屋で、あったこと | EXP | 13.3 | **13.27** | 13.3 | -0.03 | 2,365 | chunirec |
| 空威張りビヘイビア | MAS | 13.1 | **13.27** | 13.3 | +0.17 | 15,484 | chunirec |
| 地球最後の告白を | MAS | 13.0 | **13.27** | 13.3 | +0.27 | 24,183 | CS+chunirec |
| βlαnoir | EXP | 13.8 | **13.26** | 13.3 | -0.54 | 7,497 | chunirec |
| アポカリプスに反逆の焔を焚べろ | EXP | 13.7 | **13.26** | 13.3 | -0.44 | 15,308 | CS+chunirec |
| ソウルのピース `[日服]` | MAS | 13.7 | **13.26** | 13.3 | -0.44 | 5,565 | chunirec |
| ふわパチ星雲PTL-3 `[日服]` | MAS | 13.2 | **13.26** | 13.3 | +0.06 | 3,450 | ChuniSupport |
| LibrariA | EXP | 13.0 | **13.26** | 13.3 | +0.26 | 2,131 | chunirec |
| 虎視眈々 | MAS | 12.9 | **13.26** | 13.3 | +0.36 | 12,964 | chunirec |
| Guilty | MAS | 12.8 | **13.26** | 13.3 | +0.46 | 15,266 | chunirec |
| 群青シグナル | MAS | 13.8 | **13.25** | 13.2 | -0.55 | 6,326 | chunirec |
| 小悪魔の遊園地 | EXP | 13.5 | **13.25** | 13.2 | -0.25 | 11,757 | chunirec |
| TRUST | MAS | 13.1 | **13.25** | 13.2 | +0.15 | 15,289 | chunirec |
| 竹 | EXP | 13.0 | **13.25** | 13.3 | +0.25 | 9,396 | CS+chunirec |
| 蒼空に舞え、墨染の桜 | MAS | 12.9 | **13.25** | 13.3 | +0.35 | 15,273 | chunirec |
| モエチャッカファイア | MAS | 12.8 | **13.25** | 13.3 | +0.45 | 9,103 | chunirec |
| Ré：Ré `[日服]` | EXP | 13.8 | **13.24** | 13.2 | -0.56 | 1,738 | chunirec |
| ALTER EGO `[日服]` | EXP | 13.8 | **13.24** | 13.2 | -0.56 | 2,918 | chunirec |
| Reach For The Stars | ULT | 13.7 | **13.24** | 13.2 | -0.46 | 8,014 | chunirec |
| トラフィック・ジャム | MAS | 13.0 | **13.24** | 13.2 | +0.24 | 10,094 | chunirec |
| ロスタイムメモリー | MAS | 12.9 | **13.24** | 13.2 | +0.34 | 13,942 | chunirec |
| New Starlight `[日服]` | MAS | 13.7 | **13.23** | 13.2 | -0.47 | 2,380 | chunirec |
| 〚空虚〛 ～Pyrophilia | EXP | 13.1 | **13.23** | 13.2 | +0.13 | 1,974 | chunirec |
| 《理想》 ～ Cloudland | MAS | 12.8 | **13.23** | 13.2 | +0.43 | 14,197 | chunirec |
| 寝起きヤシの木 | MAS | 12.8 | **13.23** | 13.2 | +0.43 | 7,485 | chunirec |
| Starting Over | MAS | 13.7 | **13.22** | 13.2 | -0.48 | 10,281 | chunirec |
| 相思創愛 | MAS | 12.9 | **13.22** | 13.2 | +0.32 | 12,565 | chunirec |
| MARENOL | EXP | 12.8 | **13.22** | 13.2 | +0.42 | 9,654 | chunirec |
| 強風オールバック | MAS | 12.8 | **13.22** | 13.2 | +0.42 | 10,641 | chunirec |
| Theatore Creatore | EXP | 12.8 | **13.22** | 13.2 | +0.42 | 3,264 | chunirec |
| Day by Day CRiSiS Songs | MAS | 13.7 | **13.21** | 13.2 | -0.49 | 11,917 | chunirec |
| ハルシナイト `[日服]` | ULT | 13.7 | **13.21** | 13.2 | -0.49 | 4,322 | chunirec |
| Tempestissimo | EXP | 13.7 | **13.21** | 13.2 | -0.49 | 6,244 | chunirec |
| Cosmic twinkle star | MAS | 12.9 | **13.21** | 13.2 | +0.31 | 12,435 | chunirec |
| ベノム | MAS | 12.9 | **13.21** | 13.2 | +0.31 | 21,066 | CS+chunirec |
| ユックリ feat.餅千歳 | MAS | 12.8 | **13.21** | 13.2 | +0.41 | 10,165 | chunirec |
| ONE SAME GOAL | MAS | 13.7 | **13.20** | 13.2 | -0.50 | 7,774 | chunirec |
| 殺屋中毒 | MAS | 13.6 | **13.20** | 13.2 | -0.40 | 7,216 | chunirec |
| 木彫り鯰と右肩ゾンビ | MAS | 12.9 | **13.20** | 13.2 | +0.30 | 13,058 | chunirec |
| No Routine | MAS | 12.8 | **13.20** | 13.2 | +0.40 | 13,954 | chunirec |
| カノン | MAS | 12.8 | **13.20** | 13.2 | +0.40 | 9,410 | chunirec |
| End Time | EXP | 13.7 | **13.19** | 13.2 | -0.51 | 22,055 | CS+chunirec |
| Here the Our MIRAI! | MAS | 13.5 | **13.19** | 13.2 | -0.31 | 5,382 | chunirec |
| SILENT BLUE | EXP | 13.3 | **13.19** | 13.2 | -0.11 | 1,723 | chunirec |
| 明るい未来 | MAS | 12.8 | **13.19** | 13.2 | +0.39 | 12,496 | chunirec |
| 回レ！雪月花 `[日服]` | MAS | 12.8 | **13.19** | 13.2 | +0.39 | 26,109 | CS+chunirec |
| STAR IN THE WORLD | MAS | 12.8 | **13.19** | 13.2 | +0.39 | 12,966 | chunirec |
| ビッグブリッヂの死闘 -シアトリズムFFAC Arrange- from FFV `[日服]` | EXP | 13.7 | **13.18** | 13.2 | -0.52 | 3,271 | chunirec |
| MeteorSnow | EXP | 13.7 | **13.18** | 13.2 | -0.52 | 8,634 | chunirec |
| Lips XTC -Sorist Remix- `[日服]` | EXP | 13.7 | **13.18** | 13.2 | -0.52 | 1,803 | chunirec |
| アイドゥーミー！ `[日服]` | MAS | 13.6 | **13.18** | 13.2 | -0.42 | 5,187 | chunirec |
| お返事まだカナ？おじさん構文！ `[日服]` | MAS | 13.1 | **13.18** | 13.2 | +0.08 | 3,344 | ChuniSupport |
| 愛迷エレジー | MAS | 12.8 | **13.18** | 13.2 | +0.38 | 12,741 | chunirec |
| 卑怯戦隊うろたんだー | MAS | 12.8 | **13.18** | 13.2 | +0.38 | 12,871 | chunirec |
| 淵底のグレイ・ユークロニア | EXP | 13.7 | **13.17** | 13.2 | -0.53 | 3,180 | chunirec |
| インターネットサバイバー | MAS | 13.0 | **13.17** | 13.2 | +0.17 | 10,350 | chunirec |
| Scream out! -CHUNITHM Tuning- | MAS | 12.9 | **13.17** | 13.2 | +0.27 | 14,378 | chunirec |
| Cosmic Magic Shooter | MAS | 12.8 | **13.17** | 13.2 | +0.37 | 11,854 | chunirec |
| 愛されなくても君がいる | MAS | 12.8 | **13.17** | 13.2 | +0.37 | 13,313 | chunirec |
| 砂漠のハンティングガール♡ | MAS | 12.7 | **13.17** | 13.2 | +0.47 | 14,910 | chunirec |
| ウルトラトレーラー `[日服]` | MAS | 13.7 | **13.16** | 13.2 | -0.54 | 3,947 | chunirec |
| デスパレイト | MAS | 13.6 | **13.16** | 13.2 | -0.44 | 4,725 | chunirec |
| システム `[日服]` | MAS | 13.6 | **13.16** | 13.2 | -0.44 | 8,809 | chunirec |
| 雑魚 `[日服]` | MAS | 13.1 | **13.16** | 13.2 | +0.06 | 2,295 | ChuniSupport |
| Satellite System ft.Diana Chiaki | EXP | 12.9 | **13.16** | 13.2 | +0.26 | 3,760 | chunirec |
| Fly Better! `[日服]` | MAS | 13.7 | **13.15** | 13.2 | -0.55 | 5,207 | chunirec |
| Aether Wind `[日服]` | MAS | 13.6 | **13.15** | 13.2 | -0.45 | 5,444 | chunirec |
| 天狗の落とし文 feat. ｙｔｒ | MAS | 12.9 | **13.15** | 13.1 | +0.25 | 15,636 | chunirec |
| Tattoo | MAS | 12.9 | **13.15** | 13.1 | +0.25 | 9,723 | chunirec |
| Bad Apple!! feat.nomico (Nhato Remix) | MAS | 12.8 | **13.15** | 13.1 | +0.35 | 16,502 | chunirec |
| First Twinkle `[日服]` | ULT | 13.7 | **13.14** | 13.1 | -0.56 | 3,209 | chunirec |
| そして春めくモノローグ `[日服]` | MAS | 13.7 | **13.14** | 13.1 | -0.56 | 5,608 | chunirec |
| Future Refrain `[日服]` | MAS | 13.7 | **13.14** | 13.1 | -0.56 | 3,790 | chunirec |
| あなたは世界の終わりにずんだを食べるのだ | MAS | 12.7 | **13.14** | 13.1 | +0.44 | 11,244 | chunirec |
| 天地のうた `[日服]` | MAS | 13.5 | **13.13** | 13.1 | -0.37 | 5,621 | chunirec |
| 如月アテンション | MAS | 12.7 | **13.13** | 13.1 | +0.43 | 15,428 | chunirec |
| 推してもダメならひいてみな！ | MAS | 12.7 | **13.13** | 13.1 | +0.43 | 12,124 | chunirec |
| GAME IS LIFE | MAS | 13.3 | **13.12** | 13.1 | -0.18 | 11,512 | chunirec |
| Ai C | EXP | 13.2 | **13.12** | 13.1 | -0.08 | 1,933 | chunirec |
| 風呂入るプロファイル `[日服]` | MAS | 13.0 | **13.12** | 13.1 | +0.12 | 2,236 | ChuniSupport |
| ワールズエンド・ダンスホール | MAS | 12.8 | **13.12** | 13.1 | +0.32 | 20,986 | CS+chunirec |
| 永遠にゲームで対戦したいキリタン | MAS | 12.7 | **13.12** | 13.1 | +0.42 | 12,914 | chunirec |
| Edelied `[日服]` | MAS | 13.5 | **13.11** | 13.1 | -0.39 | 4,782 | chunirec |
| Gate of Doom | EXP | 13.1 | **13.11** | 13.1 | +0.01 | 8,294 | chunirec |
| Solstånd | MAS | 13.1 | **13.11** | 13.1 | +0.01 | 15,956 | chunirec |
| The Disaster of Passion `[日服]` | MAS | 13.1 | **13.11** | 13.1 | +0.01 | 2,553 | ChuniSupport |
| Bling-Bang-Bang-Born `[日服]` | MAS | 13.0 | **13.11** | 13.1 | +0.11 | 3,751 | ChuniSupport |
| Last Celebration | EXP | 12.7 | **13.11** | 13.1 | +0.41 | 7,603 | chunirec |
| キャンディークッキーチョコレート `[日服]` | MAS | 13.3 | **13.10** | 13.1 | -0.20 | 6,642 | chunirec |
| クーネル・エンゲイザー | MAS | 13.2 | **13.10** | 13.1 | -0.10 | 14,199 | chunirec |
| Perfect Shining!! | MAS | 12.7 | **13.10** | 13.1 | +0.40 | 13,291 | chunirec |
| テオ | MAS | 13.4 | **13.09** | 13.1 | -0.31 | 25,502 | CS+chunirec |
| La Baguette Magique | MAS | 13.1 | **13.09** | 13.1 | -0.01 | 13,463 | chunirec |
| you (Vocal) | MAS | 13.0 | **13.09** | 13.1 | +0.09 | 6,868 | chunirec |
| きゅびびびびずむ | EXP | 12.9 | **13.09** | 13.1 | +0.19 | 1,368 | chunirec |
| 千本桜 `[日服]` | MAS | 12.6 | **13.09** | 13.1 | +0.49 | 21,530 | CS+chunirec |
| †大闘士＝クライン・フォーゲル・シュピール＝えりか† | EXP | 12.6 | **13.09** | 13.1 | +0.49 | 2,905 | chunirec |
| Everlasting Liberty | EXP | 13.6 | **13.08** | 13.1 | -0.52 | 10,510 | CS+chunirec |
| ΩΩPARTS | EXP | 13.6 | **13.08** | 13.1 | -0.52 | 8,169 | chunirec |
| 黎命に殉ず | EXP | 13.6 | **13.08** | 13.1 | -0.52 | 2,888 | chunirec |
| One Room Sky `[日服]` | MAS | 13.5 | **13.08** | 13.1 | -0.42 | 9,489 | chunirec |
| 夜のサーカス | MAS | 13.5 | **13.08** | 13.1 | -0.42 | 8,598 | chunirec |
| MAIGAHARA パンチラインキッカーズ | MAS | 13.0 | **13.08** | 13.1 | +0.08 | 7,938 | chunirec |
| ハートサーモグラフィー | MAS | 13.0 | **13.08** | 13.1 | +0.08 | 8,648 | chunirec |
| 勦滅 `[日服]` | EXP | 13.0 | **13.08** | 13.1 | +0.08 | 493 | ChuniSupport |
| Spasmodic | EXP | 12.7 | **13.08** | 13.1 | +0.38 | 2,229 | chunirec |
| 夢と希望 `[日服]` | MAS | 13.5 | **13.07** | 13.1 | -0.43 | 7,768 | chunirec |
| やらなきゃいけないことばかり | MAS | 13.4 | **13.07** | 13.1 | -0.33 | 13,469 | chunirec |
| macrocosmos | EXP | 13.3 | **13.07** | 13.1 | -0.23 | 13,800 | chunirec |
| Make Up Your World feat. キョンシーのCiちゃん & らっぷびと | MAS | 13.3 | **13.07** | 13.1 | -0.23 | 7,453 | chunirec |
| INFiNiTE ENERZY -Overdoze- | EXP | 13.1 | **13.07** | 13.1 | -0.03 | 2,131 | chunirec |
| シジョウノコエ VOCALO ver. | MAS | 12.6 | **13.07** | 13.1 | +0.47 | 14,739 | chunirec |
| Help me, ERINNNNNN!! -Cranky remix- | MAS | 12.6 | **13.07** | 13.1 | +0.47 | 16,044 | chunirec |
| hyperreality `[日服]` | EXP | 13.6 | **13.06** | 13.1 | -0.54 | 1,900 | chunirec |
| otorii INNOVATED -[i]3- | EXP | 13.4 | **13.06** | 13.1 | -0.34 | 12,351 | chunirec |
| スーサイドパレヱド | MAS | 13.1 | **13.06** | 13.1 | -0.04 | 13,192 | chunirec |
| ECHO | MAS | 12.6 | **13.06** | 13.1 | +0.46 | 21,432 | CS+chunirec |
| brilliant better | ULT | 13.6 | **13.05** | 13.1 | -0.55 | 5,253 | chunirec |
| GIGA DRIVE | EXP | 13.6 | **13.05** | 13.1 | -0.55 | 14,745 | chunirec |
| Re:Credits `[日服]` | MAS | 13.6 | **13.05** | 13.1 | -0.55 | 10,036 | chunirec |
| Marigold `[日服]` | EXP | 13.6 | **13.05** | 13.0 | -0.55 | 2,436 | chunirec |
| 召しませ！Rock'n Roll Party | MAS | 13.4 | **13.05** | 13.1 | -0.35 | 10,355 | chunirec |
| 幕を下ろそう、パレードへ `[日服]` | MAS | 13.0 | **13.05** | 13.1 | +0.05 | 3,052 | ChuniSupport |
| クレッシェンド・ストーリー | MAS | 12.9 | **13.05** | 13.1 | +0.15 | 13,031 | chunirec |
| インドア系ならトラックメイカー | MAS | 12.8 | **13.05** | 13.1 | +0.25 | 21,418 | CS+chunirec |
| Ωκεανος | EXP | 12.8 | **13.05** | 13.1 | +0.25 | 1,666 | chunirec |
| Ultimate taste `[日服]` | EXP | 12.7 | **13.05** | 13.0 | +0.35 | 1,350 | chunirec |
| はやくそれになりたい！ | MAS | 12.6 | **13.05** | 13.0 | +0.45 | 16,460 | chunirec |
| WE GOTTA SOUL `[日服]` | ULT | 13.6 | **13.04** | 13.0 | -0.56 | 3,642 | chunirec |
| ODDS&ENDS | ULT | 13.5 | **13.04** | 13.0 | -0.46 | 9,966 | chunirec |
| SOUL 2 DIVIDE | MAS | 13.4 | **13.04** | 13.0 | -0.36 | 8,926 | chunirec |
| Ruler Count, Zero | MAS | 13.4 | **13.04** | 13.0 | -0.36 | 8,454 | chunirec |
| エモーション・キャプチャー | MAS | 13.1 (国13.0) | **13.04** | 13.0 | -0.06 | 11,341 | chunirec |
| キャプテン・ムラサのケツアンカー | MAS | 13.0 | **13.04** | 13.0 | +0.04 | 10,396 | chunirec |
| Music Evolution | MAS | 13.0 | **13.04** | 13.0 | +0.04 | 9,548 | chunirec |
| 星界のプレアデス `[日服]` | MAS | 13.0 | **13.04** | 13.0 | +0.04 | 1,201 | ChuniSupport |
| 猛進ソリストライフ！ | MAS | 12.6 | **13.04** | 13.0 | +0.44 | 14,035 | chunirec |
| Kattobi KEIKYU Rider | EXP | 13.4 | **13.03** | 13.0 | -0.37 | 15,380 | chunirec |
| Change Our MIRAI！ (Our 7 Lights) | MAS | 13.3 | **13.03** | 13.0 | -0.27 | 15,062 | chunirec |
| Oracle | EXP | 13.1 | **13.03** | 13.0 | -0.07 | 3,035 | chunirec |
| parvorbital | EXP | 13.0 | **13.03** | 13.0 | +0.03 | 8,022 | chunirec |
| アイ情劣等生 | MAS | 13.0 | **13.03** | 13.0 | +0.03 | 11,604 | chunirec |
| 真千年女王 | EXP | 12.7 | **13.03** | 13.0 | +0.33 | 5,966 | chunirec |
| アスノヨゾラ哨戒班 | MAS | 12.6 | **13.03** | 13.0 | +0.43 | 26,291 | CS+chunirec |
| テレキャスタービーボーイ | MAS | 12.6 | **13.03** | 13.0 | +0.43 | 14,397 | chunirec |
| ダーリンダンス | MAS | 12.6 | **13.03** | 13.0 | +0.43 | 14,407 | chunirec |
| ライアーダンサー | MAS | 13.3 | **13.02** | 13.0 | -0.28 | 10,243 | chunirec |
| ワーカーホリック | MAS | 13.1 | **13.02** | 13.0 | -0.08 | 7,498 | chunirec |
| P-KATSU `[日服]` | MAS | 13.1 | **13.02** | 13.0 | -0.08 | 2,080 | ChuniSupport |
| テレパシ `[日服]` | MAS | 12.9 | **13.02** | 13.0 | +0.12 | 3,274 | ChuniSupport |
| シリウスの輝きのように | MAS | 13.2 | **13.01** | 13.0 | -0.19 | 9,753 | chunirec |
| Blessed Rain | EXP | 12.6 | **13.01** | 13.0 | +0.41 | 3,804 | chunirec |
| Kaleidoscope `[日服]` | EXP | 13.5 | **13.00** | 13.0 | -0.50 | 2,033 | chunirec |
| Schrecklicher Aufstand | EXP | 13.3 | **13.00** | 13.0 | -0.30 | 13,781 | chunirec |
| NYAN-NYA, More! ラブシャイン、Chu♥ | MAS | 13.3 | **13.00** | 13.0 | -0.30 | 12,898 | chunirec |
| ㋰責任集合体 `[日服]` | MAS | 13.3 | **13.00** | 13.0 | -0.30 | 4,802 | chunirec |
| Glitter-Glitter `[日服]` | MAS | 13.0 | **13.00** | 13.0 | 0.00 | 757 | ChuniSupport |
| それはもうらぶちゅ | MAS | 12.9 | **13.00** | 13.0 | +0.10 | 7,938 | chunirec |
| アウターサイエンス | MAS | 12.8 | **13.00** | 13.0 | +0.20 | 14,357 | chunirec |
| 砂の惑星 feat. HATSUNE MIKU | MAS | 12.8 | **13.00** | 13.0 | +0.20 | 21,148 | CS+chunirec |
| 妖々跋扈　～ Who done it！！！ | EXP | 12.5 | **13.00** | 13.0 | +0.50 | 3,078 | chunirec |
| 蒼穹舞楽 | EXP | 12.5 | **13.00** | 13.0 | +0.50 | 3,432 | chunirec |
| もぺもぺ | EXP | 12.5 | **13.00** | 13.0 | +0.50 | 2,924 | chunirec |
| Rrhar'il | EXP | 12.5 | **13.00** | 13.0 | +0.50 | 2,255 | chunirec |

### Lv.12+ 拟合区（12.50 – 12.99）（共 284 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| 一旦ステイ TONIGHT `[日服]` | MAS | 13.5 | **12.99** | 13.0 | -0.51 | 6,770 | chunirec |
| セハガガガンバッちゃう！！ | MAS | 13.4 | **12.99** | 13.0 | -0.41 | 13,282 | chunirec |
| 高気圧ねこロック | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 12,308 | chunirec |
| 超Rock The Party | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 8,229 | chunirec |
| Breaking Dawn (feat. 棗いつき) | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 9,215 | chunirec |
| Devastating Blaster | EXP | 13.0 | **12.99** | 13.0 | -0.01 | 12,054 | chunirec |
| B.B.K.K.B.K.K. | MAS | 12.5 | **12.99** | 13.0 | +0.49 | 22,933 | CS+chunirec |
| 赤壁、大炎上！！ | EXP | 13.1 | **12.98** | 13.0 | -0.12 | 9,041 | chunirec |
| 永遠のメロディ `[日服]` | MAS | 12.8 | **12.98** | 13.0 | +0.18 | 12,809 | chunirec |
| サヴァイバル・キリング・メーカー | MAS | 12.7 | **12.98** | 13.0 | +0.28 | 20,281 | CS+chunirec |
| いろは唄 | MAS | 12.5 | **12.98** | 13.0 | +0.48 | 13,293 | chunirec |
| Paqqin (tpz Despair Remix) | EXP | 12.5 (国12.4) | **12.98** | 13.0 | +0.48 | 4,879 | chunirec |
| 雷切-RAIKIRI- | EXP | 12.5 | **12.98** | 13.0 | +0.48 | 2,071 | chunirec |
| ≠彡"/了→ | EXP | 13.4 | **12.97** | 13.0 | -0.43 | 2,300 | chunirec |
| jaQup | EXP | 13.4 | **12.97** | 13.0 | -0.43 | 1,429 | chunirec |
| パーフェクト生命 | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 19,741 | CS+chunirec |
| 2DVenture | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 19,954 | CS+chunirec |
| 全力ハッピーライフ | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 12,643 | chunirec |
| 絶対敵対メチャキライヤー | MAS | 13.0 | **12.97** | 13.0 | -0.03 | 8,967 | chunirec |
| Necromantic `[日服]` | MAS | 13.0 | **12.97** | 13.0 | -0.03 | 6,280 | chunirec |
| Knight Rider | EXP | 12.8 | **12.97** | 13.0 | +0.17 | 5,359 | chunirec |
| Gate of Fate | EXP | 12.6 | **12.97** | 13.0 | +0.37 | 11,466 | chunirec |
| ネトゲ廃人シュプレヒコール | MAS | 12.5 | **12.97** | 13.0 | +0.47 | 15,426 | chunirec |
| ウミユリ海底譚 | MAS | 12.5 | **12.97** | 13.0 | +0.47 | 23,893 | CS+chunirec |
| アルストロメリア | MAS | 12.5 | **12.97** | 13.0 | +0.47 | 14,253 | chunirec |
| 盟月 | EXP | 12.5 | **12.97** | 13.0 | +0.47 | 4,418 | chunirec |
| うい麦畑でつかまえて | MAS | 13.5 (国13.7) | **12.96** | 13.0 | -0.54 | 8,615 | chunirec |
| Beenden `[日服]` | EXP | 13.5 | **12.96** | 13.0 | -0.54 | 690 | chunirec |
| 白ゆき | MAS | 13.3 | **12.96** | 13.0 | -0.34 | 12,058 | chunirec |
| Alice's Suitcase | MAS | 13.3 | **12.96** | 13.0 | -0.34 | 13,340 | chunirec |
| Absolunote | MAS | 13.0 | **12.96** | 13.0 | -0.04 | 11,885 | chunirec |
| 初音ミクの激唱 | EXP | 13.0 | **12.96** | 13.0 | -0.04 | 21,631 | CS+chunirec |
| ふたりのスタートボタン `[日服]` | MAS | 13.0 | **12.96** | 13.0 | -0.04 | 1,863 | ChuniSupport |
| イカサマライフゲイム | MAS | 12.5 | **12.96** | 13.0 | +0.46 | 19,605 | CS+chunirec |
| 凛として咲く花の如く | MAS | 12.5 | **12.96** | 13.0 | +0.46 | 16,213 | chunirec |
| 哀しみ集め | MAS | 12.5 | **12.96** | 13.0 | +0.46 | 14,613 | chunirec |
| Doppelganger | EXP | 12.5 | **12.96** | 13.0 | +0.46 | 10,802 | chunirec |
| Invitation `[日服]` | ULT | 13.5 | **12.95** | 13.0 | -0.55 | 4,587 | chunirec |
| ケ・セラ・セラ奇想曲 | MAS | 13.3 | **12.95** | 13.0 | -0.35 | 10,947 | chunirec |
| It's a pit world | MAS | 13.2 | **12.95** | 13.0 | -0.25 | 5,991 | chunirec |
| 無敵We are one!! | MAS | 12.5 | **12.95** | 12.9 | +0.45 | 14,937 | chunirec |
| ドキドキDREAM!!! | MAS | 12.5 | **12.95** | 13.0 | +0.45 | 14,310 | chunirec |
| 愛き夜道 feat. ランコ、雨天決行 | MAS | 12.5 | **12.95** | 13.0 | +0.45 | 14,035 | chunirec |
| おいでよ！ 高須らいむランド | MAS | 12.5 | **12.95** | 13.0 | +0.45 | 11,782 | chunirec |
| Stardust:RAY | EXP | 13.5 | **12.94** | 12.9 | -0.56 | 10,525 | chunirec |
| Qliphothgear | EXP | 13.4 | **12.94** | 12.9 | -0.46 | 7,966 | CS+chunirec |
| セカイ | MAS | 12.9 | **12.94** | 12.9 | +0.04 | 13,518 | chunirec |
| Hello! My World!! `[日服]` | EXP | 12.9 | **12.94** | 12.9 | +0.04 | 554 | ChuniSupport |
| キュアリアス光吉古牌　－祭－ | MAS | 12.8 | **12.94** | 12.9 | +0.14 | 11,275 | chunirec |
| Very! Merry!! Session!!! | MAS | 12.7 | **12.94** | 12.9 | +0.24 | 12,016 | chunirec |
| 悪戯 | MAS | 12.5 | **12.94** | 12.9 | +0.44 | 14,419 | chunirec |
| Palette | MAS | 12.5 | **12.94** | 12.9 | +0.44 | 11,819 | chunirec |
| エンジェデビ | MAS | 12.5 | **12.94** | 12.9 | +0.44 | 13,363 | chunirec |
| luna blu | EXP | 13.3 | **12.93** | 12.9 | -0.37 | 10,781 | chunirec |
| Shout Our Evidence! | MAS | 13.2 | **12.93** | 12.9 | -0.27 | 12,203 | chunirec |
| 宛城、炎上！！ | EXP | 12.6 | **12.93** | 12.9 | +0.33 | 13,799 | chunirec |
| 呪歌-JyuKa- | MAS | 12.5 | **12.93** | 12.9 | +0.43 | 11,471 | chunirec |
| わたしはオッセルヴァトリーチェ！ | MAS | 13.4 | **12.92** | 12.9 | -0.48 | 8,449 | chunirec |
| Running to the straight ver1.01 | MAS | 13.4 | **12.92** | 12.9 | -0.48 | 4,915 | chunirec |
| M@GICAL☆CURE! LOVE ♥ SHOT! `[日服]` | MAS | 13.4 | **12.92** | 12.9 | -0.48 | 4,494 | chunirec |
| ジョハリ | MAS | 13.1 | **12.92** | 12.9 | -0.18 | 8,871 | chunirec |
| TAIDADA | MAS | 13.1 | **12.92** | 12.9 | -0.18 | 8,336 | chunirec |
| inkar-usi | MAS | 13.0 | **12.92** | 12.9 | -0.08 | 10,879 | chunirec |
| シャオシャオ蘭々♪ `[日服]` | MAS | 13.0 | **12.92** | 12.9 | -0.08 | 3,375 | ChuniSupport |
| Imprinting `[日服]` | EXP | 12.8 | **12.92** | 12.9 | +0.12 | 405 | ChuniSupport |
| 其のエメラルドを見よ | EXP | 12.5 | **12.92** | 12.9 | +0.42 | 1,700 | chunirec |
| Climax | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 19,906 | CS+chunirec |
| Trrricksters!! | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 20,001 | CS+chunirec |
| 残響 | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 10,658 | chunirec |
| Viyella's Tears | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 19,726 | CS+chunirec |
| カラッポ・ノンフィクション | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 9,740 | chunirec |
| 全人類ノ非想天則 | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 7,553 | chunirec |
| New World `[日服]` | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 4,786 | chunirec |
| Session High⤴ | MAS | 13.3 | **12.91** | 12.9 | -0.39 | 15,466 | chunirec |
| レーイレーイ | MAS | 13.3 | **12.91** | 12.9 | -0.39 | 23,879 | CS+chunirec |
| ラビットランド・メッセンジャー | MAS | 13.1 | **12.91** | 12.9 | -0.19 | 6,882 | chunirec |
| 眩耀夜行（104期Ver.） | MAS | 13.0 | **12.91** | 12.9 | -0.09 | 9,282 | chunirec |
| DRE4M1N9 | EXP | 12.5 | **12.91** | 12.9 | +0.41 | 1,486 | chunirec |
| Endless Seeker | MAS | 13.1 | **12.90** | 12.9 | -0.20 | 13,262 | chunirec |
| Bird Sprite | MAS | 13.0 | **12.90** | 12.9 | -0.10 | 12,193 | chunirec |
| Ai Nov | EXP | 12.5 (国12.3) | **12.90** | 12.9 | +0.40 | 9,953 | chunirec |
| 幻想即興曲 | EXP | 12.4 | **12.90** | 12.9 | +0.50 | 2,072 | chunirec |
| 「四季」より「冬」 | EXP | 12.4 | **12.90** | 12.9 | +0.50 | 2,128 | chunirec |
| L'épilogue | MAS | 13.3 | **12.89** | 12.9 | -0.41 | 14,362 | chunirec |
| ラブって♡ジュエリー♪えんじぇる☆ブレイク！！ `[日服]` | MAS | 13.3 | **12.89** | 12.9 | -0.41 | 14,974 | chunirec |
| 海に化ける | MAS | 13.0 | **12.89** | 12.9 | -0.11 | 7,949 | chunirec |
| The Greatest Night | MAS | 13.0 | **12.89** | 12.9 | -0.11 | 6,600 | chunirec |
| Through The Tower | MAS | 12.9 | **12.89** | 12.9 | -0.01 | 10,944 | chunirec |
| ひなたでワチャチャ `[日服]` | MAS | 12.9 | **12.89** | 12.9 | -0.01 | 4,397 | ChuniSupport |
| WWW `[日服]` | MAS | 12.8 | **12.89** | 12.9 | +0.09 | 2,835 | ChuniSupport |
| Wildfire | EXP | 13.3 | **12.88** | 12.9 | -0.42 | 3,316 | chunirec |
| MEGATON BLAST | EXP | 13.2 | **12.88** | 12.9 | -0.32 | 10,433 | chunirec |
| ド屑 | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 9,767 | chunirec |
| ひめごと＊クライシスターズ `[日服]` | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 9,760 | chunirec |
| マトリョシカ | MAS | 12.5 | **12.88** | 12.9 | +0.38 | 21,059 | CS+chunirec |
| Dive a Wave | MAS | 12.9 | **12.87** | 12.9 | -0.03 | 9,816 | chunirec |
| [IMPERIALDISORDER] `[日服]` | EXP | 12.8 | **12.87** | 12.9 | +0.07 | 497 | ChuniSupport |
| 神っぽいな | MAS | 12.5 | **12.87** | 12.9 | +0.37 | 14,387 | chunirec |
| 月に叢雲華に風 | MAS | 12.4 | **12.87** | 12.9 | +0.47 | 21,924 | CS+chunirec |
| ウソラセラ | MAS | 13.2 | **12.86** | 12.9 | -0.34 | 20,732 | CS+chunirec |
| 夕焼けのRed Parade | EXP | 13.1 | **12.86** | 12.9 | -0.24 | 8,037 | chunirec |
| ときめき★メテオストライク `[日服]` | MAS | 12.8 | **12.86** | 12.9 | +0.06 | 2,824 | ChuniSupport |
| 激烈!!!!ファミレスガールは帰しま1000!!!! | EXP | 13.3 | **12.85** | 12.9 | -0.45 | 3,203 | chunirec |
| 待チ人ハ来ズ。 | MAS | 13.2 | **12.85** | 12.8 | -0.35 | 12,675 | chunirec |
| Rightfully `[日服]` | MAS | 13.2 | **12.85** | 12.9 | -0.35 | 12,945 | chunirec |
| Limits | MAS | 13.0 | **12.85** | 12.8 | -0.15 | 9,945 | chunirec |
| いただきバベル (Prod. ケンモチヒデフミ) | MAS | 13.0 | **12.85** | 12.9 | -0.15 | 8,990 | chunirec |
| タイムカプセル | MAS | 12.9 | **12.85** | 12.9 | -0.05 | 12,540 | chunirec |
| パズルリボン | MAS | 12.9 | **12.85** | 12.8 | -0.05 | 9,895 | chunirec |
| 結んで開いて羅刹と骸 | MAS | 12.8 | **12.85** | 12.8 | +0.05 | 13,721 | chunirec |
| ARAIS `[日服]` | EXP | 12.8 | **12.85** | 12.8 | +0.05 | 365 | ChuniSupport |
| 愛♡スクリ～ム！ `[日服]` | MAS | 12.8 | **12.85** | 12.9 | +0.05 | 3,439 | ChuniSupport |
| 星めぐり、果ての君へ。 | MAS | 12.7 | **12.85** | 12.9 | +0.15 | 12,285 | chunirec |
| Counselor | ULT | 13.1 | **12.84** | 12.8 | -0.26 | 7,223 | chunirec |
| プリズム△▽リズム `[日服]` | MAS | 12.8 | **12.84** | 12.8 | +0.04 | 2,449 | ChuniSupport |
| あうんどばいみー | MAS | 12.7 | **12.84** | 12.8 | +0.14 | 13,479 | chunirec |
| 不可解 | MAS | 12.7 | **12.84** | 12.8 | +0.14 | 8,397 | chunirec |
| シル・ヴ・プレジデント | MAS | 12.6 | **12.84** | 12.8 | +0.24 | 15,369 | chunirec |
| ヒストリー×ブレイカー | MAS | 13.0 | **12.83** | 12.8 | -0.17 | 9,245 | chunirec |
| THE BRASS OF GOODSPEED!! | MAS | 12.9 | **12.83** | 12.8 | -0.07 | 11,777 | chunirec |
| Grip & Break down !! | MAS | 12.8 | **12.83** | 12.8 | +0.03 | 15,448 | chunirec |
| On your mark (104期 Ver.) | MAS | 12.8 | **12.83** | 12.8 | +0.03 | 8,874 | chunirec |
| Paradisoda | MAS | 12.7 | **12.83** | 12.8 | +0.13 | 7,872 | chunirec |
| だれかの心臓になれたなら | MAS | 12.6 | **12.83** | 12.8 | +0.23 | 16,282 | chunirec |
| 最終鬼畜妹フランドール・S (Chroma Remix) | EXP | 12.5 | **12.83** | 12.8 | +0.33 | 2,447 | chunirec |
| なんかノイズにきこえる | MAS | 13.3 | **12.82** | 12.8 | -0.48 | 11,219 | chunirec |
| 優勝Princess♡ | MAS | 13.3 | **12.82** | 12.8 | -0.48 | 6,789 | chunirec |
| ジェットブラック `[日服]` | MAS | 13.3 | **12.82** | 12.8 | -0.48 | 5,411 | chunirec |
| クレイジー・ビート | MAS | 12.7 | **12.82** | 12.8 | +0.12 | 11,104 | chunirec |
| リハーサルタイム | MAS | 12.7 | **12.82** | 12.8 | +0.12 | 6,600 | chunirec |
| Crush the Dystopia | EXP | 13.3 | **12.81** | 12.8 | -0.49 | 7,042 | chunirec |
| THE TRiANGLE `[日服]` | EXP | 13.3 | **12.81** | 12.8 | -0.49 | 857 | chunirec |
| 失敗作少女 | MAS | 12.9 | **12.81** | 12.8 | -0.09 | 13,119 | chunirec |
| 放課後革命 `[日服]` | MAS | 12.8 | **12.81** | 12.8 | +0.01 | 12,703 | chunirec |
| もっと！ `[日服]` | MAS | 13.3 | **12.80** | 12.8 | -0.50 | 3,937 | chunirec |
| Get a Life！ | MAS | 12.9 | **12.80** | 12.8 | -0.10 | 9,269 | chunirec |
| ぶれいくるみるくらぶ！ `[日服]` | MAS | 12.8 | **12.80** | 12.8 | 0.00 | 11,885 | chunirec |
| きゅびずむ | MAS | 12.8 | **12.80** | 12.8 | 0.00 | 6,749 | chunirec |
| イロドリミドリ杯花映塚全一決定戦公式テーマソング『ウソテイ』 | MAS | 12.7 | **12.80** | 12.8 | +0.10 | 14,110 | chunirec |
| Dark Diver | MAS | 12.7 | **12.80** | 12.8 | +0.10 | 11,222 | chunirec |
| 進捗どうですか？ | MAS | 12.6 | **12.80** | 12.8 | +0.20 | 15,069 | chunirec |
| SWEET SHAKE!! | MAS | 12.8 | **12.79** | 12.8 | -0.01 | 9,463 | chunirec |
| "STAR"T | MAS | 12.7 | **12.79** | 12.8 | +0.09 | 11,107 | chunirec |
| 空気力学少女と少年の詩 `[日服]` | MAS | 12.7 | **12.79** | 12.8 | +0.09 | 2,286 | ChuniSupport |
| アイジャストロック | MAS | 12.6 | **12.79** | 12.8 | +0.19 | 9,876 | chunirec |
| 魔理沙は大変なものを盗んでいきました | MAS | 12.3 | **12.79** | 12.8 | +0.49 | 20,358 | CS+chunirec |
| M.S.S.Planet | MAS | 12.3 | **12.79** | 12.8 | +0.49 | 16,173 | chunirec |
| MyPaceInvention | MAS | 12.3 (国12.2) | **12.79** | 12.8 | +0.49 | 11,432 | chunirec |
| AttraqtiA | EXP | 13.2 | **12.78** | 12.8 | -0.42 | 11,220 | CS+chunirec |
| Garakuta Doll Play | EXP | 13.0 | **12.78** | 12.8 | -0.22 | 23,169 | CS+chunirec |
| 最っ高のエンタメだ!! | MAS | 13.0 | **12.78** | 12.8 | -0.22 | 9,376 | chunirec |
| Pris-Magic! | MAS | 13.0 | **12.78** | 12.8 | -0.22 | 10,387 | chunirec |
| 終わりなき物語 | MAS | 12.8 | **12.78** | 12.8 | -0.02 | 12,664 | chunirec |
| 最強 the サマータイム!!!!! | MAS | 12.8 | **12.78** | 12.8 | -0.02 | 11,914 | chunirec |
| 恋はりんりん☆あーりんベル | MAS | 12.7 | **12.78** | 12.8 | +0.08 | 11,184 | chunirec |
| 君と、この瞬間 | MAS | 12.6 | **12.78** | 12.8 | +0.18 | 10,799 | chunirec |
| #SUP3RORBITAL | EXP | 12.4 | **12.78** | 12.8 | +0.38 | 2,890 | chunirec |
| Counselor | MAS | 12.3 | **12.78** | 12.8 | +0.48 | 16,279 | chunirec |
| popcorn | MAS | 12.3 | **12.78** | 12.8 | +0.48 | 12,949 | chunirec |
| 少女レイ | MAS | 12.3 | **12.78** | 12.8 | +0.48 | 13,092 | chunirec |
| フォニイ | MAS | 12.8 | **12.77** | 12.8 | -0.03 | 20,924 | CS+chunirec |
| Change Our MIRAI！ | MAS | 12.3 | **12.77** | 12.8 | +0.47 | 16,686 | chunirec |
| あねぺったん | MAS | 12.3 | **12.77** | 12.8 | +0.47 | 14,907 | chunirec |
| 超最終鬼畜妹フランドール・S | EXP | 12.3 | **12.77** | 12.8 | +0.47 | 2,290 | chunirec |
| FLOATED CALM | MAS | 12.8 | **12.76** | 12.8 | -0.04 | 11,203 | chunirec |
| SPICY SWINGY STYLE | MAS | 12.7 | **12.76** | 12.8 | +0.06 | 12,766 | chunirec |
| プライマリー進化論 | MAS | 12.6 | **12.76** | 12.8 | +0.16 | 10,598 | chunirec |
| 夢路拍子 | MAS | 12.4 | **12.76** | 12.8 | +0.36 | 12,725 | chunirec |
| JET | MAS | 12.3 | **12.76** | 12.8 | +0.46 | 13,802 | chunirec |
| Cthugha | EXP | 12.3 | **12.76** | 12.8 | +0.46 | 2,269 | chunirec |
| 革命ダンス | MAS | 13.2 | **12.75** | 12.8 | -0.45 | 7,783 | chunirec |
| 迷える薔薇に終わらぬ夜を | MAS | 12.8 | **12.75** | 12.7 | -0.05 | 11,103 | chunirec |
| elegante | MAS | 12.5 | **12.75** | 12.8 | +0.25 | 15,054 | chunirec |
| Ghost Dance | MAS | 12.5 | **12.75** | 12.8 | +0.25 | 14,908 | chunirec |
| ポジティブ・パレード | MAS | 12.4 | **12.75** | 12.8 | +0.35 | 12,980 | chunirec |
| オン×ステージ！ | MAS | 12.3 | **12.75** | 12.7 | +0.45 | 9,200 | chunirec |
| Adverse Gaff | EXP | 13.2 | **12.74** | 12.7 | -0.46 | 1,910 | chunirec |
| 夜もすがら君想ふ (10th Anniv.) | MAS | 13.1 | **12.74** | 12.7 | -0.36 | 8,624 | chunirec |
| WARNING×WARNING×WARNING | MAS | 12.8 | **12.74** | 12.7 | -0.06 | 15,115 | chunirec |
| liberate | MAS | 13.2 | **12.73** | 12.7 | -0.47 | 10,868 | chunirec |
| RE Aoharu | MAS | 13.2 | **12.73** | 12.7 | -0.47 | 10,018 | chunirec |
| モニタリング `[日服]` | MAS | 13.2 | **12.73** | 12.7 | -0.47 | 7,301 | chunirec |
| After the rain | ULT | 13.2 | **12.72** | 12.7 | -0.48 | 6,211 | chunirec |
| Mami Mami Zone | MAS | 13.2 | **12.72** | 12.7 | -0.48 | 10,342 | chunirec |
| Sage | EXP | 13.2 | **12.72** | 12.7 | -0.48 | 8,734 | chunirec |
| Surprising Thanks!! (Crazy:B ver.) `[日服]` | MAS | 13.2 | **12.72** | 12.7 | -0.48 | 5,436 | chunirec |
| 咲キ誇レ常世ノ華 | MAS | 12.8 | **12.72** | 12.7 | -0.08 | 12,513 | chunirec |
| 並行天涯 | EXP | 12.7 | **12.72** | 12.7 | +0.02 | 1,790 | chunirec |
| 紅華刑 | EXP | 12.5 | **12.72** | 12.7 | +0.22 | 9,079 | chunirec |
| グッバイ宣言 | MAS | 12.3 | **12.72** | 12.7 | +0.42 | 15,630 | chunirec |
| In the Straying Story `[日服]` | EXP | 13.2 | **12.71** | 12.7 | -0.49 | 1,133 | chunirec |
| tHE uNcontRollaBle ciNdeRella `[日服]` | EXP | 13.1 | **12.71** | 12.7 | -0.39 | 1,082 | chunirec |
| 雨とペトラ `[日服]` | MAS | 12.3 | **12.71** | 12.7 | +0.41 | 15,445 | chunirec |
| 7 colors* | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 16,953 | CS+chunirec |
| 特者生存ワンダラダー!! `[日服]` | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 7,560 | chunirec |
| 私の歯医者さん | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 6,770 | chunirec |
| BIRTH `[日服]` | EXP | 13.2 | **12.70** | 12.7 | -0.50 | 641 | chunirec |
| 無敵的ハピネス！(SOS団5人Ver.) `[日服]` | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 4,393 | chunirec |
| パラレルサーチライト | MAS | 13.1 | **12.70** | 12.7 | -0.40 | 7,747 | chunirec |
| What color... | MAS | 12.7 | **12.70** | 12.7 | 0.00 | 10,631 | chunirec |
| 天樂 | MAS | 12.4 | **12.70** | 12.7 | +0.30 | 14,570 | chunirec |
| 白庭 | EXP | 12.2 | **12.70** | 12.7 | +0.50 | 2,035 | chunirec |
| ウニ `[日服]` | MAS | 12.6 | **12.69** | 12.7 | +0.09 | 2,997 | ChuniSupport |
| Yet Another ”drizzly rain” | MAS | 12.2 | **12.69** | 12.7 | +0.49 | 14,779 | chunirec |
| シリョクケンサ | MAS | 12.2 | **12.69** | 12.7 | +0.49 | 14,638 | chunirec |
| このふざけた素晴らしき世界は、僕の為にある | MAS | 12.2 | **12.69** | 12.7 | +0.49 | 13,884 | chunirec |
| つるぺったん | MAS | 12.8 | **12.68** | 12.7 | -0.12 | 14,349 | chunirec |
| 明日の私に幸あれ `[日服]` | MAS | 12.7 | **12.68** | 12.7 | -0.02 | 3,253 | ChuniSupport |
| ねぇ、壊れタ人形ハ何処へ棄テらレるノ？ | EXP | 12.6 | **12.68** | 12.7 | +0.08 | 10,973 | chunirec |
| アイシング・ドリーム `[日服]` | MAS | 12.6 | **12.68** | 12.7 | +0.08 | 2,314 | ChuniSupport |
| ナイト・オブ・ナイツ | MAS | 12.2 | **12.68** | 12.7 | +0.48 | 25,087 | CS+chunirec |
| 夕暮れワンルーム | MAS | 12.2 | **12.68** | 12.7 | +0.48 | 15,261 | chunirec |
| ぎゅむ！ `[日服]` | MAS | 13.1 | **12.67** | 12.7 | -0.43 | 8,335 | chunirec |
| BATTLE NO.1 | EXP | 12.3 | **12.67** | 12.7 | +0.37 | 8,845 | chunirec |
| Alea jacta est! | EXP | 13.0 | **12.66** | 12.7 | -0.34 | 8,570 | chunirec |
| Road without Road | MAS | 12.8 | **12.66** | 12.7 | -0.14 | 11,605 | chunirec |
| スティールユー | MAS | 12.8 | **12.66** | 12.7 | -0.14 | 9,261 | chunirec |
| 巫女みこナース・愛のテーマ | MAS | 12.6 | **12.66** | 12.7 | +0.06 | 14,059 | chunirec |
| ザ・ライブ革命でSHOW！ `[日服]` | MAS | 12.4 | **12.66** | 12.7 | +0.26 | 11,407 | chunirec |
| Bad Apple!! feat.nomico (REDALiCE Remix) | MAS | 12.9 | **12.65** | 12.7 | -0.25 | 12,645 | chunirec |
| 8-EM | EXP | 12.5 (国12.1) | **12.65** | 12.7 | +0.15 | 7,335 | chunirec |
| KNOT（104期Ver.） | MAS | 13.1 | **12.64** | 12.6 | -0.46 | 8,827 | chunirec |
| Reverberate | EXP | 13.0 | **12.64** | 12.6 | -0.36 | 5,484 | chunirec |
| Candyland Symphony | MAS | 12.8 | **12.64** | 12.6 | -0.16 | 11,809 | chunirec |
| 福宿音屋魂音泉 | MAS | 12.8 | **12.64** | 12.6 | -0.16 | 12,743 | chunirec |
| Synthesis. | EXP | 12.3 | **12.64** | 12.6 | +0.34 | 2,228 | chunirec |
| アイロニック | MAS | 13.1 | **12.63** | 12.6 | -0.47 | 11,140 | chunirec |
| モンダイナイトリッパー！ | MAS | 13.1 | **12.63** | 12.6 | -0.47 | 8,620 | chunirec |
| Not On The Sidelines - Street Fighter 6 Main Theme `[日服]` | MAS | 13.1 | **12.63** | 12.6 | -0.47 | 7,110 | chunirec |
| Paranoia | MAS | 12.7 | **12.63** | 12.6 | -0.07 | 16,104 | chunirec |
| Tango Rouge | EXP | 12.2 | **12.63** | 12.6 | +0.43 | 5,949 | chunirec |
| 天国と地獄 -言ノ葉リンネ- | MAS | 12.2 | **12.63** | 12.6 | +0.43 | 12,282 | chunirec |
| まっすぐ→→→ストリーム！ | MAS | 13.1 | **12.62** | 12.6 | -0.48 | 13,694 | chunirec |
| 勇者 | MAS | 13.1 | **12.62** | 12.6 | -0.48 | 13,091 | chunirec |
| しとしとと `[日服]` | EXP | 13.1 | **12.62** | 12.6 | -0.48 | 952 | chunirec |
| ONLY YOUR STARS!（Trickstar Ver.） `[日服]` | MAS | 13.0 | **12.62** | 12.6 | -0.38 | 6,161 | chunirec |
| ハオ | MAS | 12.9 | **12.62** | 12.6 | -0.28 | 7,967 | chunirec |
| Ready Steady | MAS | 13.1 | **12.61** | 12.6 | -0.49 | 16,901 | CS+chunirec |
| 超熊猫的周遊記（ワンダーパンダートラベラー） | EXP | 13.1 | **12.61** | 12.6 | -0.49 | 1,026 | chunirec |
| モ　ミ　ア　ゲ　ヲ　シ　ャ　カ　ア　ゲ　ヲ | MAS | 13.0 | **12.61** | 12.6 | -0.39 | 8,564 | chunirec |
| 昵懇レファレンス | ULT | 13.1 | **12.60** | 12.6 | -0.50 | 7,469 | chunirec |
| Colorful Starting Line `[日服]` | MAS | 13.1 | **12.60** | 12.6 | -0.50 | 4,025 | chunirec |
| ラブリー☆えんじぇる!! | MAS | 12.7 | **12.60** | 12.6 | -0.10 | 12,716 | chunirec |
| MuseDashを作っているPeroPeroGamesさんが倒産しちゃったよ～ | EXP | 12.1 | **12.60** | 12.6 | +0.50 | 1,819 | chunirec |
| Don't Fight The Music | EXP | 12.3 | **12.59** | 12.6 | +0.29 | 16,044 | chunirec |
| 裏表ラバーズ | MAS | 12.1 | **12.59** | 12.6 | +0.49 | 21,210 | CS+chunirec |
| Excalibur ～Revived resolution～ | EXP | 12.8 | **12.58** | 12.6 | -0.22 | 6,659 | chunirec |
| Pastel Sprinkles `[日服]` | EXP | 12.6 | **12.58** | 12.6 | -0.02 | 297 | ChuniSupport |
| Barbed Eye | MAS | 12.1 | **12.58** | 12.6 | +0.48 | 12,452 | chunirec |
| Igallta | EXP | 12.1 | **12.58** | 12.6 | +0.48 | 1,891 | chunirec |
| 反撃! 突撃! Back To Back! | MAS | 13.0 | **12.57** | 12.6 | -0.43 | 7,158 | chunirec |
| A Site De La Rue | EXP | 12.9 | **12.57** | 12.6 | -0.33 | 4,052 | chunirec |
| Akasagarbha -reincarnate- | EXP | 12.9 | **12.57** | 12.6 | -0.33 | 4,953 | chunirec |
| χρόνος | EXP | 12.8 | **12.57** | 12.6 | -0.23 | 1,647 | chunirec |
| DEvourER `[日服]` | EXP | 12.8 | **12.57** | 12.6 | -0.23 | 1,048 | chunirec |
| WE GOTTA SOUL | MAS | 12.5 | **12.57** | 12.6 | +0.07 | 14,109 | chunirec |
| Glory Days `[日服]` | MAS | 12.2 | **12.57** | 12.6 | +0.37 | 11,783 | chunirec |
| Gustav Battle | EXP | 12.6 | **12.56** | 12.6 | -0.04 | 10,679 | chunirec |
| Caliburne ～Story of the Legendary sword～ | EXP | 12.6 | **12.56** | 12.6 | -0.04 | 10,691 | chunirec |
| ハート・ビート | MAS | 12.2 | **12.56** | 12.6 | +0.36 | 14,333 | chunirec |
| Blaster Heaven | MAS | 12.2 | **12.56** | 12.6 | +0.36 | 13,804 | chunirec |
| ロキ | MAS | 12.1 | **12.56** | 12.6 | +0.46 | 22,220 | CS+chunirec |
| colorful | MAS | 13.0 | **12.54** | 12.5 | -0.46 | 12,286 | chunirec |
| 自称、音楽愛好家 | MAS | 13.0 | **12.54** | 12.5 | -0.46 | 6,352 | chunirec |
| VERSE | MAS | 13.0 | **12.54** | 12.5 | -0.46 | 9,198 | chunirec |
| Fracture Ray | EXP | 12.5 | **12.54** | 12.5 | +0.04 | 13,844 | chunirec |
| 物凄い勢いでけーねが物凄いうた | MAS | 12.4 | **12.54** | 12.5 | +0.14 | 15,850 | chunirec |
| みずいろレインドロップ | MAS | 13.0 | **12.53** | 12.5 | -0.47 | 10,711 | chunirec |
| 旅星に渇く | EXP | 12.8 | **12.53** | 12.5 | -0.27 | 1,396 | chunirec |
| Destined Marionette | EXP | 12.5 | **12.53** | 12.5 | +0.03 | 1,293 | chunirec |
| brilliant better | MAS | 12.1 | **12.53** | 12.5 | +0.43 | 13,253 | chunirec |
| Chronomia | EXP | 12.7 | **12.52** | 12.5 | -0.18 | 3,006 | chunirec |
| Amusing Flavor `[日服]` | EXP | 12.5 | **12.52** | 12.5 | +0.02 | 187 | ChuniSupport |
| Zest of Blue | MAS | 12.3 | **12.52** | 12.5 | +0.22 | 13,840 | chunirec |
| Scarlet Lance | EXP | 12.1 | **12.52** | 12.5 | +0.42 | 7,548 | chunirec |
| グラーヴェ | MAS | 12.1 | **12.52** | 12.5 | +0.42 | 13,580 | chunirec |
| シンデレラ | MAS | 12.1 | **12.52** | 12.5 | +0.42 | 11,408 | chunirec |
| SAN値直葬 `[日服]` | EXP | 12.5 | **12.51** | 12.5 | +0.01 | 463 | ChuniSupport |
| 猫祭り | MAS | 12.3 | **12.51** | 12.5 | +0.21 | 22,432 | CS+chunirec |
| Face of Fact | MAS | 12.3 | **12.51** | 12.5 | +0.21 | 12,221 | chunirec |
| No Limit RED Force | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 9,528 | chunirec |
| BOW AND ARROW （アニメ・オープニングver.） `[日服]` | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 7,028 | chunirec |
| はっぴーでいず！ `[日服]` | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 3,992 | chunirec |
| とあちゃんのおもちゃ箱 | EXP | 12.0 | **12.50** | 12.5 | +0.50 | 3,114 | chunirec |

### Lv.12 拟合区（12.00 – 12.49）（共 216 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| 〚盲従〛 ～Fantasia Sonata Flower | EXP | 12.7 | **12.49** | 12.5 | -0.21 | 1,725 | chunirec |
| Contrapasso -inferno- | EXP | 12.5 | **12.49** | 12.5 | -0.01 | 14,062 | chunirec |
| 自分勝手Dazzling `[日服]` | MAS | 12.3 | **12.49** | 12.5 | +0.19 | 16,720 | chunirec |
| Overhea[r]t | EXP | 12.3 | **12.49** | 12.5 | +0.19 | 1,698 | chunirec |
| Dèfandour | EXP | 12.1 | **12.49** | 12.5 | +0.39 | 1,993 | chunirec |
| Unlimited Spark! | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,507 | chunirec |
| After the rain | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 15,115 | chunirec |
| Theme of SeelischTact | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,152 | chunirec |
| 幾四音-Ixion- | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 15,798 | chunirec |
| DETARAME ROCK&ROLL THEORY | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,452 | chunirec |
| RevolutionGame | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,008 | chunirec |
| Sheriruth | EXP | 12.0 | **12.49** | 12.5 | +0.49 | 3,388 | chunirec |
| MAXRAGE | EXP | 12.0 | **12.49** | 12.5 | +0.49 | 1,730 | chunirec |
| HAELEQUIN (Original Remaster) `[日服]` | EXP | 12.9 | **12.47** | 12.5 | -0.43 | 19,614 | CS+chunirec |
| オンソクデイズ!! | EXP | 12.6 | **12.47** | 12.5 | -0.13 | 1,747 | chunirec |
| おねがいダーリン | MAS | 12.1 | **12.47** | 12.5 | +0.37 | 20,152 | CS+chunirec |
| VERTeX | EXP | 12.0 | **12.47** | 12.5 | +0.47 | 8,892 | chunirec |
| 超常マイマイン | MAS | 12.0 | **12.47** | 12.5 | +0.47 | 8,881 | chunirec |
| 過去を喰らう | MAS | 12.9 | **12.46** | 12.5 | -0.44 | 10,399 | chunirec |
| 恋するみたいに☆かませレッドヘルズ | MAS | 12.9 | **12.46** | 12.5 | -0.44 | 8,616 | chunirec |
| リアライズ | MAS | 12.9 | **12.46** | 12.5 | -0.44 | 8,451 | chunirec |
| Black MInD | EXP | 12.6 | **12.46** | 12.5 | -0.14 | 1,612 | chunirec |
| 青春サイダー `[日服]` | MAS | 12.9 | **12.45** | 12.5 | -0.45 | 22,083 | CS+chunirec |
| UTAKATA | MAS | 12.9 | **12.45** | 12.5 | -0.45 | 9,166 | chunirec |
| ルナティックレッドアイズ | MAS | 12.9 | **12.45** | 12.5 | -0.45 | 9,357 | chunirec |
| セカイはまだ始まってすらいない | MAS | 12.2 | **12.45** | 12.5 | +0.25 | 16,180 | chunirec |
| 愛と煩悩と輪廻と常識の極彩世界 `[日服]` | EXP | 12.2 | **12.45** | 12.5 | +0.25 | 611 | chunirec |
| せかいせいふく！ゆりあちゃん！ | EXP | 12.0 | **12.45** | 12.4 | +0.45 | 3,777 | chunirec |
| 単一指向性オーバーブルーム | MAS | 12.9 | **12.44** | 12.4 | -0.46 | 12,305 | chunirec |
| IMPACT | EXP | 12.9 | **12.44** | 12.4 | -0.46 | 11,580 | CS+chunirec |
| We Gonna Party -Feline Groove Mix- | EXP | 12.4 | **12.44** | 12.4 | +0.04 | 4,827 | chunirec |
| 響 | MAS | 12.0 | **12.44** | 12.4 | +0.44 | 12,818 | chunirec |
| Magic | MAS | 12.0 | **12.44** | 12.4 | +0.44 | 15,572 | chunirec |
| OMAKENO Stroke `[日服]` | EXP | 12.3 | **12.43** | 12.4 | +0.13 | 424 | ChuniSupport |
| ワールドイズマイン | MAS | 12.0 | **12.43** | 12.4 | +0.43 | 10,381 | chunirec |
| WE'RE BACK!! | EXP | 12.9 | **12.42** | 12.4 | -0.48 | 3,526 | chunirec |
| deadeye | EXP | 12.8 | **12.42** | 12.4 | -0.38 | 2,836 | chunirec |
| Cult future | EXP | 12.5 | **12.42** | 12.4 | -0.08 | 2,750 | chunirec |
| キミとのテトテコネクト `[日服]` | MAS | 12.3 | **12.42** | 12.4 | +0.12 | 2,740 | ChuniSupport |
| ブラック★ロックシューター | MAS | 12.0 | **12.42** | 12.4 | +0.42 | 8,745 | chunirec |
| どこにもいかない | MAS | 12.0 | **12.42** | 12.4 | +0.42 | 7,276 | chunirec |
| Ribbon `[日服]` | MAS | 12.3 | **12.41** | 12.4 | +0.11 | 2,453 | ChuniSupport |
| 高音厨音域テスト | MAS | 12.0 | **12.41** | 12.4 | +0.41 | 13,338 | chunirec |
| Moon of Noon | EXP | 12.0 | **12.41** | 12.4 | +0.41 | 1,764 | chunirec |
| ヒバリ | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 11,231 | chunirec |
| よりみちリトルスター `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 8,670 | chunirec |
| はじまりの未来 `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 7,015 | chunirec |
| 渦状銀河のシンフォニエッタ `[日服]` | EXP | 12.9 | **12.40** | 12.4 | -0.50 | 6,081 | chunirec |
| LEMON MELON COOKIE `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 3,624 | chunirec |
| Philosopher | EXP | 12.1 | **12.40** | 12.4 | +0.30 | 7,170 | chunirec |
| Melody！ | MAS | 12.0 | **12.40** | 12.4 | +0.40 | 13,099 | chunirec |
| はちみつアドベンチャー | MAS | 12.8 | **12.39** | 12.4 | -0.41 | 13,447 | chunirec |
| メイドノココロハアヤツリドール `[日服]` | MAS | 12.8 | **12.39** | 12.4 | -0.41 | 4,551 | chunirec |
| Elemental Ethnic | EXP | 12.5 | **12.39** | 12.4 | -0.11 | 4,910 | chunirec |
| SINister Evolution | EXP | 12.3 | **12.39** | 12.4 | +0.09 | 2,361 | chunirec |
| AMAZING MIGHTYYYY!!!! | EXP | 12.1 | **12.39** | 12.4 | +0.29 | 11,896 | chunirec |
| 骸骨楽団とリリア | MAS | 12.8 | **12.38** | 12.4 | -0.42 | 10,868 | chunirec |
| さくらんぼキッス～爆発だも～ん～ `[日服]` | MAS | 12.3 | **12.38** | 12.4 | +0.08 | 2,290 | ChuniSupport |
| Luminous CANDY `[日服]` | EXP | 12.3 | **12.38** | 12.4 | +0.08 | 422 | ChuniSupport |
| Drift `[日服]` | EXP | 12.3 | **12.38** | 12.4 | +0.08 | 289 | ChuniSupport |
| 前前前世 | MAS | 12.0 | **12.38** | 12.4 | +0.38 | 15,166 | chunirec |
| ナンセンス文学 | MAS | 12.0 | **12.38** | 12.4 | +0.38 | 15,605 | chunirec |
| マージナル | MAS | 12.8 | **12.37** | 12.4 | -0.43 | 8,202 | chunirec |
| 孤独毒毒 | MAS | 12.8 | **12.37** | 12.4 | -0.43 | 8,552 | chunirec |
| 天使のクローバー | MAS | 12.8 | **12.37** | 12.4 | -0.43 | 11,402 | chunirec |
| Megameteor | EXP | 12.7 | **12.37** | 12.4 | -0.33 | 6,958 | chunirec |
| Witches night | MAS | 12.0 | **12.37** | 12.4 | +0.37 | 14,535 | chunirec |
| エレクトロサチュレイタ | MAS | 12.0 | **12.37** | 12.4 | +0.37 | 11,708 | chunirec |
| コスモポップファンクラブ | MAS | 12.0 | **12.37** | 12.4 | +0.37 | 16,436 | chunirec |
| Earthquake Super Shock | MAS | 12.8 | **12.36** | 12.4 | -0.44 | 11,072 | chunirec |
| GIGA BLAST | EXP | 12.3 | **12.36** | 12.4 | +0.06 | 1,703 | chunirec |
| L'épisode | EXP | 12.4 | **12.35** | 12.4 | -0.05 | 7,979 | chunirec |
| felys -final remix- | EXP | 12.3 | **12.35** | 12.4 | +0.05 | 5,415 | chunirec |
| Grievous Lady | EXP | 12.4 | **12.33** | 12.3 | -0.07 | 15,610 | chunirec |
| ミラージュ・フレイグランス | EXP | 12.2 | **12.33** | 12.3 | +0.13 | 2,197 | chunirec |
| Get the star for you [DJ Command Remix] | MAS | 12.7 | **12.32** | 12.3 | -0.38 | 10,401 | chunirec |
| Energizing Flame | EXP | 12.6 | **12.32** | 12.3 | -0.28 | 1,159 | chunirec |
| Love's Theme of BADASS ～バッド・アス 愛のテーマ～ | EXP | 12.5 | **12.32** | 12.3 | -0.18 | 1,431 | chunirec |
| Nyan Cat | EXP | 12.3 | **12.32** | 12.3 | +0.02 | 2,328 | chunirec |
| ＧＯ！ＧＯ！ラブリズム♥ ～あーりん書類審査通過記念Ver.～ | MAS | 12.2 | **12.32** | 12.3 | +0.12 | 14,597 | chunirec |
| 星界ちゃんと可不ちゃんのおつかい合騒曲 | EXP | 12.0 | **12.32** | 12.3 | +0.32 | 3,477 | chunirec |
| てらてら | MAS | 12.8 | **12.31** | 12.3 | -0.49 | 10,762 | chunirec |
| Road to Aventura `[日服]` | EXP | 12.8 | **12.31** | 12.3 | -0.49 | 856 | chunirec |
| Blazing:Storm | EXP | 12.7 | **12.31** | 12.3 | -0.39 | 4,144 | chunirec |
| 有頂天ドリーマーズ | MAS | 12.7 | **12.31** | 12.3 | -0.39 | 9,017 | chunirec |
| Stargazing Dreamer | EXP | 12.3 | **12.31** | 12.3 | +0.01 | 1,411 | chunirec |
| All Over Again `[日服]` | EXP | 12.2 | **12.31** | 12.3 | +0.11 | 351 | ChuniSupport |
| 初音ミクの消失 | EXP | 12.0 | **12.31** | 12.3 | +0.31 | 24,545 | CS+chunirec |
| 異世界かるてっと `[日服]` | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 11,466 | chunirec |
| トゥッティ！ | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 6,661 | chunirec |
| 愛包ダンスホール | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 10,628 | chunirec |
| Worlders `[日服]` | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 5,656 | chunirec |
| ダンスロボットダンス | MAS | 12.7 | **12.30** | 12.3 | -0.40 | 23,140 | CS+chunirec |
| 《破滅》 ～ Rhapsody for The End | EXP | 12.7 | **12.30** | 12.3 | -0.40 | 9,709 | chunirec |
| おどロボ | MAS | 12.7 | **12.30** | 12.3 | -0.40 | 9,012 | chunirec |
| 唱 | MAS | 12.7 | **12.30** | 12.3 | -0.40 | 7,940 | chunirec |
| ゆけむり魂温泉 II | MAS | 12.5 | **12.30** | 12.3 | -0.20 | 14,229 | chunirec |
| マチガイサガシ | MAS | 12.7 | **12.29** | 12.3 | -0.41 | 8,636 | chunirec |
| FLUFFY FLASH | EXP | 12.1 | **12.29** | 12.3 | +0.19 | 2,814 | chunirec |
| メイドと血の懐中時計 | MAS | 12.7 | **12.28** | 12.3 | -0.42 | 11,765 | chunirec |
| スターナイトスノウ | MAS | 12.7 | **12.28** | 12.3 | -0.42 | 13,325 | chunirec |
| Love & Justice | EXP | 12.7 | **12.28** | 12.3 | -0.42 | 8,088 | chunirec |
| 涙色メモリア | MAS | 12.6 | **12.28** | 12.3 | -0.32 | 19,842 | CS+chunirec |
| ってゐ！　～えいえんてゐVer～ | MAS | 11.9 | **12.28** | 12.3 | +0.38 | 13,653 | chunirec |
| Fire◎Flower | MAS | 12.7 | **12.27** | 12.3 | -0.43 | 13,910 | chunirec |
| トランスダンスアナーキー | MAS | 12.7 | **12.27** | 12.3 | -0.43 | 14,297 | chunirec |
| ヒュブリスの頂に聳えるのは | EXP | 12.5 | **12.27** | 12.3 | -0.23 | 1,510 | chunirec |
| 願い星 | MAS | 11.9 | **12.27** | 12.3 | +0.37 | 12,786 | chunirec |
| レッツゴー!陰陽師 | MAS | 11.9 | **12.27** | 12.3 | +0.37 | 15,267 | chunirec |
| 人生攻略☆Tips | MAS | 11.9 | **12.27** | 12.3 | +0.37 | 13,887 | chunirec |
| パラサイト | MAS | 12.5 | **12.26** | 12.3 | -0.24 | 10,613 | chunirec |
| ヴァンパイア | MAS | 11.9 | **12.26** | 12.3 | +0.36 | 15,031 | chunirec |
| Glory Steady Go! | MAS | 12.7 | **12.25** | 12.2 | -0.45 | 11,001 | chunirec |
| White Traveling Girl | MAS | 12.1 | **12.25** | 12.2 | +0.15 | 13,053 | chunirec |
| 星屑ユートピア | MAS | 11.9 | **12.25** | 12.3 | +0.35 | 13,554 | chunirec |
| ALL I WANNA DO | MAS | 12.6 | **12.24** | 12.2 | -0.36 | 6,600 | chunirec |
| Campus mode!! | MAS | 12.6 | **12.24** | 12.2 | -0.36 | 11,756 | chunirec |
| 美少女無罪♡パイレーツ `[日服]` | MAS | 12.5 | **12.24** | 12.2 | -0.26 | 8,332 | chunirec |
| Glitch Street `[日服]` | EXP | 12.1 | **12.24** | 12.2 | +0.14 | 500 | ChuniSupport |
| Y.Y.Y.計画!!!! | MAS | 12.6 | **12.23** | 12.2 | -0.37 | 10,007 | chunirec |
| アンビバレンス | MAS | 12.6 | **12.23** | 12.2 | -0.37 | 9,306 | chunirec |
| さんさーら！ | MAS | 12.7 | **12.22** | 12.2 | -0.48 | 11,268 | chunirec |
| アイドル `[日服]` | MAS | 12.7 | **12.22** | 12.2 | -0.48 | 11,899 | chunirec |
| Forever and… | MAS | 12.5 | **12.22** | 12.2 | -0.28 | 8,467 | chunirec |
| Zitronectar `[日服]` | EXP | 12.2 | **12.22** | 12.2 | +0.02 | 98 | ChuniSupport |
| マツケンサンバⅡ | MAS | 12.7 | **12.21** | 12.2 | -0.49 | 9,369 | chunirec |
| イルミネーション | MAS | 12.7 | **12.21** | 12.2 | -0.49 | 6,655 | chunirec |
| Lostwizz | EXP | 12.7 | **12.21** | 12.2 | -0.49 | 1,127 | chunirec |
| 1番輝く星 `[日服]` | MAS | 12.7 | **12.21** | 12.2 | -0.49 | 7,488 | chunirec |
| Ever green Never end | MAS | 12.6 | **12.21** | 12.2 | -0.39 | 12,050 | chunirec |
| 雪男 | EXP | 12.1 | **12.21** | 12.2 | +0.11 | 9,836 | chunirec |
| sweet treasure `[日服]` | MAS | 12.0 | **12.21** | 12.2 | +0.21 | 2,982 | ChuniSupport |
| Blueprint | MAS | 12.7 | **12.20** | 12.2 | -0.50 | 8,696 | chunirec |
| 新世界スターター | MAS | 12.7 | **12.20** | 12.2 | -0.50 | 7,540 | chunirec |
| ハイファイ☆デイズ `[日服]` | MAS | 12.7 | **12.20** | 12.2 | -0.50 | 8,530 | chunirec |
| Jump!! Jump!! Jump!! | MAS | 12.7 | **12.20** | 12.2 | -0.50 | 5,875 | chunirec |
| WAVE | MAS | 12.6 | **12.20** | 12.2 | -0.40 | 12,569 | chunirec |
| REL0VE REL1VE | EXP | 12.5 | **12.20** | 12.2 | -0.30 | 2,278 | chunirec |
| 1000年生きてる | MAS | 12.5 | **12.20** | 12.2 | -0.30 | 10,605 | chunirec |
| Fire Engine73 | EXP | 12.4 | **12.20** | 12.2 | -0.20 | 1,021 | chunirec |
| Big Bang | EXP | 12.0 | **12.20** | 12.2 | +0.20 | 1,336 | chunirec |
| StargazeR | MAS | 12.5 | **12.19** | 12.2 | -0.31 | 11,774 | chunirec |
| JIGOKU STATION CENTRAL GATE | EXP | 12.4 | **12.19** | 12.2 | -0.21 | 5,436 | chunirec |
| Joe Fight | EXP | 12.2 | **12.19** | 12.2 | -0.01 | 1,502 | chunirec |
| Dengeki Tube | EXP | 12.5 | **12.18** | 12.2 | -0.32 | 11,752 | chunirec |
| スン(マイル)フラワー～Sun(Mile)Flower | MAS | 12.5 | **12.18** | 12.2 | -0.32 | 7,597 | chunirec |
| 夏宵スターマイン | MAS | 12.5 | **12.18** | 12.2 | -0.32 | 7,301 | chunirec |
| Invitation | MAS | 11.8 | **12.18** | 12.2 | +0.38 | 18,356 | chunirec |
| ＧＯ！ＧＯ！ラブリズム♥ | MAS | 11.8 | **12.18** | 12.2 | +0.38 | 21,906 | CS+chunirec |
| コトバウタ | MAS | 12.5 | **12.17** | 12.2 | -0.33 | 8,372 | chunirec |
| Knockout Ravebox `[日服]` | EXP | 12.1 | **12.17** | 12.2 | +0.07 | 268 | ChuniSupport |
| 僕の戦争 | MAS | 12.5 | **12.16** | 12.2 | -0.34 | 9,928 | chunirec |
| 光線チューニング | MAS | 12.4 | **12.16** | 12.2 | -0.24 | 22,674 | CS+chunirec |
| ロミオとシンデレラ | MAS | 11.8 | **12.16** | 12.2 | +0.36 | 16,244 | chunirec |
| だから僕は音楽を辞めた | MAS | 11.8 | **12.16** | 12.2 | +0.36 | 13,169 | chunirec |
| I'm so Happy | EXP | 12.5 | **12.15** | 12.2 | -0.35 | 5,103 | chunirec |
| LOVE EAST | MAS | 12.5 | **12.14** | 12.1 | -0.36 | 12,187 | chunirec |
| 悪魔の踊り方 | MAS | 12.6 | **12.13** | 12.1 | -0.47 | 8,916 | chunirec |
| 怪獣 `[日服]` | MAS | 12.6 | **12.13** | 12.1 | -0.47 | 6,170 | chunirec |
| 乙女解剖 | MAS | 11.8 | **12.13** | 12.1 | +0.33 | 14,470 | chunirec |
| XL TECHNO | EXP | 12.5 | **12.12** | 12.1 | -0.38 | 5,730 | chunirec |
| ハッピーラッキーチャッピー `[日服]` | MAS | 11.9 | **12.12** | 12.1 | +0.22 | 3,078 | ChuniSupport |
| カリスマ煉獄天神 | MAS | 12.6 | **12.11** | 12.1 | -0.49 | 7,932 | chunirec |
| おくすり飲んで寝よう | MAS | 12.6 | **12.11** | 12.1 | -0.49 | 7,738 | chunirec |
| 聖者の息吹 `[日服]` | EXP | 12.6 | **12.11** | 12.1 | -0.49 | 855 | chunirec |
| スーパーヒーロー `[日服]` | MAS | 12.5 | **12.11** | 12.1 | -0.39 | 5,207 | chunirec |
| デビルじゃないもん | MAS | 12.4 | **12.11** | 12.1 | -0.29 | 8,435 | chunirec |
| Therapeutic Hoedown | EXP | 12.3 | **12.11** | 12.1 | -0.19 | 4,002 | chunirec |
| VIIIbit Explorer | EXP | 12.2 | **12.11** | 12.1 | -0.09 | 1,785 | chunirec |
| 壊れた人形のマーチ | MAS | 12.2 | **12.11** | 12.1 | -0.09 | 6,995 | chunirec |
| Alcyone | EXP | 12.0 | **12.11** | 12.1 | +0.11 | 1,114 | chunirec |
| リリーシア | ULT | 12.6 | **12.10** | 12.1 | -0.50 | 8,363 | chunirec |
| Magic Rock'n Roll Maker | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 7,101 | chunirec |
| ALIVE `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 11,064 | chunirec |
| Mutation | EXP | 12.6 | **12.10** | 12.1 | -0.50 | 7,262 | chunirec |
| 迷星叫 | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 7,664 | chunirec |
| Flower | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 5,336 | chunirec |
| BRAND NEW STARS!! (ALKALOID ver.) `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 5,801 | chunirec |
| Individual on parade! | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 4,218 | chunirec |
| Behavior `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 3,790 | chunirec |
| ドリームケッチャー | MAS | 12.3 | **12.10** | 12.1 | -0.20 | 12,200 | chunirec |
| 管弦楽組曲 第3番 ニ長調「第2曲（G線上のアリア）」BWV.1068-2 | EXP | 12.2 | **12.09** | 12.1 | -0.11 | 7,436 | chunirec |
| 地獄屋八丁荒らし | MAS | 12.3 | **12.08** | 12.1 | -0.22 | 9,778 | chunirec |
| LiftOff | EXP | 12.3 | **12.08** | 12.1 | -0.22 | 1,535 | chunirec |
| sweet little sister | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 15,847 | chunirec |
| Dreaming | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 15,734 | chunirec |
| 幽闇に目醒めしは | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 13,459 | chunirec |
| からくりピエロ | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 15,001 | chunirec |
| 深海少女 | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 15,530 | chunirec |
| エイリアンエイリアン | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 21,282 | CS+chunirec |
| 惑星ループ | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 13,486 | chunirec |
| ちょっとあざとい | MAS | 12.3 | **12.07** | 12.1 | -0.23 | 7,476 | chunirec |
| ストリーミングハート | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 13,979 | chunirec |
| Hand in Hand | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 14,677 | chunirec |
| Just Be Friends | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 15,280 | chunirec |
| 白い雪のプリンセスは | MAS | 12.4 | **12.06** | 12.1 | -0.34 | 15,850 | chunirec |
| ハードコア・シンドローム | EXP | 12.3 | **12.06** | 12.1 | -0.24 | 6,068 | chunirec |
| BLACK ROSE | MAS | 12.3 | **12.06** | 12.1 | -0.24 | 8,904 | chunirec |
| ラグトレイン | MAS | 11.7 | **12.06** | 12.1 | +0.36 | 16,567 | chunirec |
| absolute rightness | EXP | 12.5 | **12.05** | 12.0 | -0.45 | 6,190 | chunirec |
| アヤカシ | MAS | 12.3 | **12.05** | 12.0 | -0.25 | 10,239 | chunirec |
| 帝国少女 | MAS | 12.3 | **12.05** | 12.1 | -0.25 | 11,519 | chunirec |
| 吉原ラメント | MAS | 12.2 | **12.05** | 12.1 | -0.15 | 10,083 | chunirec |
| Everlasting Today | EXP | 12.1 | **12.04** | 12.0 | -0.06 | 7,476 | chunirec |
| 檄！帝国華撃団＜新章＞ | MAS | 11.7 | **12.04** | 12.0 | +0.34 | 11,934 | chunirec |
| Good bye, Merry-Go-Round. | EXP | 12.5 | **12.03** | 12.0 | -0.47 | 10,292 | chunirec |
| 無双の咆哮 Warcry Overload `[日服]` | EXP | 12.3 | **12.02** | 12.0 | -0.28 | 407 | chunirec |
| Black'n White JAMMIN' CATS | MAS | 12.2 | **12.02** | 12.0 | -0.18 | 12,111 | chunirec |
| FEEL the BEATS | MAS | 12.1 | **12.02** | 12.0 | -0.08 | 11,247 | chunirec |
| WakeUP MakeUP FEVER! `[日服]` | MAS | 12.5 | **12.01** | 12.0 | -0.49 | 3,505 | chunirec |
| Wizdomiot | EXP | 12.3 | **12.01** | 12.0 | -0.29 | 5,923 | chunirec |
| 究極焼肉レストラン！お燐の地獄亭！ | MAS | 12.2 | **12.01** | 12.0 | -0.19 | 13,539 | chunirec |
| トリドリ⇒モリモリ! Lovely fruits☆ | MAS | 12.5 | **12.00** | 12.0 | -0.50 | 9,894 | chunirec |
| Presence | MAS | 12.5 | **12.00** | 12.0 | -0.50 | 6,922 | chunirec |
| 鳥の詩 `[日服]` | ULT | 12.2 | **12.00** | 12.0 | -0.20 | 8,883 | chunirec |
| Burn it All | EXP | 12.0 | **12.00** | 12.0 | 0.00 | 2,336 | chunirec |

### Lv.11+ 及以下 MASTER 区（< 12.00）（共 209 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| AVALON | EXP | 12.0 | **11.98** | 12.0 | -0.02 | 5,461 | chunirec |
| 言ノ葉遊戯 | MAS | 11.6 | **11.98** | 12.0 | +0.38 | 13,649 | chunirec |
| すろぉもぉしょん | MAS | 11.6 | **11.98** | 12.0 | +0.38 | 15,215 | chunirec |
| Walzer für das Nichts | EXP | 12.3 | **11.97** | 12.0 | -0.33 | 5,408 | chunirec |
| 有頂天ビバーチェ | MAS | 11.7 | **11.97** | 12.0 | +0.27 | 12,193 | chunirec |
| 恋愛裁判 | MAS | 11.6 | **11.97** | 12.0 | +0.37 | 15,979 | chunirec |
| GEOMETRIC DANCE | EXP | 12.4 | **11.96** | 12.0 | -0.44 | 1,382 | chunirec |
| Pangaea | EXP | 12.0 | **11.96** | 12.0 | -0.04 | 3,052 | chunirec |
| Splash Dance!! | MAS | 12.4 | **11.95** | 12.0 | -0.45 | 10,840 | chunirec |
| Parad'ox | EXP | 12.3 | **11.95** | 12.0 | -0.35 | 4,427 | chunirec |
| 神曲 | MAS | 12.0 | **11.95** | 11.9 | -0.05 | 12,988 | chunirec |
| UNION `[日服]` | MAS | 12.0 | **11.95** | 12.0 | -0.05 | 13,868 | chunirec |
| 咲かせよ 沸かせよ バンバンBURN！ `[日服]` | MAS | 12.4 | **11.94** | 11.9 | -0.46 | 12,826 | chunirec |
| 空間創造理論 | EXP | 12.3 | **11.94** | 11.9 | -0.36 | 2,036 | chunirec |
| Sqlupp | EXP | 12.2 | **11.94** | 11.9 | -0.26 | 6,153 | chunirec |
| 7 days a week | MAS | 11.9 | **11.94** | 11.9 | +0.04 | 11,682 | chunirec |
| ロング・スロー・アライブ | MAS | 11.9 | **11.94** | 11.9 | +0.04 | 13,619 | chunirec |
| The secret garden | MAS | 12.4 | **11.92** | 11.9 | -0.48 | 7,685 | chunirec |
| キャットラビング | MAS | 12.4 | **11.92** | 11.9 | -0.48 | 12,104 | chunirec |
| 朝焼けプラットホーム | MAS | 11.6 | **11.92** | 11.9 | +0.32 | 16,423 | chunirec |
| ハウリング | MAS | 12.4 | **11.91** | 11.9 | -0.49 | 9,152 | chunirec |
| STARRED HEART | MAS | 12.4 | **11.91** | 11.9 | -0.49 | 8,611 | chunirec |
| ハッピータイフーン | MAS | 12.4 | **11.91** | 11.9 | -0.49 | 7,993 | chunirec |
| Shiny Smily Story `[日服]` | MAS | 11.9 | **11.91** | 11.9 | +0.01 | 15,770 | chunirec |
| アマツキツネ | MAS | 11.8 | **11.91** | 11.9 | +0.11 | 12,496 | chunirec |
| レイニーカラー・ウォーターカラー | MAS | 11.8 | **11.91** | 11.9 | +0.11 | 13,131 | chunirec |
| Spring of Dreams | MAS | 12.4 | **11.90** | 11.9 | -0.50 | 12,285 | chunirec |
| Be A Shooter！～NORMAL BIG BONUS～ | MAS | 12.4 | **11.90** | 11.9 | -0.50 | 10,923 | chunirec |
| Let's Starry Party！ | MAS | 12.4 | **11.90** | 11.9 | -0.50 | 6,736 | chunirec |
| 絆はずっとGrowing Up!!! | MAS | 12.4 | **11.90** | 11.9 | -0.50 | 7,750 | chunirec |
| シアワセうさぎ | MAS | 12.4 | **11.90** | 11.9 | -0.50 | 7,067 | chunirec |
| Girl's Party Planet! | MAS | 11.7 | **11.90** | 11.9 | +0.20 | 8,859 | chunirec |
| Tic Tac DREAMIN’ | MAS | 11.8 | **11.89** | 11.9 | +0.09 | 11,706 | chunirec |
| ドラマツルギー | MAS | 12.3 | **11.88** | 11.9 | -0.42 | 15,919 | chunirec |
| Bad Apple!! feat.nomico | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 22,400 | CS+chunirec |
| 昵懇レファレンス | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 14,384 | chunirec |
| ちくわパフェだよ☆CKP | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 14,092 | chunirec |
| Help me, あーりん！ | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 16,645 | chunirec |
| だんだん早くなる | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 16,229 | chunirec |
| 泡沫、哀のまほろば | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 15,048 | chunirec |
| スピカの天秤 | EXP | 12.3 | **11.87** | 11.9 | -0.43 | 9,238 | chunirec |
| Surrogate Life | EXP | 12.3 | **11.87** | 11.9 | -0.43 | 5,632 | chunirec |
| 少女PastQ | MAS | 11.5 | **11.87** | 11.9 | +0.37 | 14,280 | chunirec |
| KING | MAS | 12.3 | **11.86** | 11.9 | -0.44 | 16,723 | chunirec |
| Yorugao | EXP | 12.3 | **11.86** | 11.9 | -0.44 | 1,342 | chunirec |
| 覚醒楽奏メタフィクション | EXP | 12.2 | **11.86** | 11.9 | -0.34 | 3,928 | chunirec |
| CITRUS MONSTER | EXP | 12.2 | **11.86** | 11.9 | -0.34 | 7,804 | chunirec |
| 若い力 -SEGA HARD GIRLS MIX- | MAS | 11.7 | **11.86** | 11.9 | +0.16 | 12,496 | chunirec |
| バレリーコ | MAS | 11.7 | **11.86** | 11.9 | +0.16 | 12,107 | chunirec |
| ハルシナイト | MAS | 11.7 | **11.86** | 11.9 | +0.16 | 12,745 | chunirec |
| 乗り切れ受験ウォーズ | MAS | 11.5 | **11.86** | 11.9 | +0.36 | 13,305 | chunirec |
| 洗脳 | MAS | 11.5 | **11.86** | 11.9 | +0.36 | 13,121 | chunirec |
| 放課後ストライド | MAS | 12.3 | **11.85** | 11.9 | -0.45 | 14,267 | chunirec |
| NewStartでReadyGo! | MAS | 12.0 | **11.85** | 11.9 | -0.15 | 8,625 | chunirec |
| Surveiller et punir | EXP | 12.1 | **11.83** | 11.8 | -0.27 | 7,713 | chunirec |
| エンヴィーベイビー | MAS | 12.2 | **11.82** | 11.8 | -0.38 | 13,096 | chunirec |
| Fire me up | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 11,544 | chunirec |
| Worlds End | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 10,456 | chunirec |
| 御旗のもとに `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 9,811 | chunirec |
| 夜明けのストリング | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 9,009 | chunirec |
| 群青讃歌 | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 13,182 | chunirec |
| だじゃれくりえぃしょん `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 9,588 | chunirec |
| シンデレラディスコ | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 8,080 | chunirec |
| ドーナドーナのうた | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 7,908 | chunirec |
| STORM `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 7,936 | chunirec |
| ReCoda | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 7,496 | chunirec |
| プリズム | MAS | 11.6 | **11.81** | 11.8 | +0.21 | 11,685 | chunirec |
| ミラクルペイント | MAS | 12.3 | **11.80** | 11.8 | -0.50 | 7,643 | chunirec |
| Starlight★Limited `[日服]` | EXP | 12.3 | **11.80** | 11.8 | -0.50 | 479 | chunirec |
| TECHNOPOLIS 2085 | EXP | 12.1 | **11.78** | 11.8 | -0.32 | 6,083 | chunirec |
| こころに響く恋ほたる `[日服]` | MAS | 11.6 | **11.77** | 11.8 | +0.17 | 2,206 | ChuniSupport |
| First Twinkle | MAS | 11.4 | **11.77** | 11.8 | +0.37 | 12,714 | chunirec |
| いーあるふぁんくらぶ | MAS | 11.4 | **11.77** | 11.8 | +0.37 | 16,135 | chunirec |
| ソレイユ `[日服]` | EXP | 12.2 | **11.73** | 11.7 | -0.47 | 501 | chunirec |
| 回転 feat.あやぽんず＊ | MAS | 12.2 | **11.72** | 11.7 | -0.48 | 10,375 | chunirec |
| ハッピーエンドをはじめから | MAS | 12.2 | **11.72** | 11.7 | -0.48 | 10,985 | chunirec |
| Say!ファンファーレ! `[日服]` | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 13,725 | chunirec |
| Transcend Lights | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 10,872 | chunirec |
| ぱくぱく☆がーる | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 7,473 | chunirec |
| やめらんないな! | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 10,405 | chunirec |
| Shine In The Sky☆ `[日服]` | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 9,424 | chunirec |
| タテマエと本心の大乱闘 | MAS | 12.2 | **11.70** | 11.7 | -0.50 | 15,743 | chunirec |
| 三妖精SAY YA!!! | MAS | 12.2 | **11.70** | 11.7 | -0.50 | 8,992 | chunirec |
| Galaxy Blaster | EXP | 12.2 | **11.70** | 11.7 | -0.50 | 796 | chunirec |
| NIGHTWAVE FRAGMENTS | EXP | 12.0 | **11.70** | 11.7 | -0.30 | 1,124 | chunirec |
| 花となれ | MAS | 11.9 | **11.70** | 11.7 | -0.20 | 9,728 | chunirec |
| 炉心融解 | MAS | 11.9 | **11.69** | 11.7 | -0.21 | 15,821 | chunirec |
| ナラク・オン・エア `[日服]` | EXP | 12.0 | **11.67** | 11.7 | -0.33 | 1,127 | chunirec |
| その群青が愛しかったようだった | MAS | 11.7 | **11.67** | 11.7 | -0.03 | 22,095 | CS+chunirec |
| 檄!帝国華撃団 | MAS | 11.3 | **11.67** | 11.7 | +0.37 | 13,826 | chunirec |
| Xevel | EXP | 12.1 | **11.65** | 11.7 | -0.45 | 14,217 | chunirec |
| ふぃーばー | MAS | 11.9 | **11.65** | 11.6 | -0.25 | 10,674 | chunirec |
| リモコン | MAS | 11.8 | **11.64** | 11.6 | -0.16 | 14,325 | chunirec |
| ぽかぽか温泉音頭 | MAS | 12.1 | **11.63** | 11.6 | -0.47 | 6,969 | chunirec |
| Elusive Enforcer | EXP | 12.1 | **11.63** | 11.6 | -0.47 | 1,314 | chunirec |
| flos | MAS | 12.1 | **11.62** | 11.6 | -0.48 | 7,190 | chunirec |
| Yes! Party Time!! `[日服]` | MAS | 11.8 | **11.62** | 11.6 | -0.18 | 13,401 | chunirec |
| Catch the Wave | MAS | 12.1 | **11.61** | 11.6 | -0.49 | 14,374 | chunirec |
| 放課後マーメイド | MAS | 12.1 | **11.61** | 11.6 | -0.49 | 9,358 | chunirec |
| Jakarta PROGRESSION | EXP | 12.1 | **11.61** | 11.6 | -0.49 | 4,811 | chunirec |
| MOMOCO68000 `[日服]` | EXP | 12.1 | **11.60** | 11.6 | -0.50 | 705 | chunirec |
| アカツキアライヴァル | MAS | 11.7 | **11.60** | 11.6 | -0.10 | 11,606 | chunirec |
| 幽霊東京 | MAS | 11.6 | **11.59** | 11.6 | -0.01 | 12,147 | chunirec |
| DAYBREAK FRONTLINE | MAS | 11.5 | **11.59** | 11.6 | +0.09 | 20,836 | CS+chunirec |
| アイデン貞貞メルトダウン `[日服]` | MAS | 11.9 | **11.58** | 11.6 | -0.32 | 10,491 | chunirec |
| 未来イマジネーション！ `[日服]` | MAS | 11.8 | **11.58** | 11.6 | -0.22 | 13,844 | chunirec |
| CYCLES | MAS | 11.8 | **11.58** | 11.6 | -0.22 | 12,681 | chunirec |
| フラジール | MAS | 11.6 | **11.58** | 11.6 | -0.02 | 14,582 | chunirec |
| 野良猫ハート | MAS | 11.7 | **11.57** | 11.6 | -0.13 | 12,967 | chunirec |
| 命ばっかり | MAS | 11.5 | **11.57** | 11.6 | +0.07 | 12,393 | chunirec |
| ネ！コ！ | MAS | 11.9 | **11.56** | 11.6 | -0.34 | 22,021 | CS+chunirec |
| 3倍！Sun Shine！カーニバル！ | MAS | 11.9 | **11.56** | 11.6 | -0.34 | 9,888 | chunirec |
| 39 | MAS | 11.9 | **11.54** | 11.5 | -0.36 | 12,944 | chunirec |
| 晴る | MAS | 11.9 | **11.54** | 11.5 | -0.36 | 9,417 | chunirec |
| 進め！マイウェイ！ | MAS | 12.0 | **11.53** | 11.5 | -0.47 | 7,756 | chunirec |
| サヨナラフリーウェイ | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 11,055 | chunirec |
| Jump for Joy | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 10,392 | chunirec |
| クリーパー | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 12,459 | chunirec |
| とまどい→レシピ | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 8,201 | chunirec |
| Brightness | EXP | 12.0 | **11.52** | 11.5 | -0.48 | 2,260 | chunirec |
| Let you DIVE! | MAS | 12.0 | **11.52** | 11.5 | -0.48 | 10,445 | chunirec |
| サラマンダー | MAS | 12.0 | **11.52** | 11.5 | -0.48 | 11,390 | chunirec |
| ポケットからぬりつぶせ！ | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 8,394 | chunirec |
| 恋ひ恋ふ縁 | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 10,954 | chunirec |
| アマカミサマ `[日服]` | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 10,508 | chunirec |
| ヒトリシズカ(Arranged: Iceon) | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 6,813 | chunirec |
| 彗星ハネムーン | MAS | 11.7 | **11.52** | 11.5 | -0.18 | 12,231 | chunirec |
| みくみくにしてあげる♪【してやんよ】 | MAS | 11.5 | **11.52** | 11.5 | +0.02 | 14,647 | chunirec |
| 華鳥風月 | MAS | 11.5 | **11.52** | 11.5 | +0.02 | 14,369 | chunirec |
| 茉子の日常 | MAS | 12.0 | **11.51** | 11.5 | -0.49 | 8,685 | chunirec |
| バッドトリッパー | MAS | 12.0 | **11.51** | 11.5 | -0.49 | 8,319 | chunirec |
| Choose!!! `[日服]` | MAS | 12.0 | **11.51** | 11.5 | -0.49 | 3,736 | chunirec |
| NAGAREBOSHI☆ROCKET | EXP | 12.0 | **11.50** | 11.5 | -0.50 | 796 | chunirec |
| Paradoxes `[日服]` | MAS | 12.0 | **11.50** | 11.5 | -0.50 | 6,958 | chunirec |
| 7thSense | EXP | 12.0 | **11.50** | 11.5 | -0.50 | 735 | chunirec |
| 心象蜃気楼 | MAS | 11.4 | **11.50** | 11.5 | +0.10 | 14,803 | chunirec |
| #あくあ色ぱれっと `[日服]` | MAS | 11.8 | **11.49** | 11.5 | -0.31 | 10,524 | chunirec |
| Ring | MAS | 11.5 | **11.48** | 11.5 | -0.02 | 14,890 | chunirec |
| 天ノ弱 | MAS | 11.1 | **11.48** | 11.5 | +0.38 | 22,455 | CS+chunirec |
| Anemone | MAS | 11.1 | **11.48** | 11.5 | +0.38 | 15,344 | chunirec |
| ユクエシレズ | MAS | 11.5 | **11.47** | 11.5 | -0.03 | 11,879 | chunirec |
| サヨナラチェーンソー | MAS | 11.8 | **11.45** | 11.4 | -0.35 | 11,499 | chunirec |
| METEOR | MAS | 11.8 | **11.45** | 11.4 | -0.35 | 14,302 | chunirec |
| 夜に駆ける | MAS | 11.8 | **11.45** | 11.5 | -0.35 | 13,793 | chunirec |
| In The Blue Sky '01 | MAS | 11.6 | **11.45** | 11.5 | -0.15 | 10,291 | chunirec |
| Our Fighting | MAS | 11.8 | **11.44** | 11.4 | -0.36 | 11,519 | chunirec |
| Sleep Walking Orchestra | MAS | 11.8 | **11.44** | 11.4 | -0.36 | 6,970 | chunirec |
| Give me Love♡ | MAS | 11.8 | **11.43** | 11.4 | -0.37 | 10,066 | chunirec |
| Snow Colored Score | MAS | 11.8 | **11.43** | 11.4 | -0.37 | 8,442 | chunirec |
| 幻想症候群 | MAS | 11.8 | **11.42** | 11.4 | -0.38 | 8,431 | chunirec |
| 楽園ファンファーレ `[日服]` | MAS | 11.7 | **11.40** | 11.4 | -0.30 | 11,169 | chunirec |
| リリーシア | MAS | 11.0 | **11.38** | 11.4 | +0.38 | 14,362 | chunirec |
| overcome | MAS | 11.0 | **11.38** | 11.4 | +0.38 | 15,644 | chunirec |
| スイートマジック | MAS | 11.7 | **11.36** | 11.4 | -0.34 | 14,071 | chunirec |
| LINK LINK FEVER!!! | MAS | 11.7 | **11.36** | 11.4 | -0.34 | 14,239 | chunirec |
| フリィダム ロリィタ | MAS | 11.7 | **11.35** | 11.3 | -0.35 | 12,083 | chunirec |
| Ladymade Star | MAS | 11.7 | **11.34** | 11.3 | -0.36 | 10,702 | chunirec |
| アフタースクール・エモーション | MAS | 11.7 | **11.33** | 11.3 | -0.37 | 9,879 | chunirec |
| さくゆいたいそう `[日服]` | MAS | 11.7 | **11.33** | 11.3 | -0.37 | 10,474 | chunirec |
| 独りんぼエンヴィー | MAS | 11.4 | **11.33** | 11.3 | -0.07 | 9,772 | chunirec |
| エピクロスの虹はもう見えない | MAS | 11.0 | **11.29** | 11.3 | +0.29 | 20,375 | CS+chunirec |
| フォルテシモBELL | MAS | 11.0 | **11.29** | 11.3 | +0.29 | 13,152 | chunirec |
| true my heart -Lovable mix- | MAS | 11.6 | **11.28** | 11.3 | -0.32 | 13,069 | chunirec |
| 桜ノ雨 | MAS | 11.0 | **11.28** | 11.3 | +0.28 | 14,306 | chunirec |
| オモイヨシノ | MAS | 11.6 | **11.24** | 11.2 | -0.36 | 13,114 | chunirec |
| オーケー？　オーライ！ | MAS | 11.6 | **11.24** | 11.2 | -0.36 | 11,207 | chunirec |
| 太陽系デスコ | MAS | 11.3 | **11.23** | 11.2 | -0.07 | 16,306 | chunirec |
| Starlight Dance Floor | MAS | 11.5 | **11.15** | 11.1 | -0.35 | 13,217 | chunirec |
| Clover Heart's `[日服]` | MAS | 11.5 | **11.15** | 11.1 | -0.35 | 10,973 | chunirec |
| ただ君に晴れ | MAS | 11.5 | **11.15** | 11.1 | -0.35 | 14,616 | chunirec |
| デザイアシューティング | MAS | 11.5 | **11.15** | 11.2 | -0.35 | 8,801 | chunirec |
| magnet | MAS | 11.5 | **11.14** | 11.1 | -0.36 | 12,209 | chunirec |
| Chocolate Happy | MAS | 11.5 | **11.13** | 11.1 | -0.37 | 11,859 | chunirec |
| どうぶつ☆パラダイス | MAS | 11.5 | **11.13** | 11.1 | -0.37 | 9,804 | chunirec |
| 可愛くてごめん `[日服]` | MAS | 11.5 | **11.13** | 11.1 | -0.37 | 9,315 | chunirec |
| メルト | MAS | 11.4 | **11.12** | 11.1 | -0.28 | 16,081 | chunirec |
| Sentimental Snow | MAS | 11.4 | **11.09** | 11.1 | -0.31 | 13,541 | chunirec |
| 色は匂へど散りぬるを | MAS | 11.2 | **11.08** | 11.1 | -0.12 | 20,306 | CS+chunirec |
| みんな Happy!! | MAS | 11.4 | **11.07** | 11.1 | -0.33 | 13,153 | chunirec |
| FRIDAY FRIDAY | MAS | 11.4 | **11.06** | 11.1 | -0.34 | 14,777 | chunirec |
| STRIPES feat. EL.J (2018 reinterpretation) | MAS | 11.4 | **11.06** | 11.1 | -0.34 | 11,695 | chunirec |
| アルカリレットウセイ | MAS | 11.3 | **11.06** | 11.1 | -0.24 | 16,019 | chunirec |
| TOMORROW `[日服]` | MAS | 11.3 | **11.06** | 11.1 | -0.24 | 15,835 | chunirec |
| 恋のチャイム | MAS | 11.3 | **11.06** | 11.1 | -0.24 | 13,404 | chunirec |
| Cry Baby | MAS | 11.4 | **11.05** | 11.1 | -0.35 | 10,199 | chunirec |
| 鳥の詩 `[日服]` | MAS | 11.3 | **11.05** | 11.1 | -0.25 | 15,948 | chunirec |
| ホシトハナ `[日服]` | MAS | 11.4 | **11.03** | 11.0 | -0.37 | 14,146 | chunirec |
| Distance `[日服]` | MAS | 11.4 | **11.03** | 11.0 | -0.37 | 11,914 | chunirec |
| 夢と夢～あの日のメロディ～ | MAS | 11.2 | **11.00** | 11.0 | -0.20 | 12,593 | chunirec |
| Agitation！ | MAS | 11.3 | **10.96** | 11.0 | -0.34 | 11,307 | chunirec |
| Help me, ERINNNNNN!!（Band ver.） | MAS | 10.9 | **10.96** | 11.0 | +0.06 | 20,466 | CS+chunirec |
| ダブルラリアット | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 12,885 | chunirec |
| Virtual to LIVE `[日服]` | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 13,724 | chunirec |
| 夏色花火 | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 7,769 | chunirec |
| むしとりのうた | MAS | 11.0 | **10.92** | 10.9 | -0.08 | 12,817 | chunirec |
| りばーぶ | MAS | 11.2 | **10.90** | 10.9 | -0.30 | 12,627 | chunirec |
| ポルカドット | MAS | 11.2 | **10.88** | 10.9 | -0.32 | 11,329 | chunirec |
| ▲MEW▲△MEW△CAKE | MAS | 11.2 | **10.84** | 10.8 | -0.36 | 13,760 | chunirec |
| Starduster | MAS | 10.8 | **10.81** | 10.8 | +0.01 | 9,546 | chunirec |
| 橙の幻想郷音頭 | MAS | 10.7 | **10.80** | 10.8 | +0.10 | 15,098 | chunirec |
| ODDS&ENDS | MAS | 10.6 | **10.74** | 10.7 | +0.14 | 16,412 | chunirec |
| 帰り道 | MAS | 10.9 | **10.58** | 10.6 | -0.32 | 9,135 | chunirec |
| ぽかぽかの星 | MAS | 10.9 | **10.57** | 10.6 | -0.33 | 12,127 | chunirec |
| こころここから | MAS | 10.3 | **10.46** | 10.5 | +0.16 | 16,290 | chunirec |
| キズナヒトツ | MAS | 10.7 | **10.44** | 10.4 | -0.26 | 9,143 | chunirec |
| 星色夜空 | MAS | 10.5 | **10.44** | 10.4 | -0.06 | 16,758 | chunirec |
| Dreams Dreams:Kids Ver. | MAS | 10.4 | **10.41** | 10.4 | +0.01 | 12,899 | chunirec |
| STARTLINER | MAS | 10.4 | **10.39** | 10.4 | -0.01 | 15,700 | chunirec |
| Grab your sword | MAS | 10.4 | **10.29** | 10.3 | -0.11 | 16,744 | chunirec |

## 三、WORLD'S END 等效拟合定数表（WE 全量，共 79 张）

> 注：WORLD'S END 官方无小数定数，下表将各 WE 谱面在同一多阈值 IRT 达成曲线下反演至常规谱面 `11.0–16.1` 等效难度标尺；无样本极新谱面按星级与原曲 MASTER 定数先验估算。

| 曲名 | WE属性 | 原曲MAS | 等效拟合 | 等效档 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | ---: | :---: |
| FREEDOM DiVE | 狂☆5 | 15.0 | **16.01** | 16.0 | 12,253 | chunirec |
| sølips | 蔵☆5 | 15.3 | **15.94** | 15.9 | 2,142 | chunirec |
| I Wanna `[日服]` | 招☆5 | 15.2 | **15.94** | 15.9 | 2,439 | chunirec |
| ひつぎとふたご | 狂☆5 | 15.1 | **15.89** | 15.9 | 1,695 | chunirec |
| コーチンズカップ・クラシック | ！☆4 | — | **15.84** | 15.8 | 3,816 | chunirec |
| What's up? Pop! | 招☆4 | 15.3 | **15.84** | 15.8 | 5,835 | chunirec |
| Nijirate Fanatics | ？☆3 | 14.4 | **15.79** | 15.8 | 6,434 | chunirec |
| ウソラセラ | 両☆5 | 13.2 | **15.78** | 15.8 | 7,816 | chunirec |
| Oshama Scramble! | 改☆3 | 14.0 | **15.76** | 15.8 | 13,547 | chunirec |
| MEGALOVANIA `[日服]` | 避☆4 | 14.0 | **15.73** | 15.7 | 2,293 | chunirec |
| おくすり飲んで寝よう | 狂☆4 | 12.6 | **15.71** | 15.7 | 4,133 | chunirec |
| 花と、雪と、ドラムンベース。 | 撃☆4 | 14.6 | **15.69** | 15.7 | 1,362 | chunirec |
| Adverse Gaff `[日服]` | 撃☆4 | 14.9 | **15.65** | 15.7 | 965 | chunirec |
| チルノのパーフェクトさんすう教室 | 避☆2 | 12.9 | **15.65** | 15.7 | 12,636 | chunirec |
| Kaleidoscope `[日服]` | 狂☆3 | 15.2 | **15.63** | 15.6 | 1,417 | chunirec |
| Title `[日服]` | 招☆3 | — | **15.61** | 15.6 | 4,807 | chunirec |
| Garakuta Doll Play (sasakure.UK clutter remix) | 改☆4 | 15.6 | **15.60** | 15.6 | 14,309 | chunirec |
| ETERNAL DRAIN | 狂☆3 | 13.5 | **15.57** | 15.6 | 4,037 | chunirec |
| AMAZING MIGHTYYYY!!!! | 戻☆4 | 14.8 | **15.54** | 15.5 | 9,326 | chunirec |
| マツケンサンバⅡ | 狂☆2 | 12.7 | **15.54** | 15.5 | 4,739 | chunirec |
| BRAND NEW STARS!! (ALKALOID ver.) `[日服]` | 招☆5 | 12.6 | **15.52** | 15.5 | 1,010 | chunirec |
| Imperishable Night 2006 (2016 Refine) | 狂☆5 | 14.7 | **15.51** | 15.5 | 322 | chunirec |
| volcanic `[日服]` | 避☆4 | 14.4 | **15.47** | 15.5 | 650 | chunirec |
| 可愛くてごめん `[日服]` | 狂☆3 | 11.5 | **15.45** | 15.4 | 2,891 | chunirec |
| otorii INNOVATED -[i]3- | 狂☆5 | 15.2 | **15.44** | 15.4 | 4,059 | chunirec |
| Oshama Scramble! (Cranky Remix) | ？☆3 | 14.0 | **15.39** | 15.4 | 14,135 | chunirec |
| B.B.K.K.B.K.K. | 戻☆4 | 12.5 | **15.36** | 15.4 | 12,554 | chunirec |
| GIGA BLAST `[日服]` | 蔵☆4 | 15.1 | **15.29** | 15.3 | 1,681 | chunirec |
| ロキ | 割☆2 | 12.1 | **15.26** | 15.3 | 5,706 | chunirec |
| GEMINI -M- | 舞☆4 | — | **15.18** | 15.2 | 7,802 | chunirec |
| J219 `[日服]` | 狂☆1 | 14.5 | **15.17** | 15.2 | 1,341 | chunirec |
| Revived | 狂☆3 | 14.2 | **15.16** | 15.2 | 3,905 | chunirec |
| モア！ジャンプ！モア！ | 跳☆3 | 13.2 | **15.16** | 15.2 | 5,628 | chunirec |
| 巫女みこナース・愛のテーマ | 狂☆2 | 12.6 | **15.16** | 15.2 | 6,971 | chunirec |
| 幾四音-Ixion- | 止☆1 | 12.0 | **15.16** | 15.2 | 5,954 | chunirec |
| ジングルベル | 改☆3 | 14.6 | **15.15** | 15.1 | 2,112 | chunirec |
| ナイト・オブ・ナイツ `[日服]` | 時☆3 | 12.2 | **15.15** | 15.2 | 1,609 | chunirec |
| volcanic | 狂☆4 | 14.4 | **15.11** | 15.1 | 7,530 | chunirec |
| Invitation | 割☆3 | 11.8 | **15.11** | 15.1 | 968 | chunirec |
| folern | 狂☆5 | 14.7 | **15.10** | 15.1 | 9,062 | chunirec |
| M.L.V.G `[日服]` | 跳☆4 | 14.0 | **15.06** | 15.1 | 730 | chunirec |
| Parad'ox | 狂☆5 | 14.7 | **15.05** | 15.0 | 4,516 | chunirec |
| Teriqma `[日服]` | 割☆3 | 13.5 | **15.00** | 15.0 | 1,056 | chunirec |
| ラグトレイン | 両☆2 | 11.7 | **15.00** | 15.0 | 6,043 | chunirec |
| Fighting My Way `[日服]` | 戻☆2 | 13.9 | **14.96** | 15.0 | 1,422 | chunirec |
| Kattobi KEIKYU Rider | 翔☆3 | 14.9 | **14.94** | 14.9 | 1,223 | chunirec |
| Sunlight Starlight | 蔵☆4 | 14.1 | **14.84** | 14.8 | 1,204 | chunirec |
| ガチ恋ラビリンス | 改☆3 | 14.0 | **14.83** | 14.8 | 4,442 | chunirec |
| Starlight Disco | 舞☆3 | — | **14.81** | 14.8 | 4,335 | chunirec |
| サドマミホリック `[日服]` | 両☆5 | 14.2 | **14.79** | 14.8 | 0 | 官方基准(新谱) |
| Trackless wilderness | 狂☆4 | 14.9 | **14.75** | 14.7 | 7,746 | chunirec |
| だんだん早くなる | 時☆1 | 11.5 | **14.71** | 14.7 | 11,506 | chunirec |
| 強風オールバック | 戻☆3 | 12.8 | **14.70** | 14.7 | 2,573 | chunirec |
| Reach For The Stars `[日服]` | 速☆2 | 13.1 | **14.58** | 14.6 | 438 | chunirec |
| Blue Noise | 敷☆2 | 14.5 | **14.53** | 14.5 | 1,390 | chunirec |
| イガク `[日服]` | 光☆2 | 13.9 | **14.49** | 14.5 | 916 | chunirec |
| カオスが極まる | 両☆1 | 13.5 | **14.49** | 14.5 | 1,109 | chunirec |
| Ever green Never end | 翔☆2 | 12.6 | **14.44** | 14.4 | 836 | chunirec |
| Nyan Cat `[日服]` | 歌☆2 | 14.2 | **14.40** | 14.4 | 1,178 | chunirec |
| シル・ヴ・プレジデント | 敷☆1 | 12.6 | **14.38** | 14.4 | 2,869 | chunirec |
| Flap&Clap `[日服]` | 跳☆4 | 14.1 | **14.36** | 14.4 | 0 | 官方基准(新谱) |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ `[仅国服在库]` | 狂☆4 | 14.0 | **14.32** | 14.3 | 0 | 官方基准(新谱) |
| セガサターン起動音[H.][Remix] `[仅国服在库]` | 舞☆4 | 14.0 | **14.32** | 14.3 | 0 | 官方基准(新谱) |
| Reverberate `[仅国服在库]` | 半☆3 | 15.2 | **14.29** | 14.3 | 0 | 官方基准(新谱) |
| 異星にいこうね | 翔☆2 | 13.2 | **14.26** | 14.3 | 1,723 | chunirec |
| まっすぐ→→→ストリーム！ | 狂☆2 | 13.1 | **14.24** | 14.2 | 9,346 | chunirec |
| Aleph-0 `[日服]` | 両☆3 | 14.9 | **14.19** | 14.2 | 0 | 官方基准(新谱) |
| ヤババイナ `[日服]` | 狂☆3 | 14.3 | **13.98** | 14.0 | 0 | 官方基准(新谱) |
| 熱異常 `[日服]` | 敷☆3 | 14.2 | **13.94** | 13.9 | 0 | 官方基准(新谱) |
| 《種子》 ～ Set You Free `[仅国服在库]` | 翔☆3 | 13.8 | **13.80** | 13.8 | 0 | 官方基准(新谱) |
| 黒塗り世界宛て書簡 `[日服]` | 止☆3 | 13.6 | **13.73** | 13.7 | 0 | 官方基准(新谱) |
| 青春サイダー `[日服]` | 布☆3 | 12.9 | **13.51** | 13.5 | 10,726 | chunirec |
| luminoid love PART2 `[日服]` | 弾☆2 | 14.2 | **13.42** | 13.4 | 0 | 官方基准(新谱) |
| アージェントシンメトリー `[日服]` | 両☆2 | 14.2 | **13.42** | 13.4 | 0 | 官方基准(新谱) |
| M.S.S.Planet `[仅国服在库]` | 割☆3 | 12.3 | **13.28** | 13.3 | 0 | 官方基准(新谱) |
| エテルニタス・ルドロジー `[日服]` | 狂☆2 | 13.8 | **13.28** | 13.3 | 0 | 官方基准(新谱) |
| レーイレーイ `[仅国服在库]` | ？☆2 | 13.3 | **13.11** | 13.1 | 0 | 官方基准(新谱) |
| 人生攻略☆Tips `[仅国服在库]` | 割☆1 | 11.9 | **12.09** | 12.1 | 0 | 官方基准(新谱) |
| STARTLINER `[仅国服在库]` | 避☆1 | 10.4 | **11.57** | 11.6 | 0 | 官方基准(新谱) |
