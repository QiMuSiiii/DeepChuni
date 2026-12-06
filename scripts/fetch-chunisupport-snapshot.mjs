import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync, gunzipSync} from 'node:zlib';

const ROOT = new URL('../', import.meta.url);
const readJson = async name => JSON.parse(await readFile(new URL('src/' + name, ROOT), 'utf8'));
const norm = t => String(t || '').normalize('NFKC').trim();

const chunirec = await readJson('chunirec-snapshot.json');
const snapshot = JSON.parse(gunzipSync(Buffer.from(chunirec.gzip, 'base64')).toString('utf8'));
const map = await readJson('chunisupport-map.json');
const byOfficial = map.byOfficialId || {};

const cn = await readJson('catalog-24000.json');
const jpRaw = await readJson('history-snapshots.json');
const jp = JSON.parse(gunzipSync(Buffer.from(jpRaw['25000'].gzip, 'base64')).toString('utf8'));

// Title -> numeric ids. JP MATE first, CN fallback.
const byTitle = new Map();
for (const song of [...jp.songs, ...cn.songs]) {
  const key = norm(song.title);
  if (!byTitle.has(key)) byTitle.set(key, new Set());
  byTitle.get(key).add(Number(song.id));
}
function resolveNumeric(title, difficulty) {
  const ids = [...(byTitle.get(norm(title)) || [])];
  if (!ids.length) return null;
  if (ids.length === 1) return ids[0];
  // Ambiguous title: prefer a song that actually has this difficulty.
  for (const source of [jp, cn]) {
    for (const song of source.songs) {
      if (!ids.includes(Number(song.id))) continue;
      if ((song.difficulties || []).some(d => Number(d.difficulty) === Number(difficulty))) return Number(song.id);
    }
  }
  return null;
}

const keys = new Map();
for (const list of Object.values(snapshot.bestStats?.bands || {})) {
  for (const row of list) {
    const numeric = resolveNumeric(row.title, row.difficulty);
    if (numeric == null) continue;
    keys.set(numeric + ':' + row.difficulty, {id: numeric, difficulty: Number(row.difficulty)});
  }
}
const charts = [...keys.values()];
const DIFFS = ['basic', 'advanced', 'expert', 'master', 'ultima'];
const out = {};
let done = 0, skipped = 0, failed = 0;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function fetchChart(chart) {
  const csId = byOfficial[String(chart.id)];
  if (!csId) return null;
  const url = 'https://api.chunisupport.net/internal/songs/' + encodeURIComponent(csId) + '/stats/' + DIFFS[chart.difficulty];
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, {headers: {Accept: 'application/json'}});
      if (response.status === 404) return null;
      if (response.status === 429) { await sleep(5000 * (attempt + 1)); continue; }
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      if (!Array.isArray(payload.stats)) return null;
      const bands = {};
      for (const band of payload.stats) {
        bands[band.rating_band] = {
          players: Number(band.player_count) || 0,
          avg: Number.isFinite(band.average_score) ? band.average_score : null,
          median: Number.isFinite(band.median_score) ? band.median_score : null,
          rank: band.rank || {},
          combo: band.combo || {},
          clear: band.clear || {}
        };
      }
      return {id: chart.id, difficulty: chart.difficulty, bands};
    } catch (error) {
      if (attempt === 3) throw error;
      await sleep(1000 * (attempt + 1));
    }
  }
  return null;
}

async function worker() {
  while (charts.length) {
    const chart = charts.shift();
    try {
      const result = await fetchChart(chart);
      if (result) out[chart.id + ':' + chart.difficulty] = result;
      else skipped++;
    } catch (error) {
      failed++;
      console.error('FAIL', chart.id + ':' + chart.difficulty, error.message);
    }
    done++;
    if (done % 25 === 0) console.log('progress', done, 'charts, saved', Object.keys(out).length, 'failed', failed);
    await sleep(220);
  }
}

console.log('resolved charts:', charts.length);
await Promise.all([worker(), worker()]);
const payload = JSON.stringify({charts: out});
const file = {
  source: 'https://api.chunisupport.net/internal/songs/:id/stats/:difficulty',
  retrievedAt: new Date().toISOString(),
  chartCount: Object.keys(out).length,
  gzip: gzipSync(Buffer.from(payload, 'utf8')).toString('base64')
};
await writeFile(new URL('src/chunisupport-snapshot.json', ROOT), JSON.stringify(file) + '\n');
console.log('PASS chunisupport snapshot:', file.chartCount, 'charts,', Math.round(file.gzip.length / 1024), 'KB base64, skipped', skipped, 'failed', failed);
