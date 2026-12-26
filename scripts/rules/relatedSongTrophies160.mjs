import { translateTrophyConditionJaToZh } from './trophyRules.mjs';
import { titleKey } from './songIntelSources159.mjs';

function clean(text) {
  return String(text || '').replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => String.fromCodePoint(code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s*\*\d+\b/g, '').replace(/\s*※$/, '').trim();
}

const nameKey = text => clean(text).normalize('NFKC').toLowerCase()
  .replace(/の試練を越えし者/g, 'の試練を超えし者')
  .replace(/✕/g, '×')
  .replace(/[\s\u3000・･.…⋯—―─━\-－~〜～'’"“”「」『』!！?？]+/g, '');

export function routineSongAj(trophy, song) {
  if (nameKey(trophy.n) !== nameKey(song.title)) return false;
  const condition = clean(trophy.cj).replace(/^\[[^\]]+\]\s*/, '').replace(/\s+/g, '');
  const match = condition.match(/^(?:(.*?)\/)?(?:EXPERT|MASTER|ULTIMA)\/ALLJUSTICE(?:達成)?$/i);
  return Boolean(match && (!match[1] || titleKey(match[1]) === titleKey(song.title)));
}

export function versionMasteryTrophy(trophy) {
  return /^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(clean(trophy?.n));
}

export function relatedSongTrophies(items, songs) {
  const bySong = new Map();
  const byName = new Map();
  // Prefer official IDs over duplicate Wiki spelling or footnote variants.
  const sorted = [...items].sort((a, b) => Number(b.id != null) - Number(a.id != null));
  for (const item of sorted) {
    const key = nameKey(item.n);
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(item);
    for (const id of item.sids || []) {
      if (!bySong.has(id)) bySong.set(id, []);
      bySong.get(id).push(item);
    }
  }
  const normalSong = new Map();
  for (const song of songs.values()) if (song.id < 8000) normalSong.set(titleKey(song.title), song.id);

  return (song, archive) => {
    const found = new Map();
    const add = item => {
      if (routineSongAj(item, song) || versionMasteryTrophy(item)) return;
      const key = nameKey(item.n) + '|' + (item.r || '');
      const existing = found.get(key);
      if (existing) return;
      const {n, r, cz, cj, st, id, nt} = item;
      found.set(key, {n:clean(n), ...(r ? {r} : {}), cz, cj, ...(nt ? {nt} : {}), ...(st ? {st} : {}), ...(id != null ? {id} : {})});
    };
    const baseId = song.id >= 8000 ? normalSong.get(titleKey(song.title)) : song.id;
    for (const item of bySong.get(baseId) || []) add(item);
    if (baseId !== song.id) for (const item of bySong.get(song.id) || []) add(item);

    let note = '';
    const rows = archive?.titles || [];
    for (let index = 1; index < rows.length; index++) {
      const row = rows[index];
      if (row.length === 1) { note = clean(row[0]); continue; }
      const [name, requirement] = row.map(clean);
      if (!name || !requirement || name === '称号' || /^(?:ALL JUSTICE\((?:EXPERT|MASTER|ULTIMA)\)|\(楽曲名\))$/.test(name)) continue;
      const candidates = byName.get(nameKey(name)) || [];
      const candidate = candidates.find(it => it.sids?.includes(song.id) || it.sids?.includes(baseId))
        || candidates.find(it => !it.sids?.length);
      const trophy = {n:name, cj:requirement};
      if (routineSongAj(trophy, song)) continue;
      const baseRequirement = requirement.split('※')[0].trim();
      const contextual = titleKey(baseRequirement).includes(titleKey(song.title) + '/') ? baseRequirement : song.title + '/' + baseRequirement;
      const useCanonical = candidate?.cj?.includes('/') && /(?:プレイ|RANK|ALL\s*JUSTICE|FULL\s*CHAIN|MISS|クリア)/i.test(candidate.cj);
      const condition = useCanonical ? candidate.cj : contextual;
      const normalized = condition.replace(/ALL\s*JUSTICE\s*達成/g, 'ALL JUSTICE達成').replace(/(RANK\s*[SAB]+\+?)\s*達成/g, '$1達成');
      const translated = translateTrophyConditionJaToZh(normalized, songs, {knownSongs:[song.title]})
        .replace(/达成\s*达成/g, '达成').replace(/游玩中に1回MISS/g, '游玩过程中恰好 1 次 MISS');
      const kinds = {gray:'normal', gold:'gold', silver:'silver', platina:'platina', rainbow:'rainbow'};
      const item = candidate ? {...candidate} : {n:name, r:kinds[archive.title_kinds?.[index - 1]]};
      item.cj = condition;
      item.cz = translated;
      const since = requirement.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})以降の達成が必要/);
      if (since) item.nt = '需在 ' + since.slice(1).join('/') + ' 起重新达成。';
      if (note) {
        const prior = note.match(/条件[『「]?(.*?)を未達成の場合、\s*(\d{4}\/\d{1,2}\/\d{1,2})以降の新規入手は不可/);
        item.nt = prior ? '如未在 ' + prior[2] + ' 之前完成前置条件，此后无法新取得。前置条件：' + prior[1].replace(/[『』「」]/g, '').trim() : note;
      }
      // A per-song page can specify the actual requirement where the game only shows flavour text.
      const key = nameKey(item.n) + '|' + (item.r || '');
      if (found.has(key)) found.delete(key);
      add(item);
    }
    return [...found.values()];
  };
}
