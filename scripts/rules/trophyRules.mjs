// scripts/rules/trophyRules.mjs (Authored in collaboration with Web Gemini 4 Neon · High)

export const TROPHY_CATEGORIES = Object.freeze([
  { id: 'song_play', label: '曲目游玩与彩蛋' },
  { id: 'mastery', label: '理论值与全谱制霸' },
  { id: 'class', label: '段位认定' },
  { id: 'rating', label: 'Rating 与实力' },
  { id: 'map_unlock', label: '地图与课题解禁' },
  { id: 'chara', label: '角色羁绊与培养' },
  { id: 'match_team', label: '对战与联机团队' },
  { id: 'progress', label: '账号与系统进度' },
  { id: 'collab', label: '活动与他游联动' },
  { id: 'discontinued', label: '旧版绝版与赛事' },
]);

export function normalizeJa(str) {
  return String(str || '')
    .replace(/\u3000/g, ' ')
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[〜～]/g, '～')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyTrophyCategory(entry = {}) {
  const cond = normalizeJa(entry.cond_ja || '');
  const title = normalizeJa(entry.title_ja || '');
  const src = normalizeJa(entry.source_page || '');
  const rarity = (entry.rarity || '').toLowerCase();
  const text = `${cond} ${title}`;

  if (
    entry.status === 'discontinued' ||
    src.includes('新規取得不可') ||
    /(?:現在(?:獲得|取得)不可|新規(?:獲得|取得)不可|獲得期間終了|削除曲|開催終了|ロケテスト|KING\s*of\s*Performai|KOP|全国頂上決戦|店舗予選|天下一音ゲ祭.*(?:予選|決勝|出場|優勝))/.test(cond)
  ) {
    return 'discontinued';
  }
  if (/(?:クラス認定|CLASS\s*(?:[IVX∞]+|\d+)|段位|金合格|銀合格|コース(?:モード)?.*(?:クリア|合格|制覇)|エンブレム)/.test(cond)) {
    return 'class';
  }
  if (/(?:レーティング|RATING|レート\s*\d|MAXレーティング|ベスト枠|虹レ)/.test(cond)) {
    return 'rating';
  }
  if (
    src.includes('マッチング') ||
    /(?:店内マッチング|全国対戦|マッチング|チーム(?:ポイント|ランク|ランキング|戦)|TEAM|マルチプレイ|[2-4]人(?:以上)?で|2人以上|3人以上|4人で|全員(?:同じ|違う|FULL|ALL|RANK|クリア|スコア))/.test(cond)
  ) {
    return 'match_team';
  }
  if (
    rarity === 'frame_chara' ||
    /(?:キャラクター(?:ランク|RANK)?|キャラ(?:ランク|RANK)?|限界突破|メイトルーム|MATE\s*ROOM|トランスフォーム|ストーリー.*解放)/.test(cond)
  ) {
    return 'chara';
  }
  if (
    rarity === 'frame_collab' ||
    /(?:maimai|オンゲキ|ゲキチュウマイ|他機種連動|連動(?:イベント|特典|楽曲)?|コラボ|イベントランキング|スタンプラリー|グッズキャンペーン|シリアルコード|サウンドトラック|CD購入|ライブ会場|チュウニズムライブ|イロドリミドリ.*(?:ライブ|CD|キャンペーン))/.test(cond)
  ) {
    return 'collab';
  }
  if (
    /(?:マップ|MAP|エリア|ep\.[IVX\d]+|エピソード|課題曲|Linked\s*(?:VERSE|GATE)|UNLOCK\s*CHALLENGE|アンロックチャレンジ|伝導|ワールドエンド解禁|マップ完走|マップ制覇|ちほー)/.test(cond)
  ) {
    return 'map_unlock';
  }
  if (
    rarity === 'image' ||
    rarity === 'frame_ver' ||
    /(?:の全ての譜面で|バージョン.*制覇|全曲|全譜面|全ジャンル|全難易度.*(?:ALL\s*JUSTICE|FULL\s*COMBO|RANK\s*SSS)|ALL\s*JUSTICE\s*CRITICAL|\bAJC\b|理論値|1,?010,?000|合計\d+曲|累計\d+曲|\d+曲(?:以上)?(?:ALL\s*JUSTICE|FULL\s*COMBO|RANK\s*SSS))/.test(cond)
  ) {
    return 'mastery';
  }
  if (
    /(?:デフォルト称号|初期称号|最初から所持|引き継ぎ|プレイヤーレベル|PLAYER\s*LEVEL|トータルプレイ|総プレイ|累計プレイ|継続ログイン|ログイン日数|連続ログイン|ペンギンスタチュウ|チュウニズムネット|CHUNITHM-NET|フレンド|チケット|通貨|カスタマイズ|アバター|マップアイコン|ネームプレート|スキル(?:を)?(?:\d+種|全て|購入|所持))/.test(cond)
  ) {
    return 'progress';
  }
  if (
    src.includes('楽曲プレイ') ||
    (Array.isArray(entry.matched_song_ids) && entry.matched_song_ids.length > 0) ||
    /^\[[^\]]+\]/.test(cond) ||
    /(?:プレイ|クリア|ALL\s*JUSTICE|FULL\s*COMBO|FULL\s*CHAIN|RANK\s*[SAB]|スコア|MISS|ATTACK|JUSTICE|コンボ|1クレジット|SONIC|ミラー|デンジャースキル)/.test(text)
  ) {
    return 'song_play';
  }
  return 'progress';
}

