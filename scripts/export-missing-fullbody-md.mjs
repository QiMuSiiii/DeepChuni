import fs from 'node:fs';

const cat = JSON.parse(fs.readFileSync('src/avatar-catalog.json', 'utf8'));
const list = cat.avatars.filter(a => a.kind === 'game');
const wikiList = list.filter(a => String(a.image || '').includes('static.wikitide.net'));
const headOnlyList = list.filter(a => !String(a.image || '').includes('static.wikitide.net'));

const seriesOrder = [
  'CHUNITHM～PARADISE',
  'NEW',
  'SUN',
  'LUMINOUS',
  'VERSE',
  'X-VERSE',
  'X-VERSE-X',
  'MATE',
  '彩绿 / イロドリミドリ',
  'CARD MAKER',
  '其他角色'
];

const bySeries = new Map();
for (const s of seriesOrder) bySeries.set(s, []);
for (const a of list) {
  const k = a.seriesName || '其他角色';
  if (!bySeries.has(k)) bySeries.set(k, []);
  bySeries.get(k).push(a);
}

const escMd = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
const padId = id => Number.isInteger(id) ? String(id).padStart(6, '0') : '—';

const lines = [];
lines.push('# DeepChuni 待补充全身立绘角色完整清单');
lines.push('');
lines.push('- **生成日期**：2026-12-04（基于 `v215` 角色目录 `src/avatar-catalog.json`）');
lines.push(`- **全库总角色数**：${cat.avatars.length} 项（其中 SEGA 官网全身立绘 ${cat.avatars.filter(a => a.kind === 'sega').length} 项、站点内置 ${cat.avatars.filter(a => a.kind === 'bundled').length} 项）`);
lines.push(`- **本清单收录总数**：**${list.length}** 项`);
lines.push(`  - 仅 128×128 大头头像：**${headOnlyList.length}** 项`);
lines.push(`  - Wiki 暂代全身立绘（\`static.wikitide.net\`，一并计入待替换 HDD 原图）：**${wikiList.length}** 项`);
lines.push('');
lines.push('## 按系列汇总');
lines.push('');
lines.push('| 系列 | 待补总数 | 仅大头头像 | Wiki 暂代全身 |');
lines.push('| :--- | ---: | ---: | ---: |');
for (const [sn, items] of bySeries) {
  if (!items.length) continue;
  const wCnt = items.filter(a => String(a.image || '').includes('static.wikitide.net')).length;
  lines.push(`| ${escMd(sn)} | ${items.length} | ${items.length - wCnt} | ${wCnt} |`);
}
lines.push(`| **合计** | **${list.length}** | **${headOnlyList.length}** | **${wikiList.length}** |`);
lines.push('');

lines.push(`## 一、Wiki 暂代全身立绘清单（${wikiList.length} 项）`);
lines.push('');
lines.push('> 以下 52 项目前使用 `chunithmstory.miraheze.org` 抓取的全身立绘暂代，如从 HDD 提取到官方原图可直接替换。');
lines.push('');
lines.push('| 游戏 ID | HDD 编号参考 | 角色标识 | 角色名 | 系列 | 当前状态 |');
lines.push('| ---: | :--- | :--- | :--- | :--- | :--- |');
for (const a of [...wikiList].sort((x, y) => (x.gameId ?? 0) - (y.gameId ?? 0))) {
  const hddRef = Number.isInteger(a.gameId) ? `\`chara${padId(a.gameId)}\`` : '—';
  lines.push(`| ${a.gameId ?? '—'} | ${hddRef} | \`${a.id}\` | ${escMd(a.name)} | ${escMd(a.seriesName)} | Wiki 暂代全身 |`);
}
lines.push('');

lines.push(`## 二、全量完整清单（按游戏 ID 升序，共 ${list.length} 项）`);
lines.push('');
lines.push('| 游戏 ID | HDD 编号参考 | 角色标识 | 角色名 | 系列 | 当前状态 |');
lines.push('| ---: | :--- | :--- | :--- | :--- | :--- |');
for (const a of [...list].sort((x, y) => (x.gameId ?? 0) - (y.gameId ?? 0))) {
  const isWiki = String(a.image || '').includes('static.wikitide.net');
  const hddRef = Number.isInteger(a.gameId) ? `\`chara${padId(a.gameId)}\`` : '—';
  lines.push(`| ${a.gameId ?? '—'} | ${hddRef} | \`${a.id}\` | ${escMd(a.name)} | ${escMd(a.seriesName)} | ${isWiki ? 'Wiki 暂代全身' : '仅大头头像'} |`);
}
lines.push('');

fs.writeFileSync('docs/AVATAR_MISSING_FULLBODY.md', lines.join('\n'), 'utf8');
console.log('Wrote clean UTF-8 docs/AVATAR_MISSING_FULLBODY.md:', { total: list.length, headOnly: headOnlyList.length, wikiTemp: wikiList.length });
