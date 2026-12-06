import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const snapshotPath = path.join(root, 'src', 'chunirec-snapshot.json');

const DIFF_MAP = { BAS: 0, ADV: 1, EXP: 2, MAS: 3, ULT: 4, WE: 5 };

function decodeHtml(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function stripTags(html) {
  return decodeHtml(String(html || '').replace(/<[^>]*>/g, '')).trim();
}

function parseBestTable(html) {
  const tbodyMatch = html.match(/<table[^>]*id=["']table_records_best_stat["'][^>]*>[\s\S]*?<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) throw new Error('Missing table_records_best_stat tbody');
  const tbody = tbodyMatch[1];
  const trMatches = [...tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  const rows = [];
  for (const m of trMatches) {
    const trHtml = m[1];
    if (/class=["'][^"']*dataTables_empty/i.test(trHtml)) continue;
    const tds = [...trHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x => x[1]);
    if (tds.length < 8) continue;
    const linkMatch = tds[1].match(/href=["']https?:\/\/db\.chunirec\.net\/music\/([a-f0-9]+)["']/i);
    if (!linkMatch) continue;
    const rank = Number(stripTags(tds[0]));
    const id = linkMatch[1];
    const title = stripTags(tds[1]);
    const diffText = stripTags(tds[2]);
    const difficulty = DIFF_MAP[diffText];
    const level = stripTags(tds[3]);
    const avgScore = Number(stripTags(tds[4]).replace(/,/g, ''));
    const avgRank = stripTags(tds[5]);
    const constant = Number(stripTags(tds[6]));
    const playRating = Number(stripTags(tds[7]));
    assert.ok(Number.isInteger(rank) && rank >= 1, `Invalid rank: ${rank}`);
    assert.ok(Number.isInteger(difficulty), `Unknown difficulty: ${diffText}`);
    assert.ok(Number.isInteger(avgScore) && avgScore >= 0 && avgScore <= 1010000, `Invalid avgScore: ${avgScore}`);
    assert.ok(Number.isFinite(constant), `Invalid constant for ${title}: ${tds[6]}`);
    assert.ok(Number.isFinite(playRating), `Invalid playRating for ${title}: ${tds[7]}`);
    rows.push({ rank, id, title, difficulty, level, avgScore, avgRank, constant, playRating });
  }
  return rows;
}

const bands = {};
let totalRows = 0;
let updatedAt = '2024-12-20';

for (let rc = 150; rc <= 177; rc++) {
  const bandKey = (rc / 10).toFixed(1);
  const url = `https://chunirec.net/stat/best?rc=${rc}&region=jp2`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml'
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const html = await res.text();
  if (rc === 150) {
    const upd = html.match(/(\d{4}\/\d{2}\/\d{2})\s*\(Non-periodically updating\)/i);
    if (upd) updatedAt = upd[1].replaceAll('/', '-');
  }
  const rows = parseBestTable(html);
  bands[bandKey] = rows;
  totalRows += rows.length;
  console.log(`rc=${rc} (${bandKey}): ${rows.length} rows`);
}

console.log(`Total extracted rows: ${totalRows}`);
assert.ok(totalRows > 1400, `Unexpectedly low total rows: ${totalRows}`);

const rawSnapshot = JSON.parse(await fs.readFile(snapshotPath, 'utf8'));
const existing = JSON.parse(gunzipSync(Buffer.from(rawSnapshot.gzip, 'base64')).toString('utf8'));
assert.equal(existing.charts.length, 6595, 'Existing 6,595 records charts must stay intact');

existing.bestStats = {
  updatedAt,
  sourceUrl: 'https://chunirec.net/stat/best',
  minBand: '15.0',
  maxBand: '17.6',
  totalRows,
  bands
};

const compressed = gzipSync(Buffer.from(JSON.stringify(existing)), { level: 9 }).toString('base64');
await fs.writeFile(snapshotPath, JSON.stringify({ gzip: compressed }) + '\n');
console.log('Updated src/chunirec-snapshot.json successfully. Gzip base64 length:', compressed.length);