const GENRE_PREFIX_MAP = new Map([
  ['P&A', 'POPS & ANIME'],
  ['nico', 'niconico'],
  ['東方', '东方Project'],
  ['VAR', 'VARIETY'],
  ['イロドリ', 'イロドリミドリ'],
  ['イロドリミドリ', 'イロドリミドリ'],
  ['撃舞', 'ゲキマイ'],
  ['ゲキマイ', 'ゲキマイ'],
  ['ORI', 'ORIGINAL'],
  ['WE', "WORLD'S END"],
]);

const AMBIGUOUS_SHORT_TITLES = new Set([
  'ALL', 'AIR', 'END', 'NEW', 'MAX', 'ONE', 'TWO', 'RED', 'BLUE',
  'RANK', 'MISS', 'FULL', 'GOLD', 'STAR', 'PLAY', 'TEAM', 'MAP', 'CLASS',
  'SONIC', 'SPEED', 'CLEAR', 'SCORE', 'COMBO', 'SKILL', 'STAGE', 'MASTER',
]);

const sortedTitlesCache = new WeakMap();

function getSortedSongTitles(songTitlesMap) {
  if (!songTitlesMap) return [];
  if (typeof songTitlesMap === 'object' && sortedTitlesCache.has(songTitlesMap)) {
    return sortedTitlesCache.get(songTitlesMap);
  }
  let raw = [];
  if (Array.isArray(songTitlesMap)) raw = songTitlesMap;
  else if (songTitlesMap instanceof Set) raw = Array.from(songTitlesMap);
  else if (songTitlesMap instanceof Map) {
    for (const [k, v] of songTitlesMap.entries()) {
      if (typeof v === 'string' && v.length > 0) raw.push(v);
      else if (typeof v === 'object' && v?.title) raw.push(v.title);
      else if (typeof k === 'string') raw.push(k);
    }
  } else if (typeof songTitlesMap === 'object') {
    for (const [k, v] of Object.entries(songTitlesMap)) {
      if (typeof v === 'string' && v.length > 0) raw.push(v);
      else if (typeof v === 'object' && v?.title) raw.push(v.title);
      else raw.push(k);
    }
  }
  const uniq = Array.from(new Set(raw.map((s) => normalizeJa(s)).filter((s) => s.length >= 2)));
  uniq.sort((a, b) => b.length - a.length);
  if (typeof songTitlesMap === 'object') sortedTitlesCache.set(songTitlesMap, uniq);
  return uniq;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isTokenBoundary(str, start, end) {
  const prev = start > 0 ? str[start - 1] : '';
  const next = end < str.length ? str[end] : '';
  const leftOk = !prev || /[\s\/／・、,，。\[\]「」『』()（）]/.test(prev);
  const rightOk = !next || /[\s\/／・、,，。\[\]「」『』()（）をのがはでと]/.test(next);
  return leftOk && rightOk;
}

export function translateTrophyConditionJaToZh(condJa, songTitlesMap = null, options = {}) {
  let text = normalizeJa(condJa);
  if (!text) return '';
  text = text.replace(/\*\d+/g, '').trim();

  const masks = [];
  const putMask = (raw, type) => {
    const idx = masks.length;
    const token = `__DC_${type}_${idx}__`;
    masks.push({ token, raw, type });
    return token;
  };

  let genrePrefixZh = '';
  const genreMatch = text.match(/^\[([^\]]+)\]\s*/);
  if (genreMatch) {
    const parts = genreMatch[1].split('+').map((g) => GENRE_PREFIX_MAP.get(g.trim()) || g.trim());
    genrePrefixZh = `【${parts.join(' + ')}】`;
    text = text.slice(genreMatch[0].length);
  }

  const RULE_QUOTED_RE = /^(?:BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END|ALL\s*JUSTICE|FULL\s*COMBO|FULL\s*CHAIN|SONIC)$/i;
  text = text.replace(/『([^』]+)』/g, (m, inner) => {
    if (RULE_QUOTED_RE.test(inner.trim())) return inner.trim();
    return putMask(`『${inner}』`, 'QUOTE');
  });
  text = text.replace(/「([^」]+)」/g, (m, inner) => {
    if (RULE_QUOTED_RE.test(inner.trim())) return inner.trim();
    return putMask(`「${inner}」`, 'QUOTE');
  });

  const knownList = Array.isArray(options.knownSongs) ? options.knownSongs.map(normalizeJa).filter(Boolean).sort((a, b) => b.length - a.length) : [];
  const catalogList = getSortedSongTitles(songTitlesMap);
  const triedSongs = new Set();

  const maskSongList = (list, isKnown) => {
    for (const title of list) {
      if (!title || triedSongs.has(title)) continue;
      triedSongs.add(title);
      const isShortAscii = /^[A-Za-z0-9\s\-+!?.'&]+$/.test(title) && title.length <= 5;
      const needStrictBoundary = !isKnown && (isShortAscii || title.length <= 3 || AMBIGUOUS_SHORT_TITLES.has(title.toUpperCase()));
      let pos = text.indexOf(title);
      while (pos !== -1) {
        const before = text.slice(Math.max(0, pos - 12), pos);
        if (!/__DC_[A-Z]+_\d*$/.test(before)) {
          const end = pos + title.length;
          if (!needStrictBoundary || isTokenBoundary(text, pos, end)) {
            const tok = putMask(`《${title}》`, 'SONG');
            text = text.slice(0, pos) + tok + text.slice(end);
            pos = text.indexOf(title, pos + tok.length);
            continue;
          }
        }
        pos = text.indexOf(title, pos + title.length);
      }
    }
  };
  maskSongList(knownList, true);
  maskSongList(catalogList, false);

  if (text.includes('/') && !/^\d{4}\/\d{1,2}\/\d{1,2}/.test(text)) {
    const segs = text.split('/').map((s) => s.trim()).filter(Boolean);
    const songSegs = [];
    let i = 0;
    while (i < segs.length && /^__DC_(?:SONG|QUOTE)_\d+__$/.test(segs[i])) {
      songSegs.push(segs[i]);
      i++;
    }
    if (songSegs.length > 0 && i < segs.length) {
      const rest = segs.slice(i);
      const diffSegRe = /^(?:(?:BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END)(?:以下全て|以上|以下)?|全難易度|いずれかの難易度|難易度不問)$/i;
      let diffPart = '';
      if (rest.length >= 2 && diffSegRe.test(rest[0])) {
        diffPart = `（${rest.shift()}）`;
      }
      text = `${songSegs.join('、')}${diffPart} ${rest.join('，')}`;
    } else {
      text = segs.join(' / ');
    }
  }

  const PHRASE_RULES = [
    [/現在(?:獲得|取得)不可/g, '当前已无法获取'],
    [/新規(?:獲得|取得)不可/g, '现已无法新获取'],
    [/削除曲のため(?:獲得|取得)不可/g, '因曲目已删除，现无法获取'],
    [/削除曲/g, '已删除曲目'],
    [/期間限定/g, '限时'],
    [/開催終了/g, '活动已结束'],
    [/最初から所持/g, '初始默认拥有'],
    [/デフォルト称号\s*セットすると、称号を付け替えられます/g, '默认称号（装备后可随时更换其他称号）'],
    [/デフォルト称号/g, '默认称号（初始自带）'],
    [/初期称号/g, '初始称号'],
    [/CHUNITHM(?:（無印）|\(無印\))?から(?:の)?引き継ぎ/g, '从初代 CHUNITHM 继承数据'],
    [/前作から(?:の)?引き継ぎ/g, '从前作继承数据'],
    [/データ引き継ぎ/g, '继承存档数据'],
    [/の全ての譜面でRANK\s*(SSS\+|SSS|SS\+|SS|S\+|S)を達成した証です。?/gi, '的全部谱面达成 RANK $1 的证明'],
    [/の全ての譜面で(ALL\s*JUSTICE|FULL\s*COMBO)を達成した証です。?/gi, '的全部谱面达成 $1 的证明'],
    [/プレイヤーレベル(?:が)?(\d+)(?:に到達|以上|達成)/g, '玩家等级达到 $1'],
    [/プレイヤーレベル/g, '玩家等级'],
    [/全ての都道府県でCHUNITHMをプレイ/g, '在日本全部 47 个都道府县游玩 CHUNITHM'],
    [/全国47都道府県/g, '日本全国 47 个都道府县'],
    [/トータルプレイ(?:回数|曲数)(?:が)?(\d+)(?:回|曲)?(?:以上|達成)?/g, '总游玩次数达到 $1 次'],
    [/総プレイ楽曲数(?:が)?(\d+)曲(?:以上|達成)?/g, '总游玩曲目数达到 $1 首'],
    [/総プレイ(?:回数)?(?:が)?(\d+)回(?:以上|達成)?/g, '累计游玩达到 $1 次'],
    [/継続ログイン(?:日数)?(\d+)日(?:以上|達成)?/g, '累计登录满 $1 天'],
    [/連続ログイン(\d+)日(?:以上|達成)?/g, '连续登录 $1 天'],
    [/ログインボーナス/g, '登录奖励'],
    [/チュウニズムネット|CHUNITHM-NET/g, 'CHUNITHM-NET'],
    [/ペンギンスタチュウ/g, '企鹅雕像'],
    [/クラス認定\s*CLASS\s*([IVX∞]+|\d+)\s*(金合格|銀合格|合格)/g, '段位认定 CLASS $1 $2'],
    [/クラス認定\s*CLASS\s*([IVX∞]+|\d+)\s*全コース(?:クリア|合格|制覇)/g, '段位认定 CLASS $1 全赛道通关'],
    [/クラス認定/g, '段位认定'],
    [/コースモード/g, '段位赛道模式'],
    [/MAXレーティング(?:が)?(\d+(?:\.\d+)?)(?:以上|到達|達成)?/g, '最高 Rating 达到 $1'],
    [/レーティング(?:が)?(\d+(?:\.\d+)?)(?:以上|到達|達成)?/g, 'Rating 达到 $1'],
    [/RATING\s*(\d+(?:\.\d+)?)(?:以上|到達|達成)?/gi, 'Rating 达到 $1'],
    [/レーティング/g, 'Rating'],
    [/キャラクター\s*(__DC_QUOTE_\d+__)\s*\/\s*キャラクターランク\s*(\d+)\s*\/\s*プレイ/g, '角色 $1 达到 RANK $2 后游玩'],
    [/キャラクター(__DC_QUOTE_\d+__)(?:を)?(?:セットして|使って|使用して)(\d+)回プレイ/g, '使用角色 $1 游玩 $2 次'],
    [/キャラクター(__DC_QUOTE_\d+__)の(?:キャラクター)?(?:ランク|RANK)(?:が)?(\d+)(?:以上|到達|達成)?/g, '角色 $1 的 RANK 达到 $2'],
    [/キャラクター(__DC_QUOTE_\d+__)(?:を)?(\d+)回限界突破/g, '将角色 $1 限界突破 $2 次'],
    [/キャラクター(__DC_QUOTE_\d+__)(?:を)?限界突破/g, '对角色 $1 进行限界突破'],
    [/(?:キャラクター|キャラ)(?:ランク|RANK)\s*(?:が)?(\d+)(?:以上|到達|達成)?/g, '角色 RANK 达到 $1'],
    [/キャラクター\s*(__DC_QUOTE_\d+__)/g, '角色 $1'],
    [/限界突破(?:を)?(\d+)回/g, '完成 $1 次限界突破'],
    [/限界突破/g, '限界突破'],
    [/メイトルーム/g, 'Mate Room'],
    [/マップ(__DC_QUOTE_\d+__)(?:を)?(?:完走|制覇)/g, '走完（制霸）地图 $1'],
    [/(__DC_QUOTE_\d+__)マップ(?:を)?(?:完走|制覇)/g, '走完（制霸）$1 地图'],
    [/マップ(?:を)?(?:完走|制覇)/g, '走完（制霸）指定地图'],
    [/全マップ(?:を)?(?:完走|制覇)/g, '制霸全部地图'],
    [/マップ(?:を進め|進行|報酬)/g, '推进地图进度获取'],
    [/課題曲(?:を)?クリア/g, '通关课题曲'],
    [/課題曲/g, '课题曲'],
    [/伝導(?:で)?解禁/g, '通过传导解禁'],
    [/UNLOCK\s*CHALLENGE(?:を)?クリア/g, '通关 UNLOCK CHALLENGE'],
    [/他機種連動/g, '他机种联动'],
    [/maimai\s*(?:でらっくす|DX)(?:との)?連動/gi, '与 maimai DX 联动'],
    [/maimai(?:との)?連動/gi, '与 maimai 联动'],
    [/オンゲキ(?:との)?連動/g, '与 オンゲキ（音击）联动'],
    [/イベントランキング(\d+)位以内/g, '活动排行榜进入前 $1 名'],
    [/イベントランキング/g, '活动排行榜'],
    [/スタンプラリー/g, '集章活动'],
    [/コラボイベント/g, '联动活动'],
    [/([2-4])人以上で店内マッチング(?:して|で|を行い)?/g, '$1 人及以上店内联机匹配，'],
    [/([2-4])人で店内マッチング(?:して|で|を行い)?/g, '$1 人店内联机匹配，'],
    [/([2-4])人以上/g, '$1 人及以上联机'],
    [/店内マッチング(?:して|で|を)?/g, '在店内联机匹配中'],
    [/全国対戦(?:で|にて)?(\d+)連勝/g, '全国对战达成 $1 连胜'],
    [/全国対戦(?:で|にて)?(\d+)勝/g, '全国对战累计获胜 $1 场'],
    [/全国対戦/g, '全国对战'],
    [/全員(?:が)?同じ難易度(?:で)?/g, '全员选择相同难度'],
    [/全員(?:が)?違う難易度(?:で)?/g, '全员选择不同难度'],
    [/全員(?:が)?異なる難易度(?:で)?/g, '全员选择不同难度'],
    [/全員(?:が)?FULL\s*COMBO(?:達成)?/gi, '全员达成 FULL COMBO'],
    [/全員(?:が)?ALL\s*JUSTICE(?:達成)?/gi, '全员达成 ALL JUSTICE'],
    [/全員(?:が)?クリア/g, '全员通关'],
    [/1人で|1人/g, '单人游玩'],
    [/チームランキング/g, '团队（TEAM）排行榜'],
    [/チームポイント/g, '团队（TEAM）积分'],
    [/1クレジット中(?:に)?全て(?:の曲を)?プレイ/g, '单币（1 Credit）内全部游玩'],
    [/1クレジット中(?:に)?同じ曲を(\d+)回プレイ/g, '单币（1 Credit）内连续游玩同一首曲目 $1 次'],
    [/1クレジット中(?:に)?全て/g, '单币（1 Credit）内全部'],
    [/1クレジット中(?:に)?/g, '单币（1 Credit）内'],
    [/(\d+)回連続(?:で)?プレイ/g, '连续游玩 $1 次'],
    [/連続プレイ/g, '连续游玩'],
    [/SPEED\s*SONIC/gi, 'SONIC 流速'],
    [/ミラー(?:ON|をON|使用|設定)?/g, '镜像（MIRROR）'],
    [/デンジャースキル(?:を)?発動(?:して|させて)?/g, '触发危险技能（DANGER SKILL）'],
    [/スキル(__DC_QUOTE_\d+__)(?:を)?セットしてクリア/g, '装备技能 $1 并通关'],
    [/スキル(__DC_QUOTE_\d+__)(?:を)?セットして/g, '装备技能 $1'],
    [/スキルなし(?:で)?/g, '不装备技能'],
    [/フィールドウォール/g, '视野遮罩（Field Wall）'],
    [/(BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END)以下全て/gi, '$1 及以下全部难度'],
    [/(BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END)以上/gi, '$1 及以上难度'],
    [/(BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END)以下/gi, '$1 及以下难度'],
    [/全難易度/g, '全难度'],
    [/全譜面/g, '全谱面'],
    [/全曲/g, '全曲'],
    [/いずれかの難易度(?:で)?/g, '任意难度'],
    [/難易度不問/g, '不限难度'],
    [/スコア(?:が)?下(\d+)桁(?:が)?(\d+)/g, '分数末 $1 位为 $2'],
    [/スコア(?:が)?(\d+(?:,\d+)*)(?:ぴったり|ちょうど)/g, '分数恰好为 $1'],
    [/スコア(?:が)?(\d+(?:,\d+)*)以上/g, '分数达到 $1 及以上'],
    [/スコア(?:が)?(\d+(?:,\d+)*)以下/g, '分数不超过 $1'],
    [/スコア(?:が)?ゾロ目/g, '分数为全同数字（豹子号）'],
    [/理論値(?:達成|を取る)?/g, '达成理论值（1,010,000）'],
    [/ALL\s*JUSTICE\s*CRITICAL(?:達成)?/gi, '达成 ALL JUSTICE CRITICAL（理论值）'],
    [/ALL\s*JUSTICE(?:達成)?/gi, '达成 ALL JUSTICE'],
    [/FULL\s*CHAIN(?:（プラチナ）|\(プラチナ\)|プラチナ)(?:達成)?/gi, '达成 FULL CHAIN（白金）'],
    [/FULL\s*CHAIN(?:（金）|\(金\)|ゴールド)(?:達成)?/gi, '达成 FULL CHAIN（金）'],
    [/FULL\s*CHAIN(?:達成)?/gi, '达成 FULL CHAIN'],
    [/FULL\s*COMBO(?:達成)?/gi, '达成 FULL COMBO'],
    [/RANK\s*(SSS\+|SSS|SS\+|SS|S\+|S|AAA|AA|A|BBB|BB|B|C|D)以上(?:達成)?/gi, '达成 RANK $1 及以上'],
    [/RANK\s*(SSS\+|SSS|SS\+|SS|S\+|S|AAA|AA|A|BBB|BB|B|C|D)(?:達成)?/gi, '达成 RANK $1'],
    [/JUSTICE以下(?:が)?(\d+)回以下/gi, 'JUSTICE 及以下判定不超过 $1 次'],
    [/JUSTICE以下(?:が)?(\d+)回/gi, 'JUSTICE 及以下判定为 $1 次'],
    [/ATTACK以下(?:が)?(\d+)回以下/gi, 'ATTACK 及以下判定不超过 $1 次'],
    [/ATTACK(?:が)?(\d+)回以下/gi, 'ATTACK 不超过 $1 次'],
    [/ATTACK(?:が)?(\d+)回/g, 'ATTACK 为 $1 次'],
    [/MISS(?:が)?(\d+)回以下/gi, 'MISS 不超过 $1 次'],
    [/MISS(?:が)?(\d+)回/gi, 'MISS 为 $1 次'],
    [/最大コンボ(?:が)?(\d+)以上/g, '最大连击数达到 $1 及以上'],
    [/(\d+)コンボ以上/g, '达成 $1 连击及以上'],
    [/(\d+)回クリア/g, '通关 $1 次'],
    [/(\d+)回プレイ/g, '游玩 $1 次'],
    [/(\d+)曲プレイ/g, '游玩 $1 首曲目'],
    [/全て(?:を)?クリア/g, '全部通关'],
    [/全て(?:を)?プレイ/g, '全部游玩'],
    [/でクリア/g, '并通关'],
    [/クリア(?:する|達成)?/g, '通关'],
    [/プレイ(?:する)?/g, '游玩'],
    [/獲得(?:する)?/g, '获得'],
    [/取得(?:する)?/g, '获取'],
    [/達成/g, '达成'],
    [/制覇/g, '制霸'],
    [/をセットして/g, '并装备'],
    [/を使って/g, '使用'],
    [/を使用して/g, '使用'],
    [/して/g, '并'],
    [/かつ/g, '且'],
    [/または/g, '或'],
    [/もしくは/g, '或'],
    [/いずれか/g, '任意一项'],
  ];

  for (const [re, rep] of PHRASE_RULES) {
    text = text.replace(re, rep);
  }

  for (let idx = masks.length - 1; idx >= 0; idx--) {
    const { token, raw } = masks[idx];
    text = text.replace(new RegExp(escapeRegExp(token), 'g'), raw);
  }

  text = `${genrePrefixZh}${text}`
    .replace(/\s*([，、。：；）])\s*/g, '$1')
    .replace(/\s*（\s*/g, '（')
    .replace(/，+/g, '，')
    .replace(/，，/g, '，')
    .replace(/达成\s*达成/g, '达成')
    .replace(/并\s*并/g, '并')
    .replace(/，$/g, '')
    .trim();

  return text;
}
