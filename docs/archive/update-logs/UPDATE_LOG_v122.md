# DeepChuni v122 · 主页名片与段位排序

2026-11-22。以 v121 为基线，已发布至 [deepchuni.xyz](https://deepchuni.xyz)。

## 改动

- 主页右侧原「国服 RATING」位置改为显示「【虹极】」等实际 Rating 档位。Rating 数值下方居中显示官方段位徽标，可点击进入段位进度。
- 段位徽标在桌面由 26 px 增至 30 px，移动端由 22 px 增至 26 px，360 px 及以下由 19 px 增至 23 px。缎带和徽标维持原生 94:46 比例。
- 主页与成绩页共用的定数版本选择器、B50、分表导出和定数变化对照统一从 MATE 排到 PARADISE LOST。
- 段位认定列表和快捷图标从无限段排到 1 段。同段位的套组沿用原有顺序，EXTRA 排在标准段位之后。段位下拉筛选也采用相同的高低顺序。

## 验证

- Chrome 在 320、360、390、1440 px 下验证了三套主题的名片排版，档位、数值与段位徽标居中，名片区域无横向溢出。
- 四个视口下核对段位卡片、快捷图标和点击筛选，五个定数下拉框的全部选项顺序通过核对。
- 三端构建一致性、`/api/build` 和前端脚本指纹校验通过。
- 全量回归 111/111 组通过。

记录见 [页面验收](docs/validation/v122/interface-verification.json)、[构建校验](docs/validation/v122/build-verification.json) 和 [全量回归](docs/validation/v122/test-results.json)。

## 部署

Cloudflare Worker 发布 ID 为 `44a37eae-f132-4fda-a21e-fd01f8f4a290`，回滚目标为 v121 的 `acb41481-b25e-451f-96ae-e2114cfcadd3`。本次发布仅涉及应用代码和三个静态文件，沿用原 D1 和 R2 绑定。

正式站的 `/api/build` 返回 v122，首页引用的 JS 和 CSS 指纹均与构建一致。390 px 访客模式实测通过主页名片对齐、段位排序与筛选和定数版本排序。见 [正式站验收记录](docs/validation/v122/online-check.json)。
