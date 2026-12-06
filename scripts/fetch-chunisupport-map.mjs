import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';

// ChuniSupport song ids are 16-hex strings; the site catalog uses official numeric ids.
// The documented public catalog carries both the confirmed flag and the official ID.
const SOURCE = 'https://static.chunisupport.net/v1/songs.json';
const out = new URL('../src/chunisupport-map.json', import.meta.url);

async function fetchSongs() {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(SOURCE, {headers: {Accept: 'application/json'}});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!Array.isArray(data.songs)) throw new Error('unexpected payload');
      return data.songs;
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 1200 * (attempt + 1)));
    }
  }
  throw lastError;
}

const songs = await fetchSongs();
const byOfficialId = {};
const byChart = {};
const keys=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'];
const history=JSON.parse(await readFile(new URL('../src/history-snapshots.json',import.meta.url),'utf8'));
const localCatalog=JSON.parse(gunzipSync(Buffer.from(history['25000'].gzip,'base64')).toString('utf8'));
const local=new Map(localCatalog.songs.flatMap(song=>song.difficulties.map(chart=>[song.id+':'+chart.difficulty,chart.level_value])));
for (const song of songs) {
  const official = String(song.official_idx ?? '').trim();
  const id = String(song.id || '').trim();
  if (!/^\d+$/.test(official)||!(/^[0-9a-f]{16}$/.test(id))) continue;
  byOfficialId[official]=id;
  for(const [difficulty,label] of keys.entries()){
    const chart=song.charts?.[label];
    if(!chart)continue;
    const key=Number(official)+':'+difficulty,own=Boolean(chart.is_const_unknown);
    const value=own?local.get(key):chart.const;
    byChart[key]=[Number.isFinite(value)&&value>0?value:null,own?1:0];
  }
}
await writeFile(out, JSON.stringify({
  source: SOURCE,
  retrievedAt: new Date().toISOString().slice(0, 10),
  count: Object.keys(byOfficialId).length,
  byOfficialId,
  byChart
}, null, 0) + '\n');
console.log('chunisupport map: ' + Object.keys(byOfficialId).length + ' songs -> src/chunisupport-map.json');
