# CHUNITHM 拟合定数表 · 混合统计版

- **生成日期**：2026-12-03 ｜ **基准曲库**：CHUNITHM X-VERSE-X（国服 2027）+ MATE（日服 25000）现行在库谱面
- **收录范围**：共 **2,277** 张谱面 —— `MAS` 全量（1,711）+ `ULT` 全量（114）+ `EXP Lv.12+`（373）+ `WE`（79）
- **数据口径**：国服在库谱面（1,846 张）按有效 Fisher 信息量融合 DeepChuni 站内分层样本与外部公开统计（ChuniSupport 分段 + chunirec）；国服未收录谱面（431 张）按规则仅采用站外统计数据并标注 `[日服]`。
- **统计模型**：Samejima 多阈值等级反应模型（Graded Response IRT，联合 `<SS / SS / SS+ / SSS / SSS+` 有序分布与 `AJ` 精度项）+ 能力前沿窗口加权与历史陈旧成绩去偏 + PAVA 保序同级中位数对齐 + 经验贝叶斯收缩。各定数档中位数严格对齐官方定数标尺，保留真实诈称/逆诈称差距并抑制极端外推失真。

## 一、代表性偏差速览（升格 / 降格 Top 15）

### 1. Lv.15 及以上 · 升格（难点 / 诈称）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Lips XTC -Sorist Remix- `[日服]` | MAS | 15.1 | **15.38** | 15.4 | +0.28 | 6,007 | 站外(CS+chunirec) |
| グラウンドスライダー協奏曲第一番「風唄」 | MAS | 15.6 | **15.85** | 15.9 | +0.25 | 18,566 | 站内+CS+chunirec |
| エンドマークに希望と涙を添えて | MAS | 15.0 | **15.21** | 15.2 | +0.21 | 30,563 | 站内+CS+chunirec |
| Chaotic Ørder | MAS | 15.6 | **15.80** | 15.8 | +0.20 | 16,027 | 站内+CS+chunirec |
| 宛城、炎上！！ | MAS | 15.0 | **15.19** | 15.2 | +0.19 | 25,084 | 站内+CS+chunirec |
| Garakuta Doll Play | MAS | 15.0 | **15.19** | 15.2 | +0.19 | 27,228 | 站内+CS+chunirec |
| Devastating Blaster | MAS | 15.0 | **15.18** | 15.2 | +0.18 | 22,478 | 站内+CS+chunirec |
| 神威 (NAOKI × ZPP MIX) | MAS | 15.0 | **15.18** | 15.2 | +0.18 | 21,672 | 站内+CS+chunirec |
| Verse X `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 10,575 | 站外(CS+chunirec) |
| PANDORA PARADOXXX `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 7,184 | 站外(CS+chunirec) |
| Aleph-0 | ULT | 15.4 | **15.57** | 15.6 | +0.17 | 18,731 | 站内+CS+chunirec |
| 竹 | MAS | 15.0 (国14.9) | **15.17** | 15.2 | +0.17 | 22,664 | 站内+CS+chunirec |
| Aether Crest: Celestial | MAS | 15.6 (国15.5) | **15.77** | 15.8 | +0.17 | 16,151 | 站内+CS+chunirec |
| ジングルベル | ULT | 15.0 | **15.16** | 15.2 | +0.16 | 16,515 | 站内+CS+chunirec |
| The Metaverse -First story of the SeelischTact- | MAS | 15.7 | **15.86** | 15.9 | +0.16 | 22,256 | 站内+CS+chunirec |

### 2. Lv.15 及以上 · 降格（逆诈称 / 吃分向）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| hyperreality `[日服]` | MAS | 15.2 | **14.95** | 15.0 | -0.25 | 12,035 | 站外(CS+chunirec) |
| Aiolos | MAS | 15.0 | **14.76** | 14.8 | -0.24 | 17,004 | 站内+CS+chunirec |
| Tachy∅n `[日服]` | MAS | 15.3 | **15.06** | 15.1 | -0.24 | 4,492 | 站外(ChuniSupport) |
| MARENOL | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 27,470 | 站内+CS+chunirec |
| Marigold `[日服]` | MAS | 15.2 | **14.97** | 15.0 | -0.23 | 7,617 | 站外(CS+chunirec) |
| ALTER EGO `[日服]` | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 8,182 | 站外(CS+chunirec) |
| ホーリーサンバランド | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 20,811 | 站内+CS+chunirec |
| Synthesis. | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 19,112 | 站内+CS+chunirec |
| 最終鬼畜妹フランドール・S (Chroma Remix) | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 17,737 | 站内+CS+chunirec |
| Parousia `[日服]` | ULT | 15.1 | **14.89** | 14.9 | -0.21 | 7,894 | 站外(CS+chunirec) |
| OUTRAGE `[日服]` | MAS | 15.4 | **15.19** | 15.2 | -0.21 | 11,921 | 站外(CS+chunirec) |
| 黎命に殉ず | MAS | 15.1 | **14.90** | 14.9 | -0.20 | 15,557 | 站内+CS+chunirec |
| Deep Blue `[日服]` | MAS | 15.5 | **15.30** | 15.3 | -0.20 | 11,603 | 站外(CS+chunirec) |
| Singularity | MAS | 15.1 | **14.91** | 14.9 | -0.19 | 16,878 | 站内+CS+chunirec |
| チューリングの跡 | MAS | 15.1 | **14.92** | 14.9 | -0.18 | 15,611 | 站内+CS+chunirec |

### 3. Lv.14 / 14+ · 升格（难点 / 诈称）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Alma | MAS | 14.0 | **14.48** | 14.5 | +0.48 | 22,669 | 站内+CS+chunirec |
| Pastel Party | MAS | 14.0 | **14.45** | 14.4 | +0.45 | 16,932 | 站内+chunirec |
| My First Phone | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 26,662 | 站内+CS+chunirec |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 24,953 | 站内+CS+chunirec |
| チルノのパーフェクトさんすう教室　⑨周年バージョン | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 25,147 | 站内+CS+chunirec |
| もぺもぺ | MAS | 14.2 | **14.64** | 14.6 | +0.44 | 14,837 | 站内+chunirec |
| チューリングの跡 | EXP | 14.0 | **14.44** | 14.4 | +0.44 | 8,240 | 站内+chunirec |
| Blue Noise | MAS | 14.5 | **14.89** | 14.9 | +0.39 | 24,494 | 站内+CS+chunirec |
| Mr. Wonderland | MAS | 14.0 | **14.39** | 14.4 | +0.39 | 20,602 | 站内+CS+chunirec |
| Moon of Noon | MAS | 14.4 | **14.79** | 14.8 | +0.39 | 11,847 | 站内+chunirec |
| Spasmodic | MAS | 14.6 | **14.99** | 15.0 | +0.39 | 12,325 | 站内+chunirec |
| 人マニア | MAS | 14.2 | **14.59** | 14.6 | +0.39 | 11,609 | 站内+chunirec |
| ギガンティックO.T.N | MAS | 14.1 | **14.48** | 14.5 | +0.38 | 26,911 | 站内+CS+chunirec |
| 足立オウフwwww | MAS | 14.0 | **14.38** | 14.4 | +0.38 | 21,595 | 站内+CS+chunirec |
| セガサターン起動音[H.][Remix] | MAS | 14.0 | **14.38** | 14.4 | +0.38 | 9,671 | 站内+chunirec |

### 4. Lv.14 / 14+ · 降格（逆诈称 / 吃分向）Top 15

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| HeinousЯeaper | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,517 | 站内+chunirec |
| OUTRAGE `[日服]` | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,319 | 站外(chunirec) |
| Starlight★Limited `[日服]` | MAS | 14.0 | **13.45** | 13.4 | -0.55 | 4,217 | 站外(chunirec) |
| Phantom Crisis `[日服]` | EXP | 14.1 | **13.55** | 13.5 | -0.55 | 3,673 | 站外(chunirec) |
| DESTRUCTION 3,2,1 `[日服]` | EXP | 14.1 | **13.55** | 13.6 | -0.55 | 2,981 | 站外(chunirec) |
| Burn!!! | MAS | 14.0 (国14.1) | **13.46** | 13.5 | -0.54 | 8,845 | 站内+chunirec |
| ☆をつなぐシュトラール `[日服]` | MAS | 14.4 | **13.86** | 13.9 | -0.54 | 8,218 | 站外(chunirec) |
| 月葬 `[日服]` | EXP | 14.3 | **13.77** | 13.8 | -0.53 | 2,012 | 站外(chunirec) |
| All Over Again `[日服]` | MAS | 14.8 | **14.27** | 14.3 | -0.53 | 4,413 | 站外(ChuniSupport) |
| Tuatha Dé Danann | EXP | 14.0 | **13.48** | 13.5 | -0.52 | 12,174 | 站内+CS+chunirec |
| glory MAX -to the MAXimum- `[日服]` | MAS | 14.8 | **14.28** | 14.3 | -0.52 | 7,660 | 站外(CS+chunirec) |
| 晴る | ULT | 14.1 | **13.60** | 13.6 | -0.50 | 13,385 | 站内+chunirec |
| Your Reality (Kenji Mizuno Remix) `[日服]` | MAS | 14.6 | **14.10** | 14.1 | -0.50 | 4,111 | 站外(ChuniSupport) |
| Change Our MIRAI！ `[日服]` | ULT | 14.5 | **14.01** | 14.0 | -0.49 | 5,179 | 站外(chunirec) |
| サドマミホリック | MAS | 14.2 | **13.71** | 13.7 | -0.49 | 31,424 | 站内+CS+chunirec |

## 二、常规谱面全量拟合定数表（MAS / ULT / EXP ≥ 12，共 2,198 张）

### Lv.15+ 拟合区（≥ 15.50）（共 30 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Melodiniq `[日服]` | ULT | 16.0 | **15.92** | 15.9 | -0.08 | 3,470 | 站外(ChuniSupport) |
| YOUNITHM `[日服]` | ULT | 15.8 | **15.88** | 15.9 | +0.08 | 4,633 | 站外(CS+chunirec) |
| The Metaverse -First story of the SeelischTact- | MAS | 15.7 | **15.86** | 15.9 | +0.16 | 22,256 | 站内+CS+chunirec |
| グラウンドスライダー協奏曲第一番「風唄」 | MAS | 15.6 | **15.85** | 15.9 | +0.25 | 18,566 | 站内+CS+chunirec |
| Chaotic Ørder | MAS | 15.6 | **15.80** | 15.8 | +0.20 | 16,027 | 站内+CS+chunirec |
| Verse X `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 10,575 | 站外(CS+chunirec) |
| PANDORA PARADOXXX `[日服]` | MAS | 15.6 | **15.78** | 15.8 | +0.18 | 7,184 | 站外(CS+chunirec) |
| Aether Crest: Celestial | MAS | 15.6 (国15.5) | **15.77** | 15.8 | +0.17 | 16,151 | 站内+CS+chunirec |
| Sweet & Sour `[日服]` | MAS | 15.6 | **15.75** | 15.8 | +0.15 | 7,611 | 站外(CS+chunirec) |
| Forsaken Tale | MAS | 15.7 | **15.70** | 15.7 | 0.00 | 13,804 | 站内+CS+chunirec |
| MALKUTH -The Last Ruler of Terrestrials- | MAS | 15.6 | **15.69** | 15.7 | +0.09 | 16,615 | 站内+CS+chunirec |
| Crossmythos Rhapsodia | MAS | 15.7 | **15.67** | 15.7 | -0.03 | 13,409 | 站内+CS+chunirec |
| 業 -善なる神とこの世の悪について- | MAS | 15.6 | **15.63** | 15.6 | +0.03 | 23,832 | 站内+CS+chunirec |
| Ultimate Force | MAS | 15.6 | **15.62** | 15.6 | +0.02 | 15,693 | 站内+CS+chunirec |
| DA'AT -The First Seeker of Souls- | MAS | 15.6 | **15.60** | 15.6 | 0.00 | 19,603 | 站内+CS+chunirec |
| Daphnis | MAS | 15.6 | **15.59** | 15.6 | -0.01 | 18,237 | 站内+CS+chunirec |
| 混沌を越えし我らが神聖なる調律主を讃えよ | MAS | 15.5 | **15.58** | 15.6 | +0.08 | 25,678 | 站内+CS+chunirec |
| 祈 -我ら神祖と共に歩む者なり- | MAS | 15.7 | **15.57** | 15.6 | -0.13 | 25,611 | 站内+CS+chunirec |
| Aleph-0 | ULT | 15.4 | **15.57** | 15.6 | +0.17 | 18,731 | 站内+CS+chunirec |
| 創 -汝ら新世界へ歩む者なり- `[日服]` | MAS | 15.7 | **15.55** | 15.5 | -0.15 | 10,129 | 站外(CS+chunirec) |
| μ3 `[日服]` | MAS | 15.5 | **15.55** | 15.6 | +0.05 | 7,344 | 站外(CS+chunirec) |
| World Vanquisher | MAS | 15.5 | **15.54** | 15.5 | +0.04 | 26,115 | 站内+CS+chunirec |
| ピアノ協奏曲第１番”蠍火” | MAS | 15.5 | **15.54** | 15.5 | +0.04 | 22,404 | 站内+CS+chunirec |
| Phantom Crisis `[日服]` | MAS | 15.5 | **15.54** | 15.5 | +0.04 | 7,938 | 站外(CS+chunirec) |
| 怒槌 | MAS | 15.4 | **15.54** | 15.5 | +0.14 | 26,988 | 站内+CS+chunirec |
| Acid God | MAS | 15.4 | **15.54** | 15.5 | +0.14 | 14,681 | 站内+CS+chunirec |
| Melodiniq `[日服]` | MAS | 15.6 | **15.53** | 15.5 | -0.07 | 3,415 | 站外(ChuniSupport) |
| ラストピースに祝福と栄光を | MAS | 15.5 | **15.53** | 15.5 | +0.03 | 18,768 | 站内+CS+chunirec |
| Garakuta Doll Play (sasakure.UK clutter remix) `[日服]` | MAS | 15.6 | **15.51** | 15.5 | -0.09 | 3,906 | 站外(ChuniSupport) |
| 星界のプレアデス `[日服]` | ULT | 15.6 | **15.50** | 15.5 | -0.10 | 813 | 站外(ChuniSupport) |

### Lv.15 拟合区（15.00 – 15.49）（共 170 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Makear | MAS | 15.5 | **15.47** | 15.5 | -0.03 | 17,001 | 站内+CS+chunirec |
| 神鳴 | MAS | 15.6 | **15.46** | 15.5 | -0.14 | 10,775 | 站内+CS+chunirec |
| DESTRUCTION 3,2,1 `[日服]` | MAS | 15.4 | **15.46** | 15.5 | +0.06 | 7,233 | 站外(CS+chunirec) |
| 月葬 `[日服]` | MAS | 15.5 | **15.45** | 15.5 | -0.05 | 6,647 | 站外(CS+chunirec) |
| 宿星審判 | MAS | 15.5 | **15.44** | 15.4 | -0.06 | 25,753 | 站内+CS+chunirec |
| Λzure Vixen | MAS | 15.5 | **15.44** | 15.4 | -0.06 | 19,409 | 站内+CS+chunirec |
| macrocosmos | MAS | 15.4 | **15.44** | 15.4 | +0.04 | 23,344 | 站内+CS+chunirec |
| Rebellion | MAS | 15.4 | **15.44** | 15.4 | +0.04 | 23,007 | 站内+CS+chunirec |
| 玩具狂奏曲 -終焉- | MAS | 15.3 | **15.44** | 15.4 | +0.14 | 26,156 | 站内+CS+chunirec |
| MegiddØ | MAS | 15.5 | **15.43** | 15.4 | -0.07 | 13,161 | 站内+CS+chunirec |
| Tru'nembra | MAS | 15.5 (国15.6) | **15.43** | 15.4 | -0.07 | 10,799 | 站内+CS+chunirec |
| X7124 | MAS | 15.3 | **15.41** | 15.4 | +0.11 | 19,499 | 站内+CS+chunirec |
| POTENTIAL | MAS | 15.3 | **15.41** | 15.4 | +0.11 | 22,869 | 站内+CS+chunirec |
| Theatore Creatore | ULT | 15.3 | **15.41** | 15.4 | +0.11 | 15,761 | 站内+CS+chunirec |
| ENDYMION | MAS | 15.4 | **15.40** | 15.4 | 0.00 | 21,944 | 站内+CS+chunirec |
| DOMiNUS_GRAiL `[日服]` | MAS | 15.4 | **15.40** | 15.4 | 0.00 | 10,753 | 站外(CS+chunirec) |
| To：Be Continued | MAS | 15.5 | **15.38** | 15.4 | -0.12 | 21,500 | 站内+CS+chunirec |
| Crush the Dystopia | MAS | 15.4 | **15.38** | 15.4 | -0.02 | 14,708 | 站内+CS+chunirec |
| Lips XTC -Sorist Remix- `[日服]` | MAS | 15.1 | **15.38** | 15.4 | +0.28 | 6,007 | 站外(CS+chunirec) |
| βlαnoir | MAS | 15.4 | **15.37** | 15.4 | -0.03 | 18,106 | 站内+CS+chunirec |
| luna blu `[日服]` | ULT | 15.3 | **15.37** | 15.4 | +0.07 | 9,534 | 站外(CS+chunirec) |
| Trrricksters!! | MAS | 15.3 | **15.37** | 15.4 | +0.07 | 24,478 | 站内+CS+chunirec |
| parvorbital | MAS | 15.3 | **15.37** | 15.4 | +0.07 | 20,121 | 站内+CS+chunirec |
| Tuatha Dé Danann | MAS | 15.5 | **15.36** | 15.4 | -0.14 | 14,896 | 站内+CS+chunirec |
| 轆轤首 `[日服]` | MAS | 15.4 | **15.36** | 15.4 | -0.04 | 8,682 | 站外(CS+chunirec) |
| YOUNITHM `[日服]` | MAS | 15.5 | **15.35** | 15.3 | -0.15 | 6,413 | 站外(CS+chunirec) |
| Stardust:RAY | MAS | 15.3 | **15.35** | 15.4 | +0.05 | 16,630 | 站内+CS+chunirec |
| Killing Rhythm | MAS | 15.3 | **15.32** | 15.3 | +0.02 | 24,899 | 站内+CS+chunirec |
| Reverberate | MAS | 15.2 | **15.32** | 15.3 | +0.12 | 19,997 | 站内+CS+chunirec |
| Everything Will Be One | MAS | 15.4 | **15.31** | 15.3 | -0.09 | 11,461 | 站内+CS+chunirec |
| LibrariA | MAS | 15.3 (国15.2) | **15.31** | 15.3 | +0.01 | 14,034 | 站内+CS+chunirec |
| Invisible Frenzy | MAS | 15.2 | **15.31** | 15.3 | +0.11 | 19,543 | 站内+CS+chunirec |
| Deep Blue `[日服]` | MAS | 15.5 | **15.30** | 15.3 | -0.20 | 11,603 | 站外(CS+chunirec) |
| Strange Love | MAS | 15.3 | **15.30** | 15.3 | 0.00 | 20,374 | 站内+CS+chunirec |
| sølips | MAS | 15.3 | **15.30** | 15.3 | 0.00 | 17,794 | 站内+CS+chunirec |
| EVERYTHING I CAN LAYER `[日服]` | MAS | 15.3 | **15.30** | 15.3 | 0.00 | 1,432 | 站外(ChuniSupport) |
| Dengeki Tube | MAS | 15.2 | **15.29** | 15.3 | +0.09 | 25,871 | 站内+CS+chunirec |
| Vampire | ULT | 15.2 | **15.29** | 15.3 | +0.09 | 13,909 | 站内+CS+chunirec |
| ANU | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 25,184 | 站内+CS+chunirec |
| LAMIA | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 19,989 | 站内+CS+chunirec |
| HeinousЯeaper | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 13,879 | 站内+CS+chunirec |
| PEACE BREAKER `[日服]` | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 2,112 | 站外(ChuniSupport) |
| [IMPERIALDISORDER] `[日服]` | MAS | 15.3 | **15.28** | 15.3 | -0.02 | 3,493 | 站外(ChuniSupport) |
| 《破滅》 ～ Rhapsody for The End | MAS | 15.2 | **15.28** | 15.3 | +0.08 | 23,947 | 站内+CS+chunirec |
| 輪廻玲々 `[日服]` | MAS | 15.4 | **15.27** | 15.3 | -0.13 | 10,049 | 站外(CS+chunirec) |
| HAELEQUIN (Original Remaster) `[日服]` | MAS | 15.2 | **15.27** | 15.3 | +0.07 | 24,602 | 站外(CS+chunirec) |
| 蜘蛛の糸 | MAS | 15.2 | **15.27** | 15.3 | +0.07 | 24,986 | 站内+CS+chunirec |
| TiamaT:F minor | MAS | 15.3 | **15.26** | 15.3 | -0.04 | 26,182 | 站内+CS+chunirec |
| Disruptor Array | MAS | 15.3 | **15.25** | 15.2 | -0.05 | 18,887 | 站内+CS+chunirec |
| The Devil Incarnate | MAS | 15.3 | **15.25** | 15.2 | -0.05 | 15,371 | 站内+CS+chunirec |
| ★LittlE HearTs★ | MAS | 15.2 | **15.25** | 15.2 | +0.05 | 25,373 | 站内+CS+chunirec |
| 神威 | MAS | 15.2 | **15.24** | 15.2 | +0.04 | 27,110 | 站内+CS+chunirec |
| Viyella's Scream | MAS | 15.1 | **15.24** | 15.2 | +0.14 | 21,585 | 站内+CS+chunirec |
| リ・フィクション・O | MAS | 15.3 | **15.23** | 15.2 | -0.07 | 15,586 | 站内+CS+chunirec |
| Armageddon | MAS | 15.1 | **15.23** | 15.2 | +0.13 | 21,060 | 站内+CS+chunirec |
| キミとボクへの葬送歌 | MAS | 15.3 | **15.22** | 15.2 | -0.08 | 17,256 | 站内+CS+chunirec |
| Xevel | MAS | 15.1 | **15.22** | 15.2 | +0.12 | 25,864 | 站内+CS+chunirec |
| Contrapasso -inferno- | MAS | 15.2 | **15.21** | 15.2 | +0.01 | 25,603 | 站内+CS+chunirec |
| Finite | MAS | 15.2 | **15.21** | 15.2 | +0.01 | 24,366 | 站内+CS+chunirec |
| Love & Justice | MAS | 15.2 | **15.21** | 15.2 | +0.01 | 24,817 | 站内+CS+chunirec |
| 脳天直撃 | MAS | 15.1 | **15.21** | 15.2 | +0.11 | 21,733 | 站内+CS+chunirec |
| A Man In The Mirror | MAS | 15.1 | **15.21** | 15.2 | +0.11 | 20,035 | 站内+CS+chunirec |
| エンドマークに希望と涙を添えて | MAS | 15.0 | **15.21** | 15.2 | +0.21 | 30,563 | 站内+CS+chunirec |
| Scythe of Death | MAS | 15.2 | **15.20** | 15.2 | 0.00 | 17,406 | 站内+CS+chunirec |
| Schrecklicher Aufstand | MAS | 15.1 | **15.20** | 15.2 | +0.10 | 23,750 | 站内+CS+chunirec |
| DataErr0r `[日服]` | ULT | 15.1 | **15.20** | 15.2 | +0.10 | 7,454 | 站外(CS+chunirec) |
| SON OF SUN | ULT | 15.1 | **15.20** | 15.2 | +0.10 | 17,502 | 站内+CS+chunirec |
| A c i - L | MAS | 15.1 | **15.20** | 15.2 | +0.10 | 13,739 | 站内+CS+chunirec |
| OUTRAGE `[日服]` | MAS | 15.4 | **15.19** | 15.2 | -0.21 | 11,921 | 站外(CS+chunirec) |
| What's up? Pop! | MAS | 15.3 | **15.19** | 15.2 | -0.11 | 19,064 | 站内+CS+chunirec |
| Air | ULT | 15.2 | **15.19** | 15.2 | -0.01 | 18,329 | 站内+CS+chunirec |
| ZegalltA | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 16,307 | 站内+CS+chunirec |
| MeteorSnow | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 15,738 | 站内+CS+chunirec |
| Galaxy Collapse `[日服]` | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 13,305 | 站外(CS+chunirec) |
| Kaleidoscope `[日服]` | MAS | 15.2 | **15.19** | 15.2 | -0.01 | 12,411 | 站外(CS+chunirec) |
| Gate of Fate | ULT | 15.1 | **15.19** | 15.2 | +0.09 | 16,518 | 站内+CS+chunirec |
| GIGA DRIVE | MAS | 15.1 | **15.19** | 15.2 | +0.09 | 20,842 | 站内+CS+chunirec |
| 宛城、炎上！！ | MAS | 15.0 | **15.19** | 15.2 | +0.19 | 25,084 | 站内+CS+chunirec |
| Garakuta Doll Play | MAS | 15.0 | **15.19** | 15.2 | +0.19 | 27,228 | 站内+CS+chunirec |
| MarbleBlue. | MAS | 15.2 | **15.18** | 15.2 | -0.02 | 20,971 | 站内+CS+chunirec |
| 患部で止まってすぐ溶ける～狂気の優曇華院 | ULT | 15.1 | **15.18** | 15.2 | +0.08 | 17,610 | 站内+CS+chunirec |
| ERIS -Legend of Gaidelia- | ULT | 15.1 | **15.18** | 15.2 | +0.08 | 12,722 | 站内+CS+chunirec |
| End Time | MAS | 15.1 | **15.18** | 15.2 | +0.08 | 26,694 | 站内+CS+chunirec |
| 幻想即興曲 | MAS | 15.1 | **15.18** | 15.2 | +0.08 | 18,096 | 站内+CS+chunirec |
| Devastating Blaster | MAS | 15.0 | **15.18** | 15.2 | +0.18 | 22,478 | 站内+CS+chunirec |
| 神威 (NAOKI × ZPP MIX) | MAS | 15.0 | **15.18** | 15.2 | +0.18 | 21,672 | 站内+CS+chunirec |
| otorii INNOVATED -[i]3- | MAS | 15.2 | **15.17** | 15.2 | -0.03 | 24,219 | 站内+CS+chunirec |
| 竹 | MAS | 15.0 (国14.9) | **15.17** | 15.2 | +0.17 | 22,664 | 站内+CS+chunirec |
| Blur ℃ircuit `[日服]` | MAS | 15.1 | **15.16** | 15.2 | +0.06 | 1,515 | 站外(ChuniSupport) |
| ジングルベル | ULT | 15.0 | **15.16** | 15.2 | +0.16 | 16,515 | 站内+CS+chunirec |
| 雪男 | MAS | 15.2 | **15.15** | 15.2 | -0.05 | 24,579 | 站内+CS+chunirec |
| Halcyon | ULT | 15.1 | **15.15** | 15.1 | +0.05 | 15,211 | 站内+CS+chunirec |
| A Site De La Rue | MAS | 15.1 | **15.15** | 15.2 | +0.05 | 21,486 | 站内+CS+chunirec |
| 魔理沙は大変なものを盗んでいきました | ULT | 15.0 | **15.15** | 15.2 | +0.15 | 17,318 | 站内+CS+chunirec |
| Megameteor | MAS | 15.0 | **15.15** | 15.1 | +0.15 | 22,561 | 站内+CS+chunirec |
| neu | MAS | 15.0 | **15.15** | 15.1 | +0.15 | 16,498 | 站内+CS+chunirec |
| 〚回帰〛 ～Scherzo ~フォルトゥーナの悪戯~ `[日服]` | MAS | 15.2 | **15.14** | 15.1 | -0.06 | 10,902 | 站外(CS+chunirec) |
| Big Bang | MAS | 15.1 | **15.14** | 15.1 | +0.04 | 16,114 | 站内+CS+chunirec |
| Oshama Scramble! | ULT | 15.0 | **15.14** | 15.1 | +0.14 | 16,630 | 站内+CS+chunirec |
| L'épisode | MAS | 14.8 | **15.14** | 15.1 | +0.34 | 23,100 | 站内+CS+chunirec |
| AiAe `[日服]` | MAS | 15.2 | **15.13** | 15.1 | -0.07 | 13,870 | 站外(CS+chunirec) |
| Iudicium | MAS | 15.0 | **15.13** | 15.1 | +0.13 | 23,464 | 站内+CS+chunirec |
| Gustav Battle | ULT | 14.9 | **15.13** | 15.1 | +0.23 | 14,483 | 站内+CS+chunirec |
| ΩΩPARTS | MAS | 15.2 | **15.12** | 15.1 | -0.08 | 17,285 | 站内+CS+chunirec |
| 《創造》 ～ Cries, beyond The End | MAS | 15.1 | **15.12** | 15.1 | +0.02 | 16,758 | 站内+CS+chunirec |
| QZKago Requiem | MAS | 15.0 | **15.12** | 15.1 | +0.12 | 22,317 | 站内+CS+chunirec |
| the EmpErroR | MAS | 14.9 | **15.12** | 15.1 | +0.22 | 25,367 | 站内+CS+chunirec |
| とあちゃんのおもちゃ箱 | MAS | 14.9 | **15.12** | 15.1 | +0.22 | 18,444 | 站内+CS+chunirec |
| Yorugao | MAS | 14.9 | **15.12** | 15.1 | +0.22 | 14,455 | 站内+CS+chunirec |
| I Wanna | MAS | 15.2 | **15.11** | 15.1 | -0.09 | 17,404 | 站内+CS+chunirec |
| 脳漿炸裂ガール | ULT | 15.0 | **15.11** | 15.1 | +0.11 | 15,710 | 站内+CS+chunirec |
| FREEDOM DiVE | MAS | 15.0 | **15.11** | 15.1 | +0.11 | 29,217 | 站内+CS+chunirec |
| Surveiller et punir | MAS | 15.1 | **15.10** | 15.1 | 0.00 | 22,755 | 站内+CS+chunirec |
| 並行天涯 | MAS | 15.1 | **15.10** | 15.1 | 0.00 | 14,822 | 站内+CS+chunirec |
| Glorious Crown (tpz over-Over-OVERCUTE REMIX) | MAS | 15.0 | **15.10** | 15.1 | +0.10 | 27,290 | 站内+CS+chunirec |
| 電光石火 | MAS | 15.0 | **15.10** | 15.1 | +0.10 | 22,430 | 站内+CS+chunirec |
| Southern Cross | MAS | 14.9 | **15.10** | 15.1 | +0.20 | 14,389 | 站内+CS+chunirec |
| BlythE | ULT | 15.1 | **15.09** | 15.1 | -0.01 | 14,340 | 站内+CS+chunirec |
| RE:UNION -Duo Blade Against- `[日服]` | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 4,810 | 站外(ChuniSupport) |
| SAN値直葬 `[日服]` | MAS | 15.1 | **15.09** | 15.1 | -0.01 | 3,987 | 站外(ChuniSupport) |
| PRIVATE SERVICE | ULT | 15.0 (国14.9) | **15.09** | 15.1 | +0.09 | 10,521 | 站内+CS+chunirec |
| eden | MAS | 15.0 | **15.09** | 15.1 | +0.09 | 21,358 | 站内+CS+chunirec |
| Elemental Ethnic | MAS | 14.9 | **15.09** | 15.1 | +0.19 | 20,659 | 站内+CS+chunirec |
| Elemental Creation | ULT | 15.1 | **15.08** | 15.1 | -0.02 | 19,567 | 站内+CS+chunirec |
| 躯樹の墓守 | MAS | 15.1 | **15.08** | 15.1 | -0.02 | 15,231 | 站内+CS+chunirec |
| Doppelganger | MAS | 14.9 | **15.08** | 15.1 | +0.18 | 23,344 | 站内+CS+chunirec |
| Gate of Doom | MAS | 14.9 | **15.08** | 15.1 | +0.18 | 21,232 | 站内+CS+chunirec |
| ねぇ、壊れタ人形ハ何処へ棄テらレるノ？ | MAS | 14.9 | **15.08** | 15.1 | +0.18 | 24,230 | 站内+CS+chunirec |
| 4月1日でございました | MAS | 14.8 | **15.08** | 15.1 | +0.28 | 15,600 | 站内+CS+chunirec |
| 小悪魔の遊園地 | MAS | 15.1 | **15.07** | 15.1 | -0.03 | 22,383 | 站内+CS+chunirec |
| 其のエメラルドを見よ | MAS | 15.1 | **15.07** | 15.1 | -0.03 | 15,893 | 站内+CS+chunirec |
| ひつぎとふたご | MAS | 15.1 | **15.07** | 15.1 | -0.03 | 14,768 | 站内+CS+chunirec |
| Blazing:Storm | MAS | 15.0 | **15.07** | 15.1 | +0.07 | 20,455 | 站内+CS+chunirec |
| Yakumo >>JOINT STRUGGLE (2019 Update) | MAS | 14.9 | **15.07** | 15.1 | +0.17 | 21,953 | 站内+CS+chunirec |
| Tachy∅n `[日服]` | MAS | 15.3 | **15.06** | 15.1 | -0.24 | 4,492 | 站外(ChuniSupport) |
| 狂命 `[日服]` | MAS | 15.2 | **15.06** | 15.1 | -0.14 | 2,284 | 站外(ChuniSupport) |
| YURUSHITE | MAS | 15.1 | **15.06** | 15.1 | -0.04 | 26,829 | 站内+CS+chunirec |
| Re：End of a Dream | MAS | 15.1 | **15.06** | 15.1 | -0.04 | 23,925 | 站内+CS+chunirec |
| Latent Kingdom | MAS | 15.1 | **15.06** | 15.1 | -0.04 | 16,948 | 站内+CS+chunirec |
| ニルヴの心臓 | MAS | 15.0 | **15.06** | 15.1 | +0.06 | 15,984 | 站内+CS+chunirec |
| Aleph-0 | MAS | 14.9 | **15.06** | 15.1 | +0.16 | 22,645 | 站内+CS+chunirec |
| ÅMARA (大未来電脳) | MAS | 14.8 | **15.06** | 15.1 | +0.26 | 18,292 | 站内+CS+chunirec |
| Viyella's Tears | MAS | 15.1 | **15.05** | 15.1 | -0.05 | 26,319 | 站内+CS+chunirec |
| チュウニペンギンのテーマ～左下より愛をこめて～ `[日服]` | MAS | 15.1 | **15.05** | 15.1 | -0.05 | 4,531 | 站外(ChuniSupport) |
| PhenomenoN `[日服]` | MAS | 15.0 | **15.05** | 15.1 | +0.05 | 12,478 | 站外(CS+chunirec) |
| Gate of Fate | MAS | 14.7 | **15.05** | 15.0 | +0.35 | 24,456 | 站内+CS+chunirec |
| GIGA BLAST | MAS | 15.1 | **15.04** | 15.0 | -0.06 | 17,814 | 站内+CS+chunirec |
| Beenden `[日服]` | MAS | 15.1 | **15.04** | 15.0 | -0.06 | 7,808 | 站外(CS+chunirec) |
| 超最終鬼畜妹フランドール・S | MAS | 15.0 | **15.04** | 15.0 | +0.04 | 16,899 | 站内+CS+chunirec |
| Vallista | MAS | 14.8 | **15.04** | 15.0 | +0.24 | 24,973 | 站内+CS+chunirec |
| Philosopher `[日服]` | ULT | 15.1 | **15.03** | 15.0 | -0.07 | 3,502 | 站外(ChuniSupport) |
| Mutation | MAS | 15.1 | **15.03** | 15.0 | -0.07 | 17,467 | 站内+CS+chunirec |
| Rrhar'il | MAS | 15.1 | **15.03** | 15.0 | -0.07 | 18,039 | 站内+CS+chunirec |
| We Gonna Journey | ULT | 14.9 | **15.03** | 15.0 | +0.13 | 17,754 | 站内+CS+chunirec |
| Caliburne ～Story of the Legendary sword～ | MAS | 14.9 | **15.03** | 15.0 | +0.13 | 25,120 | 站内+CS+chunirec |
| Hainuwele | MAS | 14.9 | **15.03** | 15.0 | +0.13 | 23,566 | 站内+CS+chunirec |
| Dreadnought | ULT | 14.8 | **15.03** | 15.0 | +0.23 | 14,911 | 站内+CS+chunirec |
| 零號車輛 `[日服]` | MAS | 15.2 | **15.02** | 15.0 | -0.18 | 4,879 | 站外(ChuniSupport) |
| Odin | MAS | 15.1 | **15.02** | 15.0 | -0.08 | 18,297 | 站内+CS+chunirec |
| マシンガンポエムドール | MAS | 15.1 | **15.02** | 15.0 | -0.08 | 19,417 | 站内+CS+chunirec |
| Surrogate Life | MAS | 14.9 | **15.02** | 15.0 | +0.12 | 20,338 | 站内+CS+chunirec |
| Adverse Gaff | MAS | 14.9 | **15.02** | 15.0 | +0.12 | 14,073 | 站内+CS+chunirec |
| シリウスの輝きのように | ULT | 14.9 | **15.02** | 15.0 | +0.12 | 16,174 | 站内+CS+chunirec |
| 超MANJIラッシュ `[日服]` | MAS | 14.9 | **15.02** | 15.0 | +0.12 | 7,550 | 站外(CS+chunirec) |
| 赤壁、大炎上！！ | MAS | 15.1 | **15.01** | 15.0 | -0.09 | 25,489 | 站内+CS+chunirec |
| Falsum Atlantis. | MAS | 15.0 | **15.01** | 15.0 | +0.01 | 20,508 | 站内+CS+chunirec |
| きゅうくらりん `[日服]` | ULT | 15.0 | **15.01** | 15.0 | +0.01 | 3,769 | 站外(ChuniSupport) |
| 盟月 | MAS | 15.0 (国14.9) | **15.01** | 15.0 | +0.01 | 21,527 | 站内+CS+chunirec |
| 淵底のグレイ・ユークロニア | MAS | 15.0 | **15.01** | 15.0 | +0.01 | 15,091 | 站内+CS+chunirec |
| Unwelcome School | ULT | 15.0 | **15.00** | 15.0 | 0.00 | 16,879 | 站内+CS+chunirec |

### Lv.14+ 拟合区（14.50 – 14.99）（共 240 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| アポカリプスに反逆の焔を焚べろ | MAS | 15.1 | **14.99** | 15.0 | -0.11 | 24,349 | 站内+CS+chunirec |
| Opfer | MAS | 15.0 | **14.99** | 15.0 | -0.01 | 25,840 | 站内+CS+chunirec |
| Exitium | MAS | 14.9 | **14.99** | 15.0 | +0.09 | 21,487 | 站内+CS+chunirec |
| tHE uNcontRollaBle ciNdeRella `[日服]` | MAS | 14.9 | **14.99** | 15.0 | +0.09 | 11,404 | 站外(CS+chunirec) |
| Spasmodic | MAS | 14.6 | **14.99** | 15.0 | +0.39 | 12,325 | 站内+chunirec |
| ARAIS `[日服]` | MAS | 15.1 | **14.98** | 15.0 | -0.12 | 3,102 | 站外(ChuniSupport) |
| ビッグブリッヂの死闘 -シアトリズムFFAC Arrange- from FFV `[日服]` | MAS | 15.0 | **14.98** | 15.0 | -0.02 | 13,775 | 站外(CS+chunirec) |
| 封焔の135秒 | MAS | 15.0 | **14.98** | 15.0 | -0.02 | 24,286 | 站内+CS+chunirec |
| BATTLE NO.1 | MAS | 14.9 | **14.98** | 15.0 | +0.08 | 24,857 | 站内+CS+chunirec |
| Sheriruth | MAS | 14.9 | **14.98** | 15.0 | +0.08 | 20,944 | 站内+CS+chunirec |
| 猛進ソリストライフ！ | ULT | 14.8 | **14.98** | 15.0 | +0.18 | 12,583 | 站内+CS+chunirec |
| Marigold `[日服]` | MAS | 15.2 | **14.97** | 15.0 | -0.23 | 7,617 | 站外(CS+chunirec) |
| Giselle | MAS | 15.1 | **14.97** | 15.0 | -0.13 | 24,143 | 站内+CS+chunirec |
| Burn it All | MAS | 14.8 | **14.97** | 15.0 | +0.17 | 16,055 | 站内+CS+chunirec |
| DEvourER `[日服]` | MAS | 14.8 | **14.97** | 15.0 | +0.17 | 11,903 | 站外(CS+chunirec) |
| Angel dust | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 26,095 | 站内+CS+chunirec |
| あの日、あの部屋で、あったこと | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 14,981 | 站内+CS+chunirec |
| Ré：Ré `[日服]` | MAS | 15.0 | **14.96** | 15.0 | -0.04 | 6,677 | 站外(CS+chunirec) |
| 閃鋼のブリューナク | MAS | 14.6 | **14.96** | 15.0 | +0.36 | 25,931 | 站内+CS+chunirec |
| hyperreality `[日服]` | MAS | 15.2 | **14.95** | 15.0 | -0.25 | 12,035 | 站外(CS+chunirec) |
| ≠彡"/了→ | MAS | 15.0 | **14.95** | 15.0 | -0.05 | 15,726 | 站内+CS+chunirec |
| Black MInD | MAS | 15.0 | **14.95** | 15.0 | -0.05 | 16,748 | 站内+CS+chunirec |
| Calamity Fortune | MAS | 14.8 | **14.95** | 15.0 | +0.15 | 27,509 | 站内+CS+chunirec |
| Sparking Revolver | MAS | 14.7 | **14.95** | 15.0 | +0.25 | 24,080 | 站内+CS+chunirec |
| ウルガレオン | MAS | 14.7 | **14.95** | 15.0 | +0.25 | 11,189 | 站内+chunirec |
| Cult future | MAS | 15.0 | **14.94** | 14.9 | -0.06 | 18,166 | 站内+CS+chunirec |
| Igallta | MAS | 15.0 | **14.94** | 14.9 | -0.06 | 19,456 | 站内+CS+chunirec |
| サドマミホリック | ULT | 14.9 | **14.94** | 14.9 | +0.04 | 16,086 | 站内+CS+chunirec |
| Don't Fight The Music | MAS | 14.9 | **14.94** | 14.9 | +0.04 | 28,002 | 站内+CS+chunirec |
| 化けの花 `[日服]` | ULT | 14.9 | **14.94** | 14.9 | +0.04 | 13,689 | 站外(CS+chunirec) |
| Tuk Tuk Boshi | MAS | 14.8 | **14.94** | 14.9 | +0.14 | 19,105 | 站内+CS+chunirec |
| G e n g a o z o | MAS | 14.7 | **14.94** | 14.9 | +0.24 | 25,140 | 站内+CS+chunirec |
| HERA | MAS | 15.1 (国15.0) | **14.93** | 14.9 | -0.17 | 21,100 | 站内+CS+chunirec |
| タイガーランペイジ | ULT | 15.0 | **14.93** | 14.9 | -0.07 | 11,207 | 站内+CS+chunirec |
| Blackmagik Blazing | MAS | 15.0 | **14.93** | 14.9 | -0.07 | 24,866 | 站内+CS+chunirec |
| 真千年女王 | MAS | 14.9 | **14.93** | 14.9 | +0.03 | 23,958 | 站内+CS+chunirec |
| チューリングの跡 | MAS | 15.1 | **14.92** | 14.9 | -0.18 | 15,611 | 站内+CS+chunirec |
| 宵の平安京 Stargazer | MAS | 15.0 | **14.92** | 14.9 | -0.08 | 13,060 | 站内+CS+chunirec |
| Everlasting Today | MAS | 14.8 | **14.92** | 14.9 | +0.12 | 23,494 | 站内+CS+chunirec |
| Singularity | MAS | 15.1 | **14.91** | 14.9 | -0.19 | 16,878 | 站内+CS+chunirec |
| taboo tears you up | ULT | 15.0 | **14.91** | 14.9 | -0.09 | 13,749 | 站内+CS+chunirec |
| Teriqma `[日服]` | ULT | 14.9 | **14.91** | 14.9 | +0.01 | 9,775 | 站外(CS+chunirec) |
| Cthugha | MAS | 14.8 | **14.91** | 14.9 | +0.11 | 17,496 | 站内+CS+chunirec |
| 花と、雪と、ドラムンベース。 | MAS | 14.6 | **14.91** | 14.9 | +0.31 | 14,121 | 站内+chunirec |
| WE'RE BACK!! | MAS | 14.6 | **14.91** | 14.9 | +0.31 | 14,831 | 站内+chunirec |
| 黎命に殉ず | MAS | 15.1 | **14.90** | 14.9 | -0.20 | 15,557 | 站内+CS+chunirec |
| The Music of Violent Eating `[日服]` | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 11,613 | 站外(CS+chunirec) |
| ウニの歌(Nanoru Naganai Remix) `[日服]` | MAS | 15.0 | **14.90** | 14.9 | -0.10 | 4,719 | 站外(ChuniSupport) |
| Superbia | MAS | 14.9 | **14.90** | 14.9 | 0.00 | 17,725 | 站内+CS+chunirec |
| Longinus | MAS | 14.9 | **14.90** | 14.9 | 0.00 | 19,153 | 站内+CS+chunirec |
| 幻想ロードオブキング | MAS | 14.9 | **14.90** | 14.9 | 0.00 | 15,965 | 站内+CS+chunirec |
| 初音ミクの激唱 | MAS | 14.8 | **14.90** | 14.9 | +0.10 | 29,848 | 站内+CS+chunirec |
| スピカの天秤 | MAS | 14.8 | **14.90** | 14.9 | +0.10 | 26,098 | 站内+CS+chunirec |
| ウニの歌 | MAS | 14.6 | **14.90** | 14.9 | +0.30 | 13,362 | 站内+chunirec |
| Parousia `[日服]` | ULT | 15.1 | **14.89** | 14.9 | -0.21 | 7,894 | 站外(CS+chunirec) |
| L9 | ULT | 15.0 | **14.89** | 14.9 | -0.11 | 17,015 | 站内+CS+chunirec |
| Climax | MAS | 15.0 | **14.89** | 14.9 | -0.11 | 28,495 | 站内+CS+chunirec |
| TEmPTaTiON | MAS | 15.0 | **14.89** | 14.9 | -0.11 | 23,445 | 站内+CS+chunirec |
| 夕焼けのRed Parade | MAS | 14.9 | **14.89** | 14.9 | -0.01 | 23,155 | 站内+CS+chunirec |
| Sound Chimera | MAS | 14.8 | **14.89** | 14.9 | +0.09 | 25,556 | 站内+CS+chunirec |
| GOLDEN RULE | MAS | 14.7 | **14.89** | 14.9 | +0.19 | 20,721 | 站内+CS+chunirec |
| 田中 | MAS | 14.7 | **14.89** | 14.9 | +0.19 | 14,694 | 站内+chunirec |
| Blue Noise | MAS | 14.5 | **14.89** | 14.9 | +0.39 | 24,494 | 站内+CS+chunirec |
| Melodiniq `[日服]` | EXP | 14.9 | **14.88** | 14.9 | -0.02 | 3,734 | 站外(ChuniSupport) |
| 〚空虚〛 ～Pyrophilia | MAS | 14.8 | **14.88** | 14.9 | +0.08 | 14,613 | 站内+CS+chunirec |
| Drift `[日服]` | MAS | 14.8 | **14.88** | 14.9 | +0.08 | 3,975 | 站外(ChuniSupport) |
| Wizdomiot | MAS | 15.0 | **14.87** | 14.9 | -0.13 | 24,612 | 站内+CS+chunirec |
| BLUE ZONE | MAS | 14.7 | **14.87** | 14.9 | +0.17 | 14,724 | 站内+chunirec |
| Dark Falchion `[日服]` | MAS | 15.0 | **14.86** | 14.9 | -0.14 | 2,847 | 站外(ChuniSupport) |
| Lapis | ULT | 14.9 | **14.86** | 14.9 | -0.04 | 10,472 | 站内+CS+chunirec |
| Trackless wilderness | MAS | 14.9 | **14.86** | 14.9 | -0.04 | 23,239 | 站内+CS+chunirec |
| #SUP3RORBITAL | MAS | 14.9 | **14.86** | 14.9 | -0.04 | 19,794 | 站内+CS+chunirec |
| MEGATON BLAST | MAS | 14.8 | **14.86** | 14.9 | +0.06 | 25,300 | 站内+CS+chunirec |
| 水晶世界 ～Fracture～ | MAS | 14.9 | **14.85** | 14.9 | -0.05 | 23,216 | 站内+CS+chunirec |
| 7thSense | MAS | 14.9 | **14.85** | 14.9 | -0.05 | 9,948 | 站内+CS+chunirec |
| Re:Still `[日服]` | MAS | 15.0 | **14.84** | 14.8 | -0.16 | 4,349 | 站外(ChuniSupport) |
| Lemegeton -little key of solomon- | MAS | 14.9 | **14.84** | 14.8 | -0.06 | 21,302 | 站内+CS+chunirec |
| Metaverse Do Be Like This `[日服]` | MAS | 14.9 | **14.84** | 14.8 | -0.06 | 2,723 | 站外(ChuniSupport) |
| 《本能》 ～ ReCoda | MAS | 14.6 | **14.84** | 14.8 | +0.24 | 15,626 | 站内+chunirec |
| 《自戒》 ～ Paganelope | MAS | 14.6 | **14.84** | 14.8 | +0.24 | 16,947 | 站内+chunirec |
| Ascension to Heaven | MAS | 15.0 | **14.83** | 14.8 | -0.17 | 25,219 | 站内+CS+chunirec |
| E.V.E `[日服]` | MAS | 15.0 | **14.83** | 14.8 | -0.17 | 4,752 | 站外(ChuniSupport) |
| FLUFFY FLASH | MAS | 14.7 | **14.83** | 14.8 | +0.13 | 15,660 | 站内+chunirec |
| Desperado Waltz | MAS | 14.6 | **14.83** | 14.8 | +0.23 | 13,902 | 站内+chunirec |
| Tango Rouge | MAS | 14.5 | **14.83** | 14.8 | +0.33 | 22,684 | 站内+CS+chunirec |
| 8-EM | MAS | 14.8 | **14.82** | 14.8 | +0.02 | 24,456 | 站内+CS+chunirec |
| YOUNITHM `[日服]` | EXP | 14.8 | **14.82** | 14.8 | +0.02 | 6,340 | 站外(CS+chunirec) |
| Scarlet Lance | MAS | 14.7 | **14.82** | 14.8 | +0.12 | 23,201 | 站内+CS+chunirec |
| 色彩過剰のダイアリーミュージック | MAS | 14.7 | **14.82** | 14.8 | +0.12 | 14,341 | 站内+chunirec |
| luna blu | MAS | 14.5 | **14.82** | 14.8 | +0.32 | 18,816 | 站内+chunirec |
| Aragami | MAS | 14.6 | **14.81** | 14.8 | +0.21 | 26,368 | 站内+CS+chunirec |
| Elemental Creation | MAS | 14.5 | **14.81** | 14.8 | +0.31 | 25,937 | 站内+CS+chunirec |
| Kattobi KEIKYU Rider | MAS | 14.9 | **14.80** | 14.8 | -0.10 | 27,878 | 站内+CS+chunirec |
| Hyperion `[日服]` | ULT | 14.8 | **14.80** | 14.8 | 0.00 | 7,330 | 站外(CS+chunirec) |
| Excalibur ～Revived resolution～ | MAS | 14.8 | **14.80** | 14.8 | 0.00 | 23,715 | 站内+CS+chunirec |
| AstrøNotes. | MAS | 14.9 | **14.79** | 14.8 | -0.11 | 20,881 | 站内+CS+chunirec |
| 〚献身〛 ～Paradox of Choice | MAS | 14.9 | **14.79** | 14.8 | -0.11 | 15,152 | 站内+CS+chunirec |
| 渦状銀河のシンフォニエッタ `[日服]` | MAS | 14.9 | **14.79** | 14.8 | -0.11 | 12,859 | 站外(CS+chunirec) |
| AMAZING MIGHTYYYY!!!! | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 25,959 | 站内+CS+chunirec |
| Blessed Rain | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 21,739 | 站内+CS+chunirec |
| Hardsync `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 12,218 | 站外(CS+chunirec) |
| Angelic Layer `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 13,761 | 站外(CS+chunirec) |
| 当たり前田の小野美苗 `[日服]` | MAS | 14.8 | **14.79** | 14.8 | -0.01 | 13,357 | 站外(CS+chunirec) |
| 月の光 | MAS | 14.7 | **14.79** | 14.8 | +0.09 | 20,100 | 站内+CS+chunirec |
| CELERITAS | MAS | 14.5 | **14.79** | 14.8 | +0.29 | 13,501 | 站内+chunirec |
| Moon of Noon | MAS | 14.4 | **14.79** | 14.8 | +0.39 | 11,847 | 站内+chunirec |
| ホーリーサンバランド | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 20,811 | 站内+CS+chunirec |
| Synthesis. | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 19,112 | 站内+CS+chunirec |
| 最終鬼畜妹フランドール・S (Chroma Remix) | MAS | 15.0 | **14.78** | 14.8 | -0.22 | 17,737 | 站内+CS+chunirec |
| BUCHiGiRE Berserker | MAS | 14.8 | **14.78** | 14.8 | -0.02 | 22,759 | 站内+CS+chunirec |
| Swift Swing | MAS | 14.8 | **14.78** | 14.8 | -0.02 | 9,422 | 站内+CS+chunirec |
| 空間創造理論 | MAS | 14.6 | **14.78** | 14.8 | +0.18 | 12,056 | 站内+chunirec |
| MARENOL | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 27,470 | 站内+CS+chunirec |
| ALTER EGO `[日服]` | MAS | 15.0 | **14.77** | 14.8 | -0.23 | 8,182 | 站外(CS+chunirec) |
| Imperishable Night 2006 (2016 Refine) | MAS | 14.7 | **14.77** | 14.8 | +0.07 | 25,499 | 站内+CS+chunirec |
| 最終鬼畜妹フランドール・S (原口沙輔は鬼畜なのか？remix) `[日服]` | MAS | 14.7 | **14.77** | 14.8 | +0.07 | 4,809 | 站外(ChuniSupport) |
| Genesis | MAS | 14.5 | **14.77** | 14.8 | +0.27 | 26,154 | 站内+CS+chunirec |
| MuseDashを作っているPeroPeroGamesさんが倒産しちゃったよ～ | MAS | 14.5 | **14.77** | 14.8 | +0.27 | 10,679 | 站内+chunirec |
| Love's Theme of BADASS ～バッド・アス 愛のテーマ～ | MAS | 14.4 | **14.77** | 14.8 | +0.37 | 11,278 | 站内+chunirec |
| Aiolos | MAS | 15.0 | **14.76** | 14.8 | -0.24 | 17,004 | 站内+CS+chunirec |
| 骸骨楽団とリリア | ULT | 14.9 | **14.76** | 14.8 | -0.14 | 9,936 | 站内+CS+chunirec |
| Titania | MAS | 14.9 | **14.76** | 14.8 | -0.14 | 26,616 | 站内+CS+chunirec |
| 雷切-RAIKIRI- | MAS | 14.9 | **14.76** | 14.8 | -0.14 | 17,971 | 站内+CS+chunirec |
| Everlasting Liberty | MAS | 14.7 | **14.76** | 14.8 | +0.06 | 21,508 | 站内+CS+chunirec |
| Halcyon | MAS | 14.6 | **14.76** | 14.8 | +0.16 | 27,758 | 站内+CS+chunirec |
| VALLIS-NERIA | MAS | 14.6 | **14.76** | 14.8 | +0.16 | 11,445 | 站内+chunirec |
| Dreadnought | MAS | 14.5 | **14.76** | 14.8 | +0.26 | 24,820 | 站内+CS+chunirec |
| 愛と煩悩と輪廻と常識の極彩世界 `[日服]` | MAS | 14.9 | **14.75** | 14.8 | -0.15 | 11,345 | 站外(CS+chunirec) |
| 極圏 | MAS | 14.6 | **14.75** | 14.7 | +0.15 | 26,480 | 站内+CS+chunirec |
| Walzer für das Nichts | MAS | 14.6 | **14.74** | 14.7 | +0.14 | 21,690 | 站内+CS+chunirec |
| 幽霊船戦 `[日服]` | MAS | 14.6 | **14.74** | 14.7 | +0.14 | 10,206 | 站外(chunirec) |
| 愛して愛して愛して `[日服]` | MAS | 14.5 | **14.74** | 14.7 | +0.24 | 4,242 | 站外(ChuniSupport) |
| Grievous Lady | MAS | 14.8 | **14.73** | 14.7 | -0.07 | 30,500 | 站内+CS+chunirec |
| Crimson Phoenix | MAS | 14.8 | **14.73** | 14.7 | -0.07 | 19,934 | 站内+CS+chunirec |
| 管弦楽組曲 第3番 ニ長調「第2曲（G線上のアリア）」BWV.1068-2 | MAS | 14.5 | **14.73** | 14.7 | +0.23 | 23,680 | 站内+CS+chunirec |
| 星の器～STAR OF ANDROMEDA | MAS | 14.5 | **14.73** | 14.7 | +0.23 | 23,008 | 站内+CS+chunirec |
| JIGOKU STATION CENTRAL GATE | ULT | 14.9 | **14.72** | 14.7 | -0.18 | 13,797 | 站内+CS+chunirec |
| LiftOff | MAS | 14.7 | **14.72** | 14.7 | +0.02 | 12,149 | 站内+chunirec |
| ハードコア・シンドローム | MAS | 14.6 | **14.72** | 14.7 | +0.12 | 24,020 | 站内+CS+chunirec |
| MUSIC PЯAYER `[日服]` | ULT | 14.8 | **14.70** | 14.7 | -0.10 | 9,292 | 站外(CS+chunirec) |
| †大闘士＝クライン・フォーゲル・シュピール＝えりか† | MAS | 14.6 | **14.70** | 14.7 | +0.10 | 14,054 | 站内+chunirec |
| Therapeutic Hoedown | MAS | 14.4 | **14.70** | 14.7 | +0.30 | 16,268 | 站内+chunirec |
| オンソクデイズ!! | MAS | 14.9 | **14.69** | 14.7 | -0.21 | 18,130 | 站内+CS+chunirec |
| Tempestissimo | MAS | 14.9 | **14.69** | 14.7 | -0.21 | 19,646 | 站内+CS+chunirec |
| Sage | MAS | 14.7 | **14.69** | 14.7 | -0.01 | 20,138 | 站内+CS+chunirec |
| Paqqin (tpz Despair Remix) | MAS | 14.8 | **14.68** | 14.7 | -0.12 | 23,256 | 站内+CS+chunirec |
| エータ・ベータ・イータ | MAS | 14.8 | **14.68** | 14.7 | -0.12 | 21,624 | 站内+CS+chunirec |
| Evans | ULT | 14.7 | **14.68** | 14.7 | -0.02 | 15,341 | 站内+chunirec |
| 旅星に渇く | MAS | 14.9 | **14.67** | 14.7 | -0.23 | 14,926 | 站内+CS+chunirec |
| Nhelv | MAS | 14.7 | **14.67** | 14.7 | -0.03 | 23,386 | 站内+CS+chunirec |
| B100d Hunter | MAS | 14.7 | **14.67** | 14.7 | -0.03 | 20,900 | 站内+CS+chunirec |
| GEOMETRIC DANCE | MAS | 14.7 | **14.67** | 14.7 | -0.03 | 10,495 | 站内+chunirec |
| 創 -汝ら新世界へ歩む者なり- `[日服]` | EXP | 14.7 | **14.67** | 14.7 | -0.03 | 6,478 | 站外(chunirec) |
| PUPA | MAS | 14.6 | **14.67** | 14.7 | +0.07 | 27,519 | 站内+CS+chunirec |
| Imprinting `[日服]` | MAS | 14.4 | **14.67** | 14.7 | +0.27 | 3,660 | 站外(ChuniSupport) |
| 腐れ外道とチョコレゐト | ULT | 14.8 | **14.66** | 14.7 | -0.14 | 21,520 | 站内+CS+chunirec |
| うたかたのせかいで | MAS | 14.8 | **14.66** | 14.7 | -0.14 | 22,138 | 站内+CS+chunirec |
| Crossmythos Rhapsodia | EXP | 14.6 | **14.66** | 14.7 | +0.06 | 11,163 | 站内+chunirec |
| 初音ミクの消失 | MAS | 14.5 | **14.66** | 14.7 | +0.16 | 31,093 | 站内+CS+chunirec |
| The wheel to the right | MAS | 14.4 | **14.66** | 14.7 | +0.26 | 28,217 | 站内+CS+chunirec |
| チョウの標本 | MAS | 14.3 | **14.66** | 14.7 | +0.36 | 23,467 | 站内+CS+chunirec |
| 風仁雷仁 | ULT | 14.9 | **14.65** | 14.6 | -0.25 | 10,174 | 站内+CS+chunirec |
| ミュージック・リボルバー | MAS | 14.6 | **14.65** | 14.7 | +0.05 | 16,769 | 站内+chunirec |
| THE TRiANGLE `[日服]` | MAS | 14.9 | **14.64** | 14.6 | -0.26 | 9,307 | 站外(CS+chunirec) |
| 勦滅 `[日服]` | MAS | 14.9 | **14.64** | 14.6 | -0.26 | 3,528 | 站外(ChuniSupport) |
| Daydreama | MAS | 14.6 | **14.64** | 14.6 | +0.04 | 8,185 | 站内+chunirec |
| もぺもぺ | MAS | 14.2 | **14.64** | 14.6 | +0.44 | 14,837 | 站内+chunirec |
| Sweet & Sour `[日服]` | EXP | 14.4 | **14.63** | 14.6 | +0.23 | 4,025 | 站外(chunirec) |
| SINister Evolution | MAS | 14.9 | **14.62** | 14.6 | -0.28 | 22,143 | 站内+CS+chunirec |
| ずんずんサファリ | MAS | 14.8 | **14.62** | 14.6 | -0.18 | 14,785 | 站内+CS+chunirec |
| AttraqtiA | MAS | 14.9 | **14.61** | 14.6 | -0.29 | 27,019 | 站内+CS+chunirec |
| MegiddØ | EXP | 14.5 (国14.4) | **14.61** | 14.6 | +0.11 | 7,031 | 站内+chunirec |
| Verse X `[日服]` | EXP | 14.5 | **14.61** | 14.6 | +0.11 | 5,342 | 站外(chunirec) |
| Random | MAS | 14.4 | **14.61** | 14.6 | +0.21 | 13,434 | 站内+chunirec |
| larva | MAS | 14.7 | **14.60** | 14.6 | -0.10 | 26,497 | 站内+CS+chunirec |
| Reverie ft. xia `[日服]` | MAS | 14.7 | **14.60** | 14.6 | -0.10 | 3,721 | 站外(ChuniSupport) |
| ジングルベル | MAS | 14.6 | **14.60** | 14.6 | 0.00 | 27,960 | 站内+CS+chunirec |
| Philosopher | MAS | 14.5 | **14.60** | 14.6 | +0.10 | 22,913 | 站内+CS+chunirec |
| Name of oath | MAS | 14.5 | **14.60** | 14.6 | +0.10 | 22,089 | 站内+CS+chunirec |
| Valsqotch | MAS | 14.5 | **14.60** | 14.6 | +0.10 | 16,363 | 站内+chunirec |
| ハイセンスナンセンス | MAS | 14.4 | **14.60** | 14.6 | +0.20 | 23,737 | 站内+CS+chunirec |
| felys -final remix- | MAS | 14.4 | **14.60** | 14.6 | +0.20 | 22,067 | 站内+CS+chunirec |
| 内臓♡マニピ | MAS | 14.7 | **14.59** | 14.6 | -0.11 | 9,392 | 站内+chunirec |
| Good bye, Merry-Go-Round. | MAS | 14.6 | **14.59** | 14.6 | -0.01 | 26,152 | 站内+CS+chunirec |
| conflict | MAS | 14.3 | **14.59** | 14.6 | +0.29 | 26,129 | 站内+CS+chunirec |
| PRAGMATISM -RESURRECTION- | MAS | 14.3 | **14.59** | 14.6 | +0.29 | 15,295 | 站内+chunirec |
| 人マニア | MAS | 14.2 | **14.59** | 14.6 | +0.39 | 11,609 | 站内+chunirec |
| 初音天地開闢神話 | MAS | 14.8 | **14.58** | 14.6 | -0.22 | 26,894 | 站内+CS+chunirec |
| MORNINGLOOM `[日服]` | MAS | 14.6 | **14.58** | 14.6 | -0.02 | 8,986 | 站外(chunirec) |
| U ARE | MAS | 14.5 | **14.58** | 14.6 | +0.08 | 21,056 | 站内+CS+chunirec |
| NightTheater | MAS | 14.5 | **14.58** | 14.6 | +0.08 | 24,158 | 站内+CS+chunirec |
| 神鳴 | EXP | 14.5 | **14.58** | 14.6 | +0.08 | 7,138 | 站内+chunirec |
| ナイト・オブ・ナイツ (かめりあ’s“ワンス・アポン・ア・ナイト”Remix) | MAS | 14.4 | **14.58** | 14.6 | +0.18 | 23,182 | 站内+CS+chunirec |
| Jack-the-Ripper◆ | MAS | 14.2 | **14.57** | 14.6 | +0.37 | 22,530 | 站内+CS+chunirec |
| ouroboros -twin stroke of the end- | MAS | 14.8 | **14.56** | 14.6 | -0.24 | 27,028 | 站内+CS+chunirec |
| 少女A | MAS | 14.5 (国14.3) | **14.56** | 14.6 | +0.06 | 10,559 | 站内+chunirec |
| Disruptor Array | EXP | 14.4 | **14.56** | 14.6 | +0.16 | 14,672 | 站内+chunirec |
| 「四季」より「冬」 | MAS | 14.4 | **14.56** | 14.6 | +0.16 | 14,157 | 站内+chunirec |
| We Gonna Journey | MAS | 14.2 | **14.56** | 14.6 | +0.36 | 23,779 | 站内+CS+chunirec |
| Ai Nov | MAS | 14.8 | **14.55** | 14.5 | -0.25 | 27,615 | 站内+CS+chunirec |
| ZEUS | MAS | 14.5 | **14.55** | 14.5 | +0.05 | 21,870 | 站内+CS+chunirec |
| XL TECHNO -More Dance Remix- | MAS | 14.5 | **14.55** | 14.5 | +0.05 | 27,117 | 站内+CS+chunirec |
| Warp Speed `[日服]` | MAS | 14.4 | **14.55** | 14.5 | +0.15 | 7,452 | 站外(chunirec) |
| 花たちに希望を | MAS | 14.3 | **14.55** | 14.5 | +0.25 | 15,891 | 站内+chunirec |
| Chaotic Ørder | EXP | 14.3 | **14.55** | 14.5 | +0.25 | 11,976 | 站内+chunirec |
| Stargazing Dreamer | MAS | 14.9 | **14.54** | 14.5 | -0.36 | 16,190 | 站内+CS+chunirec |
| コンクエスト・チャレンジ `[日服]` | MAS | 14.7 | **14.54** | 14.5 | -0.16 | 2,735 | 站外(ChuniSupport) |
| 超熊猫的周遊記（ワンダーパンダートラベラー） | MAS | 14.6 | **14.54** | 14.5 | -0.06 | 7,855 | 站内+chunirec |
| Supersonic Generation | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 23,515 | 站内+CS+chunirec |
| セイクリッド　ルイン | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 26,601 | 站内+CS+chunirec |
| Nijirate Fanatics | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 24,193 | 站内+CS+chunirec |
| Alexandrite | MAS | 14.4 | **14.54** | 14.5 | +0.14 | 14,489 | 站内+chunirec |
| Parad'ox | MAS | 14.7 | **14.53** | 14.5 | -0.17 | 23,576 | 站内+CS+chunirec |
| Destined Marionette | MAS | 14.5 | **14.53** | 14.5 | +0.03 | 9,537 | 站内+chunirec |
| Iudicium “Apocalypsis Mix” | MAS | 14.4 | **14.53** | 14.5 | +0.13 | 16,482 | 站内+chunirec |
| MALKUTH -The Last Ruler of Terrestrials- | EXP | 14.5 | **14.52** | 14.5 | +0.02 | 15,854 | 站内+chunirec |
| アンサレステラー `[日服]` | MAS | 14.5 | **14.52** | 14.5 | +0.02 | 3,037 | 站外(ChuniSupport) |
| Evans | MAS | 14.4 | **14.52** | 14.5 | +0.12 | 24,407 | 站内+CS+chunirec |
| Black Lotus | MAS | 14.4 | **14.52** | 14.5 | +0.12 | 23,531 | 站内+CS+chunirec |
| Twilight | MAS | 14.4 | **14.52** | 14.5 | +0.12 | 20,079 | 站内+CS+chunirec |
| シャッキーーン！！ | MAS | 14.4 | **14.52** | 14.5 | +0.12 | 22,450 | 站内+CS+chunirec |
| Joe Fight | MAS | 14.3 | **14.52** | 14.5 | +0.22 | 10,839 | 站内+chunirec |
| DRAGONLADY | MAS | 14.2 | **14.52** | 14.5 | +0.32 | 25,027 | 站内+CS+chunirec |
| GEMINI -C- | MAS | 14.2 | **14.52** | 14.5 | +0.32 | 22,327 | 站内+CS+chunirec |
| luminoid love PART2 | MAS | 14.2 | **14.52** | 14.5 | +0.32 | 10,326 | 站内+chunirec |
| ヒュブリスの頂に聳えるのは | MAS | 14.9 | **14.51** | 14.5 | -0.39 | 17,872 | 站内+CS+chunirec |
| Malleus Maleficarum | MAS | 14.8 | **14.51** | 14.5 | -0.29 | 15,610 | 站内+CS+chunirec |
| VERTeX | MAS | 14.7 | **14.51** | 14.5 | -0.19 | 26,959 | 站内+CS+chunirec |
| AXION | MAS | 14.7 | **14.51** | 14.5 | -0.19 | 24,642 | 站内+CS+chunirec |
| バカ通信 `[日服]` | MAS | 14.6 | **14.51** | 14.5 | -0.09 | 7,026 | 站外(chunirec) |
| 妖々跋扈　～ Who done it！！！ | MAS | 14.4 | **14.51** | 14.5 | +0.11 | 14,931 | 站内+chunirec |
| ちゅ、お注射。 `[日服]` | MAS | 14.4 | **14.51** | 14.5 | +0.11 | 4,850 | 站外(ChuniSupport) |
| 凛として咲く花の如く | ULT | 14.3 | **14.51** | 14.5 | +0.21 | 13,521 | 站内+chunirec |
| Alea jacta est! | MAS | 14.8 | **14.50** | 14.5 | -0.30 | 26,817 | 站内+CS+chunirec |
| In the Straying Story `[日服]` | MAS | 14.7 | **14.50** | 14.5 | -0.20 | 7,590 | 站外(chunirec) |
| Alcyone | MAS | 14.6 | **14.50** | 14.5 | -0.10 | 9,790 | 站内+chunirec |
| SUPER AMBULANCE | MAS | 14.5 | **14.50** | 14.5 | 0.00 | 19,325 | 站内+CS+chunirec |
| Dèfandour | MAS | 14.5 | **14.50** | 14.5 | 0.00 | 13,356 | 站内+chunirec |
| 輪廻玲々 `[日服]` | EXP | 14.4 | **14.50** | 14.5 | +0.10 | 5,264 | 站外(chunirec) |
| 言ノ葉カルマ | ULT | 14.3 | **14.50** | 14.5 | +0.20 | 6,947 | 站内+chunirec |

### Lv.14 拟合区（14.00 – 14.49）（共 360 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Chronomia | MAS | 14.9 | **14.49** | 14.5 | -0.41 | 20,740 | 站内+CS+chunirec |
| Road to Aventura `[日服]` | MAS | 14.7 | **14.49** | 14.5 | -0.21 | 7,853 | 站外(chunirec) |
| Akasagarbha -reincarnate- | MAS | 14.5 | **14.49** | 14.5 | -0.01 | 16,500 | 站内+chunirec |
| Strahv | MAS | 14.4 | **14.49** | 14.5 | +0.09 | 18,814 | 站内+chunirec |
| Fracture Ray | MAS | 14.7 | **14.48** | 14.5 | -0.22 | 32,060 | 站内+CS+chunirec |
| Tidal Wave | MAS | 14.4 | **14.48** | 14.5 | +0.08 | 21,666 | 站内+CS+chunirec |
| Hydra | MAS | 14.4 | **14.48** | 14.5 | +0.08 | 12,182 | 站内+chunirec |
| ギガンティックO.T.N | MAS | 14.1 | **14.48** | 14.5 | +0.38 | 26,911 | 站内+CS+chunirec |
| Alma | MAS | 14.0 | **14.48** | 14.5 | +0.48 | 22,669 | 站内+CS+chunirec |
| Destr0yer | MAS | 14.5 | **14.47** | 14.5 | -0.03 | 26,207 | 站内+CS+chunirec |
| 紅華刑 | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 18,701 | 站内+chunirec |
| jaQup | MAS | 14.4 | **14.47** | 14.5 | +0.07 | 9,583 | 站内+chunirec |
| ヤババイナ `[日服]` | MAS | 14.3 | **14.47** | 14.5 | +0.17 | 6,267 | 站外(chunirec) |
| MOMOCO68000 `[日服]` | MAS | 14.2 | **14.47** | 14.5 | +0.27 | 7,087 | 站外(chunirec) |
| Gustav Battle | MAS | 14.1 | **14.47** | 14.5 | +0.37 | 22,323 | 站内+CS+chunirec |
| folern | MAS | 14.7 | **14.46** | 14.5 | -0.24 | 29,788 | 站内+CS+chunirec |
| Luminous CANDY `[日服]` | MAS | 14.5 | **14.46** | 14.5 | -0.04 | 4,247 | 站外(ChuniSupport) |
| 8OROCHI | MAS | 14.4 | **14.46** | 14.5 | +0.06 | 18,782 | 站内+chunirec |
| 激烈!!!!ファミレスガールは帰しま1000!!!! | MAS | 14.4 | **14.46** | 14.5 | +0.06 | 12,763 | 站内+chunirec |
| GODLINESS | MAS | 14.2 | **14.46** | 14.5 | +0.26 | 14,244 | 站内+chunirec |
| On And On!! `[日服]` | MAS | 14.8 | **14.45** | 14.4 | -0.35 | 4,678 | 站外(ChuniSupport) |
| Earthly Light `[日服]` | MAS | 14.8 | **14.45** | 14.4 | -0.35 | 596 | 站外(ChuniSupport) |
| Last Celebration | MAS | 14.7 | **14.45** | 14.4 | -0.25 | 28,541 | 站内+CS+chunirec |
| Overhea[r]t | MAS | 14.6 | **14.45** | 14.4 | -0.15 | 12,125 | 站内+chunirec |
| Ultimate taste `[日服]` | MAS | 14.5 | **14.45** | 14.5 | -0.05 | 9,673 | 站外(chunirec) |
| 神々が恋した幻想郷 | MAS | 14.4 | **14.45** | 14.4 | +0.05 | 21,320 | 站内+CS+chunirec |
| ピアノ協奏曲第１番”蠍火” | EXP | 14.2 | **14.45** | 14.5 | +0.25 | 23,452 | 站内+CS+chunirec |
| Pastel Party | MAS | 14.0 | **14.45** | 14.4 | +0.45 | 16,932 | 站内+chunirec |
| 《投影》 ～ Oh My Baby Doll | MAS | 14.4 | **14.44** | 14.4 | +0.04 | 15,273 | 站内+chunirec |
| Regulus | MAS | 14.4 | **14.44** | 14.4 | +0.04 | 11,286 | 站内+chunirec |
| 星界ちゃんと可不ちゃんのおつかい合騒曲 | MAS | 14.3 | **14.44** | 14.4 | +0.14 | 16,499 | 站内+chunirec |
| Elusive Enforcer | MAS | 14.3 | **14.44** | 14.4 | +0.14 | 10,515 | 站内+chunirec |
| My First Phone | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 26,662 | 站内+CS+chunirec |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 24,953 | 站内+CS+chunirec |
| チルノのパーフェクトさんすう教室　⑨周年バージョン | MAS | 14.0 | **14.44** | 14.4 | +0.44 | 25,147 | 站内+CS+chunirec |
| チューリングの跡 | EXP | 14.0 | **14.44** | 14.4 | +0.44 | 8,240 | 站内+chunirec |
| アルストロメリア | ULT | 14.6 | **14.43** | 14.4 | -0.17 | 14,846 | 站内+chunirec |
| 本物のヒーローとの戦い | MAS | 14.6 | **14.43** | 14.4 | -0.17 | 15,983 | 站内+chunirec |
| おしゃまなプリンセス | MAS | 14.5 | **14.43** | 14.4 | -0.07 | 11,057 | 站内+chunirec |
| AVALON | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 22,672 | 站内+CS+chunirec |
| Ringed Genesis | MAS | 14.4 | **14.43** | 14.4 | +0.03 | 13,401 | 站内+chunirec |
| ロストワンの号哭 | ULT | 14.2 | **14.43** | 14.4 | +0.23 | 12,156 | 站内+chunirec |
| Ai C | MAS | 14.7 | **14.42** | 14.4 | -0.28 | 11,632 | 站内+chunirec |
| Air | MAS | 14.5 | **14.42** | 14.4 | -0.08 | 27,791 | 站内+CS+chunirec |
| DX超性能フルメタル少女 | MAS | 14.3 | **14.42** | 14.4 | +0.12 | 23,480 | 站内+CS+chunirec |
| 幻想のサテライト | MAS | 14.2 | **14.42** | 14.4 | +0.22 | 24,860 | 站内+CS+chunirec |
| The Metaverse -First story of the SeelischTact- | EXP | 14.2 | **14.42** | 14.4 | +0.22 | 23,854 | 站内+CS+chunirec |
| Oracle | MAS | 14.8 | **14.41** | 14.4 | -0.39 | 18,381 | 站内+CS+chunirec |
| コトバノ廃都 `[日服]` | MAS | 14.6 | **14.41** | 14.4 | -0.19 | 3,906 | 站外(ChuniSupport) |
| Qliphothgear | MAS | 14.5 | **14.41** | 14.4 | -0.09 | 23,086 | 站内+CS+chunirec |
| ENDYMION | EXP | 14.5 | **14.41** | 14.4 | -0.09 | 25,245 | 站内+CS+chunirec |
| Sqlupp | MAS | 14.4 | **14.41** | 14.4 | +0.01 | 22,805 | 站内+CS+chunirec |
| 《偏愛》 ～ Shattered Memories | MAS | 14.4 | **14.41** | 14.4 | +0.01 | 21,174 | 站内+CS+chunirec |
| 蒼穹舞楽 | MAS | 14.4 | **14.41** | 14.4 | +0.01 | 16,066 | 站内+chunirec |
| Hyper Active | MAS | 14.3 | **14.41** | 14.4 | +0.11 | 21,117 | 站内+CS+chunirec |
| Satellite System ft.Diana Chiaki | MAS | 14.3 | **14.41** | 14.4 | +0.11 | 14,435 | 站内+chunirec |
| 無双の咆哮 Warcry Overload `[日服]` | MAS | 14.3 | **14.41** | 14.4 | +0.11 | 3,819 | 站外(chunirec) |
| Colossus `[日服]` | MAS | 14.2 | **14.41** | 14.4 | +0.21 | 3,548 | 站外(ChuniSupport) |
| 砂漠のハンティングガール♡ | ULT | 14.1 | **14.41** | 14.4 | +0.31 | 10,929 | 站内+chunirec |
| 暗晦にハイライト | MAS | 14.5 | **14.40** | 14.4 | -0.10 | 24,191 | 站内+CS+chunirec |
| めっちゃ煽ってくるタイプの音ゲーボス曲ちゃんなんかに負けないが？？？？？ | MAS | 14.5 | **14.40** | 14.4 | -0.10 | 17,909 | 站内+CS+chunirec |
| Killing Rhythm | EXP | 14.3 | **14.40** | 14.4 | +0.10 | 26,640 | 站内+CS+chunirec |
| conflict(斉唱) | MAS | 14.3 | **14.40** | 14.4 | +0.10 | 23,780 | 站内+CS+chunirec |
| χρόνος | MAS | 14.8 | **14.39** | 14.4 | -0.41 | 15,801 | 站内+CS+chunirec |
| Zitronectar `[日服]` | MAS | 14.7 | **14.39** | 14.4 | -0.31 | 1,030 | 站外(ChuniSupport) |
| OMAKENO Stroke `[日服]` | MAS | 14.6 | **14.39** | 14.4 | -0.21 | 4,856 | 站外(ChuniSupport) |
| Black Swan Lake | MAS | 14.3 | **14.39** | 14.4 | +0.09 | 22,441 | 站内+CS+chunirec |
| 六兆年と一夜物語 | ULT | 14.1 | **14.39** | 14.4 | +0.29 | 16,836 | 站内+chunirec |
| 88D | MAS | 14.1 | **14.39** | 14.4 | +0.29 | 14,095 | 站内+chunirec |
| Mr. Wonderland | MAS | 14.0 | **14.39** | 14.4 | +0.39 | 20,602 | 站内+CS+chunirec |
| 〚盲従〛 ～Fantasia Sonata Flower | MAS | 14.7 | **14.38** | 14.4 | -0.32 | 11,207 | 站内+chunirec |
| Prismatic Theory `[日服]` | MAS | 14.6 | **14.38** | 14.4 | -0.22 | 3,375 | 站外(ChuniSupport) |
| SQUAD-Phvntom- | MAS | 14.5 | **14.38** | 14.4 | -0.12 | 21,372 | 站内+CS+chunirec |
| 月詠に鳴る | MAS | 14.4 | **14.38** | 14.4 | -0.02 | 24,788 | 站内+CS+chunirec |
| ウィーアーピコピコハンマーズ!!!! `[日服]` | MAS | 14.3 | **14.38** | 14.4 | +0.08 | 6,712 | 站外(chunirec) |
| 幾望の月 | ULT | 14.2 | **14.38** | 14.4 | +0.18 | 14,034 | 站内+chunirec |
| モンダイナイトリッパー！ | ULT | 14.2 | **14.38** | 14.4 | +0.18 | 10,265 | 站内+chunirec |
| 足立オウフwwww | MAS | 14.0 | **14.38** | 14.4 | +0.38 | 21,595 | 站内+CS+chunirec |
| セガサターン起動音[H.][Remix] | MAS | 14.0 | **14.38** | 14.4 | +0.38 | 9,671 | 站内+chunirec |
| TECHNOPOLIS 2085 | MAS | 14.5 | **14.37** | 14.4 | -0.13 | 26,275 | 站内+CS+chunirec |
| ノーライ | MAS | 14.5 | **14.37** | 14.4 | -0.13 | 10,122 | 站内+chunirec |
| 患部で止まってすぐ溶ける～狂気の優曇華院 | MAS | 14.2 | **14.37** | 14.4 | +0.17 | 25,615 | 站内+CS+chunirec |
| deadeye | MAS | 14.7 | **14.36** | 14.4 | -0.34 | 19,198 | 站内+CS+chunirec |
| 祈 -我ら神祖と共に歩む者なり- | EXP | 14.5 | **14.36** | 14.4 | -0.14 | 27,528 | 站内+CS+chunirec |
| きゅうりバーにダイブ | MAS | 14.3 | **14.36** | 14.4 | +0.06 | 26,643 | 站内+CS+chunirec |
| absolute rightness | MAS | 14.3 | **14.36** | 14.4 | +0.06 | 23,405 | 站内+CS+chunirec |
| MAXRAGE | MAS | 14.3 | **14.36** | 14.4 | +0.06 | 13,098 | 站内+chunirec |
| Twice up Scenery | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 16,704 | 站内+chunirec |
| 業 -善なる神とこの世の悪について- | EXP | 14.2 | **14.36** | 14.4 | +0.16 | 27,537 | 站内+CS+chunirec |
| ベースラインやってる？笑 | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 23,437 | 站内+CS+chunirec |
| 痛快リズムアクション「B.B.K.K.B.K.K.」 | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 12,519 | 站内+chunirec |
| SILENT BLUE | MAS | 14.2 | **14.36** | 14.4 | +0.16 | 10,609 | 站内+chunirec |
| Äventyr | MAS | 14.0 (国13.8) | **14.36** | 14.4 | +0.36 | 20,822 | 站内+CS+chunirec |
| Galaxy Collapse `[日服]` | EXP | 13.9 | **14.36** | 14.4 | +0.46 | 2,735 | 站外(chunirec) |
| 混沌を越えし我らが神聖なる調律主を讃えよ | EXP | 14.4 | **14.35** | 14.3 | -0.05 | 29,098 | 站内+CS+chunirec |
| GOODTEK | MAS | 14.3 | **14.35** | 14.3 | +0.05 | 27,594 | 站内+CS+chunirec |
| Fidget Dancer | MAS | 14.3 | **14.35** | 14.4 | +0.05 | 18,655 | 站内+chunirec |
| New York Back Raise | MAS | 14.3 | **14.35** | 14.4 | +0.05 | 10,254 | 站内+chunirec |
| Nyan Cat | MAS | 14.2 | **14.35** | 14.3 | +0.15 | 11,886 | 站内+chunirec |
| XL TECHNO -More Dance Remix- | EXP | 13.9 | **14.35** | 14.4 | +0.45 | 15,543 | 站内+chunirec |
| 最終鬼畜妹フランドール・S | ULT | 14.5 | **14.34** | 14.3 | -0.16 | 20,487 | 站内+CS+chunirec |
| Amatsu `[日服]` | MAS | 14.5 | **14.34** | 14.3 | -0.16 | 3,978 | 站外(ChuniSupport) |
| せかいせいふく！ゆりあちゃん！ | MAS | 14.4 | **14.34** | 14.3 | -0.06 | 22,291 | 站内+CS+chunirec |
| Theme of SeelischTact | ULT | 14.3 | **14.34** | 14.3 | +0.04 | 11,990 | 站内+chunirec |
| We Gonna Party -Feline Groove Mix- | MAS | 14.3 | **14.34** | 14.3 | +0.04 | 16,843 | 站内+chunirec |
| 頓珍漢の宴 | MAS | 14.1 | **14.34** | 14.3 | +0.24 | 24,528 | 站内+CS+chunirec |
| 《真紅》 ～ Pavane Pour La Flamme | MAS | 14.1 | **14.34** | 14.3 | +0.24 | 10,720 | 站内+chunirec |
| 東方妖々夢 ～the maximum moving about～ | MAS | 14.0 | **14.34** | 14.3 | +0.34 | 20,919 | 站内+CS+chunirec |
| おいでよ！ 高須らいむランド | ULT | 14.5 | **14.33** | 14.3 | -0.17 | 5,394 | 站内+chunirec |
| BOUNCE & DANCE | MAS | 14.5 | **14.33** | 14.3 | -0.17 | 5,910 | 站内+chunirec |
| きゅびびびびずむ | MAS | 14.5 | **14.33** | 14.3 | -0.17 | 11,278 | 站内+chunirec |
| 最終鬼畜妹フランドール・S | MAS | 14.4 | **14.33** | 14.3 | -0.07 | 30,380 | 站内+CS+chunirec |
| Brain Power | MAS | 14.3 | **14.33** | 14.3 | +0.03 | 27,509 | 站内+CS+chunirec |
| Pre Paid Pog Punk Panic | MAS | 14.2 | **14.33** | 14.3 | +0.13 | 14,967 | 站内+chunirec |
| イナイイナイ依存症 | MAS | 14.2 | **14.33** | 14.3 | +0.13 | 12,032 | 站内+chunirec |
| Crystallize | MAS | 14.2 | **14.33** | 14.3 | +0.13 | 12,243 | 站内+chunirec |
| ソレイユ `[日服]` | MAS | 14.2 | **14.33** | 14.3 | +0.13 | 5,558 | 站外(chunirec) |
| ぼくらの16bit戦争 | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 28,323 | 站内+CS+chunirec |
| Sunlight Starlight | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 8,686 | 站内+chunirec |
| スコーピオンガールの貴重な捕食シーン | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 10,409 | 站内+chunirec |
| Knockout Ravebox `[日服]` | MAS | 14.1 | **14.33** | 14.3 | +0.23 | 2,935 | 站外(ChuniSupport) |
| 最終鬼畜妹・一部声 | MAS | 14.0 | **14.33** | 14.3 | +0.33 | 23,228 | 站内+CS+chunirec |
| Galaxy Blaster | MAS | 14.7 | **14.32** | 14.3 | -0.38 | 6,193 | 站内+chunirec |
| GERBERA | MAS | 14.6 | **14.32** | 14.3 | -0.28 | 28,744 | 站内+CS+chunirec |
| Hello! My World!! `[日服]` | MAS | 14.6 | **14.32** | 14.3 | -0.28 | 4,855 | 站外(ChuniSupport) |
| メズマライザー | ULT | 14.5 | **14.32** | 14.3 | -0.18 | 14,876 | 站内+chunirec |
| しとしとと `[日服]` | MAS | 14.5 | **14.32** | 14.3 | -0.18 | 6,097 | 站外(chunirec) |
| ナイト・オブ・ナイツ (USAO Remix) | MAS | 14.3 | **14.32** | 14.3 | +0.02 | 26,591 | 站内+CS+chunirec |
| トリスメギストス | MAS | 14.2 | **14.32** | 14.3 | +0.12 | 20,599 | 站内+CS+chunirec |
| WWW `[日服]` | ULT | 14.2 | **14.32** | 14.3 | +0.12 | 3,295 | 站外(ChuniSupport) |
| スパイダーダンス `[日服]` | MAS | 14.4 | **14.31** | 14.3 | -0.09 | 9,969 | 站外(chunirec) |
| X7124 | EXP | 14.3 | **14.31** | 14.3 | +0.01 | 16,510 | 站内+chunirec |
| 《選別》 ～ Refuge | MAS | 14.1 | **14.31** | 14.3 | +0.21 | 15,306 | 站内+chunirec |
| 音弾超人ゴリライザー | MAS | 13.9 | **14.31** | 14.3 | +0.41 | 14,834 | 站内+chunirec |
| マトリョシカ `[日服]` | ULT | 14.4 | **14.30** | 14.3 | -0.10 | 2,833 | 站外(ChuniSupport) |
| ENERGY SYNERGY MATRIX | MAS | 14.2 | **14.30** | 14.3 | +0.10 | 13,019 | 站内+chunirec |
| Smell of the Game `[日服]` | MAS | 14.1 | **14.30** | 14.3 | +0.20 | 3,114 | 站外(ChuniSupport) |
| キルミーのベイベー！ `[日服]` | MAS | 14.0 | **14.30** | 14.3 | +0.30 | 14,028 | 站外(chunirec) |
| Fire Engine73 | MAS | 13.9 | **14.30** | 14.3 | +0.40 | 7,676 | 站内+chunirec |
| Wildfire | MAS | 14.5 | **14.29** | 14.3 | -0.21 | 18,796 | 站内+CS+chunirec |
| ゴールドビジョン | MAS | 14.3 | **14.29** | 14.3 | -0.01 | 21,098 | 站内+CS+chunirec |
| JACKY [Remix] `[日服]` | MAS | 14.3 | **14.29** | 14.3 | -0.01 | 2,938 | 站外(ChuniSupport) |
| インビジブル | MAS | 14.2 | **14.29** | 14.3 | +0.09 | 26,618 | 站内+CS+chunirec |
| glory MAX -to the MAXimum- `[日服]` | MAS | 14.8 | **14.28** | 14.3 | -0.52 | 7,660 | 站外(CS+chunirec) |
| [CRYSTAL_ACCESS] | MAS | 14.6 | **14.28** | 14.3 | -0.32 | 25,168 | 站内+CS+chunirec |
| プナイプナイたいそう | MAS | 14.4 | **14.28** | 14.3 | -0.12 | 20,112 | 站内+CS+chunirec |
| MUSIC PЯAYER | MAS | 14.0 | **14.28** | 14.3 | +0.28 | 22,966 | 站内+CS+chunirec |
| スカーレット警察のゲットーパトロール24時 | MAS | 13.9 | **14.28** | 14.3 | +0.38 | 11,956 | 站内+chunirec |
| snooze | MAS | 13.9 | **14.28** | 14.3 | +0.38 | 14,703 | 站内+chunirec |
| All Over Again `[日服]` | MAS | 14.8 | **14.27** | 14.3 | -0.53 | 4,413 | 站外(ChuniSupport) |
| J219 | MAS | 14.5 | **14.27** | 14.3 | -0.23 | 15,858 | 站内+chunirec |
| オーバーライド | ULT | 14.5 | **14.27** | 14.3 | -0.23 | 13,061 | 站内+chunirec |
| オススメ☆♂♀☆でぃすとぴあ | MAS | 14.4 | **14.27** | 14.3 | -0.13 | 23,547 | 站内+CS+chunirec |
| マツヨイナイトバグ | MAS | 14.3 | **14.27** | 14.3 | -0.03 | 12,833 | 站内+chunirec |
| INFiNiTE ENERZY -Overdoze- | MAS | 14.2 | **14.27** | 14.3 | +0.07 | 11,548 | 站内+chunirec |
| Wing:No.6223 | MAS | 14.1 | **14.27** | 14.3 | +0.17 | 10,147 | 站内+chunirec |
| Idoratrize World `[日服]` | MAS | 14.1 | **14.27** | 14.3 | +0.17 | 7,850 | 站外(chunirec) |
| 鬼KYOKAN | MAS | 14.0 | **14.27** | 14.3 | +0.27 | 20,484 | 站内+CS+chunirec |
| ASH | MAS | 14.0 | **14.27** | 14.3 | +0.27 | 13,788 | 站内+chunirec |
| Inpaqq | MAS | 13.9 | **14.27** | 14.3 | +0.37 | 12,616 | 站内+chunirec |
| Like the Wind [Reborn] | MAS | 14.4 | **14.26** | 14.3 | -0.14 | 23,460 | 站内+CS+chunirec |
| Theatore Creatore | MAS | 14.4 | **14.26** | 14.3 | -0.14 | 15,780 | 站内+chunirec |
| Komplexe | MAS | 14.3 | **14.26** | 14.3 | -0.04 | 14,750 | 站内+chunirec |
| テトリス | MAS | 14.2 | **14.26** | 14.3 | +0.06 | 12,746 | 站内+chunirec |
| ノンブレス・オブリージュ | MAS | 14.0 | **14.26** | 14.3 | +0.26 | 11,947 | 站内+chunirec |
| 《紀律》 ～ As One | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 14,281 | 站内+chunirec |
| Breakthrough | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 9,603 | 站内+chunirec |
| アプリコット | MAS | 13.9 | **14.26** | 14.3 | +0.36 | 9,517 | 站内+chunirec |
| CITRUS MONSTER | MAS | 14.6 | **14.25** | 14.3 | -0.35 | 27,130 | 站内+CS+chunirec |
| シル・ヴ・プレジデント `[日服]` | ULT | 14.5 | **14.25** | 14.3 | -0.25 | 2,435 | 站外(ChuniSupport) |
| Star Saveler | MAS | 14.5 (国14.4) | **14.25** | 14.2 | -0.25 | 9,662 | 站内+chunirec |
| ラストピースに祝福と栄光を | EXP | 14.3 | **14.25** | 14.2 | -0.05 | 19,682 | 站内+CS+chunirec |
| Cyberozar | MAS | 14.2 | **14.25** | 14.2 | +0.05 | 22,388 | 站内+CS+chunirec |
| The wheel to the Night ～インド人が夢に!?～ | MAS | 14.1 | **14.25** | 14.3 | +0.15 | 21,124 | 站内+CS+chunirec |
| ジェヘナ | MAS | 14.0 | **14.25** | 14.3 | +0.25 | 13,100 | 站内+chunirec |
| Snow Colored Score | ULT | 14.4 | **14.24** | 14.2 | -0.16 | 9,534 | 站内+chunirec |
| 白庭 | MAS | 14.3 | **14.24** | 14.2 | -0.06 | 13,591 | 站内+chunirec |
| 電光刹歌 `[日服]` | MAS | 14.1 | **14.24** | 14.2 | +0.14 | 6,885 | 站外(chunirec) |
| フリーフォール | MAS | 14.0 | **14.24** | 14.2 | +0.24 | 13,981 | 站内+chunirec |
| INTERNET YAMERO | MAS | 14.0 | **14.24** | 14.2 | +0.24 | 15,961 | 站内+chunirec |
| 四次元跳躍機関 | MAS | 13.8 | **14.24** | 14.2 | +0.44 | 21,054 | 站内+CS+chunirec |
| 脳漿炸裂ガール | MAS | 13.8 | **14.24** | 14.2 | +0.44 | 27,647 | 站内+CS+chunirec |
| Advance（CHUNITHM edit） `[日服]` | MAS | 13.8 | **14.24** | 14.2 | +0.44 | 10,987 | 站外(chunirec) |
| BIRTH `[日服]` | MAS | 14.7 | **14.23** | 14.2 | -0.47 | 4,819 | 站外(chunirec) |
| JIGOKU STATION CENTRAL GATE | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 24,756 | 站内+CS+chunirec |
| ぜったい！昇天★鎮魂歌♂ | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 23,025 | 站内+CS+chunirec |
| 房総★ミラクル☆てんたくる!? | MAS | 14.3 | **14.23** | 14.2 | -0.07 | 12,585 | 站内+chunirec |
| 唱 | ULT | 14.2 | **14.23** | 14.2 | +0.03 | 6,135 | 站内+chunirec |
| Flap&Clap | MAS | 14.1 (国14.0) | **14.23** | 14.2 | +0.13 | 11,716 | 站内+chunirec |
| 立川浄穢捕物帳 | MAS | 14.0 | **14.23** | 14.2 | +0.23 | 23,110 | 站内+CS+chunirec |
| 《慈雨》 ～ La Symphonie de Salacia: Agony Movement | MAS | 14.0 | **14.23** | 14.2 | +0.23 | 11,358 | 站内+chunirec |
| 〚隔絶〛 ～Flame of Determination | MAS | 14.0 | **14.23** | 14.2 | +0.23 | 11,112 | 站内+chunirec |
| SKYSCRAPER | MAS | 13.9 | **14.23** | 14.2 | +0.33 | 13,735 | 站内+chunirec |
| neu | EXP | 13.8 | **14.23** | 14.2 | +0.43 | 4,812 | 站内+chunirec |
| Super Lovely (Heavenly Remix) | MAS | 14.3 | **14.22** | 14.2 | -0.08 | 16,210 | 站内+chunirec |
| 《運命》 ～ Ray of Hope | MAS | 14.3 | **14.22** | 14.2 | -0.08 | 23,670 | 站内+CS+chunirec |
| On your mark (104期 Ver.) | ULT | 14.3 | **14.22** | 14.2 | -0.08 | 11,535 | 站内+chunirec |
| 宙の隣 | MAS | 14.0 | **14.22** | 14.2 | +0.22 | 21,334 | 站内+CS+chunirec |
| 少女幻葬戦慄曲　～　Necro Fantasia | MAS | 13.8 | **14.22** | 14.2 | +0.42 | 15,995 | 站内+chunirec |
| Cyaegha | MAS | 14.2 | **14.21** | 14.2 | +0.01 | 29,488 | 站内+CS+chunirec |
| Technicians High | MAS | 14.2 | **14.21** | 14.2 | +0.01 | 14,442 | 站内+chunirec |
| アイデンティティ（104期NEW Ver.） | MAS | 14.2 | **14.21** | 14.2 | +0.01 | 12,421 | 站内+chunirec |
| カミサマネジマキ | MAS | 14.1 | **14.21** | 14.2 | +0.11 | 24,256 | 站内+CS+chunirec |
| ポーカーフェイス | MAS | 14.1 | **14.21** | 14.2 | +0.11 | 20,793 | 站内+CS+chunirec |
| SON OF SUN | MAS | 14.4 | **14.20** | 14.2 | -0.20 | 28,041 | 站内+CS+chunirec |
| Brightness | MAS | 14.2 | **14.20** | 14.2 | 0.00 | 14,766 | 站内+chunirec |
| Makear | EXP | 14.0 | **14.20** | 14.2 | +0.20 | 11,709 | 站内+chunirec |
| Fox Hunt `[日服]` | MAS | 14.0 | **14.20** | 14.2 | +0.20 | 3,439 | 站外(ChuniSupport) |
| ジナ `[日服]` | MAS | 13.8 | **14.20** | 14.2 | +0.40 | 7,857 | 站外(chunirec) |
| Daphnis | EXP | 14.4 | **14.19** | 14.2 | -0.21 | 18,305 | 站内+CS+chunirec |
| TOXIC | MAS | 14.3 | **14.19** | 14.2 | -0.11 | 10,234 | 站内+chunirec |
| アマツカミ | MAS | 14.2 | **14.19** | 14.2 | -0.01 | 12,400 | 站内+chunirec |
| セツナトリップ | MAS | 13.8 | **14.19** | 14.2 | +0.39 | 27,294 | 站内+CS+chunirec |
| 《創造》 ～ Cries, beyond The End | EXP | 13.7 | **14.19** | 14.2 | +0.49 | 5,449 | 站内+chunirec |
| Λlteration | MAS | 14.3 | **14.18** | 14.2 | -0.12 | 10,545 | 站内+chunirec |
| Vibrant Verve | MAS | 14.1 | **14.18** | 14.2 | +0.08 | 20,361 | 站内+CS+chunirec |
| Arcahv | MAS | 14.1 | **14.18** | 14.2 | +0.08 | 26,054 | 站内+CS+chunirec |
| bubble attack | MAS | 14.0 | **14.18** | 14.2 | +0.18 | 15,326 | 站内+chunirec |
| 《逃避》 ～ The Deserter | MAS | 13.9 | **14.18** | 14.2 | +0.28 | 15,154 | 站内+chunirec |
| ヴンダーカンマー | MAS | 13.9 | **14.18** | 14.2 | +0.28 | 20,274 | 站内+CS+chunirec |
| ちくわパフェだよ☆CKP | ULT | 14.4 | **14.17** | 14.2 | -0.23 | 12,990 | 站内+chunirec |
| CHOCOLATE BOMB!!!! | MAS | 14.3 | **14.17** | 14.2 | -0.13 | 20,728 | 站内+CS+chunirec |
| Last Kingdom | MAS | 14.1 | **14.17** | 14.2 | +0.07 | 22,438 | 站内+CS+chunirec |
| Oshama Scramble! (Cranky Remix) | MAS | 14.0 | **14.17** | 14.2 | +0.17 | 28,587 | 站内+CS+chunirec |
| EFX `[日服]` | MAS | 13.9 | **14.17** | 14.2 | +0.27 | 3,675 | 站外(chunirec) |
| Λzure Vixen | EXP | 13.8 | **14.17** | 14.2 | +0.37 | 11,082 | 站内+chunirec |
| Parousia | MAS | 14.4 | **14.16** | 14.2 | -0.24 | 24,258 | 站内+CS+chunirec |
| Warcry | MAS | 14.3 | **14.16** | 14.2 | -0.14 | 21,901 | 站内+CS+chunirec |
| Sweet Requiem | MAS | 14.3 | **14.16** | 14.2 | -0.14 | 24,447 | 站内+CS+chunirec |
| モ°ルモ°ル | MAS | 14.1 | **14.16** | 14.2 | +0.06 | 19,000 | 站内+chunirec |
| DataErr0r | MAS | 14.0 | **14.16** | 14.2 | +0.16 | 23,015 | 站内+CS+chunirec |
| UltraNeon | MAS | 14.3 | **14.15** | 14.1 | -0.15 | 16,464 | 站内+chunirec |
| R.I.P. | MAS | 14.1 | **14.15** | 14.2 | +0.05 | 19,128 | 站内+chunirec |
| ワンダーシャッフェンの法則 | MAS | 14.0 | **14.15** | 14.1 | +0.15 | 11,349 | 站内+chunirec |
| Destination | MAS | 13.9 | **14.15** | 14.1 | +0.25 | 16,249 | 站内+chunirec |
| Bitter Juicy | MAS | 13.9 | **14.15** | 14.2 | +0.25 | 9,829 | 站内+chunirec |
| 四月の雨 | MAS | 13.9 | **14.15** | 14.2 | +0.25 | 9,469 | 站内+chunirec |
| ひれ伏せ愚民どもっ！ | MAS | 13.8 | **14.15** | 14.2 | +0.35 | 15,622 | 站内+chunirec |
| Nijirate Fanatics | EXP | 13.8 | **14.15** | 14.1 | +0.35 | 11,659 | 站内+chunirec |
| ソーシャルワンダーランド | MAS | 14.5 | **14.14** | 14.1 | -0.36 | 10,273 | 站内+chunirec |
| ラクガキスト | MAS | 14.4 | **14.14** | 14.1 | -0.26 | 27,878 | 站内+CS+chunirec |
| μ3 `[日服]` | EXP | 14.4 | **14.14** | 14.1 | -0.26 | 3,694 | 站外(chunirec) |
| 眠れぬ夜君を想フ | MAS | 14.3 | **14.14** | 14.1 | -0.16 | 22,242 | 站内+CS+chunirec |
| のぼれ！すすめ！高い塔 | MAS | 14.3 | **14.14** | 14.1 | -0.16 | 26,174 | 站内+CS+chunirec |
| VIIIbit Explorer | MAS | 14.3 | **14.14** | 14.1 | -0.16 | 13,551 | 站内+chunirec |
| Aether Crest: Celestial | EXP | 14.2 (国14.3) | **14.14** | 14.1 | -0.06 | 11,908 | 站内+chunirec |
| コモリの怪物 | MAS | 14.1 | **14.14** | 14.1 | +0.04 | 15,863 | 站内+chunirec |
| ピュグマリオンの咒文 | MAS | 14.1 | **14.14** | 14.1 | +0.04 | 24,640 | 站内+CS+chunirec |
| Tie me down gently | MAS | 14.1 | **14.14** | 14.1 | +0.04 | 11,985 | 站内+chunirec |
| 月光 | MAS | 14.1 | **14.14** | 14.1 | +0.04 | 9,639 | 站内+chunirec |
| Yume no hajimari | MAS | 13.8 | **14.14** | 14.1 | +0.34 | 16,102 | 站内+chunirec |
| パステル・シタイ！ `[日服]` | MAS | 13.8 | **14.14** | 14.1 | +0.34 | 5,254 | 站外(chunirec) |
| Altale | MAS | 13.7 | **14.14** | 14.1 | +0.44 | 24,298 | 站内+CS+chunirec |
| 〚回帰〛 ～Scherzo ~フォルトゥーナの悪戯~ `[日服]` | EXP | 13.7 | **14.14** | 14.1 | +0.44 | 1,956 | 站外(chunirec) |
| Deep Blue `[日服]` | EXP | 14.5 | **14.13** | 14.1 | -0.37 | 5,645 | 站外(chunirec) |
| volcanic | MAS | 14.4 | **14.13** | 14.1 | -0.27 | 27,776 | 站内+CS+chunirec |
| 分からない | MAS | 14.2 | **14.13** | 14.1 | -0.07 | 24,000 | 站内+CS+chunirec |
| サイバーサンダーサイダー | MAS | 14.1 | **14.13** | 14.1 | +0.03 | 20,765 | 站内+CS+chunirec |
| 風に乗せた願い | MAS | 13.9 | **14.13** | 14.1 | +0.23 | 15,477 | 站内+chunirec |
| Blessed | MAS | 13.8 | **14.13** | 14.1 | +0.33 | 14,794 | 站内+chunirec |
| タイガーランペイジ | MAS | 13.7 | **14.13** | 14.1 | +0.43 | 16,180 | 站内+chunirec |
| Echoes | MAS | 13.7 | **14.13** | 14.1 | +0.43 | 14,138 | 站内+chunirec |
| PANDORA PARADOXXX `[日服]` | EXP | 14.5 | **14.12** | 14.1 | -0.38 | 3,677 | 站外(chunirec) |
| 幾四音-Ixion- | ULT | 14.3 | **14.12** | 14.1 | -0.18 | 18,923 | 站内+CS+chunirec |
| StufeStern | MAS | 14.3 | **14.12** | 14.1 | -0.18 | 22,615 | 站内+CS+chunirec |
| Tru'nembra | EXP | 14.3 (国14.4) | **14.12** | 14.1 | -0.18 | 7,042 | 站内+chunirec |
| Guilty | ULT | 14.2 | **14.12** | 14.1 | -0.08 | 10,466 | 站内+chunirec |
| NIGHTWAVE FRAGMENTS | MAS | 14.2 | **14.12** | 14.1 | -0.08 | 9,799 | 站内+chunirec |
| イカサマライフゲイム | ULT | 14.1 | **14.12** | 14.1 | +0.02 | 9,907 | 站内+chunirec |
| まごころのカスクルゥト | MAS | 14.1 | **14.12** | 14.1 | +0.02 | 16,164 | 站内+chunirec |
| NAGAREBOSHI☆ROCKET | MAS | 14.1 | **14.12** | 14.1 | +0.02 | 7,612 | 站内+chunirec |
| Little "Sister" Bitch | MAS | 13.9 | **14.12** | 14.1 | +0.22 | 11,734 | 站内+chunirec |
| CHAOS | MAS | 13.8 | **14.12** | 14.1 | +0.32 | 13,485 | 站内+chunirec |
| ネトゲ廃人シュプレヒコール | ULT | 14.3 | **14.11** | 14.1 | -0.19 | 9,178 | 站内+chunirec |
| BlazinG AIR | MAS | 14.3 | **14.11** | 14.1 | -0.19 | 23,224 | 站内+CS+chunirec |
| Rebellion | EXP | 14.1 | **14.11** | 14.1 | +0.01 | 24,961 | 站内+CS+chunirec |
| REL0VE REL1VE | MAS | 13.9 | **14.11** | 14.1 | +0.21 | 12,874 | 站内+chunirec |
| エテルニタス・ルドロジー | MAS | 13.8 | **14.11** | 14.1 | +0.31 | 15,265 | 站内+chunirec |
| The Formula | MAS | 13.7 | **14.11** | 14.1 | +0.41 | 14,674 | 站内+chunirec |
| Singularity | EXP | 13.7 | **14.11** | 14.1 | +0.41 | 3,469 | 站内+chunirec |
| DRE4M1N9 | MAS | 13.7 | **14.11** | 14.1 | +0.41 | 10,561 | 站内+chunirec |
| Your Reality (Kenji Mizuno Remix) `[日服]` | MAS | 14.6 | **14.10** | 14.1 | -0.50 | 4,111 | 站外(ChuniSupport) |
| キャンディークッキーチョコレート `[日服]` | ULT | 14.5 | **14.10** | 14.1 | -0.40 | 8,661 | 站外(chunirec) |
| Blows Up Everything | MAS | 14.2 | **14.10** | 14.1 | -0.10 | 16,734 | 站内+chunirec |
| 躯樹の墓守 | EXP | 13.7 | **14.10** | 14.1 | +0.40 | 3,637 | 站内+chunirec |
| ヒアソビ | MAS | 13.6 | **14.10** | 14.1 | +0.50 | 10,114 | 站内+chunirec |
| Vibes 2k20 | MAS | 14.4 | **14.09** | 14.1 | -0.31 | 13,258 | 站内+chunirec |
| Pure Ruby | MAS | 14.3 | **14.09** | 14.1 | -0.21 | 23,877 | 站内+CS+chunirec |
| First Light | MAS | 13.7 | **14.09** | 14.1 | +0.39 | 7,396 | 站内+chunirec |
| ハートアタック | MAS | 14.4 | **14.08** | 14.1 | -0.32 | 24,467 | 站内+CS+chunirec |
| メッちゅう殴打 | MAS | 14.2 | **14.08** | 14.1 | -0.12 | 15,079 | 站内+chunirec |
| #FairyJoke | MAS | 14.1 | **14.08** | 14.1 | -0.02 | 15,000 | 站内+chunirec |
| 怒槌 | EXP | 14.0 | **14.08** | 14.1 | +0.08 | 29,576 | 站内+CS+chunirec |
| MEGALOVANIA | MAS | 14.0 | **14.08** | 14.1 | +0.08 | 26,868 | 站内+CS+chunirec |
| Dual Fractal | MAS | 13.9 | **14.08** | 14.1 | +0.18 | 20,966 | 站内+CS+chunirec |
| Jimang Shot | MAS | 13.7 | **14.08** | 14.1 | +0.38 | 14,075 | 站内+chunirec |
| stella=steLLa | MAS | 13.7 | **14.08** | 14.1 | +0.38 | 18,858 | 站内+chunirec |
| KILLER B | MAS | 13.7 | **14.08** | 14.1 | +0.38 | 13,243 | 站内+chunirec |
| 《狂乱》 ～ Cataclysm | MAS | 13.7 | **14.08** | 14.1 | +0.38 | 13,936 | 站内+chunirec |
| 大天使ユリア★降臨! | MAS | 14.3 | **14.07** | 14.1 | -0.23 | 20,905 | 站内+CS+chunirec |
| Infantoon Fantasy | ULT | 14.2 | **14.07** | 14.1 | -0.13 | 12,570 | 站内+chunirec |
| Baqeela | MAS | 14.1 | **14.07** | 14.1 | -0.03 | 16,067 | 站内+chunirec |
| ハジマリノピアノ | MAS | 14.0 | **14.07** | 14.1 | +0.07 | 24,181 | 站内+CS+chunirec |
| 董卓討つべし | MAS | 14.0 | **14.07** | 14.1 | +0.07 | 16,044 | 站内+chunirec |
| IMPACT | MAS | 14.5 | **14.06** | 14.1 | -0.44 | 28,257 | 站内+CS+chunirec |
| 聖者の息吹 `[日服]` | MAS | 14.5 | **14.06** | 14.1 | -0.44 | 2,966 | 站外(chunirec) |
| Glitch Street `[日服]` | MAS | 14.5 | **14.06** | 14.1 | -0.44 | 4,896 | 站外(ChuniSupport) |
| Taiko Drum Monster | MAS | 14.3 | **14.06** | 14.1 | -0.24 | 26,767 | 站内+CS+chunirec |
| Challenger!! | MAS | 14.1 (国14.0) | **14.06** | 14.1 | -0.04 | 9,173 | 站内+chunirec |
| Outlaw's Lullaby | MAS | 14.0 | **14.06** | 14.1 | +0.06 | 15,644 | 站内+chunirec |
| Crack | MAS | 14.0 | **14.06** | 14.1 | +0.06 | 16,052 | 站内+chunirec |
| Blow My Mind | MAS | 14.0 | **14.06** | 14.1 | +0.06 | 9,435 | 站内+chunirec |
| 迷える音色は恋の唄 | MAS | 13.9 | **14.06** | 14.1 | +0.16 | 13,597 | 站内+chunirec |
| ドライヴ・オン・ザ・レインボー | MAS | 13.8 | **14.06** | 14.1 | +0.26 | 13,320 | 站内+chunirec |
| おこちゃま戦争 `[日服]` | MAS | 13.8 | **14.06** | 14.1 | +0.26 | 23,151 | 站外(CS+chunirec) |
| Quon | MAS | 13.8 | **14.06** | 14.1 | +0.26 | 10,929 | 站内+chunirec |
| Black Lair | MAS | 13.7 | **14.06** | 14.1 | +0.36 | 15,208 | 站内+chunirec |
| Rush B | MAS | 13.7 | **14.06** | 14.1 | +0.36 | 8,607 | 站内+chunirec |
| L9 | MAS | 13.6 | **14.06** | 14.1 | +0.46 | 16,943 | 站内+chunirec |
| Aiolos | EXP | 13.6 | **14.06** | 14.1 | +0.46 | 3,532 | 站内+chunirec |
| RELOAD | MAS | 14.4 | **14.05** | 14.1 | -0.35 | 16,533 | 站内+chunirec |
| ラヴィ | ULT | 14.4 (国14.5) | **14.05** | 14.1 | -0.35 | 11,160 | 站内+chunirec |
| 《楽土》 ～ One and Only One | MAS | 13.6 | **14.05** | 14.1 | +0.45 | 10,082 | 站内+chunirec |
| ALLNIGHT_DANCER `[日服]` | MAS | 14.5 | **14.04** | 14.0 | -0.46 | 3,394 | 站外(ChuniSupport) |
| Overturn | MAS | 14.3 | **14.04** | 14.0 | -0.26 | 9,136 | 站内+chunirec |
| DOMiNUS_GRAiL `[日服]` | EXP | 14.3 | **14.04** | 14.0 | -0.26 | 4,636 | 站外(chunirec) |
| ナイト・オブ・ナイツ (Cranky Remix) | MAS | 14.1 | **14.04** | 14.0 | -0.06 | 28,260 | 站内+CS+chunirec |
| レッド・ルーラー | MAS | 13.7 | **14.04** | 14.0 | +0.34 | 11,369 | 站内+chunirec |
| チュルリラ・チュルリラ・ダッダッダ！ | MAS | 13.6 | **14.04** | 14.0 | +0.44 | 23,729 | 站内+CS+chunirec |
| What's up? Pop! | EXP | 14.1 | **14.03** | 14.0 | -0.07 | 12,142 | 站内+chunirec |
| Oshama Scramble! | MAS | 14.0 | **14.03** | 14.0 | +0.03 | 31,032 | 站内+CS+chunirec |
| Tuning Rangers | MAS | 13.7 | **14.03** | 14.0 | +0.33 | 12,856 | 站内+chunirec |
| Seagull | MAS | 13.7 | **14.03** | 14.0 | +0.33 | 14,468 | 站内+chunirec |
| 燃えてもエンジョイ！宛城、炎上！！ | MAS | 14.3 | **14.02** | 14.0 | -0.28 | 28,020 | 站内+CS+chunirec |
| Resolution | MAS | 13.9 | **14.02** | 14.0 | +0.12 | 11,449 | 站内+chunirec |
| Be4Step | MAS | 13.8 | **14.02** | 14.0 | +0.22 | 11,493 | 站内+chunirec |
| 好きな惣菜発表ドラゴン | MAS | 13.6 | **14.02** | 14.0 | +0.42 | 13,206 | 站内+chunirec |
| Change Our MIRAI！ `[日服]` | ULT | 14.5 | **14.01** | 14.0 | -0.49 | 5,179 | 站外(chunirec) |
| 中学2年生のアンドロイド | MAS | 14.3 | **14.01** | 14.0 | -0.29 | 25,052 | 站内+CS+chunirec |
| Jade Star | MAS | 14.2 | **14.01** | 14.0 | -0.19 | 20,898 | 站内+CS+chunirec |
| Life | MAS | 14.1 | **14.01** | 14.0 | -0.09 | 21,402 | 站内+CS+chunirec |
| crazy (about you) | MAS | 14.1 | **14.01** | 14.0 | -0.09 | 13,074 | 站内+chunirec |
| 白光に響く生命の叫び `[日服]` | MAS | 14.1 | **14.01** | 14.0 | -0.09 | 4,181 | 站外(ChuniSupport) |
| 空威張りビヘイビア | ULT | 14.0 | **14.01** | 14.0 | +0.01 | 7,957 | 站内+chunirec |
| 《信仰》 ～ Eudaimonia | MAS | 13.8 | **14.01** | 14.0 | +0.21 | 13,211 | 站内+chunirec |
| VOLT | MAS | 13.8 | **14.01** | 14.0 | +0.21 | 7,804 | 站内+chunirec |
| Everything Will Be One | EXP | 13.8 | **14.01** | 14.0 | +0.21 | 4,902 | 站内+chunirec |
| トンデモワンダーズ | MAS | 13.7 | **14.01** | 14.0 | +0.31 | 23,485 | 站内+CS+chunirec |
| Forsaken Tale | EXP | 14.4 | **14.00** | 14.0 | -0.40 | 10,224 | 站内+chunirec |
| 害虫 | MAS | 14.2 | **14.00** | 14.0 | -0.20 | 24,671 | 站内+CS+chunirec |
| HECATONCHEIR | MAS | 14.1 | **14.00** | 14.0 | -0.10 | 9,515 | 站内+chunirec |
| Help me, ERINNNNNN!! | MAS | 14.1 | **14.00** | 14.0 | -0.10 | 10,792 | 站内+chunirec |
| 天火明命 | MAS | 14.0 | **14.00** | 14.0 | 0.00 | 16,532 | 站内+chunirec |
| M.L.V.G | MAS | 14.0 | **14.00** | 14.0 | 0.00 | 9,043 | 站内+chunirec |
| ケロ⑨destiny | MAS | 13.8 | **14.00** | 14.0 | +0.20 | 21,423 | 站内+CS+chunirec |
| Just You | MAS | 13.8 | **14.00** | 14.0 | +0.20 | 16,072 | 站内+chunirec |
| ゲシュタルト！テスト期間！！ | MAS | 13.7 | **14.00** | 14.0 | +0.30 | 14,499 | 站内+chunirec |
| 幸せになれる隠しコマンドがあるらしい | MAS | 13.7 | **14.00** | 14.0 | +0.30 | 24,423 | 站内+CS+chunirec |
| きゅうくらりん | MAS | 13.7 | **14.00** | 14.0 | +0.30 | 23,229 | 站内+CS+chunirec |
| ラブリージャッジメント | MAS | 13.6 | **14.00** | 14.0 | +0.40 | 12,841 | 站内+chunirec |

### Lv.13+ 拟合区（13.50 – 13.99）（共 352 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| Ultimate Force | EXP | 14.4 | **13.99** | 14.0 | -0.41 | 12,257 | 站内+chunirec |
| FLOWER | ULT | 14.2 | **13.99** | 14.0 | -0.21 | 14,972 | 站内+chunirec |
| ツクヨミステップ | MAS | 13.8 | **13.99** | 14.0 | +0.19 | 23,710 | 站内+CS+chunirec |
| 乙女戦士☆あーし。 | MAS | 13.7 | **13.99** | 14.0 | +0.29 | 7,082 | 站内+chunirec |
| STAR | MAS | 13.5 | **13.99** | 14.0 | +0.49 | 22,847 | 站内+CS+chunirec |
| LAST PROPOZE `[日服]` | MAS | 14.4 | **13.98** | 14.0 | -0.42 | 6,750 | 站外(chunirec) |
| Unlimited Spark! | ULT | 14.1 | **13.98** | 14.0 | -0.12 | 9,006 | 站内+chunirec |
| God only knows `[日服]` | MAS | 14.1 | **13.98** | 14.0 | -0.12 | 3,185 | 站外(chunirec) |
| Longinus | EXP | 13.7 | **13.98** | 14.0 | +0.28 | 4,942 | 站内+chunirec |
| Memories of Sun and Moon | MAS | 13.5 | **13.98** | 14.0 | +0.48 | 22,721 | 站内+CS+chunirec |
| 腐れ外道とチョコレゐト | MAS | 13.5 | **13.98** | 14.0 | +0.48 | 26,032 | 站内+CS+chunirec |
| ERIS -Legend of Gaidelia- | MAS | 13.5 | **13.98** | 14.0 | +0.48 | 16,784 | 站内+chunirec |
| Lostwizz | MAS | 14.0 | **13.97** | 14.0 | -0.03 | 8,432 | 站内+chunirec |
| Amusing Flavor `[日服]` | MAS | 14.4 | **13.96** | 14.0 | -0.44 | 2,336 | 站外(ChuniSupport) |
| 電脳少女は歌姫の夢を見るか？ | MAS | 14.2 | **13.96** | 14.0 | -0.24 | 21,458 | 站内+CS+chunirec |
| Ωκεανος | MAS | 14.1 | **13.96** | 14.0 | -0.14 | 12,861 | 站内+chunirec |
| Unwelcome School | MAS | 13.9 (国13.7) | **13.96** | 14.0 | +0.06 | 12,109 | 站内+chunirec |
| とーきょー全域★アキハバラ？ (ver.にこる) | MAS | 13.8 | **13.96** | 14.0 | +0.16 | 20,235 | 站内+CS+chunirec |
| Pump!n | MAS | 13.8 | **13.96** | 14.0 | +0.16 | 15,444 | 站内+chunirec |
| MEGALOVANIA | EXP | 13.5 | **13.96** | 14.0 | +0.46 | 15,238 | 站内+CS+chunirec |
| Insane Gamemode | MAS | 14.4 | **13.95** | 14.0 | -0.45 | 26,163 | 站内+CS+chunirec |
| Prominence | MAS | 14.4 | **13.95** | 14.0 | -0.45 | 16,060 | 站内+CS+chunirec |
| ミラージュ・フレイグランス | MAS | 14.3 | **13.95** | 13.9 | -0.35 | 14,998 | 站内+chunirec |
| 英雄の証 `[日服]` | MAS | 14.3 | **13.95** | 13.9 | -0.35 | 4,559 | 站外(ChuniSupport) |
| Knight Rider | MAS | 14.2 | **13.95** | 13.9 | -0.25 | 23,962 | 站内+CS+chunirec |
| 熱異常 | MAS | 14.2 | **13.95** | 13.9 | -0.25 | 13,683 | 站内+chunirec |
| Paqqin | MAS | 13.7 | **13.95** | 14.0 | +0.25 | 21,069 | 站内+CS+chunirec |
| Teriqma | MAS | 13.5 | **13.95** | 14.0 | +0.45 | 23,654 | 站内+CS+chunirec |
| 電光石火 | EXP | 13.5 | **13.95** | 14.0 | +0.45 | 10,565 | 站内+chunirec |
| To：Be Continued | EXP | 14.3 | **13.94** | 13.9 | -0.36 | 22,616 | 站内+CS+chunirec |
| 拝啓ドッペルゲンガー | MAS | 14.1 | **13.94** | 13.9 | -0.16 | 30,046 | 站内+CS+chunirec |
| イガク | MAS | 13.9 | **13.94** | 13.9 | +0.04 | 10,738 | 站内+chunirec |
| Super Kitsch Mode | MAS | 13.6 | **13.94** | 13.9 | +0.34 | 12,837 | 站内+chunirec |
| Pastel Sprinkles `[日服]` | MAS | 14.3 | **13.93** | 13.9 | -0.37 | 2,460 | 站外(ChuniSupport) |
| 夢と幻想の終点にて | MAS | 14.1 | **13.93** | 13.9 | -0.17 | 15,511 | 站内+chunirec |
| Lovely Lovely Lover | MAS | 14.0 | **13.93** | 13.9 | -0.07 | 9,602 | 站内+chunirec |
| Bunny Bunny Carrot Carrot `[日服]` | MAS | 14.0 | **13.93** | 13.9 | -0.07 | 4,360 | 站外(ChuniSupport) |
| Stronghold LandEater | MAS | 13.8 | **13.93** | 13.9 | +0.13 | 8,406 | 站内+chunirec |
| U&iVERSE -銀河鸞翔- | MAS | 14.4 | **13.92** | 13.9 | -0.48 | 23,327 | 站内+CS+chunirec |
| Energizing Flame | MAS | 14.4 | **13.92** | 13.9 | -0.48 | 9,307 | 站内+chunirec |
| 紅き魔汁、闇より降りて天啓の響きを導く | MAS | 14.0 | **13.92** | 13.9 | -0.08 | 21,503 | 站内+CS+chunirec |
| Spiral Fortune `[日服]` | MAS | 13.9 | **13.92** | 13.9 | +0.02 | 12,640 | 站外(chunirec) |
| Ignition | MAS | 13.8 | **13.92** | 13.9 | +0.12 | 12,334 | 站内+chunirec |
| 蜘蛛の糸 | EXP | 13.7 | **13.92** | 13.9 | +0.22 | 21,004 | 站内+CS+chunirec |
| ロウワー | MAS | 13.7 | **13.92** | 13.9 | +0.22 | 13,429 | 站内+chunirec |
| lucky omen | MAS | 13.5 | **13.92** | 13.9 | +0.42 | 8,321 | 站内+chunirec |
| Pangaea | MAS | 14.0 | **13.91** | 13.9 | -0.09 | 20,694 | 站内+CS+chunirec |
| Jörqer | MAS | 13.7 | **13.91** | 13.9 | +0.21 | 12,568 | 站内+chunirec |
| XL TECHNO | MAS | 13.6 | **13.91** | 13.9 | +0.31 | 13,401 | 站内+chunirec |
| sølips | EXP | 13.6 | **13.91** | 13.9 | +0.31 | 10,716 | 站内+chunirec |
| ゼイタクするまで抱きしめて `[日服]` | MAS | 14.3 | **13.90** | 13.9 | -0.40 | 5,663 | 站外(chunirec) |
| お返事まだカナ？おじさん構文！ `[日服]` | ULT | 14.3 | **13.90** | 13.9 | -0.40 | 4,652 | 站外(ChuniSupport) |
| REDRAVE | MAS | 14.0 | **13.90** | 13.9 | -0.10 | 14,246 | 站内+chunirec |
| 男装女形表裏一体発狂小娘の詐称疑惑と苦悩と情熱。 | MAS | 13.9 | **13.90** | 13.9 | 0.00 | 16,076 | 站内+chunirec |
| ホイホイ☆幻想ホロイズム `[日服]` | MAS | 13.9 | **13.90** | 13.9 | 0.00 | 13,987 | 站外(chunirec) |
| チルドレンレコード | MAS | 13.7 | **13.90** | 13.9 | +0.20 | 23,442 | 站内+CS+chunirec |
| DA'AT -The First Seeker of Souls- | EXP | 14.3 | **13.89** | 13.9 | -0.41 | 23,746 | 站内+CS+chunirec |
| SOMA TONE `[日服]` | MAS | 14.3 | **13.89** | 13.9 | -0.41 | 4,281 | 站外(ChuniSupport) |
| 絶対一生これで生きていく！ `[日服]` | MAS | 13.9 | **13.89** | 13.9 | -0.01 | 4,173 | 站外(ChuniSupport) |
| PAST | MAS | 13.8 | **13.89** | 13.9 | +0.09 | 15,535 | 站内+chunirec |
| SAMBISTA | MAS | 13.7 | **13.89** | 13.9 | +0.19 | 15,294 | 站内+chunirec |
| 化けの花 `[日服]` | MAS | 13.7 | **13.89** | 13.9 | +0.19 | 7,831 | 站外(chunirec) |
| オーバーライド | MAS | 13.6 | **13.89** | 13.9 | +0.29 | 11,443 | 站内+chunirec |
| ラブカ？ | MAS | 13.5 | **13.89** | 13.9 | +0.39 | 9,084 | 站内+chunirec |
| テレパシ `[日服]` | ULT | 14.3 | **13.88** | 13.9 | -0.42 | 4,780 | 站外(ChuniSupport) |
| C & B | MAS | 14.0 | **13.88** | 13.9 | -0.12 | 20,969 | 站内+CS+chunirec |
| BlackFlagBreaker!! | MAS | 14.0 | **13.88** | 13.9 | -0.12 | 22,617 | 站内+CS+chunirec |
| Drivessover | MAS | 13.7 | **13.88** | 13.9 | +0.18 | 15,254 | 站内+chunirec |
| 六兆年と一夜物語 | MAS | 13.4 | **13.88** | 13.9 | +0.48 | 28,542 | 站内+CS+chunirec |
| さっきゅんライト（2025） `[日服]` | MAS | 13.9 | **13.87** | 13.9 | -0.03 | 1,685 | 站外(ChuniSupport) |
| なるとなぎのパーフェクトロックンロール教室 | MAS | 13.8 | **13.87** | 13.9 | +0.07 | 20,141 | 站内+CS+chunirec |
| アンノウン・マザーグース | MAS | 13.8 | **13.87** | 13.9 | +0.07 | 18,930 | 站内+chunirec |
| 驚異の魔法 | MAS | 13.8 | **13.87** | 13.9 | +0.07 | 10,677 | 站内+chunirec |
| 逃げろ！サテライトキャンパス！！ | MAS | 13.7 | **13.87** | 13.9 | +0.17 | 13,760 | 站内+chunirec |
| 神威 (NAOKI × ZPP MIX) | EXP | 13.7 | **13.87** | 13.9 | +0.17 | 10,468 | 站内+chunirec |
| ARROW RAIN feat. Ayame | MAS | 13.7 | **13.87** | 13.9 | +0.17 | 14,447 | 站内+chunirec |
| ☆をつなぐシュトラール `[日服]` | MAS | 14.4 | **13.86** | 13.9 | -0.54 | 8,218 | 站外(chunirec) |
| モエチャッカファイア | ULT | 14.3 | **13.86** | 13.9 | -0.44 | 12,078 | 站内+chunirec |
| †渚の小悪魔ラヴリィ～レイディオ† `[日服]` | MAS | 14.3 | **13.86** | 13.9 | -0.44 | 3,431 | 站外(chunirec) |
| 命スクリプト `[日服]` | MAS | 13.7 | **13.86** | 13.9 | +0.16 | 3,369 | 站外(ChuniSupport) |
| PinqPiq | MAS | 13.5 | **13.86** | 13.9 | +0.36 | 15,215 | 站内+chunirec |
| A Man In The Mirror | EXP | 13.4 | **13.86** | 13.9 | +0.46 | 5,564 | 站内+chunirec |
| ふぁんぶる！ `[日服]` | MAS | 14.2 | **13.85** | 13.9 | -0.35 | 4,875 | 站外(chunirec) |
| ビビデバ `[日服]` | ULT | 14.1 | **13.85** | 13.8 | -0.25 | 12,806 | 站外(chunirec) |
| トレジャーガーデン `[日服]` | MAS | 14.1 | **13.85** | 13.9 | -0.25 | 6,910 | 站外(chunirec) |
| アイリちゃんは暗黒魔導士! | MAS | 14.0 | **13.85** | 13.8 | -0.15 | 24,803 | 站内+CS+chunirec |
| 二次元ドリームフィーバー | MAS | 14.0 | **13.85** | 13.8 | -0.15 | 15,765 | 站内+chunirec |
| グラウンドスライダー協奏曲第一番「風唄」 | EXP | 14.0 | **13.85** | 13.8 | -0.15 | 15,257 | 站内+chunirec |
| SNIPE WHOLE | MAS | 13.8 | **13.85** | 13.8 | +0.05 | 14,627 | 站内+chunirec |
| B.B.K.K.B.K.K. | ULT | 13.7 | **13.85** | 13.9 | +0.15 | 12,733 | 站内+chunirec |
| HYPER SAMPLER `[日服]` | MAS | 14.2 | **13.84** | 13.8 | -0.36 | 1,997 | 站外(ChuniSupport) |
| ADAM | MAS | 14.1 | **13.84** | 13.8 | -0.26 | 16,173 | 站内+chunirec |
| 回レ！雪月花 `[日服]` | ULT | 14.0 | **13.84** | 13.8 | -0.16 | 12,162 | 站外(chunirec) |
| strelitzia | MAS | 13.7 | **13.84** | 13.8 | +0.14 | 13,827 | 站内+chunirec |
| 物凄い狂っとるフランちゃんが物凄いうた `[日服]` | MAS | 14.1 | **13.83** | 13.8 | -0.27 | 2,273 | 站外(ChuniSupport) |
| 奏者はただ背中と提琴で語るのみ | MAS | 14.0 | **13.83** | 13.8 | -0.17 | 22,686 | 站内+CS+chunirec |
| フューチャー・イヴ | MAS | 13.9 | **13.83** | 13.8 | -0.07 | 19,647 | 站内+CS+chunirec |
| Blur ℃ircuit `[日服]` | EXP | 13.9 | **13.83** | 13.8 | -0.07 | 271 | 站外(ChuniSupport) |
| 神威 | EXP | 13.8 | **13.83** | 13.8 | +0.03 | 24,541 | 站内+CS+chunirec |
| 最愛テトラグラマトン `[日服]` | ULT | 14.2 | **13.82** | 13.8 | -0.38 | 4,364 | 站外(chunirec) |
| Revived | MAS | 14.2 | **13.82** | 13.8 | -0.38 | 18,147 | 站内+CS+chunirec |
| おまかせ！！トラブルメイ娘☆とれびちゃん | MAS | 14.1 | **13.82** | 13.8 | -0.28 | 21,793 | 站内+CS+chunirec |
| BOW AND ARROW （アニメ・オープニングver.） `[日服]` | ULT | 14.1 | **13.82** | 13.8 | -0.28 | 8,239 | 站外(chunirec) |
| Athlete Killer "Meteor" | MAS | 14.0 | **13.82** | 13.8 | -0.18 | 21,919 | 站内+CS+chunirec |
| こちら、幸福安心委員会です。 | MAS | 13.9 | **13.82** | 13.8 | -0.08 | 21,366 | 站内+CS+chunirec |
| taboo tears you up | MAS | 13.8 | **13.82** | 13.8 | +0.02 | 16,660 | 站内+chunirec |
| P！P！P！P！がおー!! | MAS | 13.8 | **13.82** | 13.8 | +0.02 | 14,548 | 站内+chunirec |
| MarbleBlue. | EXP | 13.7 | **13.82** | 13.8 | +0.12 | 10,956 | 站内+CS+chunirec |
| 私の中の幻想的世界観及びその顕現を想起させたある現実での出来事に関する一考察 | MAS | 13.6 | **13.82** | 13.8 | +0.22 | 21,647 | 站内+CS+chunirec |
| 薄明のクオリア `[日服]` | MAS | 14.3 | **13.81** | 13.8 | -0.49 | 3,853 | 站外(chunirec) |
| 白昼熱演 `[日服]` | MAS | 14.2 | **13.81** | 13.8 | -0.39 | 4,392 | 站外(ChuniSupport) |
| Ave Mujica `[日服]` | MAS | 14.1 | **13.81** | 13.8 | -0.29 | 8,698 | 站外(chunirec) |
| すろぉもぉしょん | ULT | 14.0 | **13.81** | 13.8 | -0.19 | 8,658 | 站内+chunirec |
| 覚醒楽奏メタフィクション | MAS | 14.2 | **13.80** | 13.8 | -0.40 | 21,338 | 站内+CS+chunirec |
| BlythE | MAS | 14.1 | **13.80** | 13.8 | -0.30 | 22,109 | 站内+CS+chunirec |
| アスノヨゾラ哨戒班 | ULT | 14.0 | **13.80** | 13.8 | -0.20 | 11,220 | 站内+chunirec |
| MELtin' 17 | MAS | 14.0 | **13.80** | 13.8 | -0.20 | 22,018 | 站内+CS+chunirec |
| 寡黙なるフォール | MAS | 14.0 | **13.80** | 13.8 | -0.20 | 13,100 | 站内+chunirec |
| カルチャ `[日服]` | MAS | 14.0 | **13.80** | 13.8 | -0.20 | 7,607 | 站外(chunirec) |
| HiGHER | MAS | 13.9 | **13.80** | 13.8 | -0.10 | 9,877 | 站内+chunirec |
| Cheat Sheet `[日服]` | MAS | 13.8 | **13.80** | 13.8 | 0.00 | 9,250 | 站外(chunirec) |
| アージェントシンメトリー | MAS | 14.2 | **13.79** | 13.8 | -0.41 | 10,552 | 站内+chunirec |
| 僕らのFreedom DiVE↓ | MAS | 14.1 | **13.79** | 13.8 | -0.31 | 18,764 | 站内+CS+chunirec |
| Innocent Truth | MAS | 14.0 | **13.79** | 13.8 | -0.21 | 23,223 | 站内+CS+chunirec |
| Death Doll | MAS | 14.0 | **13.79** | 13.8 | -0.21 | 9,224 | 站内+chunirec |
| いちげき！のテーマ `[日服]` | MAS | 14.0 | **13.79** | 13.8 | -0.21 | 2,522 | 站外(ChuniSupport) |
| Aleph-0 | EXP | 13.7 | **13.79** | 13.8 | +0.09 | 20,167 | 站内+CS+chunirec |
| はちみつアドベンチャー `[日服]` | ULT | 13.7 | **13.79** | 13.8 | +0.09 | 1,760 | 站外(ChuniSupport) |
| QZKago Requiem | EXP | 13.7 | **13.79** | 13.8 | +0.09 | 9,904 | 站内+chunirec |
| Dramatic…? | MAS | 14.2 | **13.78** | 13.8 | -0.42 | 7,893 | 站内+chunirec |
| マーシャル・マキシマイザー | MAS | 13.8 | **13.78** | 13.8 | -0.02 | 23,090 | 站内+CS+chunirec |
| D-Birth | MAS | 13.5 | **13.78** | 13.8 | +0.28 | 9,248 | 站内+chunirec |
| AiAe `[日服]` | EXP | 13.3 | **13.78** | 13.8 | +0.48 | 2,023 | 站外(chunirec) |
| 月葬 `[日服]` | EXP | 14.3 | **13.77** | 13.8 | -0.53 | 2,012 | 站外(chunirec) |
| ぴるぐライド! `[日服]` | MAS | 14.2 | **13.77** | 13.8 | -0.43 | 1,687 | 站外(ChuniSupport) |
| The Devil Incarnate | EXP | 14.1 | **13.77** | 13.8 | -0.33 | 9,051 | 站内+chunirec |
| 再生不能 | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 24,490 | 站内+CS+chunirec |
| え？あぁ、そう。- 10th Anniversary Edition - | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 9,805 | 站内+chunirec |
| バンバード ～Piano Version～ `[日服]` | MAS | 14.0 | **13.77** | 13.8 | -0.23 | 3,464 | 站外(chunirec) |
| Scythe of Death | EXP | 13.9 | **13.77** | 13.8 | -0.13 | 7,895 | 站内+CS+chunirec |
| Garakuta Doll Play (sasakure.UK clutter remix) `[日服]` | EXP | 13.8 | **13.77** | 13.8 | -0.03 | 1,096 | 站外(ChuniSupport) |
| 恋伯色 `[日服]` | MAS | 13.8 | **13.77** | 13.8 | -0.03 | 8,450 | 站外(chunirec) |
| アマノジャクリバース feat. ｙｔｒ `[日服]` | MAS | 13.8 | **13.77** | 13.8 | -0.03 | 5,493 | 站外(chunirec) |
| 零號車輛 `[日服]` | EXP | 13.8 | **13.77** | 13.8 | -0.03 | 1,765 | 站外(ChuniSupport) |
| 【冒険】イングリット葛西降臨！【実況】 | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 16,276 | 站内+chunirec |
| ぷよぷよのうた ピコピコミックス | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 12,440 | 站内+chunirec |
| エバ | MAS | 13.7 | **13.77** | 13.8 | +0.07 | 12,165 | 站内+chunirec |
| Viyella's Scream | EXP | 13.6 | **13.77** | 13.8 | +0.17 | 11,626 | 站内+CS+chunirec |
| バグ | MAS | 13.6 | **13.77** | 13.8 | +0.17 | 14,772 | 站内+chunirec |
| 仙酌絶唱のファンタジア | MAS | 13.5 | **13.77** | 13.8 | +0.27 | 13,810 | 站内+chunirec |
| Jakarta PROGRESSION | MAS | 14.2 | **13.76** | 13.8 | -0.44 | 9,877 | 站内+chunirec |
| 私たちは、花になる `[日服]` | MAS | 14.1 | **13.76** | 13.8 | -0.34 | 4,197 | 站外(ChuniSupport) |
| ユメキキョウ | MAS | 14.0 | **13.76** | 13.8 | -0.24 | 22,645 | 站内+CS+chunirec |
| YURUSHITE | EXP | 13.8 | **13.76** | 13.8 | -0.04 | 16,503 | 站内+chunirec |
| Hey Yeah!! | MAS | 13.8 | **13.76** | 13.8 | -0.04 | 14,295 | 站内+chunirec |
| レータイスパークEx | MAS | 14.2 | **13.75** | 13.8 | -0.45 | 27,062 | 站内+CS+chunirec |
| ネ！コ！ | ULT | 14.0 | **13.75** | 13.8 | -0.25 | 12,677 | 站内+chunirec |
| 壱雫空 | MAS | 14.0 | **13.75** | 13.8 | -0.25 | 12,107 | 站内+chunirec |
| 玩具狂奏曲 -終焉- | EXP | 13.9 | **13.75** | 13.7 | -0.15 | 24,148 | 站内+CS+chunirec |
| 聖少女サクリファイス | MAS | 13.9 | **13.75** | 13.7 | -0.15 | 16,846 | 站内+chunirec |
| Fighting My Way | MAS | 13.9 | **13.75** | 13.8 | -0.15 | 14,470 | 站内+chunirec |
| LaVI-Bavellabion `[日服]` | MAS | 13.9 | **13.75** | 13.7 | -0.15 | 3,255 | 站外(ChuniSupport) |
| アンハッピーリフレイン | MAS | 13.7 | **13.75** | 13.8 | +0.05 | 18,807 | 站内+chunirec |
| Odin | EXP | 13.7 | **13.75** | 13.8 | +0.05 | 4,803 | 站内+chunirec |
| ナラク・オン・エア `[日服]` | MAS | 14.2 | **13.74** | 13.7 | -0.46 | 9,148 | 站外(chunirec) |
| EVERYTHING I CAN LAYER `[日服]` | EXP | 14.2 | **13.74** | 13.7 | -0.46 | 504 | 站外(ChuniSupport) |
| elegante | ULT | 13.8 | **13.74** | 13.7 | -0.06 | 9,728 | 站内+chunirec |
| つっぱれ！にゃんきー魂 | MAS | 13.8 | **13.74** | 13.7 | -0.06 | 11,484 | 站内+chunirec |
| The Darkness of Valhalla | MAS | 13.5 | **13.74** | 13.7 | +0.24 | 15,536 | 站内+chunirec |
| VALLIS-NERIA | EXP | 13.5 | **13.74** | 13.7 | +0.24 | 3,322 | 站内+chunirec |
| Phantasm Brigade | MAS | 14.1 | **13.73** | 13.7 | -0.37 | 24,913 | 站内+CS+chunirec |
| 裏表ラバーズ | ULT | 14.0 | **13.73** | 13.7 | -0.27 | 11,455 | 站内+chunirec |
| クロートーと星の観測者 | MAS | 14.0 | **13.73** | 13.7 | -0.27 | 27,635 | 站内+CS+chunirec |
| Over Heart | MAS | 13.9 | **13.73** | 13.7 | -0.17 | 11,555 | 站内+chunirec |
| 萌豚♥功夫♥大乱舞 | MAS | 13.9 | **13.73** | 13.7 | -0.17 | 13,459 | 站内+chunirec |
| ANU | EXP | 13.7 | **13.73** | 13.7 | +0.03 | 15,142 | 站内+chunirec |
| ハイボルテージガール `[日服]` | MAS | 14.1 | **13.72** | 13.7 | -0.38 | 2,536 | 站外(ChuniSupport) |
| Radiance | MAS | 13.9 | **13.72** | 13.7 | -0.18 | 17,110 | 站内+chunirec |
| Summer is over | MAS | 13.8 | **13.72** | 13.7 | -0.08 | 14,723 | 站内+chunirec |
| 最愛テトラグラマトン | MAS | 13.7 | **13.72** | 13.7 | +0.02 | 15,655 | 站内+chunirec |
| 【東方ニコカラ】秘神マターラ feat.魂音泉【IOSYS】 | MAS | 13.7 | **13.72** | 13.7 | +0.02 | 14,179 | 站内+chunirec |
| E.V.E `[日服]` | EXP | 13.7 | **13.72** | 13.7 | +0.02 | 1,008 | 站外(ChuniSupport) |
| PRIVATE SERVICE | MAS | 13.5 | **13.72** | 13.7 | +0.22 | 13,079 | 站内+chunirec |
| 物凄い勢いでけーねが物凄いうた | ULT | 13.5 | **13.72** | 13.7 | +0.22 | 9,240 | 站内+chunirec |
| 創世のコンツェルティーナ | MAS | 13.4 | **13.72** | 13.7 | +0.32 | 14,440 | 站内+chunirec |
| A c i - L | EXP | 13.3 | **13.72** | 13.7 | +0.42 | 1,757 | 站内+chunirec |
| サドマミホリック | MAS | 14.2 | **13.71** | 13.7 | -0.49 | 31,424 | 站内+CS+chunirec |
| インパアフェクシオン・ホワイトガアル | MAS | 14.1 | **13.71** | 13.7 | -0.39 | 23,795 | 站内+CS+chunirec |
| KiLLKiSS `[日服]` | MAS | 14.0 | **13.71** | 13.7 | -0.29 | 8,499 | 站外(chunirec) |
| 輪廻転生 `[日服]` | MAS | 13.8 | **13.71** | 13.7 | -0.09 | 16,732 | 站外(chunirec) |
| ももいろの鍵 | MAS | 13.8 | **13.71** | 13.7 | -0.09 | 9,765 | 站内+chunirec |
| CO5M1C R4ILR0AD | MAS | 14.1 | **13.70** | 13.7 | -0.40 | 24,792 | 站内+CS+chunirec |
| ヒバナ `[日服]` | ULT | 14.0 | **13.70** | 13.7 | -0.30 | 20,209 | 站外(CS+chunirec) |
| I'll make you Super Rock Star | MAS | 14.0 | **13.70** | 13.7 | -0.30 | 17,603 | 站内+CS+chunirec |
| 愛包ダンスホール | ULT | 14.0 | **13.70** | 13.7 | -0.30 | 13,223 | 站内+chunirec |
| Steamed on the Beat | MAS | 14.0 | **13.70** | 13.7 | -0.30 | 9,093 | 站内+chunirec |
| ケモノガル | MAS | 13.8 | **13.70** | 13.7 | -0.10 | 14,713 | 站内+chunirec |
| 純情-SAKURA- `[日服]` | MAS | 13.5 | **13.70** | 13.7 | +0.20 | 15,250 | 站外(chunirec) |
| ローリンガール | MAS | 13.4 | **13.70** | 13.7 | +0.30 | 16,201 | 站内+chunirec |
| Cinderella Story [BlackY Remix] | MAS | 14.1 | **13.69** | 13.7 | -0.41 | 14,474 | 站内+chunirec |
| ロキ | ULT | 14.0 | **13.69** | 13.7 | -0.31 | 8,788 | 站内+chunirec |
| 宵闇の月に抱かれて | MAS | 14.0 | **13.69** | 13.7 | -0.31 | 18,803 | 站内+CS+chunirec |
| POTENTIAL | EXP | 14.0 | **13.69** | 13.7 | -0.31 | 25,153 | 站内+CS+chunirec |
| I Wanna | EXP | 14.0 | **13.69** | 13.7 | -0.31 | 9,840 | 站内+chunirec |
| パームカルマ | MAS | 13.9 | **13.69** | 13.7 | -0.21 | 14,278 | 站内+chunirec |
| Stellar Stellar `[日服]` | MAS | 13.9 | **13.69** | 13.7 | -0.21 | 12,479 | 站外(chunirec) |
| ありふれたせかいせいふく | MAS | 13.9 | **13.69** | 13.7 | -0.21 | 9,338 | 站内+chunirec |
| 崩壊歌姫 -disruptive diva- | MAS | 13.8 | **13.69** | 13.7 | -0.11 | 10,246 | 站内+chunirec |
| 本能的 Survivor | MAS | 13.8 | **13.69** | 13.7 | -0.11 | 7,179 | 站内+chunirec |
| SUPER AMBULANCE | EXP | 13.5 | **13.69** | 13.7 | +0.19 | 5,359 | 站内+chunirec |
| The Pursuit of Speed | MAS | 13.4 | **13.69** | 13.7 | +0.29 | 13,325 | 站内+chunirec |
| ウルガレオン | EXP | 13.3 | **13.69** | 13.7 | +0.39 | 2,421 | 站内+chunirec |
| ストリーミングハート | ULT | 14.1 | **13.68** | 13.7 | -0.42 | 8,381 | 站内+chunirec |
| XING | MAS | 13.7 | **13.68** | 13.7 | -0.02 | 8,165 | 站内+chunirec |
| Poppin' Dream | MAS | 13.7 | **13.68** | 13.7 | -0.02 | 8,320 | 站内+chunirec |
| Sakura Fubuki | MAS | 13.3 | **13.68** | 13.7 | +0.38 | 16,172 | 站内+chunirec |
| Campus mode!! `[日服]` | ULT | 14.1 | **13.67** | 13.7 | -0.43 | 4,928 | 站外(chunirec) |
| GRÄNDIR | MAS | 13.8 | **13.67** | 13.7 | -0.13 | 8,936 | 站内+chunirec |
| Beautiful Future | MAS | 13.7 | **13.67** | 13.7 | -0.03 | 7,904 | 站内+chunirec |
| Superbia | EXP | 13.5 | **13.67** | 13.7 | +0.17 | 4,853 | 站内+chunirec |
| Survive | MAS | 13.8 | **13.66** | 13.7 | -0.14 | 7,639 | 站内+chunirec |
| PEACE BREAKER `[日服]` | EXP | 13.8 | **13.66** | 13.7 | -0.14 | 388 | 站外(ChuniSupport) |
| JULIAN | MAS | 13.7 | **13.66** | 13.7 | -0.04 | 13,866 | 站内+chunirec |
| EXECUTOR | MAS | 13.7 | **13.66** | 13.7 | -0.04 | 13,649 | 站内+chunirec |
| 封焔の135秒 | EXP | 13.7 | **13.66** | 13.7 | -0.04 | 14,915 | 站内+chunirec |
| 幾望の月 | MAS | 13.6 | **13.66** | 13.7 | +0.06 | 23,609 | 站内+CS+chunirec |
| ずんだシェイキング `[日服]` | MAS | 13.6 | **13.66** | 13.7 | +0.06 | 7,062 | 站外(chunirec) |
| G e n g a o z o | EXP | 13.5 | **13.66** | 13.7 | +0.16 | 16,221 | 站内+chunirec |
| LAMIA | EXP | 14.1 | **13.65** | 13.6 | -0.45 | 19,135 | 站内+CS+chunirec |
| ガチ恋ラビリンス | MAS | 14.0 | **13.65** | 13.7 | -0.35 | 22,064 | 站内+CS+chunirec |
| Chasing destiny `[日服]` | MAS | 14.0 | **13.65** | 13.7 | -0.35 | 5,625 | 站外(chunirec) |
| 碧き孤島のアングゥィス | MAS | 13.8 | **13.65** | 13.7 | -0.15 | 15,921 | 站内+chunirec |
| ウサテイ | MAS | 13.8 | **13.65** | 13.6 | -0.15 | 20,773 | 站内+CS+chunirec |
| Axium Crisis | MAS | 13.7 | **13.65** | 13.6 | -0.05 | 27,800 | 站内+CS+chunirec |
| Opfer | EXP | 13.7 | **13.65** | 13.6 | -0.05 | 14,413 | 站内+chunirec |
| アンヘル | MAS | 13.7 | **13.65** | 13.6 | -0.05 | 16,771 | 站内+chunirec |
| 酔いどれ知らず | MAS | 13.7 | **13.65** | 13.7 | -0.05 | 17,254 | 站内+CS+chunirec |
| oboro `[日服]` | MAS | 13.7 | **13.65** | 13.6 | -0.05 | 627 | 站外(ChuniSupport) |
| ETERNAL DRAIN | MAS | 13.5 | **13.65** | 13.7 | +0.15 | 14,664 | 站内+chunirec |
| No Life Queen [DJ Command Remix] | MAS | 13.4 | **13.65** | 13.7 | +0.25 | 12,014 | 站内+chunirec |
| Desperado Waltz | EXP | 13.3 | **13.65** | 13.6 | +0.35 | 3,146 | 站内+chunirec |
| BOKUTO | MAS | 14.0 | **13.64** | 13.6 | -0.36 | 27,611 | 站内+CS+chunirec |
| デンパラダイム | MAS | 14.0 | **13.64** | 13.6 | -0.36 | 22,688 | 站内+CS+chunirec |
| Rule the World!! | MAS | 14.0 | **13.64** | 13.6 | -0.36 | 20,520 | 站内+CS+chunirec |
| Life is PIANO | MAS | 13.8 | **13.64** | 13.6 | -0.16 | 15,200 | 站内+chunirec |
| アンドロイドガール | MAS | 13.7 | **13.64** | 13.6 | -0.06 | 20,772 | 站内+CS+chunirec |
| Her Majesty `[日服]` | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 13,395 | 站外(chunirec) |
| ドルオタ忍道！楠子ノ巻 | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 13,718 | 站内+chunirec |
| 絶対トキメキデリバリー | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 15,281 | 站内+chunirec |
| 無間嫉妬劇場『666』 | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 12,368 | 站内+chunirec |
| カオスが極まる | MAS | 13.5 | **13.64** | 13.6 | +0.14 | 8,466 | 站内+chunirec |
| Here We Go | MAS | 13.9 | **13.63** | 13.6 | -0.27 | 18,807 | 站内+CS+chunirec |
| 一世嬉遊曲‐ディヴェルティメント‐ | MAS | 13.8 | **13.63** | 13.6 | -0.17 | 13,230 | 站内+chunirec |
| カゲロウデイズ | MAS | 13.8 | **13.63** | 13.6 | -0.17 | 23,734 | 站内+CS+chunirec |
| 《種子》 ～ Set You Free | MAS | 13.8 | **13.63** | 13.6 | -0.17 | 13,607 | 站内+chunirec |
| リ・フィクション・O | EXP | 13.8 | **13.63** | 13.6 | -0.17 | 4,449 | 站内+chunirec |
| Rhythmic Ride | MAS | 13.8 | **13.63** | 13.6 | -0.17 | 6,806 | 站内+chunirec |
| STAGER | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 16,117 | 站内+chunirec |
| Servant of Love | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 14,380 | 站内+chunirec |
| Energy Booster ～ 上海紅茶館 | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 15,906 | 站内+chunirec |
| I'm so Happy | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 15,932 | 站内+chunirec |
| 偉大なる悪魔は実は大天使パトラちゃん様なのだ！ `[日服]` | MAS | 13.7 | **13.63** | 13.6 | -0.07 | 3,396 | 站外(ChuniSupport) |
| Hyperion | MAS | 13.5 | **13.63** | 13.6 | +0.13 | 14,570 | 站内+chunirec |
| Papyrus | MAS | 13.5 | **13.63** | 13.6 | +0.13 | 12,533 | 站内+chunirec |
| Find Your One Way `[日服]` | MAS | 14.0 | **13.62** | 13.6 | -0.38 | 3,009 | 站外(ChuniSupport) |
| サンシャインサマー☆夏期講習 | MAS | 13.9 | **13.62** | 13.6 | -0.28 | 14,625 | 站内+chunirec |
| We Are Us(IOSYS TRAX Remix) | MAS | 13.9 | **13.62** | 13.6 | -0.28 | 7,638 | 站内+chunirec |
| キミとボクへの葬送歌 | EXP | 13.9 | **13.62** | 13.6 | -0.28 | 5,511 | 站内+chunirec |
| 正体判明ネームレスガール | MAS | 13.8 | **13.62** | 13.6 | -0.18 | 11,579 | 站内+chunirec |
| 《混乱》 ～ Muspell | MAS | 13.7 | **13.62** | 13.6 | -0.08 | 15,931 | 站内+chunirec |
| Secret Sleuth | MAS | 13.7 | **13.62** | 13.6 | -0.08 | 12,680 | 站内+chunirec |
| Hainuwele | EXP | 13.7 | **13.62** | 13.6 | -0.08 | 12,851 | 站内+chunirec |
| Blazing Break | MAS | 13.6 | **13.62** | 13.6 | +0.02 | 15,814 | 站内+chunirec |
| 初音天地開闢神話 | EXP | 13.6 | **13.62** | 13.6 | +0.02 | 16,732 | 站内+CS+chunirec |
| Honey Bear `[日服]` | MAS | 13.6 | **13.62** | 13.6 | +0.02 | 1,903 | 站外(ChuniSupport) |
| 《散華》 ～ EMBARK | MAS | 13.4 | **13.61** | 13.6 | +0.21 | 9,490 | 站内+chunirec |
| La Flesvelka | MAS | 13.3 | **13.61** | 13.6 | +0.31 | 14,573 | 站内+chunirec |
| 晴る | ULT | 14.1 | **13.60** | 13.6 | -0.50 | 13,385 | 站内+chunirec |
| 小悪魔の遊園地 | EXP | 13.5 | **13.60** | 13.6 | +0.10 | 12,080 | 站内+chunirec |
| 最愛人生ランナー `[日服]` | MAS | 13.5 | **13.60** | 13.6 | +0.10 | 6,397 | 站外(chunirec) |
| マシンガンポエムドール | EXP | 13.8 | **13.59** | 13.6 | -0.21 | 14,745 | 站内+CS+chunirec |
| ゴーストルール | MAS | 13.7 | **13.59** | 13.6 | -0.11 | 28,092 | 站内+CS+chunirec |
| アンクローズ・ヒューマン | MAS | 13.7 | **13.59** | 13.6 | -0.11 | 13,402 | 站内+chunirec |
| ラビットホール | MAS | 13.7 | **13.59** | 13.6 | -0.11 | 11,194 | 站内+chunirec |
| Tachy∅n `[日服]` | EXP | 13.7 | **13.59** | 13.6 | -0.11 | 1,422 | 站外(ChuniSupport) |
| 黒塗り世界宛て書簡 | MAS | 13.6 | **13.59** | 13.6 | -0.01 | 9,703 | 站内+chunirec |
| Armageddon | EXP | 13.3 | **13.59** | 13.6 | +0.29 | 7,302 | 站内+chunirec |
| アニマル | MAS | 13.3 | **13.59** | 13.6 | +0.29 | 14,350 | 站内+chunirec |
| Crimson Phoenix | EXP | 13.1 | **13.59** | 13.6 | +0.49 | 5,558 | 站内+chunirec |
| ドーナツホール `[日服]` | ULT | 14.0 | **13.58** | 13.6 | -0.42 | 2,861 | 站外(ChuniSupport) |
| 彩祭ワンダーワン！ `[日服]` | MAS | 14.0 | **13.58** | 13.6 | -0.42 | 5,203 | 站外(chunirec) |
| キラメケ→Shoot it Now! | MAS | 13.9 | **13.58** | 13.6 | -0.32 | 22,343 | 站内+CS+chunirec |
| World Vanquisher | EXP | 13.8 | **13.58** | 13.6 | -0.22 | 26,660 | 站内+CS+chunirec |
| あいのうた | MAS | 13.6 | **13.58** | 13.6 | -0.02 | 10,275 | 站内+chunirec |
| The Cursed Doll `[日服]` | MAS | 13.6 | **13.58** | 13.6 | -0.02 | 709 | 站外(ChuniSupport) |
| イロトリドリのメロディ | MAS | 13.5 | **13.58** | 13.6 | +0.08 | 15,533 | 站内+chunirec |
| Bang Babang Bang!!! | MAS | 13.8 | **13.57** | 13.6 | -0.23 | 14,378 | 站内+chunirec |
| 僕達のギャグマンガ日和 `[日服]` | MAS | 13.8 | **13.57** | 13.6 | -0.23 | 3,769 | 站外(chunirec) |
| ROAD TO DREAM | MAS | 13.7 | **13.57** | 13.6 | -0.13 | 15,507 | 站内+chunirec |
| BUCHiGiRE Berserker | EXP | 13.7 | **13.57** | 13.6 | -0.13 | 12,489 | 站内+CS+chunirec |
| ウニの歌(Nanoru Naganai Remix) `[日服]` | EXP | 13.7 | **13.57** | 13.6 | -0.13 | 1,168 | 站外(ChuniSupport) |
| ジャンキーナイトタウンオーケストラ | MAS | 13.4 | **13.57** | 13.6 | +0.17 | 13,621 | 站内+chunirec |
| ボッカデラベリタ | MAS | 13.2 | **13.57** | 13.6 | +0.37 | 12,950 | 站内+chunirec |
| Cryogenic `[日服]` | MAS | 14.0 | **13.56** | 13.6 | -0.44 | 4,598 | 站外(ChuniSupport) |
| エンドマークに希望と涙を添えて ～イロドリミドリアレンジ～ | MAS | 13.8 | **13.56** | 13.6 | -0.24 | 24,487 | 站内+CS+chunirec |
| グリーンライツ・セレナーデ | MAS | 13.8 | **13.56** | 13.6 | -0.24 | 24,836 | 站内+CS+chunirec |
| -OutsideR:RequieM- | MAS | 13.7 | **13.56** | 13.6 | -0.14 | 15,109 | 站内+chunirec |
| Funny Funky Freaky | MAS | 13.7 | **13.56** | 13.6 | -0.14 | 13,285 | 站内+chunirec |
| 匿名M | MAS | 13.4 | **13.56** | 13.6 | +0.16 | 9,126 | 站内+chunirec |
| Phantom Crisis `[日服]` | EXP | 14.1 | **13.55** | 13.5 | -0.55 | 3,673 | 站外(chunirec) |
| DESTRUCTION 3,2,1 `[日服]` | EXP | 14.1 | **13.55** | 13.6 | -0.55 | 2,981 | 站外(chunirec) |
| イーヴィルガール | MAS | 14.0 | **13.55** | 13.5 | -0.45 | 10,938 | 站内+chunirec |
| DAZZLING♡SEASON | MAS | 13.8 | **13.55** | 13.5 | -0.25 | 14,557 | 站内+chunirec |
| ここからはじまるプロローグ。 | MAS | 13.7 | **13.55** | 13.5 | -0.15 | 15,823 | 站内+chunirec |
| Fantasm | MAS | 13.6 | **13.55** | 13.5 | -0.05 | 13,122 | 站内+chunirec |
| Last Moments | MAS | 13.5 | **13.55** | 13.6 | +0.05 | 13,754 | 站内+chunirec |
| レトロマニア狂想曲 | MAS | 13.5 | **13.55** | 13.5 | +0.05 | 14,834 | 站内+chunirec |
| トウキョウ・シャンディ・ランデヴ feat. 花譜, ツミキ `[日服]` | MAS | 13.3 | **13.55** | 13.6 | +0.25 | 10,818 | 站外(chunirec) |
| 疾走あんさんぶる | MAS | 13.9 | **13.54** | 13.5 | -0.36 | 23,227 | 站内+CS+chunirec |
| 単位がない！ | MAS | 13.9 | **13.54** | 13.5 | -0.36 | 9,545 | 站内+chunirec |
| 〚献身〛 ～Paradox of Choice | EXP | 13.8 | **13.54** | 13.5 | -0.26 | 3,380 | 站内+chunirec |
| 華麗なる死闘 | MAS | 13.6 | **13.54** | 13.5 | -0.06 | 12,290 | 站内+chunirec |
| とびだせ！TO THE COSMIC!! | MAS | 13.5 | **13.54** | 13.5 | +0.04 | 15,240 | 站内+chunirec |
| Here the Our MIRAI! | MAS | 13.5 | **13.54** | 13.5 | +0.04 | 5,619 | 站内+chunirec |
| モ°ルモ°ル | EXP | 13.4 | **13.54** | 13.5 | +0.14 | 8,007 | 站内+CS+chunirec |
| ZegalltA | EXP | 13.1 | **13.54** | 13.5 | +0.44 | 3,925 | 站内+chunirec |
| 千本桜 `[日服]` | ULT | 13.7 | **13.53** | 13.5 | -0.17 | 9,692 | 站外(chunirec) |
| SUPER RESULT BEAT vol.1 | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 13,757 | 站内+chunirec |
| 多重未来のカルテット -Quartet Theme- | MAS | 13.7 | **13.53** | 13.5 | -0.17 | 9,766 | 站内+chunirec |
| 札付きのワル　～マイケルのうた～ | MAS | 13.6 | **13.53** | 13.5 | -0.07 | 12,621 | 站内+chunirec |
| 異星にいこうね | MAS | 13.2 | **13.53** | 13.5 | +0.33 | 11,148 | 站内+chunirec |
| ミリオン／ワンズ | MAS | 13.7 | **13.52** | 13.5 | -0.18 | 14,927 | 站内+chunirec |
| エキセントリックコンコン | MAS | 13.7 | **13.52** | 13.5 | -0.18 | 13,527 | 站内+chunirec |
| はたてのバッコイ殺人事件 | MAS | 13.7 | **13.52** | 13.5 | -0.18 | 11,130 | 站内+chunirec |
| GranFatalité | MAS | 13.6 | **13.52** | 13.5 | -0.08 | 13,173 | 站内+chunirec |
| JET | ULT | 13.5 | **13.52** | 13.5 | +0.02 | 9,571 | 站内+chunirec |
| 010 | MAS | 13.5 | **13.52** | 13.5 | +0.02 | 13,255 | 站内+chunirec |
| 《最愛》 ～ Curse | MAS | 13.5 | **13.52** | 13.5 | +0.02 | 16,007 | 站内+chunirec |
| 新人類 | MAS | 13.5 | **13.52** | 13.5 | +0.02 | 7,751 | 站内+chunirec |
| ヴィラン | MAS | 13.2 | **13.52** | 13.5 | +0.32 | 13,367 | 站内+chunirec |
| あいたい星人 | MAS | 13.2 | **13.52** | 13.5 | +0.32 | 7,793 | 站内+chunirec |
| Crawler / Flyer `[日服]` | MAS | 13.7 | **13.51** | 13.5 | -0.19 | 10,370 | 站外(chunirec) |
| 夜咄ディセイブ | MAS | 13.5 | **13.51** | 13.5 | +0.01 | 21,208 | 站内+CS+chunirec |
| 命に嫌われている | MAS | 13.4 | **13.51** | 13.5 | +0.11 | 20,232 | 站内+CS+chunirec |
| しゅわスパ大作戦☆ | MAS | 13.4 | **13.51** | 13.5 | +0.11 | 12,187 | 站内+chunirec |
| Reach For The Stars | MAS | 13.1 | **13.51** | 13.5 | +0.41 | 13,853 | 站内+chunirec |
| 人生リセットボタン | MAS | 13.8 | **13.50** | 13.5 | -0.30 | 25,666 | 站内+CS+chunirec |
| 花弁、それにまつわる音声 `[日服]` | MAS | 13.6 | **13.50** | 13.5 | -0.10 | 2,912 | 站外(ChuniSupport) |
| RE:UNION -Duo Blade Against- `[日服]` | EXP | 13.6 | **13.50** | 13.5 | -0.10 | 1,563 | 站外(ChuniSupport) |
| 名も無い鳥 | MAS | 13.4 | **13.50** | 13.5 | +0.10 | 14,343 | 站内+chunirec |
| D✪N’T ST✪P R✪CKIN’ ～[✪_✪] MIX～ | MAS | 13.3 | **13.50** | 13.5 | +0.20 | 13,368 | 站内+chunirec |
| Lapis | MAS | 13.1 | **13.50** | 13.5 | +0.40 | 16,011 | 站内+chunirec |

### Lv.13 拟合区（13.00 – 13.49）（共 322 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| AstrøNotes. | EXP | 13.6 | **13.49** | 13.5 | -0.11 | 8,419 | 站内+CS+chunirec |
| TEmPTaTiON | EXP | 13.5 | **13.49** | 13.5 | -0.01 | 12,975 | 站内+chunirec |
| チルノおかんのさいきょう☆バイブスごはん | MAS | 13.4 | **13.49** | 13.5 | +0.09 | 12,923 | 站内+chunirec |
| メズマライザー | MAS | 13.3 | **13.49** | 13.5 | +0.19 | 13,825 | 站内+chunirec |
| エンヴィキャットウォーク | MAS | 13.2 | **13.49** | 13.5 | +0.29 | 14,536 | 站内+chunirec |
| 風仁雷仁 | MAS | 13.2 | **13.49** | 13.5 | +0.29 | 14,564 | 站内+chunirec |
| ロストワンの号哭 | MAS | 13.0 | **13.49** | 13.5 | +0.49 | 26,573 | 站内+CS+chunirec |
| The ether | MAS | 13.0 | **13.49** | 13.5 | +0.49 | 18,976 | 站内+chunirec |
| Tuatha Dé Danann | EXP | 14.0 | **13.48** | 13.5 | -0.52 | 12,174 | 站内+CS+chunirec |
| Floating Darkness | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 13,086 | 站内+chunirec |
| みなえをチェック！ | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 14,372 | 站内+chunirec |
| モノクロトワイライト | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 14,866 | 站内+chunirec |
| リレイアウター `[日服]` | MAS | 13.7 | **13.48** | 13.5 | -0.22 | 9,295 | 站外(chunirec) |
| ぽっぴっぽー | MAS | 13.6 | **13.48** | 13.5 | -0.12 | 16,289 | 站内+CS+chunirec |
| Blows Up Everything | EXP | 13.6 | **13.48** | 13.5 | -0.12 | 8,906 | 站内+CS+chunirec |
| ドーナツホール | MAS | 13.4 | **13.48** | 13.5 | +0.08 | 23,014 | 站内+CS+chunirec |
| Lover's Trick | MAS | 13.4 | **13.48** | 13.5 | +0.08 | 16,124 | 站内+chunirec |
| 超MANJIラッシュ `[日服]` | EXP | 13.2 | **13.48** | 13.5 | +0.28 | 1,278 | 站外(chunirec) |
| 言ノ葉カルマ | MAS | 13.0 | **13.48** | 13.5 | +0.48 | 21,637 | 站内+CS+chunirec |
| FLOWER | MAS | 13.0 | **13.48** | 13.5 | +0.48 | 24,107 | 站内+CS+chunirec |
| 閃鋼のブリューナク | EXP | 13.5 | **13.47** | 13.5 | -0.03 | 13,399 | 站内+chunirec |
| Linked Tune `[日服]` | MAS | 13.5 | **13.47** | 13.5 | -0.03 | 3,082 | 站外(ChuniSupport) |
| Infantoon Fantasy | MAS | 13.0 | **13.47** | 13.5 | +0.47 | 22,566 | 站内+CS+chunirec |
| Burn!!! | MAS | 14.0 (国14.1) | **13.46** | 13.5 | -0.54 | 8,845 | 站内+chunirec |
| ヒバナ `[日服]` | MAS | 13.7 | **13.46** | 13.5 | -0.24 | 29,222 | 站外(CS+chunirec) |
| Burning Hearts ～炎のANGEL～ | MAS | 13.5 | **13.46** | 13.5 | -0.04 | 12,254 | 站内+chunirec |
| ライトスピード・デイズ | MAS | 13.5 | **13.46** | 13.5 | -0.04 | 15,156 | 站内+chunirec |
| お空のニュークリアフュージョン道場 | MAS | 13.5 | **13.46** | 13.5 | -0.04 | 9,028 | 站内+chunirec |
| Alexandrite | EXP | 13.4 | **13.46** | 13.5 | +0.06 | 3,924 | 站内+chunirec |
| とーきょー全域★アキハバラ？ | MAS | 13.2 | **13.46** | 13.5 | +0.26 | 19,991 | 站内+CS+chunirec |
| 《偏愛》 ～ Shattered Memories | EXP | 13.0 | **13.46** | 13.5 | +0.46 | 5,933 | 站内+chunirec |
| Starlight★Limited `[日服]` | MAS | 14.0 | **13.45** | 13.4 | -0.55 | 4,217 | 站外(chunirec) |
| カモンゴー！ | MAS | 13.8 | **13.45** | 13.4 | -0.35 | 9,661 | 站内+chunirec |
| Rendezvous | MAS | 13.5 | **13.45** | 13.4 | -0.05 | 16,026 | 站内+chunirec |
| コメクエスト | MAS | 13.5 | **13.45** | 13.5 | -0.05 | 9,061 | 站内+chunirec |
| ブタサンダー | MAS | 13.3 | **13.45** | 13.4 | +0.15 | 7,955 | 站内+chunirec |
| The Concept of Love | MAS | 13.2 | **13.45** | 13.5 | +0.25 | 11,914 | 站内+chunirec |
| HeinousЯeaper | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,517 | 站内+chunirec |
| OUTRAGE `[日服]` | EXP | 14.0 | **13.44** | 13.4 | -0.56 | 6,319 | 站外(chunirec) |
| Metaverse Do Be Like This `[日服]` | EXP | 13.6 | **13.44** | 13.4 | -0.16 | 357 | 站外(ChuniSupport) |
| まにまに | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 8,678 | 站内+chunirec |
| One with One (Eden ver.) `[日服]` | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 6,033 | 站外(chunirec) |
| キスキツネ `[日服]` | MAS | 13.5 | **13.44** | 13.4 | -0.06 | 3,411 | 站外(ChuniSupport) |
| 魔法に照らされたアンコール `[日服]` | MAS | 13.4 | **13.44** | 13.4 | +0.04 | 8,184 | 站外(chunirec) |
| ヒビカセ `[日服]` | MAS | 13.3 | **13.44** | 13.4 | +0.14 | 21,193 | 站外(CS+chunirec) |
| 地獄の端にて君を待つ | MAS | 13.3 | **13.44** | 13.4 | +0.14 | 13,719 | 站内+chunirec |
| ブリキノダンス `[日服]` | MAS | 13.1 | **13.44** | 13.4 | +0.34 | 21,986 | 站外(CS+chunirec) |
| 一触即発☆禅ガール | MAS | 13.0 | **13.44** | 13.4 | +0.44 | 20,501 | 站内+CS+chunirec |
| Jack the GAME | MAS | 13.8 | **13.43** | 13.4 | -0.37 | 18,061 | 站内+CS+chunirec |
| Say A Vengeance | MAS | 13.7 | **13.43** | 13.4 | -0.27 | 15,834 | 站内+chunirec |
| 絶対にチョコミントを食べるアオイチャン | MAS | 13.7 | **13.43** | 13.4 | -0.27 | 19,820 | 站内+CS+chunirec |
| Catch Me If You Can | MAS | 13.5 | **13.43** | 13.4 | -0.07 | 8,649 | 站内+chunirec |
| 恋せよ乙女！ `[日服]` | MAS | 13.5 | **13.43** | 13.4 | -0.07 | 3,290 | 站外(ChuniSupport) |
| Strange Love | EXP | 13.7 | **13.42** | 13.4 | -0.28 | 12,949 | 站内+CS+chunirec |
| ダイダイダイダイダイキライ `[日服]` | MAS | 13.5 | **13.42** | 13.4 | -0.08 | 3,806 | 站外(ChuniSupport) |
| Vampire | MAS | 13.4 | **13.42** | 13.4 | +0.02 | 14,682 | 站内+chunirec |
| the EmpErroR | EXP | 13.4 | **13.42** | 13.4 | +0.02 | 11,855 | 站内+chunirec |
| Anemone | ULT | 13.1 | **13.42** | 13.4 | +0.32 | 10,685 | 站内+chunirec |
| My Dearest Song | MAS | 13.1 | **13.42** | 13.4 | +0.32 | 14,786 | 站内+chunirec |
| 魔法少女とチョコレゐト `[日服]` | MAS | 13.0 | **13.42** | 13.4 | +0.42 | 14,061 | 站外(chunirec) |
| Everything For A Reason | MAS | 13.7 | **13.41** | 13.4 | -0.29 | 12,370 | 站内+chunirec |
| ザムザ | MAS | 13.7 | **13.41** | 13.4 | -0.29 | 8,289 | 站内+chunirec |
| Valsqotch | EXP | 13.5 | **13.41** | 13.4 | -0.09 | 9,313 | 站内+CS+chunirec |
| 舞高最強ドリームセッション!!!!! ～180秒一曲勝負～ | MAS | 13.4 | **13.41** | 13.4 | +0.01 | 9,923 | 站内+chunirec |
| Invisible Frenzy | EXP | 13.3 | **13.41** | 13.4 | +0.11 | 6,184 | 站内+chunirec |
| SILENT BLUE | EXP | 13.3 | **13.41** | 13.4 | +0.11 | 1,834 | 站内+chunirec |
| Nhelv | EXP | 13.0 | **13.41** | 13.4 | +0.41 | 9,635 | 站内+chunirec |
| 狂命 `[日服]` | EXP | 13.5 | **13.40** | 13.4 | -0.10 | 934 | 站外(ChuniSupport) |
| 奇々解体 `[日服]` | MAS | 13.4 | **13.40** | 13.4 | 0.00 | 2,171 | 站外(ChuniSupport) |
| ゴーゴー幽霊船 | MAS | 13.3 | **13.40** | 13.4 | +0.10 | 15,555 | 站内+chunirec |
| 脳天直撃 | EXP | 13.3 | **13.40** | 13.4 | +0.10 | 7,931 | 站内+chunirec |
| 儚きもの人間 | MAS | 13.2 | **13.40** | 13.4 | +0.20 | 14,023 | 站内+chunirec |
| 妖怪ですから `[日服]` | MAS | 13.2 | **13.40** | 13.4 | +0.20 | 11,786 | 站外(chunirec) |
| 群青シグナル | MAS | 13.8 | **13.39** | 13.4 | -0.41 | 6,755 | 站内+chunirec |
| MeteorSnow | EXP | 13.7 | **13.39** | 13.4 | -0.31 | 9,169 | 站内+chunirec |
| ΩΩPARTS | EXP | 13.6 | **13.39** | 13.4 | -0.21 | 8,489 | 站内+chunirec |
| ちゅんちゅちゅチューン | MAS | 13.3 | **13.39** | 13.4 | +0.09 | 14,126 | 站内+chunirec |
| チルノのパーフェクトさんすう教室 | MAS | 12.9 | **13.39** | 13.4 | +0.49 | 24,539 | 站内+CS+chunirec |
| ドキドキDREAM!!! | ULT | 13.8 | **13.38** | 13.4 | -0.42 | 6,439 | 站内+chunirec |
| 天ノ弱 | ULT | 13.7 | **13.38** | 13.4 | -0.32 | 9,360 | 站内+chunirec |
| folern | EXP | 13.7 | **13.38** | 13.4 | -0.32 | 17,103 | 站内+chunirec |
| Make Up Your World feat. キョンシーのCiちゃん & らっぷびと | MAS | 13.3 | **13.38** | 13.4 | +0.08 | 7,722 | 站内+chunirec |
| 厨病激発ボーイ `[日服]` | MAS | 13.2 | **13.38** | 13.4 | +0.18 | 13,750 | 站外(chunirec) |
| 轆轤首 `[日服]` | EXP | 13.9 | **13.37** | 13.4 | -0.53 | 3,808 | 站外(chunirec) |
| Kattobi舞高Riders | MAS | 13.7 | **13.37** | 13.4 | -0.33 | 13,164 | 站内+chunirec |
| 愛のシンギュラリティ | MAS | 13.7 | **13.37** | 13.4 | -0.33 | 13,036 | 站内+chunirec |
| macrocosmos | EXP | 13.3 | **13.37** | 13.4 | +0.07 | 13,999 | 站内+chunirec |
| 光線チューニング ～なずな妄想海フェスイメージトレーニングVer.～ | MAS | 13.3 | **13.37** | 13.4 | +0.07 | 15,817 | 站内+chunirec |
| 緋色のDance | MAS | 13.0 (国12.6) | **13.37** | 13.4 | +0.37 | 14,693 | 站内+chunirec |
| Fallin' Darlin' Rollin' | MAS | 13.0 | **13.37** | 13.4 | +0.37 | 10,199 | 站内+chunirec |
| ばかみたい【Taxi Driver Edition】 | MAS | 13.0 | **13.37** | 13.4 | +0.37 | 9,335 | 站内+chunirec |
| X.Y.Z. | MAS | 13.0 | **13.37** | 13.4 | +0.37 | 7,172 | 站内+chunirec |
| ラヴィ | MAS | 13.0 | **13.37** | 13.4 | +0.37 | 9,428 | 站内+chunirec |
| Auxesia | MAS | 13.4 | **13.36** | 13.4 | -0.04 | 21,494 | 站内+CS+chunirec |
| We Are Us | MAS | 13.4 | **13.36** | 13.4 | -0.04 | 13,391 | 站内+chunirec |
| The Music of Violent Eating `[日服]` | EXP | 13.4 | **13.36** | 13.4 | -0.04 | 1,446 | 站外(chunirec) |
| 生きる | MAS | 13.1 | **13.36** | 13.4 | +0.26 | 13,519 | 站内+chunirec |
| Acid God | EXP | 13.9 | **13.35** | 13.3 | -0.55 | 7,498 | 站内+chunirec |
| 宿星審判 | EXP | 13.8 | **13.35** | 13.3 | -0.45 | 22,630 | 站内+CS+chunirec |
| デスパレイト | MAS | 13.6 | **13.35** | 13.3 | -0.25 | 5,126 | 站内+chunirec |
| アナタニナルノ | MAS | 13.4 | **13.35** | 13.3 | -0.05 | 12,804 | 站内+chunirec |
| チュウニペンギンのテーマ～左下より愛をこめて～ `[日服]` | EXP | 13.3 | **13.35** | 13.4 | +0.05 | 2,114 | 站外(ChuniSupport) |
| ここで一席！　Oshama Scramble! | MAS | 13.1 | **13.35** | 13.4 | +0.25 | 16,002 | 站内+chunirec |
| DDDD | MAS | 13.0 | **13.35** | 13.3 | +0.35 | 13,437 | 站内+chunirec |
| Pre Paid Pog Punk Panic | EXP | 13.0 | **13.35** | 13.3 | +0.35 | 4,365 | 站内+chunirec |
| キュートなカノジョ | MAS | 13.0 | **13.35** | 13.4 | +0.35 | 11,309 | 站内+chunirec |
| LibrariA | EXP | 13.0 | **13.35** | 13.4 | +0.35 | 2,280 | 站内+chunirec |
| 携帯恋話 | MAS | 13.7 | **13.34** | 13.3 | -0.36 | 19,844 | 站内+CS+chunirec |
| Latent Kingdom | EXP | 13.4 | **13.34** | 13.3 | -0.06 | 3,570 | 站内+chunirec |
| 任せてJC陰陽師☆八雲ちゃん | MAS | 13.3 | **13.34** | 13.3 | +0.04 | 11,509 | 站内+chunirec |
| ÅMARA (大未来電脳) | EXP | 13.3 | **13.34** | 13.3 | +0.04 | 3,943 | 站内+chunirec |
| Starlight Vision | MAS | 13.2 | **13.34** | 13.3 | +0.14 | 14,700 | 站内+chunirec |
| Club Ibuki in Break All | MAS | 13.2 | **13.34** | 13.3 | +0.14 | 14,154 | 站内+chunirec |
| デリヘル呼んだら君が来た `[日服]` | MAS | 13.0 | **13.34** | 13.3 | +0.34 | 13,949 | 站外(chunirec) |
| 君と夏色っ！～わんダフルバケーション～ | MAS | 12.9 | **13.34** | 13.3 | +0.44 | 12,422 | 站内+chunirec |
| Reach For The Stars | ULT | 13.7 | **13.33** | 13.3 | -0.37 | 8,203 | 站内+chunirec |
| ONE SAME GOAL | MAS | 13.7 | **13.33** | 13.3 | -0.37 | 7,967 | 站内+chunirec |
| Prismatic Theory `[日服]` | EXP | 13.4 | **13.33** | 13.3 | -0.07 | 385 | 站外(ChuniSupport) |
| Schrecklicher Aufstand | EXP | 13.3 | **13.33** | 13.3 | +0.03 | 13,954 | 站内+chunirec |
| 悪戯センセーション | MAS | 13.3 | **13.33** | 13.3 | +0.03 | 15,043 | 站内+chunirec |
| フィクサー | MAS | 13.3 | **13.33** | 13.3 | +0.03 | 18,706 | 站内+CS+chunirec |
| Change me | MAS | 13.2 | **13.33** | 13.3 | +0.13 | 12,164 | 站内+chunirec |
| ビビデバ `[日服]` | MAS | 12.9 | **13.33** | 13.3 | +0.43 | 10,712 | 站外(chunirec) |
| Starting Over | MAS | 13.7 | **13.32** | 13.3 | -0.38 | 10,488 | 站内+chunirec |
| ロストワードクロニカル | MAS | 13.6 | **13.32** | 13.3 | -0.28 | 13,779 | 站内+chunirec |
| BANG! `[日服]` | MAS | 13.3 | **13.32** | 13.3 | +0.02 | 3,012 | 站外(ChuniSupport) |
| Ai C | EXP | 13.2 | **13.32** | 13.3 | +0.12 | 2,102 | 站内+chunirec |
| Sweet Devil | MAS | 12.9 | **13.32** | 13.3 | +0.42 | 13,276 | 站内+chunirec |
| Giselle | EXP | 13.8 | **13.31** | 13.3 | -0.49 | 11,255 | 站内+chunirec |
| オブソミート `[日服]` | MAS | 13.8 | **13.31** | 13.3 | -0.49 | 6,549 | 站外(chunirec) |
| 時の冒険者 | MAS | 13.6 | **13.31** | 13.3 | -0.29 | 20,842 | 站内+CS+chunirec |
| 〚空虚〛 ～Pyrophilia | EXP | 13.1 | **13.31** | 13.3 | +0.21 | 2,084 | 站内+chunirec |
| アカリがやってきたぞっ | MAS | 13.0 | **13.31** | 13.3 | +0.31 | 16,515 | 站内+chunirec |
| A-Yah-YAh-YaH-YAH! `[日服]` | MAS | 13.7 | **13.30** | 13.3 | -0.40 | 5,232 | 站外(chunirec) |
| ずんだパーリナイ | MAS | 13.5 | **13.30** | 13.3 | -0.20 | 10,032 | 站内+chunirec |
| WARNING! | MAS | 13.3 | **13.30** | 13.3 | 0.00 | 13,203 | 站内+chunirec |
| うたかたよいかないで `[日服]` | MAS | 13.3 | **13.30** | 13.3 | 0.00 | 3,086 | 站外(ChuniSupport) |
| ロボットプラネットユートピア | MAS | 13.1 | **13.30** | 13.3 | +0.20 | 16,341 | 站内+chunirec |
| お嫁にしなさいっ！ | MAS | 13.1 | **13.30** | 13.3 | +0.20 | 12,759 | 站内+chunirec |
| INTERNET OVERDOSE | MAS | 13.0 | **13.30** | 13.3 | +0.30 | 16,960 | 站内+chunirec |
| Titania | EXP | 13.8 | **13.29** | 13.3 | -0.51 | 17,542 | 站内+CS+chunirec |
| 彩りキャンバス | MAS | 13.6 | **13.29** | 13.3 | -0.31 | 11,085 | 站内+chunirec |
| Seyana. ～何でも言うことを聞いてくれるアカネチャン～ | MAS | 13.4 | **13.29** | 13.3 | -0.11 | 16,887 | 站内+chunirec |
| Exitium | EXP | 13.4 | **13.29** | 13.3 | -0.11 | 7,550 | 站内+chunirec |
| 天天天国地獄国 (feat. ななひら & P丸様。) `[日服]` | MAS | 13.3 | **13.29** | 13.3 | -0.01 | 2,248 | 站外(ChuniSupport) |
| Dark Falchion `[日服]` | EXP | 13.3 | **13.29** | 13.3 | -0.01 | 242 | 站外(ChuniSupport) |
| サウンドプレイヤー | MAS | 13.0 | **13.29** | 13.3 | +0.29 | 14,548 | 站内+chunirec |
| Kronos | MAS | 13.0 | **13.29** | 13.3 | +0.29 | 15,497 | 站内+chunirec |
| 夢花火 | MAS | 13.0 | **13.29** | 13.3 | +0.29 | 13,770 | 站内+chunirec |
| Memory of Beach | MAS | 13.8 | **13.28** | 13.3 | -0.52 | 13,026 | 站内+chunirec |
| End Time | EXP | 13.7 | **13.28** | 13.3 | -0.42 | 22,710 | 站内+CS+chunirec |
| Glorious Crown (tpz over-Over-OVERCUTE REMIX) | EXP | 13.6 | **13.28** | 13.3 | -0.32 | 21,923 | 站内+CS+chunirec |
| SQUAD-Phvntom- | EXP | 13.3 | **13.28** | 13.3 | -0.02 | 5,312 | 站内+chunirec |
| 非実在系女子達はどうすりゃいいですか？ | MAS | 13.0 | **13.28** | 13.3 | +0.28 | 13,056 | 站内+chunirec |
| 8OROCHI | EXP | 12.9 | **13.28** | 13.3 | +0.38 | 5,102 | 站内+chunirec |
| はいよろこんで | MAS | 12.9 | **13.28** | 13.3 | +0.38 | 8,354 | 站内+chunirec |
| Utopithm `[日服]` | MAS | 13.7 | **13.27** | 13.3 | -0.43 | 11,740 | 站外(chunirec) |
| GAME IS LIFE | MAS | 13.3 | **13.27** | 13.3 | -0.03 | 11,766 | 站内+chunirec |
| 明星ロケット | MAS | 13.3 | **13.27** | 13.3 | -0.03 | 11,823 | 站内+chunirec |
| 後夜祭 | MAS | 13.0 | **13.27** | 13.3 | +0.27 | 13,790 | 站内+chunirec |
| Falsum Atlantis. | EXP | 13.0 | **13.27** | 13.3 | +0.27 | 5,732 | 站内+chunirec |
| Guilty | MAS | 12.8 | **13.27** | 13.3 | +0.47 | 15,588 | 站内+chunirec |
| SON OF SUN | EXP | 13.8 | **13.26** | 13.3 | -0.54 | 20,477 | 站内+CS+chunirec |
| Ascension to Heaven | EXP | 13.8 | **13.26** | 13.3 | -0.54 | 16,990 | 站内+CS+chunirec |
| ソウルのピース `[日服]` | MAS | 13.7 | **13.26** | 13.3 | -0.44 | 5,565 | 站外(chunirec) |
| ふわパチ星雲PTL-3 `[日服]` | MAS | 13.2 | **13.26** | 13.3 | +0.06 | 3,450 | 站外(ChuniSupport) |
| ホーリーサンバランド | EXP | 13.1 | **13.26** | 13.3 | +0.16 | 4,630 | 站内+chunirec |
| キレキャリオン | MAS | 13.0 | **13.26** | 13.3 | +0.26 | 14,153 | 站内+chunirec |
| βlαnoir | EXP | 13.8 | **13.25** | 13.2 | -0.55 | 7,980 | 站内+chunirec |
| TiamaT:F minor | EXP | 13.7 | **13.25** | 13.2 | -0.45 | 24,465 | 站内+CS+chunirec |
| eden | EXP | 13.4 | **13.25** | 13.2 | -0.15 | 7,701 | 站内+chunirec |
| Charlatan | MAS | 13.3 | **13.25** | 13.3 | -0.05 | 12,722 | 站内+chunirec |
| STAIRWAY TO GENERATION | MAS | 13.2 | **13.25** | 13.3 | +0.05 | 11,214 | 站内+chunirec |
| 地球最後の告白を | MAS | 13.0 | **13.25** | 13.3 | +0.25 | 24,420 | 站内+CS+chunirec |
| 寝起きヤシの木 | MAS | 12.8 | **13.25** | 13.2 | +0.45 | 7,803 | 站内+chunirec |
| Ré：Ré `[日服]` | EXP | 13.8 | **13.24** | 13.2 | -0.56 | 1,738 | 站外(chunirec) |
| ALTER EGO `[日服]` | EXP | 13.8 | **13.24** | 13.2 | -0.56 | 2,918 | 站外(chunirec) |
| 夜のサーカス | MAS | 13.5 | **13.24** | 13.2 | -0.26 | 8,786 | 站内+chunirec |
| Wake up Dreamer | MAS | 13.4 | **13.24** | 13.2 | -0.16 | 15,245 | 站内+chunirec |
| ちがう!!! | MAS | 13.3 | **13.24** | 13.2 | -0.06 | 16,133 | 站内+chunirec |
| TRUST | MAS | 13.1 | **13.24** | 13.2 | +0.14 | 15,451 | 站内+chunirec |
| Satellite System ft.Diana Chiaki | EXP | 12.9 | **13.24** | 13.2 | +0.34 | 3,865 | 站内+chunirec |
| New Starlight `[日服]` | MAS | 13.7 | **13.23** | 13.2 | -0.47 | 2,380 | 站外(chunirec) |
| We don't need tears! | MAS | 13.6 | **13.23** | 13.2 | -0.37 | 7,077 | 站内+chunirec |
| Breaking Dawn (feat. 棗いつき) | MAS | 13.3 | **13.23** | 13.2 | -0.07 | 9,488 | 站内+chunirec |
| ワーカーホリック | MAS | 13.1 | **13.23** | 13.2 | +0.13 | 7,857 | 站内+chunirec |
| brilliant better | ULT | 13.6 | **13.22** | 13.2 | -0.38 | 5,416 | 站内+chunirec |
| Doll Judgment | MAS | 13.4 | **13.22** | 13.2 | -0.18 | 15,943 | 站内+chunirec |
| luna blu | EXP | 13.3 | **13.22** | 13.2 | -0.08 | 10,914 | 站内+chunirec |
| Crazy ∞ nighT | MAS | 13.2 | **13.22** | 13.2 | +0.02 | 14,517 | 站内+chunirec |
| 神楽 | MAS | 13.2 | **13.22** | 13.2 | +0.02 | 11,546 | 站内+chunirec |
| インターネットサバイバー | MAS | 13.0 | **13.22** | 13.2 | +0.22 | 10,816 | 站内+chunirec |
| D.E.A.D.L.Y. | MAS | 12.9 | **13.22** | 13.2 | +0.32 | 13,429 | 站内+chunirec |
| エータ・ベータ・イータ | EXP | 12.8 | **13.22** | 13.2 | +0.42 | 3,840 | 站内+chunirec |
| カノン | MAS | 12.8 | **13.22** | 13.2 | +0.42 | 9,628 | 站内+chunirec |
| ハルシナイト `[日服]` | ULT | 13.7 | **13.21** | 13.2 | -0.49 | 4,322 | 站外(chunirec) |
| アポカリプスに反逆の焔を焚べろ | EXP | 13.7 | **13.21** | 13.2 | -0.49 | 15,900 | 站内+CS+chunirec |
| リンカーネイション | MAS | 13.3 | **13.21** | 13.2 | -0.09 | 13,871 | 站内+chunirec |
| モエチャッカファイア | MAS | 12.8 | **13.21** | 13.2 | +0.41 | 9,432 | 站内+chunirec |
| 殺屋中毒 | MAS | 13.6 | **13.20** | 13.2 | -0.40 | 7,538 | 站内+chunirec |
| ゆりかご | MAS | 13.3 | **13.20** | 13.2 | -0.10 | 7,704 | 站内+chunirec |
| ヤミツキ | MAS | 13.0 | **13.20** | 13.2 | +0.20 | 10,359 | 站内+chunirec |
| 愛されなくても君がいる | MAS | 12.8 | **13.20** | 13.2 | +0.40 | 13,569 | 站内+chunirec |
| Day by Day CRiSiS Songs | MAS | 13.7 | **13.19** | 13.2 | -0.51 | 12,070 | 站内+chunirec |
| Stardust:RAY | EXP | 13.5 | **13.19** | 13.2 | -0.31 | 11,093 | 站内+chunirec |
| バイオレンストリガー | MAS | 13.3 | **13.19** | 13.2 | -0.11 | 16,369 | 站内+chunirec |
| ブレス・ユア・ブレス | MAS | 13.2 | **13.19** | 13.2 | -0.01 | 14,101 | 站内+chunirec |
| 回レ！雪月花 `[日服]` | MAS | 12.8 | **13.19** | 13.2 | +0.39 | 26,109 | 站外(CS+chunirec) |
| 強風オールバック | MAS | 12.8 | **13.19** | 13.2 | +0.39 | 10,942 | 站内+chunirec |
| Theatore Creatore | EXP | 12.8 | **13.19** | 13.2 | +0.39 | 3,440 | 站内+chunirec |
| ビッグブリッヂの死闘 -シアトリズムFFAC Arrange- from FFV `[日服]` | EXP | 13.7 | **13.18** | 13.2 | -0.52 | 3,271 | 站外(chunirec) |
| Lips XTC -Sorist Remix- `[日服]` | EXP | 13.7 | **13.18** | 13.2 | -0.52 | 1,803 | 站外(chunirec) |
| アイドゥーミー！ `[日服]` | MAS | 13.6 | **13.18** | 13.2 | -0.42 | 5,187 | 站外(chunirec) |
| Solstånd | MAS | 13.1 | **13.18** | 13.2 | +0.08 | 16,216 | 站内+chunirec |
| お返事まだカナ？おじさん構文！ `[日服]` | MAS | 13.1 | **13.18** | 13.2 | +0.08 | 3,344 | 站外(ChuniSupport) |
| ハートサーモグラフィー | MAS | 13.0 | **13.18** | 13.2 | +0.18 | 9,059 | 站内+chunirec |
| ユックリ feat.餅千歳 | MAS | 12.8 | **13.18** | 13.2 | +0.38 | 10,434 | 站内+chunirec |
| 砂漠のハンティングガール♡ | MAS | 12.7 | **13.18** | 13.2 | +0.48 | 15,187 | 站内+chunirec |
| Tempestissimo | EXP | 13.7 | **13.17** | 13.2 | -0.53 | 6,827 | 站内+chunirec |
| Blackmagik Blazing | EXP | 13.2 | **13.17** | 13.2 | -0.03 | 8,339 | 站内+chunirec |
| ベノム | MAS | 12.9 | **13.17** | 13.2 | +0.27 | 21,413 | 站内+CS+chunirec |
| STAR IN THE WORLD | MAS | 12.8 | **13.17** | 13.2 | +0.37 | 13,175 | 站内+chunirec |
| ウルトラトレーラー `[日服]` | MAS | 13.7 | **13.16** | 13.2 | -0.54 | 3,947 | 站外(chunirec) |
| システム `[日服]` | MAS | 13.6 | **13.16** | 13.2 | -0.44 | 8,809 | 站外(chunirec) |
| Re：End of a Dream | EXP | 13.4 | **13.16** | 13.2 | -0.24 | 10,031 | 站内+chunirec |
| わたしはオッセルヴァトリーチェ！ | MAS | 13.4 | **13.16** | 13.2 | -0.24 | 8,984 | 站内+chunirec |
| クーネル・エンゲイザー | MAS | 13.2 | **13.16** | 13.2 | -0.04 | 14,382 | 站内+chunirec |
| Still | MAS | 13.1 | **13.16** | 13.2 | +0.06 | 15,026 | 站内+chunirec |
| 雑魚 `[日服]` | MAS | 13.1 | **13.16** | 13.2 | +0.06 | 2,295 | 站外(ChuniSupport) |
| 淵底のグレイ・ユークロニア | EXP | 13.7 | **13.15** | 13.2 | -0.55 | 3,413 | 站内+chunirec |
| Fly Better! `[日服]` | MAS | 13.7 | **13.15** | 13.2 | -0.55 | 5,207 | 站外(chunirec) |
| Aether Wind `[日服]` | MAS | 13.6 | **13.15** | 13.2 | -0.45 | 5,444 | 站外(chunirec) |
| ステラ | MAS | 13.1 | **13.15** | 13.2 | +0.05 | 15,469 | 站内+chunirec |
| それはもうらぶちゅ | MAS | 12.9 | **13.15** | 13.2 | +0.25 | 8,233 | 站内+chunirec |
| First Twinkle `[日服]` | ULT | 13.7 | **13.14** | 13.1 | -0.56 | 3,209 | 站外(chunirec) |
| そして春めくモノローグ `[日服]` | MAS | 13.7 | **13.14** | 13.1 | -0.56 | 5,608 | 站外(chunirec) |
| Future Refrain `[日服]` | MAS | 13.7 | **13.14** | 13.1 | -0.56 | 3,790 | 站外(chunirec) |
| Lemegeton -little key of solomon- | EXP | 13.2 | **13.14** | 13.1 | -0.06 | 5,828 | 站内+chunirec |
| モア！ジャンプ！モア！ | MAS | 13.2 | **13.14** | 13.1 | -0.06 | 22,615 | 站内+CS+chunirec |
| Devastating Blaster | EXP | 13.0 | **13.14** | 13.1 | +0.14 | 12,233 | 站内+chunirec |
| 天地のうた `[日服]` | MAS | 13.5 | **13.13** | 13.1 | -0.37 | 5,621 | 站外(chunirec) |
| Beat Eater | MAS | 13.2 | **13.13** | 13.1 | -0.07 | 10,330 | 站内+chunirec |
| It's a pit world | MAS | 13.2 | **13.13** | 13.1 | -0.07 | 6,279 | 站内+chunirec |
| 空威張りビヘイビア | MAS | 13.1 | **13.13** | 13.1 | +0.03 | 15,674 | 站内+chunirec |
| Music Evolution | MAS | 13.0 | **13.13** | 13.1 | +0.13 | 9,740 | 站内+chunirec |
| The Greatest Night | MAS | 13.0 | **13.13** | 13.1 | +0.13 | 6,925 | 站内+chunirec |
| 如月アテンション | MAS | 12.7 | **13.13** | 13.1 | +0.43 | 15,598 | 站内+chunirec |
| 風呂入るプロファイル `[日服]` | MAS | 13.0 | **13.12** | 13.1 | +0.12 | 2,236 | 站外(ChuniSupport) |
| あなたは世界の終わりにずんだを食べるのだ | MAS | 12.7 | **13.12** | 13.1 | +0.42 | 11,683 | 站内+chunirec |
| Edelied `[日服]` | MAS | 13.5 | **13.11** | 13.1 | -0.39 | 4,782 | 站外(chunirec) |
| うたかたのせかいで | EXP | 13.4 | **13.11** | 13.1 | -0.29 | 7,709 | 站内+CS+chunirec |
| レーイレーイ | MAS | 13.3 | **13.11** | 13.1 | -0.19 | 24,100 | 站内+CS+chunirec |
| The Disaster of Passion `[日服]` | MAS | 13.1 | **13.11** | 13.1 | +0.01 | 2,553 | 站外(ChuniSupport) |
| MAIGAHARA パンチラインキッカーズ | MAS | 13.0 | **13.11** | 13.1 | +0.11 | 8,081 | 站内+chunirec |
| Bling-Bang-Bang-Born `[日服]` | MAS | 13.0 | **13.11** | 13.1 | +0.11 | 3,751 | 站外(ChuniSupport) |
| 推してもダメならひいてみな！ | MAS | 12.7 | **13.11** | 13.1 | +0.41 | 12,368 | 站内+chunirec |
| Ruler Count, Zero | MAS | 13.4 | **13.10** | 13.1 | -0.30 | 8,671 | 站内+chunirec |
| キャンディークッキーチョコレート `[日服]` | MAS | 13.3 | **13.10** | 13.1 | -0.20 | 6,642 | 站外(chunirec) |
| キャプテン・ムラサのケツアンカー | MAS | 13.0 | **13.10** | 13.1 | +0.10 | 10,557 | 站内+chunirec |
| インドア系ならトラックメイカー | MAS | 12.8 | **13.10** | 13.1 | +0.30 | 21,767 | 站内+CS+chunirec |
| やらなきゃいけないことばかり | MAS | 13.4 | **13.09** | 13.1 | -0.31 | 13,604 | 站内+chunirec |
| 優勝Princess♡ | MAS | 13.3 | **13.09** | 13.1 | -0.21 | 7,236 | 站内+chunirec |
| Gate of Doom | EXP | 13.1 | **13.09** | 13.1 | -0.01 | 8,400 | 站内+chunirec |
| 蒼空に舞え、墨染の桜 | MAS | 12.9 | **13.09** | 13.1 | +0.19 | 15,487 | 站内+chunirec |
| Tattoo | MAS | 12.9 | **13.09** | 13.1 | +0.19 | 9,852 | 站内+chunirec |
| 千本桜 `[日服]` | MAS | 12.6 | **13.09** | 13.1 | +0.49 | 21,530 | 站外(CS+chunirec) |
| One Room Sky `[日服]` | MAS | 13.5 | **13.08** | 13.1 | -0.42 | 9,489 | 站外(chunirec) |
| 召しませ！Rock'n Roll Party | MAS | 13.4 | **13.08** | 13.1 | -0.32 | 10,506 | 站内+chunirec |
| 勦滅 `[日服]` | EXP | 13.0 | **13.08** | 13.1 | +0.08 | 493 | 站外(ChuniSupport) |
| Cosmic twinkle star | MAS | 12.9 | **13.08** | 13.1 | +0.18 | 12,576 | 站内+chunirec |
| ODDS&ENDS | ULT | 13.5 | **13.07** | 13.1 | -0.43 | 10,170 | 站内+chunirec |
| 夢と希望 `[日服]` | MAS | 13.5 | **13.07** | 13.1 | -0.43 | 7,768 | 站外(chunirec) |
| テオ | MAS | 13.4 | **13.07** | 13.1 | -0.33 | 25,755 | 站内+CS+chunirec |
| SOUL 2 DIVIDE | MAS | 13.4 | **13.07** | 13.1 | -0.33 | 9,088 | 站内+chunirec |
| 海に化ける | MAS | 13.0 | **13.07** | 13.1 | +0.07 | 8,242 | 站内+chunirec |
| No Routine | MAS | 12.8 | **13.07** | 13.1 | +0.27 | 14,108 | 站内+chunirec |
| Perfect Shining!! | MAS | 12.7 | **13.07** | 13.1 | +0.37 | 13,527 | 站内+chunirec |
| Spasmodic | EXP | 12.7 | **13.07** | 13.1 | +0.37 | 2,466 | 站内+chunirec |
| Everlasting Liberty | EXP | 13.6 | **13.06** | 13.1 | -0.54 | 10,929 | 站内+CS+chunirec |
| 黎命に殉ず | EXP | 13.6 | **13.06** | 13.1 | -0.54 | 3,223 | 站内+chunirec |
| hyperreality `[日服]` | EXP | 13.6 | **13.06** | 13.1 | -0.54 | 1,900 | 站外(chunirec) |
| Running to the straight ver1.01 | MAS | 13.4 | **13.06** | 13.1 | -0.34 | 5,124 | 站内+chunirec |
| 木彫り鯰と右肩ゾンビ | MAS | 12.9 | **13.06** | 13.1 | +0.16 | 13,215 | 站内+chunirec |
| 《理想》 ～ Cloudland | MAS | 12.8 | **13.06** | 13.1 | +0.26 | 14,417 | 站内+chunirec |
| シジョウノコエ VOCALO ver. | MAS | 12.6 | **13.06** | 13.1 | +0.46 | 14,907 | 站内+chunirec |
| GIGA DRIVE | EXP | 13.6 | **13.05** | 13.1 | -0.55 | 15,114 | 站内+chunirec |
| Re:Credits `[日服]` | MAS | 13.6 | **13.05** | 13.1 | -0.55 | 10,036 | 站外(chunirec) |
| Marigold `[日服]` | EXP | 13.6 | **13.05** | 13.0 | -0.55 | 2,436 | 站外(chunirec) |
| あの日、あの部屋で、あったこと | EXP | 13.3 | **13.05** | 13.0 | -0.25 | 2,495 | 站内+chunirec |
| 幕を下ろそう、パレードへ `[日服]` | MAS | 13.0 | **13.05** | 13.1 | +0.05 | 3,052 | 站外(ChuniSupport) |
| Ultimate taste `[日服]` | EXP | 12.7 | **13.05** | 13.0 | +0.35 | 1,350 | 站外(chunirec) |
| †大闘士＝クライン・フォーゲル・シュピール＝えりか† | EXP | 12.6 | **13.05** | 13.0 | +0.45 | 2,997 | 站内+chunirec |
| WE GOTTA SOUL `[日服]` | ULT | 13.6 | **13.04** | 13.0 | -0.56 | 3,642 | 站外(chunirec) |
| La Baguette Magique | MAS | 13.1 | **13.04** | 13.0 | -0.06 | 13,610 | 站内+chunirec |
| ド屑 | MAS | 13.0 | **13.04** | 13.0 | +0.04 | 10,011 | 站内+chunirec |
| 星界のプレアデス `[日服]` | MAS | 13.0 | **13.04** | 13.0 | +0.04 | 1,201 | 站外(ChuniSupport) |
| 愛迷エレジー | MAS | 12.8 | **13.04** | 13.0 | +0.24 | 12,904 | 站内+chunirec |
| Cosmic Magic Shooter | MAS | 12.8 | **13.04** | 13.0 | +0.24 | 12,011 | 站内+chunirec |
| liberate | MAS | 13.2 | **13.03** | 13.0 | -0.17 | 11,376 | 站内+chunirec |
| 超Rock The Party | MAS | 13.3 | **13.02** | 13.0 | -0.28 | 8,374 | 站内+chunirec |
| P-KATSU `[日服]` | MAS | 13.1 | **13.02** | 13.0 | -0.08 | 2,080 | 站外(ChuniSupport) |
| トラフィック・ジャム | MAS | 13.0 | **13.02** | 13.0 | +0.02 | 10,257 | 站内+chunirec |
| you (Vocal) | MAS | 13.0 | **13.02** | 13.0 | +0.02 | 7,189 | 站内+chunirec |
| テレパシ `[日服]` | MAS | 12.9 | **13.02** | 13.0 | +0.12 | 3,274 | 站外(ChuniSupport) |
| Bad Apple!! feat.nomico (Nhato Remix) | MAS | 12.8 | **13.02** | 13.0 | +0.22 | 16,786 | 站内+chunirec |
| アスノヨゾラ哨戒班 | MAS | 12.6 | **13.02** | 13.0 | +0.42 | 26,676 | 站内+CS+chunirec |
| ECHO | MAS | 12.6 | **13.02** | 13.0 | +0.42 | 21,661 | 站内+CS+chunirec |
| Help me, ERINNNNNN!! -Cranky remix- | MAS | 12.6 | **13.02** | 13.0 | +0.42 | 16,228 | 站内+chunirec |
| 高気圧ねこロック | MAS | 13.3 | **13.01** | 13.0 | -0.29 | 12,493 | 站内+chunirec |
| NYAN-NYA, More! ラブシャイン、Chu♥ | MAS | 13.3 | **13.01** | 13.0 | -0.29 | 13,040 | 站内+chunirec |
| 夕焼けのRed Parade | EXP | 13.1 | **13.01** | 13.0 | -0.09 | 8,240 | 站内+chunirec |
| ヒストリー×ブレイカー | MAS | 13.0 | **13.01** | 13.0 | +0.01 | 9,482 | 站内+chunirec |
| Dive a Wave | MAS | 12.9 | **13.01** | 13.0 | +0.11 | 10,075 | 站内+chunirec |
| ワールズエンド・ダンスホール | MAS | 12.8 | **13.01** | 13.0 | +0.21 | 21,200 | 站内+CS+chunirec |
| はやくそれになりたい！ | MAS | 12.6 | **13.01** | 13.0 | +0.41 | 16,636 | 站内+chunirec |
| Kaleidoscope `[日服]` | EXP | 13.5 | **13.00** | 13.0 | -0.50 | 2,033 | 站外(chunirec) |
| カラッポ・ノンフィクション | MAS | 13.4 | **13.00** | 13.0 | -0.40 | 9,910 | 站内+chunirec |
| パーフェクト生命 | MAS | 13.3 | **13.00** | 13.0 | -0.30 | 19,935 | 站内+CS+chunirec |
| 全力ハッピーライフ | MAS | 13.3 | **13.00** | 13.0 | -0.30 | 12,813 | 站内+chunirec |
| ㋰責任集合体 `[日服]` | MAS | 13.3 | **13.00** | 13.0 | -0.30 | 4,802 | 站外(chunirec) |
| ニルヴの心臓 | EXP | 13.0 | **13.00** | 13.0 | 0.00 | 3,243 | 站内+chunirec |
| Glitter-Glitter `[日服]` | MAS | 13.0 | **13.00** | 13.0 | 0.00 | 757 | 站外(ChuniSupport) |

### Lv.12+ 拟合区（12.50 – 12.99）（共 299 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| 一旦ステイ TONIGHT `[日服]` | MAS | 13.5 | **12.99** | 13.0 | -0.51 | 6,770 | 站外(chunirec) |
| otorii INNOVATED -[i]3- | EXP | 13.4 | **12.99** | 13.0 | -0.41 | 12,661 | 站内+chunirec |
| Change Our MIRAI！ (Our 7 Lights) | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 15,228 | 站内+chunirec |
| Wildfire | EXP | 13.3 | **12.99** | 13.0 | -0.31 | 3,556 | 站内+chunirec |
| Alice's Suitcase | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 13,610 | 站内+chunirec |
| ライアーダンサー | MAS | 13.3 | **12.99** | 13.0 | -0.31 | 10,639 | 站内+chunirec |
| スーサイドパレヱド | MAS | 13.1 | **12.99** | 13.0 | -0.11 | 13,401 | 站内+chunirec |
| アイ情劣等生 | MAS | 13.0 | **12.99** | 13.0 | -0.01 | 11,792 | 站内+chunirec |
| クレッシェンド・ストーリー | MAS | 12.9 | **12.99** | 13.0 | +0.09 | 13,153 | 站内+chunirec |
| ロスタイムメモリー | MAS | 12.9 | **12.99** | 13.0 | +0.09 | 14,110 | 站内+chunirec |
| タイムカプセル | MAS | 12.9 | **12.99** | 13.0 | +0.09 | 12,730 | 站内+chunirec |
| 永遠にゲームで対戦したいキリタン | MAS | 12.7 | **12.99** | 13.0 | +0.29 | 13,078 | 站内+chunirec |
| B.B.K.K.B.K.K. | MAS | 12.5 | **12.99** | 13.0 | +0.49 | 23,217 | 站内+CS+chunirec |
| 雷切-RAIKIRI- | EXP | 12.5 | **12.99** | 13.0 | +0.49 | 2,188 | 站内+chunirec |
| 虎視眈々 | MAS | 12.9 | **12.98** | 13.0 | +0.08 | 13,116 | 站内+chunirec |
| 相思創愛 | MAS | 12.9 | **12.98** | 13.0 | +0.08 | 12,723 | 站内+chunirec |
| 永遠のメロディ `[日服]` | MAS | 12.8 | **12.98** | 13.0 | +0.18 | 12,809 | 站外(chunirec) |
| ウミユリ海底譚 | MAS | 12.5 | **12.98** | 13.0 | +0.48 | 24,347 | 站内+CS+chunirec |
| Doppelganger | EXP | 12.5 | **12.98** | 13.0 | +0.48 | 11,005 | 站内+chunirec |
| 蒼穹舞楽 | EXP | 12.5 | **12.98** | 13.0 | +0.48 | 3,559 | 站内+chunirec |
| Kattobi KEIKYU Rider | EXP | 13.4 | **12.97** | 13.0 | -0.43 | 15,643 | 站内+chunirec |
| セハガガガンバッちゃう！！ | MAS | 13.4 | **12.97** | 13.0 | -0.43 | 13,458 | 站内+chunirec |
| Session High⤴ | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 15,635 | 站内+chunirec |
| 白ゆき | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 12,382 | 站内+chunirec |
| ケ・セラ・セラ奇想曲 | MAS | 13.3 | **12.97** | 13.0 | -0.33 | 11,092 | 站内+chunirec |
| シリウスの輝きのように | MAS | 13.2 | **12.97** | 13.0 | -0.23 | 10,130 | 站内+chunirec |
| inkar-usi | MAS | 13.0 | **12.97** | 13.0 | -0.03 | 11,495 | 站内+chunirec |
| Necromantic `[日服]` | MAS | 13.0 | **12.97** | 13.0 | -0.03 | 6,280 | 站外(chunirec) |
| パズルリボン | MAS | 12.9 | **12.97** | 13.0 | +0.07 | 10,049 | 站内+chunirec |
| ネトゲ廃人シュプレヒコール | MAS | 12.5 | **12.97** | 13.0 | +0.47 | 15,641 | 站内+chunirec |
| Paqqin (tpz Despair Remix) | EXP | 12.5 (国12.4) | **12.97** | 13.0 | +0.47 | 5,049 | 站内+chunirec |
| もぺもぺ | EXP | 12.5 | **12.97** | 13.0 | +0.47 | 3,067 | 站内+chunirec |
| Beenden `[日服]` | EXP | 13.5 | **12.96** | 13.0 | -0.54 | 690 | 站外(chunirec) |
| Shout Our Evidence! | MAS | 13.2 | **12.96** | 13.0 | -0.24 | 12,353 | 站内+chunirec |
| Mami Mami Zone | MAS | 13.2 | **12.96** | 13.0 | -0.24 | 10,586 | 站内+chunirec |
| ふたりのスタートボタン `[日服]` | MAS | 13.0 | **12.96** | 13.0 | -0.04 | 1,863 | 站外(ChuniSupport) |
| Scream out! -CHUNITHM Tuning- | MAS | 12.9 | **12.96** | 13.0 | +0.06 | 14,534 | 站内+chunirec |
| 明るい未来 | MAS | 12.8 | **12.96** | 13.0 | +0.16 | 12,645 | 站内+chunirec |
| 猛進ソリストライフ！ | MAS | 12.6 | **12.96** | 13.0 | +0.36 | 14,213 | 站内+chunirec |
| 盟月 | EXP | 12.5 | **12.96** | 13.0 | +0.46 | 4,604 | 站内+chunirec |
| Invitation `[日服]` | ULT | 13.5 | **12.95** | 13.0 | -0.55 | 4,587 | 站外(chunirec) |
| うい麦畑でつかまえて | MAS | 13.5 (国13.7) | **12.95** | 12.9 | -0.55 | 8,978 | 站内+chunirec |
| L'épilogue | MAS | 13.3 | **12.95** | 12.9 | -0.35 | 14,547 | 站内+chunirec |
| 2DVenture | MAS | 13.3 | **12.95** | 13.0 | -0.35 | 20,198 | 站内+CS+chunirec |
| ラビットランド・メッセンジャー | MAS | 13.1 | **12.95** | 13.0 | -0.15 | 7,055 | 站内+chunirec |
| parvorbital | EXP | 13.0 | **12.95** | 13.0 | -0.05 | 8,273 | 站内+chunirec |
| 卑怯戦隊うろたんだー | MAS | 12.8 | **12.95** | 13.0 | +0.15 | 13,007 | 站内+chunirec |
| 星めぐり、果ての君へ。 | MAS | 12.7 | **12.95** | 12.9 | +0.25 | 12,566 | 站内+chunirec |
| アルストロメリア | MAS | 12.5 | **12.95** | 12.9 | +0.45 | 14,453 | 站内+chunirec |
| 妖々跋扈　～ Who done it！！！ | EXP | 12.5 | **12.95** | 12.9 | +0.45 | 3,189 | 站内+chunirec |
| 其のエメラルドを見よ | EXP | 12.5 | **12.95** | 13.0 | +0.45 | 1,864 | 站内+chunirec |
| ≠彡"/了→ | EXP | 13.4 | **12.94** | 12.9 | -0.46 | 2,383 | 站内+chunirec |
| jaQup | EXP | 13.4 | **12.94** | 12.9 | -0.46 | 1,506 | 站内+chunirec |
| Endless Seeker | MAS | 13.1 | **12.94** | 12.9 | -0.16 | 13,438 | 站内+chunirec |
| 天狗の落とし文 feat. ｙｔｒ | MAS | 12.9 | **12.94** | 12.9 | +0.04 | 15,800 | 站内+chunirec |
| Hello! My World!! `[日服]` | EXP | 12.9 | **12.94** | 12.9 | +0.04 | 554 | 站外(ChuniSupport) |
| テレキャスタービーボーイ | MAS | 12.6 | **12.94** | 12.9 | +0.34 | 14,601 | 站内+chunirec |
| イカサマライフゲイム | MAS | 12.5 | **12.94** | 12.9 | +0.44 | 19,782 | 站内+CS+chunirec |
| いろは唄 | MAS | 12.5 | **12.94** | 12.9 | +0.44 | 13,455 | 站内+chunirec |
| Ai Nov | EXP | 12.5 (国12.3) | **12.94** | 12.9 | +0.44 | 10,127 | 站内+chunirec |
| Rrhar'il | EXP | 12.5 | **12.94** | 12.9 | +0.44 | 2,551 | 站内+chunirec |
| DRE4M1N9 | EXP | 12.5 | **12.94** | 12.9 | +0.44 | 1,612 | 站内+chunirec |
| 全人類ノ非想天則 | MAS | 13.4 | **12.93** | 12.9 | -0.47 | 7,711 | 站内+chunirec |
| エモーション・キャプチャー | MAS | 13.1 (国13.0) | **12.93** | 12.9 | -0.17 | 12,005 | 站内+chunirec |
| Absolunote | MAS | 13.0 | **12.93** | 12.9 | -0.07 | 12,033 | 站内+chunirec |
| 竹 | EXP | 13.0 | **12.93** | 12.9 | -0.07 | 9,757 | 站内+CS+chunirec |
| 絶対敵対メチャキライヤー | MAS | 13.0 | **12.93** | 12.9 | -0.07 | 9,196 | 站内+chunirec |
| 凛として咲く花の如く | MAS | 12.5 | **12.93** | 12.9 | +0.43 | 16,403 | 站内+chunirec |
| ドキドキDREAM!!! | MAS | 12.5 | **12.93** | 12.9 | +0.43 | 14,486 | 站内+chunirec |
| Qliphothgear | EXP | 13.4 | **12.92** | 12.9 | -0.48 | 8,215 | 站内+CS+chunirec |
| M@GICAL☆CURE! LOVE ♥ SHOT! `[日服]` | MAS | 13.4 | **12.92** | 12.9 | -0.48 | 4,494 | 站外(chunirec) |
| ウソラセラ | MAS | 13.2 | **12.92** | 12.9 | -0.28 | 20,889 | 站内+CS+chunirec |
| パラレルサーチライト | MAS | 13.1 | **12.92** | 12.9 | -0.18 | 7,970 | 站内+chunirec |
| シャオシャオ蘭々♪ `[日服]` | MAS | 13.0 | **12.92** | 12.9 | -0.08 | 3,375 | 站外(ChuniSupport) |
| アウターサイエンス | MAS | 12.8 | **12.92** | 12.9 | +0.12 | 14,511 | 站内+chunirec |
| SWEET SHAKE!! | MAS | 12.8 | **12.92** | 12.9 | +0.12 | 9,674 | 站内+chunirec |
| Imprinting `[日服]` | EXP | 12.8 | **12.92** | 12.9 | +0.12 | 405 | 站外(ChuniSupport) |
| ダーリンダンス | MAS | 12.6 | **12.92** | 12.9 | +0.32 | 14,642 | 站内+chunirec |
| 無敵We are one!! | MAS | 12.5 | **12.92** | 12.9 | +0.42 | 15,134 | 站内+chunirec |
| 愛き夜道 feat. ランコ、雨天決行 | MAS | 12.5 | **12.92** | 12.9 | +0.42 | 14,206 | 站内+chunirec |
| Climax | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 20,441 | 站内+CS+chunirec |
| Trrricksters!! | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 20,388 | 站内+CS+chunirec |
| 残響 | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 10,800 | 站内+chunirec |
| Viyella's Tears | EXP | 13.4 | **12.91** | 12.9 | -0.49 | 20,315 | 站内+CS+chunirec |
| New World `[日服]` | MAS | 13.4 | **12.91** | 12.9 | -0.49 | 4,786 | 站外(chunirec) |
| ジョハリ | MAS | 13.1 | **12.91** | 12.9 | -0.19 | 9,273 | 站内+chunirec |
| 眩耀夜行（104期Ver.） | MAS | 13.0 | **12.91** | 12.9 | -0.09 | 9,635 | 站内+chunirec |
| 待チ人ハ来ズ。 | MAS | 13.2 | **12.90** | 12.9 | -0.30 | 12,846 | 站内+chunirec |
| Bird Sprite | MAS | 13.0 | **12.90** | 12.9 | -0.10 | 12,368 | 站内+chunirec |
| キュアリアス光吉古牌　－祭－ | MAS | 12.8 | **12.90** | 12.9 | +0.10 | 11,418 | 站内+chunirec |
| 呪歌-JyuKa- | MAS | 12.5 | **12.90** | 12.9 | +0.40 | 11,623 | 站内+chunirec |
| ラブって♡ジュエリー♪えんじぇる☆ブレイク！！ `[日服]` | MAS | 13.3 | **12.89** | 12.9 | -0.41 | 14,974 | 站外(chunirec) |
| Counselor | ULT | 13.1 | **12.89** | 12.9 | -0.21 | 7,472 | 站内+chunirec |
| colorful | MAS | 13.0 | **12.89** | 12.9 | -0.11 | 12,799 | 站内+chunirec |
| ひなたでワチャチャ `[日服]` | MAS | 12.9 | **12.89** | 12.9 | -0.01 | 4,397 | 站外(ChuniSupport) |
| WWW `[日服]` | MAS | 12.8 | **12.89** | 12.9 | +0.09 | 2,835 | 站外(ChuniSupport) |
| リハーサルタイム | MAS | 12.7 | **12.89** | 12.9 | +0.19 | 6,747 | 站内+chunirec |
| Limits | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 10,101 | 站内+chunirec |
| いただきバベル (Prod. ケンモチヒデフミ) | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 9,169 | 站内+chunirec |
| Pris-Magic! | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 10,633 | 站内+chunirec |
| ひめごと＊クライシスターズ `[日服]` | MAS | 13.0 | **12.88** | 12.9 | -0.12 | 9,760 | 站外(chunirec) |
| Through The Tower | MAS | 12.9 | **12.88** | 12.9 | -0.02 | 11,096 | 站内+chunirec |
| Crush the Dystopia | EXP | 13.3 | **12.87** | 12.9 | -0.43 | 7,373 | 站内+chunirec |
| [IMPERIALDISORDER] `[日服]` | EXP | 12.8 | **12.87** | 12.9 | +0.07 | 497 | 站外(ChuniSupport) |
| プライマリー進化論 | MAS | 12.6 | **12.87** | 12.9 | +0.27 | 10,880 | 站内+chunirec |
| 「四季」より「冬」 | EXP | 12.4 | **12.87** | 12.9 | +0.47 | 2,217 | 站内+chunirec |
| Reverberate | EXP | 13.0 | **12.86** | 12.9 | -0.14 | 5,684 | 站内+chunirec |
| ときめき★メテオストライク `[日服]` | MAS | 12.8 | **12.86** | 12.9 | +0.06 | 2,824 | 站外(ChuniSupport) |
| 幻想即興曲 | EXP | 12.4 | **12.86** | 12.9 | +0.46 | 2,173 | 站内+chunirec |
| Rightfully `[日服]` | MAS | 13.2 | **12.85** | 12.9 | -0.35 | 12,945 | 站外(chunirec) |
| 革命ダンス | MAS | 13.2 | **12.85** | 12.8 | -0.35 | 8,136 | 站内+chunirec |
| 反撃! 突撃! Back To Back! | MAS | 13.0 | **12.85** | 12.9 | -0.15 | 7,366 | 站内+chunirec |
| ARAIS `[日服]` | EXP | 12.8 | **12.85** | 12.8 | +0.05 | 365 | 站外(ChuniSupport) |
| 愛♡スクリ～ム！ `[日服]` | MAS | 12.8 | **12.85** | 12.9 | +0.05 | 3,439 | 站外(ChuniSupport) |
| Paradisoda | MAS | 12.7 | **12.85** | 12.9 | +0.15 | 8,069 | 站内+chunirec |
| 哀しみ集め | MAS | 12.5 | **12.85** | 12.9 | +0.35 | 14,761 | 站内+chunirec |
| おいでよ！ 高須らいむランド | MAS | 12.5 | **12.85** | 12.9 | +0.35 | 11,939 | 站内+chunirec |
| 月に叢雲華に風 | MAS | 12.4 | **12.85** | 12.9 | +0.45 | 22,196 | 站内+CS+chunirec |
| なんかノイズにきこえる | MAS | 13.3 | **12.84** | 12.8 | -0.46 | 11,389 | 站内+chunirec |
| INFiNiTE ENERZY -Overdoze- | EXP | 13.1 | **12.84** | 12.8 | -0.26 | 2,290 | 站内+chunirec |
| 最っ高のエンタメだ!! | MAS | 13.0 | **12.84** | 12.8 | -0.16 | 9,557 | 站内+chunirec |
| MARENOL | EXP | 12.8 | **12.84** | 12.8 | +0.04 | 9,946 | 站内+chunirec |
| プリズム△▽リズム `[日服]` | MAS | 12.8 | **12.84** | 12.8 | +0.04 | 2,449 | 站外(ChuniSupport) |
| What color... | MAS | 12.7 | **12.84** | 12.8 | +0.14 | 10,858 | 站内+chunirec |
| 不可解 | MAS | 12.7 | **12.84** | 12.8 | +0.14 | 8,712 | 站内+chunirec |
| Palette | MAS | 12.5 | **12.84** | 12.8 | +0.34 | 11,963 | 站内+chunirec |
| 激烈!!!!ファミレスガールは帰しま1000!!!! | EXP | 13.3 | **12.83** | 12.8 | -0.47 | 3,325 | 站内+chunirec |
| After the rain | ULT | 13.2 | **12.83** | 12.8 | -0.37 | 6,474 | 站内+chunirec |
| Oracle | EXP | 13.1 | **12.83** | 12.8 | -0.27 | 3,182 | 站内+chunirec |
| 失敗作少女 | MAS | 12.9 | **12.83** | 12.8 | -0.07 | 13,414 | 站内+chunirec |
| ジェットブラック `[日服]` | MAS | 13.3 | **12.82** | 12.8 | -0.48 | 5,411 | 站外(chunirec) |
| MEGATON BLAST | EXP | 13.2 | **12.82** | 12.8 | -0.38 | 10,801 | 站内+chunirec |
| Get a Life！ | MAS | 12.9 | **12.82** | 12.8 | -0.08 | 9,405 | 站内+chunirec |
| Grip & Break down !! | MAS | 12.8 | **12.82** | 12.8 | +0.02 | 15,655 | 站内+chunirec |
| Knight Rider | EXP | 12.8 | **12.82** | 12.8 | +0.02 | 5,665 | 站内+chunirec |
| THE TRiANGLE `[日服]` | EXP | 13.3 | **12.81** | 12.8 | -0.49 | 857 | 站外(chunirec) |
| A Site De La Rue | EXP | 12.9 | **12.81** | 12.8 | -0.09 | 4,188 | 站内+chunirec |
| 放課後革命 `[日服]` | MAS | 12.8 | **12.81** | 12.8 | +0.01 | 12,703 | 站外(chunirec) |
| Very! Merry!! Session!!! | MAS | 12.7 | **12.81** | 12.8 | +0.11 | 12,143 | 站内+chunirec |
| あうんどばいみー | MAS | 12.7 | **12.81** | 12.8 | +0.11 | 13,623 | 站内+chunirec |
| Blessed Rain | EXP | 12.6 | **12.81** | 12.8 | +0.21 | 3,940 | 站内+chunirec |
| もっと！ `[日服]` | MAS | 13.3 | **12.80** | 12.8 | -0.50 | 3,937 | 站外(chunirec) |
| 赤壁、大炎上！！ | EXP | 13.1 | **12.80** | 12.8 | -0.30 | 9,491 | 站内+chunirec |
| セカイ | MAS | 12.9 | **12.80** | 12.8 | -0.10 | 13,706 | 站内+chunirec |
| ぶれいくるみるくらぶ！ `[日服]` | MAS | 12.8 | **12.80** | 12.8 | 0.00 | 11,885 | 站外(chunirec) |
| マトリョシカ | MAS | 12.5 | **12.80** | 12.8 | +0.30 | 21,243 | 站内+CS+chunirec |
| 終わりなき物語 | MAS | 12.8 | **12.79** | 12.8 | -0.01 | 12,826 | 站内+chunirec |
| 真千年女王 | EXP | 12.7 | **12.79** | 12.8 | +0.09 | 6,176 | 站内+chunirec |
| Dark Diver | MAS | 12.7 | **12.79** | 12.8 | +0.09 | 11,374 | 站内+chunirec |
| 空気力学少女と少年の詩 `[日服]` | MAS | 12.7 | **12.79** | 12.8 | +0.09 | 2,286 | 站外(ChuniSupport) |
| 8-EM | EXP | 12.5 (国12.1) | **12.79** | 12.8 | +0.29 | 7,478 | 站内+chunirec |
| Counselor | MAS | 12.3 | **12.79** | 12.8 | +0.49 | 16,619 | 站内+chunirec |
| MyPaceInvention | MAS | 12.3 (国12.2) | **12.79** | 12.8 | +0.49 | 11,919 | 站内+chunirec |
| TAIDADA | MAS | 13.1 | **12.78** | 12.8 | -0.32 | 8,726 | 站内+chunirec |
| "STAR"T | MAS | 12.7 | **12.78** | 12.8 | +0.08 | 11,259 | 站内+chunirec |
| 進捗どうですか？ | MAS | 12.6 | **12.78** | 12.8 | +0.18 | 15,245 | 站内+chunirec |
| 悪戯 | MAS | 12.5 | **12.78** | 12.8 | +0.28 | 14,555 | 站内+chunirec |
| 夢路拍子 | MAS | 12.4 | **12.78** | 12.8 | +0.38 | 12,930 | 站内+chunirec |
| #SUP3RORBITAL | EXP | 12.4 | **12.78** | 12.8 | +0.38 | 2,958 | 站内+chunirec |
| 魔理沙は大変なものを盗んでいきました | MAS | 12.3 | **12.78** | 12.8 | +0.48 | 20,618 | 站内+CS+chunirec |
| M.S.S.Planet | MAS | 12.3 | **12.78** | 12.8 | +0.48 | 16,386 | 站内+chunirec |
| THE BRASS OF GOODSPEED!! | MAS | 12.9 | **12.77** | 12.8 | -0.13 | 11,908 | 站内+chunirec |
| きゅびびびびずむ | EXP | 12.9 | **12.77** | 12.8 | -0.13 | 1,449 | 站内+chunirec |
| 結んで開いて羅刹と骸 | MAS | 12.8 | **12.77** | 12.8 | -0.03 | 13,878 | 站内+chunirec |
| シル・ヴ・プレジデント | MAS | 12.6 | **12.77** | 12.8 | +0.17 | 15,641 | 站内+chunirec |
| アイロニック | MAS | 13.1 | **12.76** | 12.8 | -0.34 | 11,318 | 站内+chunirec |
| WARNING×WARNING×WARNING | MAS | 12.8 | **12.76** | 12.8 | -0.04 | 15,264 | 站内+chunirec |
| 最強 the サマータイム!!!!! | MAS | 12.8 | **12.76** | 12.8 | -0.04 | 12,095 | 站内+chunirec |
| Ωκεανος | EXP | 12.8 | **12.76** | 12.8 | -0.04 | 1,745 | 站内+chunirec |
| ラブリー☆えんじぇる!! | MAS | 12.7 | **12.76** | 12.8 | +0.06 | 12,889 | 站内+chunirec |
| Gustav Battle | EXP | 12.6 | **12.76** | 12.8 | +0.16 | 10,787 | 站内+chunirec |
| オン×ステージ！ | MAS | 12.3 | **12.76** | 12.8 | +0.46 | 9,645 | 站内+chunirec |
| Bad Apple!! feat.nomico (REDALiCE Remix) | MAS | 12.9 | **12.75** | 12.7 | -0.15 | 12,932 | 站内+chunirec |
| deadeye | EXP | 12.8 | **12.75** | 12.8 | -0.05 | 3,032 | 站内+chunirec |
| Gate of Fate | EXP | 12.6 | **12.75** | 12.8 | +0.15 | 11,645 | 站内+chunirec |
| AttraqtiA | EXP | 13.2 | **12.74** | 12.7 | -0.46 | 11,736 | 站内+CS+chunirec |
| Sage | EXP | 13.2 | **12.74** | 12.7 | -0.46 | 9,119 | 站内+chunirec |
| 昵懇レファレンス | ULT | 13.1 | **12.74** | 12.7 | -0.36 | 7,700 | 站内+chunirec |
| 初音ミクの激唱 | EXP | 13.0 | **12.74** | 12.7 | -0.26 | 22,035 | 站内+CS+chunirec |
| elegante | MAS | 12.5 | **12.74** | 12.7 | +0.24 | 15,255 | 站内+chunirec |
| JET | MAS | 12.3 | **12.74** | 12.7 | +0.44 | 13,968 | 站内+chunirec |
| グッバイ宣言 | MAS | 12.3 | **12.74** | 12.7 | +0.44 | 15,948 | 站内+chunirec |
| Adverse Gaff | EXP | 13.2 | **12.73** | 12.7 | -0.47 | 2,006 | 站内+chunirec |
| モニタリング `[日服]` | MAS | 13.2 | **12.73** | 12.7 | -0.47 | 7,301 | 站外(chunirec) |
| 砂の惑星 feat. HATSUNE MIKU | MAS | 12.8 | **12.73** | 12.7 | -0.07 | 21,376 | 站内+CS+chunirec |
| スティールユー | MAS | 12.8 | **12.73** | 12.7 | -0.07 | 9,433 | 站内+chunirec |
| Ghost Dance | MAS | 12.5 | **12.73** | 12.7 | +0.23 | 15,088 | 站内+chunirec |
| Surprising Thanks!! (Crazy:B ver.) `[日服]` | MAS | 13.2 | **12.72** | 12.7 | -0.48 | 5,436 | 站外(chunirec) |
| サヴァイバル・キリング・メーカー | MAS | 12.7 | **12.72** | 12.7 | +0.02 | 20,438 | 站内+CS+chunirec |
| 君と、この瞬間 | MAS | 12.6 | **12.72** | 12.7 | +0.12 | 10,940 | 站内+chunirec |
| RE Aoharu | MAS | 13.2 | **12.71** | 12.7 | -0.49 | 10,598 | 站内+chunirec |
| In the Straying Story `[日服]` | EXP | 13.2 | **12.71** | 12.7 | -0.49 | 1,133 | 站外(chunirec) |
| tHE uNcontRollaBle ciNdeRella `[日服]` | EXP | 13.1 | **12.71** | 12.7 | -0.39 | 1,082 | 站外(chunirec) |
| Paranoia | MAS | 12.7 | **12.71** | 12.7 | +0.01 | 16,338 | 站内+chunirec |
| Last Celebration | EXP | 12.7 | **12.71** | 12.7 | +0.01 | 7,994 | 站内+chunirec |
| Change Our MIRAI！ | MAS | 12.3 | **12.71** | 12.7 | +0.41 | 16,889 | 站内+chunirec |
| 雨とペトラ `[日服]` | MAS | 12.3 | **12.71** | 12.7 | +0.41 | 15,445 | 站外(chunirec) |
| 7 colors* | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 17,159 | 站内+CS+chunirec |
| 特者生存ワンダラダー!! `[日服]` | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 7,560 | 站外(chunirec) |
| 私の歯医者さん | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 7,201 | 站内+chunirec |
| BIRTH `[日服]` | EXP | 13.2 | **12.70** | 12.7 | -0.50 | 641 | 站外(chunirec) |
| 無敵的ハピネス！(SOS団5人Ver.) `[日服]` | MAS | 13.2 | **12.70** | 12.7 | -0.50 | 4,393 | 站外(chunirec) |
| 夜もすがら君想ふ (10th Anniv.) | MAS | 13.1 | **12.70** | 12.7 | -0.40 | 8,815 | 站内+chunirec |
| Garakuta Doll Play | EXP | 13.0 | **12.70** | 12.7 | -0.30 | 23,595 | 站内+CS+chunirec |
| Akasagarbha -reincarnate- | EXP | 12.9 | **12.70** | 12.7 | -0.20 | 5,213 | 站内+chunirec |
| Caliburne ～Story of the Legendary sword～ | EXP | 12.6 | **12.70** | 12.7 | +0.10 | 10,872 | 站内+chunirec |
| 巫女みこナース・愛のテーマ | MAS | 12.6 | **12.70** | 12.7 | +0.10 | 14,272 | 站内+chunirec |
| みずいろレインドロップ | MAS | 13.0 | **12.69** | 12.7 | -0.31 | 10,946 | 站内+chunirec |
| 過去を喰らう | MAS | 12.9 | **12.69** | 12.7 | -0.21 | 10,654 | 站内+chunirec |
| ハオ | MAS | 12.9 | **12.69** | 12.7 | -0.21 | 8,321 | 站内+chunirec |
| FLOATED CALM | MAS | 12.8 | **12.69** | 12.7 | -0.11 | 11,340 | 站内+chunirec |
| ウニ `[日服]` | MAS | 12.6 | **12.69** | 12.7 | +0.09 | 2,997 | 站外(ChuniSupport) |
| 明日の私に幸あれ `[日服]` | MAS | 12.7 | **12.68** | 12.7 | -0.02 | 3,253 | 站外(ChuniSupport) |
| オンソクデイズ!! | EXP | 12.6 | **12.68** | 12.7 | +0.08 | 1,843 | 站内+chunirec |
| アイシング・ドリーム `[日服]` | MAS | 12.6 | **12.68** | 12.7 | +0.08 | 2,314 | 站外(ChuniSupport) |
| エンジェデビ | MAS | 12.5 | **12.68** | 12.7 | +0.18 | 13,494 | 站内+chunirec |
| ぎゅむ！ `[日服]` | MAS | 13.1 | **12.67** | 12.7 | -0.43 | 8,335 | 站外(chunirec) |
| だれかの心臓になれたなら | MAS | 12.6 | **12.67** | 12.7 | +0.07 | 16,499 | 站内+chunirec |
| シリョクケンサ | MAS | 12.2 | **12.67** | 12.7 | +0.47 | 14,813 | 站内+chunirec |
| 夕暮れワンルーム | MAS | 12.2 | **12.67** | 12.7 | +0.47 | 15,451 | 站内+chunirec |
| クレイジー・ビート | MAS | 12.7 | **12.66** | 12.7 | -0.04 | 11,244 | 站内+chunirec |
| ザ・ライブ革命でSHOW！ `[日服]` | MAS | 12.4 | **12.66** | 12.7 | +0.26 | 11,407 | 站外(chunirec) |
| ポジティブ・パレード | MAS | 12.4 | **12.66** | 12.7 | +0.26 | 13,153 | 站内+chunirec |
| まっすぐ→→→ストリーム！ | MAS | 13.1 | **12.65** | 12.7 | -0.45 | 14,021 | 站内+chunirec |
| モンダイナイトリッパー！ | MAS | 13.1 | **12.65** | 12.7 | -0.45 | 8,970 | 站内+chunirec |
| 恋するみたいに☆かませレッドヘルズ | MAS | 12.9 | **12.65** | 12.7 | -0.25 | 8,804 | 站内+chunirec |
| フォニイ | MAS | 12.8 | **12.65** | 12.6 | -0.15 | 21,282 | 站内+CS+chunirec |
| UTAKATA | MAS | 12.9 | **12.64** | 12.6 | -0.26 | 9,374 | 站内+chunirec |
| リアライズ | MAS | 12.9 | **12.64** | 12.6 | -0.26 | 8,732 | 站内+chunirec |
| 迷える薔薇に終わらぬ夜を | MAS | 12.8 | **12.64** | 12.6 | -0.16 | 11,228 | 站内+chunirec |
| Cult future | EXP | 12.5 | **12.64** | 12.6 | +0.14 | 2,898 | 站内+chunirec |
| Yet Another ”drizzly rain” | MAS | 12.2 | **12.64** | 12.6 | +0.44 | 14,932 | 站内+chunirec |
| このふざけた素晴らしき世界は、僕の為にある | MAS | 12.2 | **12.64** | 12.6 | +0.44 | 14,070 | 站内+chunirec |
| KNOT（104期Ver.） | MAS | 13.1 | **12.63** | 12.6 | -0.47 | 9,163 | 站内+chunirec |
| Not On The Sidelines - Street Fighter 6 Main Theme `[日服]` | MAS | 13.1 | **12.63** | 12.6 | -0.47 | 7,110 | 站外(chunirec) |
| 福宿音屋魂音泉 | MAS | 12.8 | **12.63** | 12.6 | -0.17 | 12,922 | 站内+chunirec |
| On your mark (104期 Ver.) | MAS | 12.8 | **12.63** | 12.6 | -0.17 | 9,188 | 站内+chunirec |
| 恋はりんりん☆あーりんベル | MAS | 12.7 | **12.63** | 12.6 | -0.07 | 11,343 | 站内+chunirec |
| しとしとと `[日服]` | EXP | 13.1 | **12.62** | 12.6 | -0.48 | 952 | 站外(chunirec) |
| ONLY YOUR STARS!（Trickstar Ver.） `[日服]` | MAS | 13.0 | **12.62** | 12.6 | -0.38 | 6,161 | 站外(chunirec) |
| 骸骨楽団とリリア | MAS | 12.8 | **12.62** | 12.6 | -0.18 | 11,028 | 站内+chunirec |
| 宛城、炎上！！ | EXP | 12.6 | **12.62** | 12.6 | +0.02 | 14,046 | 站内+chunirec |
| 紅華刑 | EXP | 12.5 | **12.62** | 12.6 | +0.12 | 9,185 | 站内+chunirec |
| Elemental Ethnic | EXP | 12.5 | **12.62** | 12.6 | +0.12 | 5,035 | 站内+chunirec |
| popcorn | MAS | 12.3 | **12.62** | 12.6 | +0.32 | 13,087 | 站内+chunirec |
| Ready Steady | MAS | 13.1 | **12.61** | 12.6 | -0.49 | 17,114 | 站内+CS+chunirec |
| 勇者 | MAS | 13.1 | **12.61** | 12.6 | -0.49 | 13,631 | 站内+chunirec |
| 超熊猫的周遊記（ワンダーパンダートラベラー） | EXP | 13.1 | **12.61** | 12.6 | -0.49 | 1,107 | 站内+chunirec |
| 咲キ誇レ常世ノ華 | MAS | 12.8 | **12.61** | 12.6 | -0.19 | 12,673 | 站内+chunirec |
| SPICY SWINGY STYLE | MAS | 12.7 | **12.61** | 12.6 | -0.09 | 12,900 | 站内+chunirec |
| ヒュブリスの頂に聳えるのは | EXP | 12.5 | **12.61** | 12.6 | +0.11 | 1,695 | 站内+chunirec |
| Colorful Starting Line `[日服]` | MAS | 13.1 | **12.60** | 12.6 | -0.50 | 4,025 | 站外(chunirec) |
| ルナティックレッドアイズ | MAS | 12.9 | **12.60** | 12.6 | -0.30 | 9,508 | 站内+chunirec |
| イロドリミドリ杯花映塚全一決定戦公式テーマソング『ウソテイ』 | MAS | 12.7 | **12.60** | 12.6 | -0.10 | 14,248 | 站内+chunirec |
| ねぇ、壊れタ人形ハ何処へ棄テらレるノ？ | EXP | 12.6 | **12.60** | 12.6 | 0.00 | 11,101 | 站内+chunirec |
| 物凄い勢いでけーねが物凄いうた | MAS | 12.4 | **12.60** | 12.6 | +0.20 | 16,038 | 站内+chunirec |
| あねぺったん | MAS | 12.3 | **12.60** | 12.6 | +0.30 | 15,088 | 站内+chunirec |
| MuseDashを作っているPeroPeroGamesさんが倒産しちゃったよ～ | EXP | 12.1 | **12.60** | 12.6 | +0.50 | 1,933 | 站内+chunirec |
| Alea jacta est! | EXP | 13.0 | **12.59** | 12.6 | -0.41 | 9,023 | 站内+chunirec |
| アイジャストロック | MAS | 12.6 | **12.59** | 12.6 | -0.01 | 10,004 | 站内+chunirec |
| 天樂 | MAS | 12.4 | **12.59** | 12.6 | +0.19 | 14,744 | 站内+chunirec |
| 少女レイ | MAS | 12.3 | **12.59** | 12.6 | +0.29 | 13,351 | 站内+chunirec |
| 裏表ラバーズ | MAS | 12.1 | **12.59** | 12.6 | +0.49 | 21,532 | 站内+CS+chunirec |
| 《破滅》 ～ Rhapsody for The End | EXP | 12.7 | **12.58** | 12.6 | -0.12 | 9,851 | 站内+chunirec |
| Pastel Sprinkles `[日服]` | EXP | 12.6 | **12.58** | 12.6 | -0.02 | 297 | 站外(ChuniSupport) |
| つるぺったん | MAS | 12.8 | **12.57** | 12.6 | -0.23 | 14,511 | 站内+chunirec |
| Road without Road | MAS | 12.8 | **12.57** | 12.6 | -0.23 | 11,751 | 站内+chunirec |
| きゅびずむ | MAS | 12.8 | **12.57** | 12.6 | -0.23 | 7,052 | 站内+chunirec |
| DEvourER `[日服]` | EXP | 12.8 | **12.57** | 12.6 | -0.23 | 1,048 | 站外(chunirec) |
| Cthugha | EXP | 12.3 | **12.57** | 12.6 | +0.27 | 2,520 | 站内+chunirec |
| Overhea[r]t | EXP | 12.3 | **12.57** | 12.6 | +0.27 | 1,834 | 站内+chunirec |
| Glory Days `[日服]` | MAS | 12.2 | **12.57** | 12.6 | +0.37 | 11,783 | 站外(chunirec) |
| モ　ミ　ア　ゲ　ヲ　シ　ャ　カ　ア　ゲ　ヲ | MAS | 13.0 | **12.56** | 12.6 | -0.44 | 8,916 | 站内+chunirec |
| Candyland Symphony | MAS | 12.8 | **12.56** | 12.6 | -0.24 | 11,927 | 站内+chunirec |
| 孤独毒毒 | MAS | 12.8 | **12.56** | 12.6 | -0.24 | 8,707 | 站内+chunirec |
| 神っぽいな | MAS | 12.5 | **12.56** | 12.6 | +0.06 | 14,716 | 站内+chunirec |
| 白庭 | EXP | 12.2 | **12.56** | 12.6 | +0.36 | 2,242 | 站内+chunirec |
| 自称、音楽愛好家 | MAS | 13.0 | **12.55** | 12.5 | -0.45 | 6,614 | 站内+chunirec |
| Scarlet Lance | EXP | 12.1 | **12.55** | 12.5 | +0.45 | 7,707 | 站内+chunirec |
| Excalibur ～Revived resolution～ | EXP | 12.8 | **12.54** | 12.5 | -0.26 | 6,901 | 站内+chunirec |
| Earthquake Super Shock | MAS | 12.8 | **12.53** | 12.5 | -0.27 | 11,217 | 站内+chunirec |
| おどロボ | MAS | 12.7 | **12.53** | 12.5 | -0.17 | 9,432 | 站内+chunirec |
| VERSE | MAS | 13.0 | **12.52** | 12.5 | -0.48 | 9,440 | 站内+chunirec |
| Amusing Flavor `[日服]` | EXP | 12.5 | **12.52** | 12.5 | +0.02 | 187 | 站外(ChuniSupport) |
| 天国と地獄 -言ノ葉リンネ- | MAS | 12.2 | **12.52** | 12.5 | +0.32 | 12,423 | 站内+chunirec |
| Barbed Eye | MAS | 12.1 | **12.52** | 12.5 | +0.42 | 12,591 | 站内+chunirec |
| ロキ | MAS | 12.1 | **12.52** | 12.5 | +0.42 | 22,525 | 站内+CS+chunirec |
| SAN値直葬 `[日服]` | EXP | 12.5 | **12.51** | 12.5 | +0.01 | 463 | 站外(ChuniSupport) |
| Tango Rouge | EXP | 12.2 | **12.51** | 12.5 | +0.31 | 6,000 | 站内+chunirec |
| シンデレラ | MAS | 12.1 | **12.51** | 12.5 | +0.41 | 11,605 | 站内+chunirec |
| No Limit RED Force | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 9,758 | 站内+chunirec |
| BOW AND ARROW （アニメ・オープニングver.） `[日服]` | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 7,028 | 站外(chunirec) |
| はっぴーでいず！ `[日服]` | MAS | 13.0 | **12.50** | 12.5 | -0.50 | 3,992 | 站外(chunirec) |
| IMPACT | EXP | 12.9 | **12.50** | 12.5 | -0.40 | 11,920 | 站内+CS+chunirec |
| イルミネーション | MAS | 12.7 | **12.50** | 12.5 | -0.20 | 7,044 | 站内+chunirec |
| 〚盲従〛 ～Fantasia Sonata Flower | EXP | 12.7 | **12.50** | 12.5 | -0.20 | 1,818 | 站内+chunirec |
| 並行天涯 | EXP | 12.7 | **12.50** | 12.5 | -0.20 | 1,880 | 站内+chunirec |
| BATTLE NO.1 | EXP | 12.3 | **12.50** | 12.5 | +0.20 | 9,123 | 站内+chunirec |
| とあちゃんのおもちゃ箱 | EXP | 12.0 | **12.50** | 12.5 | +0.50 | 3,308 | 站内+chunirec |

### Lv.12 拟合区（12.00 – 12.49）（共 220 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| スン(マイル)フラワー～Sun(Mile)Flower | MAS | 12.5 | **12.49** | 12.5 | -0.01 | 7,828 | 站内+chunirec |
| 自分勝手Dazzling `[日服]` | MAS | 12.3 | **12.49** | 12.5 | +0.19 | 16,720 | 站外(chunirec) |
| ナイト・オブ・ナイツ | MAS | 12.2 | **12.49** | 12.5 | +0.29 | 25,370 | 站内+CS+chunirec |
| brilliant better | MAS | 12.1 | **12.49** | 12.5 | +0.39 | 13,400 | 站内+chunirec |
| Unlimited Spark! | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,679 | 站内+chunirec |
| After the rain | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 15,442 | 站内+chunirec |
| Theme of SeelischTact | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,476 | 站内+chunirec |
| 幾四音-Ixion- | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 16,115 | 站内+chunirec |
| DETARAME ROCK&ROLL THEORY | MAS | 12.0 | **12.49** | 12.5 | +0.49 | 14,623 | 站内+chunirec |
| MAXRAGE | EXP | 12.0 | **12.49** | 12.5 | +0.49 | 1,815 | 站内+chunirec |
| SINister Evolution | EXP | 12.3 | **12.48** | 12.5 | +0.18 | 2,475 | 站内+chunirec |
| HAELEQUIN (Original Remaster) `[日服]` | EXP | 12.9 | **12.47** | 12.5 | -0.43 | 19,614 | 站外(CS+chunirec) |
| AMAZING MIGHTYYYY!!!! | EXP | 12.1 | **12.47** | 12.5 | +0.37 | 12,146 | 站内+chunirec |
| 単一指向性オーバーブルーム | MAS | 12.9 | **12.46** | 12.5 | -0.44 | 12,471 | 站内+chunirec |
| χρόνος | EXP | 12.8 | **12.46** | 12.5 | -0.34 | 1,715 | 站内+chunirec |
| パラサイト | MAS | 12.5 | **12.46** | 12.5 | -0.04 | 10,825 | 站内+chunirec |
| Fire Engine73 | EXP | 12.4 | **12.46** | 12.5 | +0.06 | 1,089 | 站内+chunirec |
| 青春サイダー `[日服]` | MAS | 12.9 | **12.45** | 12.5 | -0.45 | 22,083 | 站外(CS+chunirec) |
| マージナル | MAS | 12.8 | **12.45** | 12.4 | -0.35 | 8,348 | 站内+chunirec |
| ハート・ビート | MAS | 12.2 | **12.45** | 12.5 | +0.25 | 14,479 | 站内+chunirec |
| 愛と煩悩と輪廻と常識の極彩世界 `[日服]` | EXP | 12.2 | **12.45** | 12.5 | +0.25 | 611 | 站外(chunirec) |
| WE GOTTA SOUL | MAS | 12.5 | **12.44** | 12.4 | -0.06 | 14,256 | 站内+chunirec |
| ゆけむり魂温泉 II | MAS | 12.5 | **12.44** | 12.4 | -0.06 | 14,384 | 站内+chunirec |
| 最終鬼畜妹フランドール・S (Chroma Remix) | EXP | 12.5 | **12.44** | 12.4 | -0.06 | 2,560 | 站内+chunirec |
| Stargazing Dreamer | EXP | 12.3 | **12.44** | 12.4 | +0.14 | 1,487 | 站内+chunirec |
| RevolutionGame | MAS | 12.0 | **12.44** | 12.4 | +0.44 | 14,168 | 站内+chunirec |
| どこにもいかない | MAS | 12.0 | **12.44** | 12.4 | +0.44 | 7,466 | 站内+chunirec |
| 旅星に渇く | EXP | 12.8 | **12.43** | 12.4 | -0.37 | 1,483 | 站内+chunirec |
| Face of Fact | MAS | 12.3 | **12.43** | 12.4 | +0.13 | 12,378 | 站内+chunirec |
| OMAKENO Stroke `[日服]` | EXP | 12.3 | **12.43** | 12.4 | +0.13 | 424 | 站外(ChuniSupport) |
| Moon of Noon | EXP | 12.0 | **12.43** | 12.4 | +0.43 | 1,824 | 站内+chunirec |
| マチガイサガシ | MAS | 12.7 | **12.42** | 12.4 | -0.28 | 8,795 | 站内+chunirec |
| キミとのテトテコネクト `[日服]` | MAS | 12.3 | **12.42** | 12.4 | +0.12 | 2,740 | 站外(ChuniSupport) |
| ミラージュ・フレイグランス | EXP | 12.2 | **12.42** | 12.4 | +0.22 | 2,257 | 站内+chunirec |
| Philosopher | EXP | 12.1 | **12.42** | 12.4 | +0.32 | 7,233 | 站内+chunirec |
| ヒバリ | MAS | 12.9 | **12.41** | 12.4 | -0.49 | 11,489 | 站内+chunirec |
| WE'RE BACK!! | EXP | 12.9 | **12.41** | 12.4 | -0.49 | 3,642 | 站内+chunirec |
| Megameteor | EXP | 12.7 | **12.41** | 12.4 | -0.29 | 7,148 | 站内+chunirec |
| Blazing:Storm | EXP | 12.7 | **12.41** | 12.4 | -0.29 | 4,234 | 站内+chunirec |
| Ribbon `[日服]` | MAS | 12.3 | **12.41** | 12.4 | +0.11 | 2,453 | 站外(ChuniSupport) |
| Magic | MAS | 12.0 | **12.41** | 12.4 | +0.41 | 15,765 | 站内+chunirec |
| よりみちリトルスター `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 8,670 | 站外(chunirec) |
| はじまりの未来 `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 7,015 | 站外(chunirec) |
| 渦状銀河のシンフォニエッタ `[日服]` | EXP | 12.9 | **12.40** | 12.4 | -0.50 | 6,081 | 站外(chunirec) |
| LEMON MELON COOKIE `[日服]` | MAS | 12.9 | **12.40** | 12.4 | -0.50 | 3,624 | 站外(chunirec) |
| Get the star for you [DJ Command Remix] | MAS | 12.7 | **12.40** | 12.4 | -0.30 | 10,592 | 站内+chunirec |
| 唱 | MAS | 12.7 | **12.40** | 12.4 | -0.30 | 8,285 | 站内+chunirec |
| ALL I WANNA DO | MAS | 12.6 | **12.40** | 12.4 | -0.20 | 6,785 | 站内+chunirec |
| ブラック★ロックシューター | MAS | 12.0 | **12.40** | 12.4 | +0.40 | 8,912 | 站内+chunirec |
| はちみつアドベンチャー | MAS | 12.8 | **12.39** | 12.4 | -0.41 | 13,586 | 站内+chunirec |
| メイドノココロハアヤツリドール `[日服]` | MAS | 12.8 | **12.39** | 12.4 | -0.41 | 4,551 | 站外(chunirec) |
| カリスマ煉獄天神 | MAS | 12.6 | **12.39** | 12.4 | -0.21 | 8,144 | 站内+chunirec |
| Melody！ | MAS | 12.0 | **12.39** | 12.4 | +0.39 | 13,243 | 站内+chunirec |
| メイドと血の懐中時計 | MAS | 12.7 | **12.38** | 12.4 | -0.32 | 11,905 | 站内+chunirec |
| Y.Y.Y.計画!!!! | MAS | 12.6 | **12.38** | 12.4 | -0.22 | 10,201 | 站内+chunirec |
| We Gonna Party -Feline Groove Mix- | EXP | 12.4 | **12.38** | 12.4 | -0.02 | 4,871 | 站内+chunirec |
| さくらんぼキッス～爆発だも～ん～ `[日服]` | MAS | 12.3 | **12.38** | 12.4 | +0.08 | 2,290 | 站外(ChuniSupport) |
| Luminous CANDY `[日服]` | EXP | 12.3 | **12.38** | 12.4 | +0.08 | 422 | 站外(ChuniSupport) |
| Drift `[日服]` | EXP | 12.3 | **12.38** | 12.4 | +0.08 | 289 | 站外(ChuniSupport) |
| ワールドイズマイン | MAS | 12.0 | **12.38** | 12.4 | +0.38 | 10,588 | 站内+chunirec |
| Love & Justice | EXP | 12.7 | **12.37** | 12.4 | -0.33 | 8,276 | 站内+chunirec |
| Chronomia | EXP | 12.7 | **12.37** | 12.4 | -0.33 | 3,172 | 站内+chunirec |
| Campus mode!! | MAS | 12.6 | **12.37** | 12.4 | -0.23 | 12,148 | 站内+chunirec |
| Blaster Heaven | MAS | 12.2 | **12.37** | 12.4 | +0.17 | 13,983 | 站内+chunirec |
| Sheriruth | EXP | 12.0 | **12.37** | 12.4 | +0.37 | 3,639 | 站内+chunirec |
| 超常マイマイン | MAS | 12.0 | **12.37** | 12.4 | +0.37 | 9,109 | 站内+chunirec |
| 天使のクローバー | MAS | 12.8 | **12.36** | 12.4 | -0.44 | 11,640 | 站内+chunirec |
| 涙色メモリア | MAS | 12.6 | **12.35** | 12.4 | -0.25 | 20,077 | 站内+CS+chunirec |
| アンビバレンス | MAS | 12.6 | **12.35** | 12.4 | -0.25 | 9,560 | 站内+chunirec |
| XL TECHNO | EXP | 12.5 | **12.35** | 12.4 | -0.15 | 5,833 | 站内+chunirec |
| Contrapasso -inferno- | EXP | 12.5 | **12.35** | 12.4 | -0.15 | 14,270 | 站内+chunirec |
| Zest of Blue | MAS | 12.3 | **12.35** | 12.4 | +0.05 | 14,085 | 站内+chunirec |
| ドリームケッチャー | MAS | 12.3 | **12.35** | 12.3 | +0.05 | 12,836 | 站内+chunirec |
| Ever green Never end | MAS | 12.6 | **12.34** | 12.3 | -0.26 | 12,189 | 站内+chunirec |
| ハードコア・シンドローム | EXP | 12.3 | **12.34** | 12.3 | +0.04 | 6,184 | 站内+chunirec |
| ダンスロボットダンス | MAS | 12.7 | **12.33** | 12.3 | -0.37 | 23,363 | 站内+CS+chunirec |
| さんさーら！ | MAS | 12.7 | **12.33** | 12.3 | -0.37 | 11,426 | 站内+chunirec |
| WAVE | MAS | 12.6 | **12.33** | 12.3 | -0.27 | 12,751 | 站内+chunirec |
| Don't Fight The Music | EXP | 12.3 | **12.33** | 12.3 | +0.03 | 16,484 | 站内+chunirec |
| LiftOff | EXP | 12.3 | **12.33** | 12.3 | +0.03 | 1,673 | 站内+chunirec |
| 超最終鬼畜妹フランドール・S | EXP | 12.3 | **12.33** | 12.3 | +0.03 | 2,400 | 站内+chunirec |
| マツケンサンバⅡ | MAS | 12.7 | **12.32** | 12.3 | -0.38 | 9,548 | 站内+chunirec |
| Fracture Ray | EXP | 12.5 | **12.32** | 12.3 | -0.18 | 14,434 | 站内+chunirec |
| 壊れた人形のマーチ | MAS | 12.2 | **12.32** | 12.3 | +0.12 | 7,206 | 站内+chunirec |
| VERTeX | EXP | 12.0 | **12.32** | 12.3 | +0.32 | 9,063 | 站内+chunirec |
| てらてら | MAS | 12.8 | **12.31** | 12.3 | -0.49 | 10,988 | 站内+chunirec |
| トゥッティ！ | MAS | 12.8 | **12.31** | 12.3 | -0.49 | 6,909 | 站内+chunirec |
| Road to Aventura `[日服]` | EXP | 12.8 | **12.31** | 12.3 | -0.49 | 856 | 站外(chunirec) |
| Black MInD | EXP | 12.6 | **12.31** | 12.3 | -0.29 | 1,696 | 站内+chunirec |
| Destined Marionette | EXP | 12.5 | **12.31** | 12.3 | -0.19 | 1,359 | 站内+chunirec |
| All Over Again `[日服]` | EXP | 12.2 | **12.31** | 12.3 | +0.11 | 351 | 站外(ChuniSupport) |
| 異世界かるてっと `[日服]` | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 11,466 | 站外(chunirec) |
| 愛包ダンスホール | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 10,907 | 站内+chunirec |
| Worlders `[日服]` | MAS | 12.8 | **12.30** | 12.3 | -0.50 | 5,656 | 站外(chunirec) |
| Fire◎Flower | MAS | 12.7 | **12.30** | 12.3 | -0.40 | 14,042 | 站内+chunirec |
| トランスダンスアナーキー | MAS | 12.7 | **12.30** | 12.3 | -0.40 | 14,447 | 站内+chunirec |
| FLUFFY FLASH | EXP | 12.1 | **12.30** | 12.3 | +0.20 | 3,017 | 站内+chunirec |
| せかいせいふく！ゆりあちゃん！ | EXP | 12.0 | **12.30** | 12.3 | +0.30 | 3,853 | 站内+chunirec |
| 夏宵スターマイン | MAS | 12.5 | **12.29** | 12.3 | -0.21 | 7,581 | 站内+chunirec |
| 猫祭り | MAS | 12.3 | **12.29** | 12.3 | -0.01 | 22,679 | 站内+CS+chunirec |
| Witches night | MAS | 12.0 | **12.29** | 12.3 | +0.29 | 14,689 | 站内+chunirec |
| 有頂天ドリーマーズ | MAS | 12.7 | **12.28** | 12.3 | -0.42 | 9,227 | 站内+chunirec |
| Love's Theme of BADASS ～バッド・アス 愛のテーマ～ | EXP | 12.5 | **12.28** | 12.3 | -0.22 | 1,491 | 站内+chunirec |
| ちょっとあざとい | MAS | 12.3 | **12.28** | 12.3 | -0.02 | 7,651 | 站内+chunirec |
| グラーヴェ | MAS | 12.1 | **12.28** | 12.3 | +0.18 | 13,709 | 站内+chunirec |
| Jump!! Jump!! Jump!! | MAS | 12.7 | **12.27** | 12.3 | -0.43 | 6,058 | 站内+chunirec |
| Synthesis. | EXP | 12.3 | **12.27** | 12.3 | -0.03 | 2,343 | 站内+chunirec |
| VIIIbit Explorer | EXP | 12.2 | **12.27** | 12.3 | +0.07 | 1,839 | 站内+chunirec |
| 高音厨音域テスト | MAS | 12.0 | **12.27** | 12.3 | +0.27 | 13,514 | 站内+chunirec |
| スターナイトスノウ | MAS | 12.7 | **12.26** | 12.3 | -0.44 | 13,577 | 站内+chunirec |
| Everlasting Today | EXP | 12.1 | **12.26** | 12.3 | +0.16 | 7,608 | 站内+chunirec |
| ヴァンパイア | MAS | 11.9 | **12.26** | 12.3 | +0.36 | 15,320 | 站内+chunirec |
| Glory Steady Go! | MAS | 12.7 | **12.25** | 12.3 | -0.45 | 11,191 | 站内+chunirec |
| セカイはまだ始まってすらいない | MAS | 12.2 | **12.25** | 12.2 | +0.05 | 16,420 | 站内+chunirec |
| おねがいダーリン | MAS | 12.1 | **12.25** | 12.3 | +0.15 | 20,316 | 站内+CS+chunirec |
| 雪男 | EXP | 12.1 | **12.25** | 12.2 | +0.15 | 10,035 | 站内+chunirec |
| Big Bang | EXP | 12.0 | **12.25** | 12.3 | +0.25 | 1,384 | 站内+chunirec |
| 新世界スターター | MAS | 12.7 | **12.24** | 12.2 | -0.46 | 7,680 | 站内+chunirec |
| Energizing Flame | EXP | 12.6 | **12.24** | 12.2 | -0.36 | 1,219 | 站内+chunirec |
| 美少女無罪♡パイレーツ `[日服]` | MAS | 12.5 | **12.24** | 12.2 | -0.26 | 8,332 | 站外(chunirec) |
| Therapeutic Hoedown | EXP | 12.3 | **12.24** | 12.2 | -0.06 | 4,031 | 站内+chunirec |
| Glitch Street `[日服]` | EXP | 12.1 | **12.24** | 12.2 | +0.14 | 500 | 站外(ChuniSupport) |
| Blueprint | MAS | 12.7 | **12.23** | 12.2 | -0.47 | 8,836 | 站内+chunirec |
| L'épisode | EXP | 12.4 | **12.23** | 12.2 | -0.17 | 8,047 | 站内+chunirec |
| デビルじゃないもん | MAS | 12.4 | **12.23** | 12.2 | -0.17 | 8,743 | 站内+chunirec |
| コスモポップファンクラブ | MAS | 12.0 | **12.23** | 12.2 | +0.23 | 16,704 | 站内+chunirec |
| アイドル `[日服]` | MAS | 12.7 | **12.22** | 12.2 | -0.48 | 11,899 | 站外(chunirec) |
| Zitronectar `[日服]` | EXP | 12.2 | **12.22** | 12.2 | +0.02 | 98 | 站外(ChuniSupport) |
| 1番輝く星 `[日服]` | MAS | 12.7 | **12.21** | 12.2 | -0.49 | 7,488 | 站外(chunirec) |
| JIGOKU STATION CENTRAL GATE | EXP | 12.4 | **12.21** | 12.2 | -0.19 | 5,481 | 站内+chunirec |
| キャットラビング | MAS | 12.4 | **12.21** | 12.2 | -0.19 | 12,345 | 站内+chunirec |
| felys -final remix- | EXP | 12.3 | **12.21** | 12.2 | -0.09 | 5,670 | 站内+chunirec |
| sweet treasure `[日服]` | MAS | 12.0 | **12.21** | 12.2 | +0.21 | 2,982 | 站外(ChuniSupport) |
| 星屑ユートピア | MAS | 11.9 | **12.21** | 12.2 | +0.31 | 13,722 | 站内+chunirec |
| ハイファイ☆デイズ `[日服]` | MAS | 12.7 | **12.20** | 12.2 | -0.50 | 8,530 | 站外(chunirec) |
| Lostwizz | EXP | 12.7 | **12.20** | 12.2 | -0.50 | 1,191 | 站内+chunirec |
| Dengeki Tube | EXP | 12.5 | **12.20** | 12.2 | -0.30 | 11,868 | 站内+chunirec |
| Forever and… | MAS | 12.5 | **12.20** | 12.2 | -0.30 | 8,612 | 站内+chunirec |
| 響 | MAS | 12.0 | **12.20** | 12.2 | +0.20 | 12,954 | 站内+chunirec |
| エレクトロサチュレイタ | MAS | 12.0 | **12.20** | 12.2 | +0.20 | 11,851 | 站内+chunirec |
| 人生攻略☆Tips | MAS | 11.9 | **12.20** | 12.2 | +0.30 | 14,131 | 站内+chunirec |
| おくすり飲んで寝よう | MAS | 12.6 | **12.19** | 12.2 | -0.41 | 8,001 | 站内+chunirec |
| 迷星叫 | MAS | 12.6 | **12.19** | 12.2 | -0.41 | 8,201 | 站内+chunirec |
| absolute rightness | EXP | 12.5 | **12.19** | 12.2 | -0.31 | 6,319 | 站内+chunirec |
| 地獄屋八丁荒らし | MAS | 12.3 | **12.19** | 12.2 | -0.11 | 9,969 | 站内+chunirec |
| GIGA BLAST | EXP | 12.3 | **12.19** | 12.2 | -0.11 | 1,775 | 站内+chunirec |
| ナンセンス文学 | MAS | 12.0 | **12.19** | 12.2 | +0.19 | 15,784 | 站内+chunirec |
| 悪魔の踊り方 | MAS | 12.6 | **12.18** | 12.2 | -0.42 | 9,078 | 站内+chunirec |
| Individual on parade! | MAS | 12.6 | **12.18** | 12.2 | -0.42 | 4,528 | 站内+chunirec |
| StargazeR | MAS | 12.5 | **12.18** | 12.2 | -0.32 | 11,903 | 站内+chunirec |
| 僕の戦争 | MAS | 12.5 | **12.18** | 12.2 | -0.32 | 10,166 | 站内+chunirec |
| 前前前世 | MAS | 12.0 | **12.18** | 12.2 | +0.18 | 15,460 | 站内+chunirec |
| Invitation | MAS | 11.8 | **12.18** | 12.2 | +0.38 | 18,794 | 站内+chunirec |
| ＧＯ！ＧＯ！ラブリズム♥ | MAS | 11.8 | **12.18** | 12.2 | +0.38 | 22,318 | 站内+CS+chunirec |
| トリドリ⇒モリモリ! Lovely fruits☆ | MAS | 12.5 | **12.17** | 12.2 | -0.33 | 10,128 | 站内+chunirec |
| BLACK ROSE | MAS | 12.3 | **12.17** | 12.2 | -0.13 | 9,045 | 站内+chunirec |
| ＧＯ！ＧＯ！ラブリズム♥ ～あーりん書類審査通過記念Ver.～ | MAS | 12.2 | **12.17** | 12.2 | -0.03 | 14,736 | 站内+chunirec |
| Igallta | EXP | 12.1 | **12.17** | 12.2 | +0.07 | 2,009 | 站内+chunirec |
| Knockout Ravebox `[日服]` | EXP | 12.1 | **12.17** | 12.2 | +0.07 | 268 | 站外(ChuniSupport) |
| レッツゴー!陰陽師 | MAS | 11.9 | **12.17** | 12.2 | +0.27 | 15,427 | 站内+chunirec |
| I'm so Happy | EXP | 12.5 | **12.16** | 12.2 | -0.34 | 5,214 | 站内+chunirec |
| Grievous Lady | EXP | 12.4 | **12.16** | 12.2 | -0.24 | 16,137 | 站内+chunirec |
| だから僕は音楽を辞めた | MAS | 11.8 | **12.16** | 12.2 | +0.36 | 13,533 | 站内+chunirec |
| リリーシア | ULT | 12.6 | **12.15** | 12.1 | -0.45 | 8,600 | 站内+chunirec |
| LOVE EAST | MAS | 12.5 | **12.15** | 12.1 | -0.35 | 12,423 | 站内+chunirec |
| コトバウタ | MAS | 12.5 | **12.15** | 12.2 | -0.35 | 8,507 | 站内+chunirec |
| Nyan Cat | EXP | 12.3 | **12.15** | 12.1 | -0.15 | 2,459 | 站内+chunirec |
| 管弦楽組曲 第3番 ニ長調「第2曲（G線上のアリア）」BWV.1068-2 | EXP | 12.2 | **12.14** | 12.1 | -0.06 | 7,530 | 站内+chunirec |
| Dèfandour | EXP | 12.1 | **12.14** | 12.1 | +0.04 | 2,111 | 站内+chunirec |
| 願い星 | MAS | 11.9 | **12.14** | 12.1 | +0.24 | 12,930 | 站内+chunirec |
| 乙女解剖 | MAS | 11.8 | **12.14** | 12.1 | +0.34 | 14,706 | 站内+chunirec |
| Magic Rock'n Roll Maker | MAS | 12.6 | **12.13** | 12.1 | -0.47 | 7,234 | 站内+chunirec |
| Flower | MAS | 12.6 | **12.13** | 12.1 | -0.47 | 5,546 | 站内+chunirec |
| 怪獣 `[日服]` | MAS | 12.6 | **12.13** | 12.1 | -0.47 | 6,170 | 站外(chunirec) |
| ってゐ！　～えいえんてゐVer～ | MAS | 11.9 | **12.13** | 12.1 | +0.23 | 13,795 | 站内+chunirec |
| REL0VE REL1VE | EXP | 12.5 | **12.12** | 12.1 | -0.38 | 2,409 | 站内+chunirec |
| 1000年生きてる | MAS | 12.5 | **12.12** | 12.1 | -0.38 | 11,198 | 站内+chunirec |
| 光線チューニング | MAS | 12.4 | **12.12** | 12.1 | -0.28 | 22,892 | 站内+CS+chunirec |
| やめらんないな! | MAS | 12.2 | **12.12** | 12.1 | -0.08 | 10,678 | 站内+chunirec |
| ハッピーラッキーチャッピー `[日服]` | MAS | 11.9 | **12.12** | 12.1 | +0.22 | 3,078 | 站外(ChuniSupport) |
| 聖者の息吹 `[日服]` | EXP | 12.6 | **12.11** | 12.1 | -0.49 | 855 | 站外(chunirec) |
| スーパーヒーロー `[日服]` | MAS | 12.5 | **12.11** | 12.1 | -0.39 | 5,207 | 站外(chunirec) |
| ALIVE `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 11,064 | 站外(chunirec) |
| Mutation | EXP | 12.6 | **12.10** | 12.1 | -0.50 | 7,376 | 站内+chunirec |
| BRAND NEW STARS!! (ALKALOID ver.) `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 5,801 | 站外(chunirec) |
| Behavior `[日服]` | MAS | 12.6 | **12.10** | 12.1 | -0.50 | 3,790 | 站外(chunirec) |
| ハウリング | MAS | 12.4 | **12.09** | 12.1 | -0.31 | 9,337 | 站内+chunirec |
| STARRED HEART | MAS | 12.4 | **12.09** | 12.1 | -0.31 | 8,882 | 站内+chunirec |
| 吉原ラメント | MAS | 12.2 | **12.09** | 12.1 | -0.11 | 10,274 | 站内+chunirec |
| Joe Fight | EXP | 12.2 | **12.09** | 12.1 | -0.11 | 1,561 | 站内+chunirec |
| Walzer für das Nichts | EXP | 12.3 | **12.08** | 12.1 | -0.22 | 5,486 | 站内+chunirec |
| Dreaming | MAS | 11.7 | **12.08** | 12.1 | +0.38 | 15,905 | 站内+chunirec |
| Good bye, Merry-Go-Round. | EXP | 12.5 | **12.07** | 12.1 | -0.43 | 10,768 | 站内+chunirec |
| White Traveling Girl | MAS | 12.1 | **12.07** | 12.1 | -0.03 | 13,207 | 站内+chunirec |
| 初音ミクの消失 | EXP | 12.0 | **12.07** | 12.1 | +0.07 | 24,919 | 站内+CS+chunirec |
| 深海少女 | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 15,785 | 站内+chunirec |
| エイリアンエイリアン | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 21,483 | 站内+CS+chunirec |
| 惑星ループ | MAS | 11.7 | **12.07** | 12.1 | +0.37 | 13,664 | 站内+chunirec |
| ハッピータイフーン | MAS | 12.4 | **12.06** | 12.1 | -0.34 | 8,374 | 站内+chunirec |
| ロミオとシンデレラ | MAS | 11.8 | **12.06** | 12.1 | +0.26 | 16,479 | 站内+chunirec |
| sweet little sister | MAS | 11.7 | **12.06** | 12.1 | +0.36 | 16,018 | 站内+chunirec |
| ストリーミングハート | MAS | 11.7 | **12.06** | 12.1 | +0.36 | 14,152 | 站内+chunirec |
| ラグトレイン | MAS | 11.7 | **12.06** | 12.1 | +0.36 | 16,912 | 站内+chunirec |
| Splash Dance!! | MAS | 12.4 | **12.05** | 12.1 | -0.35 | 11,040 | 站内+chunirec |
| からくりピエロ | MAS | 11.7 | **12.05** | 12.1 | +0.35 | 15,167 | 站内+chunirec |
| Presence | MAS | 12.5 | **12.04** | 12.0 | -0.46 | 7,144 | 站内+chunirec |
| The secret garden | MAS | 12.4 | **12.04** | 12.0 | -0.36 | 7,840 | 站内+chunirec |
| Wizdomiot | EXP | 12.3 | **12.04** | 12.0 | -0.26 | 6,119 | 站内+chunirec |
| FEEL the BEATS | MAS | 12.1 | **12.04** | 12.0 | -0.06 | 11,433 | 站内+chunirec |
| Pangaea | EXP | 12.0 | **12.04** | 12.0 | +0.04 | 3,132 | 站内+chunirec |
| 白い雪のプリンセスは | MAS | 12.4 | **12.03** | 12.0 | -0.37 | 16,037 | 站内+chunirec |
| Let's Starry Party！ | MAS | 12.4 | **12.03** | 12.0 | -0.37 | 6,949 | 站内+chunirec |
| 夜明けのストリング | MAS | 12.3 | **12.03** | 12.0 | -0.27 | 9,213 | 站内+chunirec |
| アヤカシ | MAS | 12.3 | **12.02** | 12.0 | -0.28 | 10,370 | 站内+chunirec |
| 無双の咆哮 Warcry Overload `[日服]` | EXP | 12.3 | **12.02** | 12.0 | -0.28 | 407 | 站外(chunirec) |
| AVALON | EXP | 12.0 | **12.02** | 12.0 | +0.02 | 5,559 | 站内+chunirec |
| WakeUP MakeUP FEVER! `[日服]` | MAS | 12.5 | **12.01** | 12.0 | -0.49 | 3,505 | 站外(chunirec) |
| Alcyone | EXP | 12.0 | **12.01** | 12.0 | +0.01 | 1,162 | 站内+chunirec |
| 鳥の詩 `[日服]` | ULT | 12.2 | **12.00** | 12.0 | -0.20 | 8,883 | 站外(chunirec) |
| Sqlupp | EXP | 12.2 | **12.00** | 12.0 | -0.20 | 6,261 | 站内+chunirec |

### Lv.11+ 及以下 MASTER 区（< 12.00）（共 205 张）

| 曲名 | 难度 | 官方定数 | 拟合定数 | 拟合档 | 偏差 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | :---: | ---: | :---: |
| GEOMETRIC DANCE | EXP | 12.4 | **11.99** | 12.0 | -0.41 | 1,478 | 站内+chunirec |
| Hand in Hand | MAS | 11.7 | **11.99** | 12.0 | +0.29 | 14,887 | 站内+chunirec |
| 帝国少女 | MAS | 12.3 | **11.98** | 12.0 | -0.32 | 11,757 | 站内+chunirec |
| すろぉもぉしょん | MAS | 11.6 | **11.98** | 12.0 | +0.38 | 15,407 | 站内+chunirec |
| ハッピーエンドをはじめから | MAS | 12.2 | **11.97** | 12.0 | -0.23 | 11,184 | 站内+chunirec |
| Be A Shooter！～NORMAL BIG BONUS～ | MAS | 12.4 | **11.96** | 12.0 | -0.44 | 11,067 | 站内+chunirec |
| ドーナドーナのうた | MAS | 12.3 | **11.96** | 12.0 | -0.34 | 8,128 | 站内+chunirec |
| 幽闇に目醒めしは | MAS | 11.7 | **11.96** | 12.0 | +0.26 | 13,599 | 站内+chunirec |
| 絆はずっとGrowing Up!!! | MAS | 12.4 | **11.95** | 11.9 | -0.45 | 7,954 | 站内+chunirec |
| シアワセうさぎ | MAS | 12.4 | **11.95** | 11.9 | -0.45 | 7,220 | 站内+chunirec |
| Black'n White JAMMIN' CATS | MAS | 12.2 | **11.95** | 11.9 | -0.25 | 12,290 | 站内+chunirec |
| UNION `[日服]` | MAS | 12.0 | **11.95** | 12.0 | -0.05 | 13,868 | 站外(chunirec) |
| 言ノ葉遊戯 | MAS | 11.6 | **11.95** | 12.0 | +0.35 | 13,820 | 站内+chunirec |
| 恋愛裁判 | MAS | 11.6 | **11.95** | 12.0 | +0.35 | 16,238 | 站内+chunirec |
| 咲かせよ 沸かせよ バンバンBURN！ `[日服]` | MAS | 12.4 | **11.94** | 11.9 | -0.46 | 12,826 | 站外(chunirec) |
| Girl's Party Planet! | MAS | 11.7 | **11.94** | 11.9 | +0.24 | 9,097 | 站内+chunirec |
| スピカの天秤 | EXP | 12.3 | **11.93** | 11.9 | -0.37 | 9,416 | 站内+chunirec |
| ReCoda | MAS | 12.3 | **11.93** | 11.9 | -0.37 | 7,728 | 站内+chunirec |
| 覚醒楽奏メタフィクション | EXP | 12.2 | **11.93** | 11.9 | -0.27 | 3,967 | 站内+chunirec |
| Surveiller et punir | EXP | 12.1 | **11.93** | 11.9 | -0.17 | 7,810 | 站内+chunirec |
| 神曲 | MAS | 12.0 | **11.93** | 11.9 | -0.07 | 13,166 | 站内+chunirec |
| 星界ちゃんと可不ちゃんのおつかい合騒曲 | EXP | 12.0 | **11.93** | 11.9 | -0.07 | 3,687 | 站内+chunirec |
| 7 days a week | MAS | 11.9 | **11.92** | 11.9 | +0.02 | 11,844 | 站内+chunirec |
| Spring of Dreams | MAS | 12.4 | **11.91** | 11.9 | -0.49 | 12,426 | 站内+chunirec |
| Shiny Smily Story `[日服]` | MAS | 11.9 | **11.91** | 11.9 | +0.01 | 15,770 | 站外(chunirec) |
| ドラマツルギー | MAS | 12.3 | **11.90** | 11.9 | -0.40 | 16,195 | 站内+chunirec |
| 空間創造理論 | EXP | 12.3 | **11.90** | 11.9 | -0.40 | 2,162 | 站内+chunirec |
| 究極焼肉レストラン！お燐の地獄亭！ | MAS | 12.2 | **11.90** | 11.9 | -0.30 | 13,717 | 站内+chunirec |
| 檄！帝国華撃団＜新章＞ | MAS | 11.7 | **11.90** | 11.9 | +0.20 | 12,075 | 站内+chunirec |
| Surrogate Life | EXP | 12.3 | **11.89** | 11.9 | -0.41 | 5,680 | 站内+chunirec |
| Parad'ox | EXP | 12.3 | **11.89** | 11.9 | -0.41 | 4,633 | 站内+chunirec |
| Xevel | EXP | 12.1 | **11.89** | 11.9 | -0.21 | 14,376 | 站内+chunirec |
| ぽかぽか温泉音頭 | MAS | 12.1 | **11.89** | 11.9 | -0.21 | 7,174 | 站内+chunirec |
| レイニーカラー・ウォーターカラー | MAS | 11.8 | **11.89** | 11.9 | +0.09 | 13,300 | 站内+chunirec |
| KING | MAS | 12.3 | **11.88** | 11.9 | -0.42 | 17,045 | 站内+chunirec |
| 三妖精SAY YA!!! | MAS | 12.2 | **11.88** | 11.9 | -0.32 | 9,270 | 站内+chunirec |
| アマツキツネ | MAS | 11.8 | **11.88** | 11.9 | +0.08 | 12,646 | 站内+chunirec |
| Just Be Friends | MAS | 11.7 | **11.88** | 11.9 | +0.18 | 15,440 | 站内+chunirec |
| Bad Apple!! feat.nomico | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 22,730 | 站内+CS+chunirec |
| 昵懇レファレンス | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 14,677 | 站内+chunirec |
| ちくわパフェだよ☆CKP | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 14,250 | 站内+chunirec |
| だんだん早くなる | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 16,450 | 站内+chunirec |
| 少女PastQ | MAS | 11.5 | **11.88** | 11.9 | +0.38 | 14,867 | 站内+chunirec |
| Worlds End | MAS | 12.3 | **11.87** | 11.9 | -0.43 | 10,597 | 站内+chunirec |
| NewStartでReadyGo! | MAS | 12.0 | **11.87** | 11.9 | -0.13 | 8,756 | 站内+chunirec |
| ミラクルペイント | MAS | 12.3 | **11.86** | 11.9 | -0.44 | 7,831 | 站内+chunirec |
| 放課後ストライド | MAS | 12.3 | **11.85** | 11.8 | -0.45 | 14,397 | 站内+chunirec |
| シンデレラディスコ | MAS | 12.3 | **11.85** | 11.9 | -0.45 | 8,309 | 站内+chunirec |
| Yorugao | EXP | 12.3 | **11.85** | 11.9 | -0.45 | 1,402 | 站内+chunirec |
| CITRUS MONSTER | EXP | 12.2 | **11.85** | 11.9 | -0.35 | 7,936 | 站内+chunirec |
| 回転 feat.あやぽんず＊ | MAS | 12.2 | **11.85** | 11.8 | -0.35 | 10,527 | 站内+chunirec |
| 洗脳 | MAS | 11.5 | **11.85** | 11.8 | +0.35 | 13,305 | 站内+chunirec |
| エンヴィーベイビー | MAS | 12.2 | **11.84** | 11.8 | -0.36 | 13,326 | 站内+chunirec |
| 花となれ | MAS | 11.9 | **11.84** | 11.8 | -0.06 | 9,995 | 站内+chunirec |
| 有頂天ビバーチェ | MAS | 11.7 | **11.84** | 11.8 | +0.14 | 12,339 | 站内+chunirec |
| ハルシナイト | MAS | 11.7 | **11.84** | 11.8 | +0.14 | 12,928 | 站内+chunirec |
| ロング・スロー・アライブ | MAS | 11.9 | **11.82** | 11.8 | -0.08 | 13,797 | 站内+chunirec |
| Fire me up | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 11,713 | 站内+chunirec |
| 御旗のもとに `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 9,811 | 站外(chunirec) |
| 群青讃歌 | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 13,423 | 站内+chunirec |
| だじゃれくりえぃしょん `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 9,588 | 站外(chunirec) |
| STORM `[日服]` | MAS | 12.3 | **11.81** | 11.8 | -0.49 | 7,936 | 站外(chunirec) |
| Tic Tac DREAMIN’ | MAS | 11.8 | **11.81** | 11.8 | +0.01 | 11,848 | 站内+chunirec |
| 乗り切れ受験ウォーズ | MAS | 11.5 | **11.81** | 11.8 | +0.31 | 13,480 | 站内+chunirec |
| Starlight★Limited `[日服]` | EXP | 12.3 | **11.80** | 11.8 | -0.50 | 479 | 站外(chunirec) |
| 若い力 -SEGA HARD GIRLS MIX- | MAS | 11.7 | **11.80** | 11.8 | +0.10 | 12,659 | 站内+chunirec |
| バレリーコ | MAS | 11.7 | **11.80** | 11.8 | +0.10 | 12,292 | 站内+chunirec |
| Help me, あーりん！ | MAS | 11.5 | **11.80** | 11.8 | +0.30 | 16,823 | 站内+chunirec |
| TECHNOPOLIS 2085 | EXP | 12.1 | **11.79** | 11.8 | -0.31 | 6,509 | 站内+chunirec |
| Burn it All | EXP | 12.0 | **11.79** | 11.8 | -0.21 | 2,442 | 站内+chunirec |
| ぱくぱく☆がーる | MAS | 12.2 | **11.77** | 11.8 | -0.43 | 7,726 | 站内+chunirec |
| 放課後マーメイド | MAS | 12.1 | **11.77** | 11.8 | -0.33 | 9,607 | 站内+chunirec |
| こころに響く恋ほたる `[日服]` | MAS | 11.6 | **11.77** | 11.8 | +0.17 | 2,206 | 站外(ChuniSupport) |
| タテマエと本心の大乱闘 | MAS | 12.2 | **11.76** | 11.8 | -0.44 | 15,998 | 站内+chunirec |
| Galaxy Blaster | EXP | 12.2 | **11.76** | 11.8 | -0.44 | 831 | 站内+chunirec |
| CYCLES | MAS | 11.8 | **11.76** | 11.8 | -0.04 | 12,944 | 站内+chunirec |
| 泡沫、哀のまほろば | MAS | 11.5 | **11.75** | 11.7 | +0.25 | 15,220 | 站内+chunirec |
| 進め！マイウェイ！ | MAS | 12.0 | **11.74** | 11.7 | -0.26 | 7,959 | 站内+chunirec |
| Let you DIVE! | MAS | 12.0 | **11.74** | 11.7 | -0.26 | 10,776 | 站内+chunirec |
| 茉子の日常 | MAS | 12.0 | **11.74** | 11.7 | -0.26 | 9,080 | 站内+chunirec |
| 3倍！Sun Shine！カーニバル！ | MAS | 11.9 | **11.74** | 11.7 | -0.16 | 10,078 | 站内+chunirec |
| 野良猫ハート | MAS | 11.7 | **11.74** | 11.7 | +0.04 | 13,151 | 站内+chunirec |
| Transcend Lights | MAS | 12.2 | **11.73** | 11.7 | -0.47 | 11,128 | 站内+chunirec |
| ソレイユ `[日服]` | EXP | 12.2 | **11.73** | 11.7 | -0.47 | 501 | 站外(chunirec) |
| Say!ファンファーレ! `[日服]` | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 13,725 | 站外(chunirec) |
| Shine In The Sky☆ `[日服]` | MAS | 12.2 | **11.71** | 11.7 | -0.49 | 9,424 | 站外(chunirec) |
| バッドトリッパー | MAS | 12.0 | **11.71** | 11.7 | -0.29 | 8,845 | 站内+chunirec |
| 炉心融解 | MAS | 11.9 | **11.70** | 11.7 | -0.20 | 16,044 | 站内+chunirec |
| プリズム | MAS | 11.6 | **11.70** | 11.7 | +0.10 | 11,824 | 站内+chunirec |
| ふぃーばー | MAS | 11.9 | **11.69** | 11.7 | -0.21 | 10,828 | 站内+chunirec |
| クリーパー | MAS | 11.9 | **11.69** | 11.7 | -0.21 | 12,696 | 站内+chunirec |
| 朝焼けプラットホーム | MAS | 11.6 | **11.68** | 11.7 | +0.08 | 16,616 | 站内+chunirec |
| ナラク・オン・エア `[日服]` | EXP | 12.0 | **11.67** | 11.7 | -0.33 | 1,127 | 站外(chunirec) |
| flos | MAS | 12.1 | **11.66** | 11.7 | -0.44 | 7,398 | 站内+chunirec |
| その群青が愛しかったようだった | MAS | 11.7 | **11.66** | 11.7 | -0.04 | 22,306 | 站内+CS+chunirec |
| アカツキアライヴァル | MAS | 11.7 | **11.66** | 11.7 | -0.04 | 11,754 | 站内+chunirec |
| First Twinkle | MAS | 11.4 | **11.66** | 11.7 | +0.26 | 12,869 | 站内+chunirec |
| サラマンダー | MAS | 12.0 | **11.65** | 11.7 | -0.35 | 11,602 | 站内+chunirec |
| フラジール | MAS | 11.6 | **11.65** | 11.6 | +0.05 | 14,755 | 站内+chunirec |
| 檄!帝国華撃団 | MAS | 11.3 | **11.64** | 11.6 | +0.34 | 13,986 | 站内+chunirec |
| Catch the Wave | MAS | 12.1 | **11.63** | 11.6 | -0.47 | 14,552 | 站内+chunirec |
| Jakarta PROGRESSION | EXP | 12.1 | **11.63** | 11.6 | -0.47 | 4,989 | 站内+chunirec |
| NIGHTWAVE FRAGMENTS | EXP | 12.0 | **11.63** | 11.6 | -0.37 | 1,175 | 站内+chunirec |
| ネ！コ！ | MAS | 11.9 | **11.63** | 11.6 | -0.27 | 22,220 | 站内+CS+chunirec |
| Elusive Enforcer | EXP | 12.1 | **11.62** | 11.6 | -0.48 | 1,409 | 站内+chunirec |
| リモコン | MAS | 11.8 | **11.62** | 11.6 | -0.18 | 14,511 | 站内+chunirec |
| Yes! Party Time!! `[日服]` | MAS | 11.8 | **11.62** | 11.6 | -0.18 | 13,401 | 站外(chunirec) |
| いーあるふぁんくらぶ | MAS | 11.4 | **11.62** | 11.6 | +0.22 | 16,295 | 站内+chunirec |
| MOMOCO68000 `[日服]` | EXP | 12.1 | **11.60** | 11.6 | -0.50 | 705 | 站外(chunirec) |
| Brightness | EXP | 12.0 | **11.58** | 11.6 | -0.42 | 2,329 | 站内+chunirec |
| アイデン貞貞メルトダウン `[日服]` | MAS | 11.9 | **11.58** | 11.6 | -0.32 | 10,491 | 站外(chunirec) |
| 未来イマジネーション！ `[日服]` | MAS | 11.8 | **11.58** | 11.6 | -0.22 | 13,844 | 站外(chunirec) |
| 幽霊東京 | MAS | 11.6 | **11.57** | 11.6 | -0.03 | 12,378 | 站内+chunirec |
| DAYBREAK FRONTLINE | MAS | 11.5 | **11.57** | 11.6 | +0.07 | 21,134 | 站内+CS+chunirec |
| 7thSense | EXP | 12.0 | **11.56** | 11.6 | -0.44 | 785 | 站内+chunirec |
| とまどい→レシピ | MAS | 11.9 | **11.55** | 11.6 | -0.35 | 8,381 | 站内+chunirec |
| Sleep Walking Orchestra | MAS | 11.8 | **11.55** | 11.5 | -0.25 | 7,186 | 站内+chunirec |
| サヨナラフリーウェイ | MAS | 11.9 | **11.54** | 11.5 | -0.36 | 11,198 | 站内+chunirec |
| 夜に駆ける | MAS | 11.8 | **11.54** | 11.5 | -0.26 | 14,172 | 站内+chunirec |
| 39 | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 13,123 | 站内+chunirec |
| Jump for Joy | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 10,529 | 站内+chunirec |
| 晴る | MAS | 11.9 | **11.53** | 11.5 | -0.37 | 9,743 | 站内+chunirec |
| ポケットからぬりつぶせ！ | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 8,548 | 站内+chunirec |
| 恋ひ恋ふ縁 | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 11,420 | 站内+chunirec |
| アマカミサマ `[日服]` | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 10,508 | 站外(chunirec) |
| ヒトリシズカ(Arranged: Iceon) | MAS | 11.9 | **11.52** | 11.5 | -0.38 | 7,008 | 站内+chunirec |
| みくみくにしてあげる♪【してやんよ】 | MAS | 11.5 | **11.52** | 11.5 | +0.02 | 14,823 | 站内+chunirec |
| 命ばっかり | MAS | 11.5 | **11.52** | 11.5 | +0.02 | 12,556 | 站内+chunirec |
| NAGAREBOSHI☆ROCKET | EXP | 12.0 | **11.51** | 11.5 | -0.49 | 848 | 站内+chunirec |
| Choose!!! `[日服]` | MAS | 12.0 | **11.51** | 11.5 | -0.49 | 3,736 | 站外(chunirec) |
| Snow Colored Score | MAS | 11.8 | **11.51** | 11.5 | -0.29 | 8,751 | 站内+chunirec |
| 彗星ハネムーン | MAS | 11.7 | **11.51** | 11.5 | -0.19 | 12,395 | 站内+chunirec |
| Paradoxes `[日服]` | MAS | 12.0 | **11.50** | 11.5 | -0.50 | 6,958 | 站外(chunirec) |
| 心象蜃気楼 | MAS | 11.4 | **11.50** | 11.5 | +0.10 | 15,010 | 站内+chunirec |
| METEOR | MAS | 11.8 | **11.49** | 11.5 | -0.31 | 14,465 | 站内+chunirec |
| #あくあ色ぱれっと `[日服]` | MAS | 11.8 | **11.49** | 11.5 | -0.31 | 10,524 | 站外(chunirec) |
| Ring | MAS | 11.5 | **11.48** | 11.5 | -0.02 | 15,161 | 站内+chunirec |
| Anemone | MAS | 11.1 | **11.48** | 11.5 | +0.38 | 15,660 | 站内+chunirec |
| In The Blue Sky '01 | MAS | 11.6 | **11.47** | 11.5 | -0.13 | 10,426 | 站内+chunirec |
| サヨナラチェーンソー | MAS | 11.8 | **11.46** | 11.5 | -0.34 | 11,635 | 站内+chunirec |
| 天ノ弱 | MAS | 11.1 | **11.46** | 11.5 | +0.36 | 22,725 | 站内+CS+chunirec |
| Our Fighting | MAS | 11.8 | **11.45** | 11.5 | -0.35 | 11,667 | 站内+chunirec |
| Give me Love♡ | MAS | 11.8 | **11.45** | 11.4 | -0.35 | 10,229 | 站内+chunirec |
| ユクエシレズ | MAS | 11.5 | **11.45** | 11.5 | -0.05 | 12,035 | 站内+chunirec |
| 幻想症候群 | MAS | 11.8 | **11.44** | 11.4 | -0.36 | 8,624 | 站内+chunirec |
| 華鳥風月 | MAS | 11.5 | **11.43** | 11.4 | -0.07 | 14,573 | 站内+chunirec |
| 独りんぼエンヴィー | MAS | 11.4 | **11.41** | 11.4 | +0.01 | 10,013 | 站内+chunirec |
| 楽園ファンファーレ `[日服]` | MAS | 11.7 | **11.40** | 11.4 | -0.30 | 11,169 | 站外(chunirec) |
| Ladymade Star | MAS | 11.7 | **11.40** | 11.4 | -0.30 | 10,884 | 站内+chunirec |
| LINK LINK FEVER!!! | MAS | 11.7 | **11.40** | 11.4 | -0.30 | 14,467 | 站内+chunirec |
| リリーシア | MAS | 11.0 | **11.38** | 11.4 | +0.38 | 14,655 | 站内+chunirec |
| overcome | MAS | 11.0 | **11.38** | 11.4 | +0.38 | 16,025 | 站内+chunirec |
| オーケー？　オーライ！ | MAS | 11.6 | **11.37** | 11.4 | -0.23 | 11,385 | 站内+chunirec |
| スイートマジック | MAS | 11.7 | **11.36** | 11.4 | -0.34 | 14,213 | 站内+chunirec |
| フリィダム ロリィタ | MAS | 11.7 | **11.36** | 11.4 | -0.34 | 12,276 | 站内+chunirec |
| デザイアシューティング | MAS | 11.5 | **11.36** | 11.4 | -0.14 | 9,007 | 站内+chunirec |
| アフタースクール・エモーション | MAS | 11.7 | **11.34** | 11.3 | -0.36 | 10,019 | 站内+chunirec |
| さくゆいたいそう `[日服]` | MAS | 11.7 | **11.33** | 11.3 | -0.37 | 10,474 | 站外(chunirec) |
| true my heart -Lovable mix- | MAS | 11.6 | **11.32** | 11.3 | -0.28 | 13,218 | 站内+chunirec |
| 太陽系デスコ | MAS | 11.3 | **11.30** | 11.3 | 0.00 | 16,575 | 站内+chunirec |
| みんな Happy!! | MAS | 11.4 | **11.26** | 11.3 | -0.14 | 13,404 | 站内+chunirec |
| フォルテシモBELL | MAS | 11.0 | **11.26** | 11.3 | +0.26 | 13,302 | 站内+chunirec |
| 桜ノ雨 | MAS | 11.0 | **11.26** | 11.3 | +0.26 | 14,466 | 站内+chunirec |
| どうぶつ☆パラダイス | MAS | 11.5 | **11.24** | 11.2 | -0.26 | 10,019 | 站内+chunirec |
| オモイヨシノ | MAS | 11.6 | **11.23** | 11.2 | -0.37 | 13,288 | 站内+chunirec |
| Clover Heart's `[日服]` | MAS | 11.5 | **11.15** | 11.1 | -0.35 | 10,973 | 站外(chunirec) |
| エピクロスの虹はもう見えない | MAS | 11.0 | **11.15** | 11.2 | +0.15 | 20,541 | 站内+CS+chunirec |
| Starlight Dance Floor | MAS | 11.5 | **11.14** | 11.1 | -0.36 | 13,366 | 站内+chunirec |
| ただ君に晴れ | MAS | 11.5 | **11.14** | 11.1 | -0.36 | 14,851 | 站内+chunirec |
| magnet | MAS | 11.5 | **11.14** | 11.1 | -0.36 | 12,404 | 站内+chunirec |
| Chocolate Happy | MAS | 11.5 | **11.13** | 11.1 | -0.37 | 12,017 | 站内+chunirec |
| 可愛くてごめん `[日服]` | MAS | 11.5 | **11.13** | 11.1 | -0.37 | 9,315 | 站外(chunirec) |
| 色は匂へど散りぬるを | MAS | 11.2 | **11.12** | 11.1 | -0.08 | 20,540 | 站内+CS+chunirec |
| メルト | MAS | 11.4 | **11.11** | 11.1 | -0.29 | 16,264 | 站内+chunirec |
| Sentimental Snow | MAS | 11.4 | **11.07** | 11.1 | -0.33 | 13,691 | 站内+chunirec |
| STRIPES feat. EL.J (2018 reinterpretation) | MAS | 11.4 | **11.06** | 11.1 | -0.34 | 11,858 | 站内+chunirec |
| Cry Baby | MAS | 11.4 | **11.06** | 11.1 | -0.34 | 10,380 | 站内+chunirec |
| TOMORROW `[日服]` | MAS | 11.3 | **11.06** | 11.1 | -0.24 | 15,835 | 站外(chunirec) |
| FRIDAY FRIDAY | MAS | 11.4 | **11.05** | 11.1 | -0.35 | 14,965 | 站内+chunirec |
| 鳥の詩 `[日服]` | MAS | 11.3 | **11.05** | 11.1 | -0.25 | 15,948 | 站外(chunirec) |
| 夢と夢～あの日のメロディ～ | MAS | 11.2 | **11.04** | 11.0 | -0.16 | 12,742 | 站内+chunirec |
| ホシトハナ `[日服]` | MAS | 11.4 | **11.03** | 11.0 | -0.37 | 14,146 | 站外(chunirec) |
| Distance `[日服]` | MAS | 11.4 | **11.03** | 11.0 | -0.37 | 11,914 | 站外(chunirec) |
| アルカリレットウセイ | MAS | 11.3 | **11.03** | 11.0 | -0.27 | 16,191 | 站内+chunirec |
| Help me, ERINNNNNN!!（Band ver.） | MAS | 10.9 | **11.03** | 11.0 | +0.13 | 20,669 | 站内+CS+chunirec |
| 恋のチャイム | MAS | 11.3 | **11.02** | 11.0 | -0.28 | 13,557 | 站内+chunirec |
| Agitation！ | MAS | 11.3 | **10.98** | 11.0 | -0.32 | 11,454 | 站内+chunirec |
| りばーぶ | MAS | 11.2 | **10.95** | 10.9 | -0.25 | 12,786 | 站内+chunirec |
| ダブルラリアット | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 13,059 | 站内+chunirec |
| Virtual to LIVE `[日服]` | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 13,724 | 站外(chunirec) |
| 夏色花火 | MAS | 11.3 | **10.94** | 10.9 | -0.36 | 8,005 | 站内+chunirec |
| むしとりのうた | MAS | 11.0 | **10.91** | 10.9 | -0.09 | 12,946 | 站内+chunirec |
| 橙の幻想郷音頭 | MAS | 10.7 | **10.89** | 10.9 | +0.19 | 15,288 | 站内+chunirec |
| Starduster | MAS | 10.8 | **10.88** | 10.9 | +0.08 | 9,780 | 站内+chunirec |
| ポルカドット | MAS | 11.2 | **10.87** | 10.9 | -0.33 | 11,459 | 站内+chunirec |
| ▲MEW▲△MEW△CAKE | MAS | 11.2 | **10.86** | 10.9 | -0.34 | 13,967 | 站内+chunirec |
| ODDS&ENDS | MAS | 10.6 | **10.81** | 10.8 | +0.21 | 16,602 | 站内+chunirec |
| 帰り道 | MAS | 10.9 | **10.59** | 10.6 | -0.31 | 9,306 | 站内+chunirec |
| ぽかぽかの星 | MAS | 10.9 | **10.57** | 10.6 | -0.33 | 12,401 | 站内+chunirec |
| こころここから | MAS | 10.3 | **10.51** | 10.5 | +0.21 | 16,687 | 站内+chunirec |
| Dreams Dreams:Kids Ver. | MAS | 10.4 | **10.44** | 10.4 | +0.04 | 13,094 | 站内+chunirec |
| キズナヒトツ | MAS | 10.7 | **10.42** | 10.4 | -0.28 | 9,529 | 站内+chunirec |
| 星色夜空 | MAS | 10.5 | **10.38** | 10.4 | -0.12 | 16,938 | 站内+chunirec |
| STARTLINER | MAS | 10.4 | **10.34** | 10.3 | -0.06 | 15,987 | 站内+chunirec |
| Grab your sword | MAS | 10.4 | **10.25** | 10.2 | -0.15 | 17,149 | 站内+chunirec |

## 三、WORLD'S END 等效拟合定数表（WE 全量，共 79 张）

> 注：WORLD'S END 官方无小数定数，下表将各 WE 谱面在同一多阈值 IRT 达成曲线下反演至常规谱面 `11.0–16.1` 等效难度标尺；无样本极新谱面按星级与原曲 MASTER 定数先验估算。

| 曲名 | WE属性 | 原曲MAS | 等效拟合 | 等效档 | 样本数 | 数据源 |
| :--- | :---: | :---: | :---: | :---: | ---: | :---: |
| I Wanna `[日服]` | 招☆5 | 15.2 | **15.94** | 15.9 | 2,439 | 站外(chunirec) |
| FREEDOM DiVE | 狂☆5 | 15.0 | **15.87** | 15.9 | 12,282 | 站内+chunirec |
| sølips | 蔵☆5 | 15.3 | **15.84** | 15.8 | 2,169 | 站内+chunirec |
| What's up? Pop! | 招☆4 | 15.3 | **15.81** | 15.8 | 5,899 | 站内+chunirec |
| コーチンズカップ・クラシック | ！☆4 | — | **15.79** | 15.8 | 3,817 | 站内+chunirec |
| ひつぎとふたご | 狂☆5 | 15.1 | **15.78** | 15.8 | 1,702 | 站内+chunirec |
| MEGALOVANIA `[日服]` | 避☆4 | 14.0 | **15.73** | 15.7 | 2,293 | 站外(chunirec) |
| Adverse Gaff `[日服]` | 撃☆4 | 14.9 | **15.65** | 15.7 | 965 | 站外(chunirec) |
| Garakuta Doll Play (sasakure.UK clutter remix) | 改☆4 | 15.6 | **15.64** | 15.6 | 14,354 | 站内+chunirec |
| Kaleidoscope `[日服]` | 狂☆3 | 15.2 | **15.63** | 15.6 | 1,417 | 站外(chunirec) |
| ウソラセラ | 両☆5 | 13.2 | **15.61** | 15.6 | 7,842 | 站内+chunirec |
| Title `[日服]` | 招☆3 | — | **15.61** | 15.6 | 4,807 | 站外(chunirec) |
| AMAZING MIGHTYYYY!!!! | 戻☆4 | 14.8 | **15.59** | 15.6 | 9,380 | 站内+chunirec |
| 花と、雪と、ドラムンベース。 | 撃☆4 | 14.6 | **15.54** | 15.5 | 1,385 | 站内+chunirec |
| Oshama Scramble! | 改☆3 | 14.0 | **15.53** | 15.5 | 13,583 | 站内+chunirec |
| BRAND NEW STARS!! (ALKALOID ver.) `[日服]` | 招☆5 | 12.6 | **15.52** | 15.5 | 1,010 | 站外(chunirec) |
| おくすり飲んで寝よう | 狂☆4 | 12.6 | **15.51** | 15.5 | 4,174 | 站内+chunirec |
| Nijirate Fanatics | ？☆3 | 14.4 | **15.51** | 15.5 | 6,453 | 站内+chunirec |
| otorii INNOVATED -[i]3- | 狂☆5 | 15.2 | **15.48** | 15.5 | 4,079 | 站内+chunirec |
| volcanic `[日服]` | 避☆4 | 14.4 | **15.47** | 15.5 | 650 | 站外(chunirec) |
| 可愛くてごめん `[日服]` | 狂☆3 | 11.5 | **15.45** | 15.4 | 2,891 | 站外(chunirec) |
| Imperishable Night 2006 (2016 Refine) | 狂☆5 | 14.7 | **15.42** | 15.4 | 327 | 站内+chunirec |
| Oshama Scramble! (Cranky Remix) | ？☆3 | 14.0 | **15.42** | 15.4 | 14,196 | 站内+chunirec |
| ETERNAL DRAIN | 狂☆3 | 13.5 | **15.36** | 15.4 | 4,068 | 站内+chunirec |
| チルノのパーフェクトさんすう教室 | 避☆2 | 12.9 | **15.35** | 15.3 | 12,678 | 站内+chunirec |
| GIGA BLAST `[日服]` | 蔵☆4 | 15.1 | **15.29** | 15.3 | 1,681 | 站外(chunirec) |
| セガサターン起動音[H.][Remix] `[仅国服在库]` | 舞☆4 | 14.0 | **15.24** | 15.2 | 27 | 仅站内 |
| ジングルベル | 改☆3 | 14.6 | **15.22** | 15.2 | 2,154 | 站内+chunirec |
| folern | 狂☆5 | 14.7 | **15.19** | 15.2 | 9,121 | 站内+chunirec |
| B.B.K.K.B.K.K. | 戻☆4 | 12.5 | **15.18** | 15.2 | 12,574 | 站内+chunirec |
| J219 `[日服]` | 狂☆1 | 14.5 | **15.17** | 15.2 | 1,341 | 站外(chunirec) |
| ナイト・オブ・ナイツ `[日服]` | 時☆3 | 12.2 | **15.15** | 15.2 | 1,609 | 站外(chunirec) |
| マツケンサンバⅡ | 狂☆2 | 12.7 | **15.12** | 15.1 | 4,757 | 站内+chunirec |
| Parad'ox | 狂☆5 | 14.7 | **15.11** | 15.1 | 4,549 | 站内+chunirec |
| volcanic | 狂☆4 | 14.4 | **15.10** | 15.1 | 7,591 | 站内+chunirec |
| GEMINI -M- | 舞☆4 | — | **15.07** | 15.1 | 7,834 | 站内+chunirec |
| M.L.V.G `[日服]` | 跳☆4 | 14.0 | **15.06** | 15.1 | 730 | 站外(chunirec) |
| Revived | 狂☆3 | 14.2 | **15.03** | 15.0 | 3,936 | 站内+chunirec |
| Teriqma `[日服]` | 割☆3 | 13.5 | **15.00** | 15.0 | 1,056 | 站外(chunirec) |
| 巫女みこナース・愛のテーマ | 狂☆2 | 12.6 | **15.00** | 15.0 | 7,008 | 站内+chunirec |
| ロキ | 割☆2 | 12.1 | **14.99** | 15.0 | 5,738 | 站内+chunirec |
| Fighting My Way `[日服]` | 戻☆2 | 13.9 | **14.96** | 15.0 | 1,422 | 站外(chunirec) |
| モア！ジャンプ！モア！ | 跳☆3 | 13.2 | **14.92** | 14.9 | 5,666 | 站内+chunirec |
| Reverberate `[仅国服在库]` | 半☆3 | 15.2 | **14.92** | 14.9 | 34 | 仅站内 |
| Kattobi KEIKYU Rider | 翔☆3 | 14.9 | **14.88** | 14.9 | 1,244 | 站内+chunirec |
| 《種子》 ～ Set You Free `[仅国服在库]` | 翔☆3 | 13.8 | **14.86** | 14.9 | 23 | 仅站内 |
| Trackless wilderness | 狂☆4 | 14.9 | **14.83** | 14.8 | 7,786 | 站内+chunirec |
| ラグトレイン | 両☆2 | 11.7 | **14.80** | 14.8 | 6,093 | 站内+chunirec |
| サドマミホリック `[日服]` | 両☆5 | 14.2 | **14.79** | 14.8 | 0 | 站外(官方基准(新谱)) |
| Invitation | 割☆3 | 11.8 | **14.79** | 14.8 | 979 | 站内+chunirec |
| 幾四音-Ixion- | 止☆1 | 12.0 | **14.77** | 14.8 | 5,979 | 站内+chunirec |
| Sunlight Starlight | 蔵☆4 | 14.1 | **14.76** | 14.8 | 1,218 | 站内+chunirec |
| ガチ恋ラビリンス | 改☆3 | 14.0 | **14.59** | 14.6 | 4,489 | 站内+chunirec |
| Reach For The Stars `[日服]` | 速☆2 | 13.1 | **14.58** | 14.6 | 438 | 站外(chunirec) |
| 強風オールバック | 戻☆3 | 12.8 | **14.49** | 14.5 | 2,595 | 站内+chunirec |
| イガク `[日服]` | 光☆2 | 13.9 | **14.49** | 14.5 | 916 | 站外(chunirec) |
| Starlight Disco | 舞☆3 | — | **14.42** | 14.4 | 4,357 | 站内+chunirec |
| Nyan Cat `[日服]` | 歌☆2 | 14.2 | **14.40** | 14.4 | 1,178 | 站外(chunirec) |
| M.S.S.Planet `[仅国服在库]` | 割☆3 | 12.3 | **14.37** | 14.4 | 17 | 仅站内 |
| Flap&Clap `[日服]` | 跳☆4 | 14.1 | **14.36** | 14.4 | 0 | 站外(官方基准(新谱)) |
| Ever green Never end | 翔☆2 | 12.6 | **14.32** | 14.3 | 853 | 站内+chunirec |
| 今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～ `[仅国服在库]` | 狂☆4 | 14.0 | **14.29** | 14.3 | 4 | 仅站内 |
| Blue Noise | 敷☆2 | 14.5 | **14.27** | 14.3 | 1,421 | 站内+chunirec |
| カオスが極まる | 両☆1 | 13.5 | **14.24** | 14.2 | 1,118 | 站内+chunirec |
| だんだん早くなる | 時☆1 | 11.5 | **14.23** | 14.2 | 11,556 | 站内+chunirec |
| Aleph-0 `[日服]` | 両☆3 | 14.9 | **14.19** | 14.2 | 0 | 站外(官方基准(新谱)) |
| 人生攻略☆Tips `[仅国服在库]` | 割☆1 | 11.9 | **14.06** | 14.1 | 26 | 仅站内 |
| まっすぐ→→→ストリーム！ | 狂☆2 | 13.1 | **14.05** | 14.1 | 9,413 | 站内+chunirec |
| シル・ヴ・プレジデント | 敷☆1 | 12.6 | **14.03** | 14.0 | 2,904 | 站内+chunirec |
| ヤババイナ `[日服]` | 狂☆3 | 14.3 | **13.98** | 14.0 | 0 | 站外(官方基准(新谱)) |
| 熱異常 `[日服]` | 敷☆3 | 14.2 | **13.94** | 13.9 | 0 | 站外(官方基准(新谱)) |
| 異星にいこうね | 翔☆2 | 13.2 | **13.92** | 13.9 | 1,741 | 站内+chunirec |
| 黒塗り世界宛て書簡 `[日服]` | 止☆3 | 13.6 | **13.73** | 13.7 | 0 | 站外(官方基准(新谱)) |
| 青春サイダー `[日服]` | 布☆3 | 12.9 | **13.51** | 13.5 | 10,726 | 站外(chunirec) |
| luminoid love PART2 `[日服]` | 弾☆2 | 14.2 | **13.42** | 13.4 | 0 | 站外(官方基准(新谱)) |
| アージェントシンメトリー `[日服]` | 両☆2 | 14.2 | **13.42** | 13.4 | 0 | 站外(官方基准(新谱)) |
| エテルニタス・ルドロジー `[日服]` | 狂☆2 | 13.8 | **13.28** | 13.3 | 0 | 站外(官方基准(新谱)) |
| レーイレーイ `[仅国服在库]` | ？☆2 | 13.3 | **13.21** | 13.2 | 1 | 仅站内 |
| STARTLINER `[仅国服在库]` | 避☆1 | 10.4 | **12.57** | 12.6 | 31 | 仅站内 |
