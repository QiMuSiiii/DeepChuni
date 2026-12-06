// scripts/rules/songIntelRules.mjs (Authored in collaboration with Web Gemini 4 Neon · High)

export const INTEL_FACETS = Object.freeze([
  { id: 'port', label: '移植/联动' },
  { id: 'tenkaichi', label: '天下一/KOP' },
  { id: 'map_task', label: '地图与课题曲' },
  { id: 'lore', label: '曲名典故/彩蛋' },
  { id: 'contest', label: '公募/企划' },
  { id: 'special', label: '删曲/复活/特殊' },
]);

export function extractSongIntelTags(textInput, unlockText = '') {
  const body = Array.isArray(textInput) ? textInput.join('\n') : String(textInput || '');
  const full = `${body}\n${unlockText || ''}`;
  const tags = [];

  if (
    /(?:相互移植|移植|同時収録|連動(?:楽曲|解禁|イベント)?|ゲキチュウマイ|maimai|オンゲキ|ONGEKI|SOUND\s*VOLTEX|\bSDVX\b|太鼓の達人|Taiko|グルーヴコースター|GROOVE\s*COASTER|WACCA|Arcaea|Phigros|Cytus|DEEMO|Muse\s*Dash|beatmania|pop'n|jubeat|ノスタルジア|リフレク|コラボ|他機種|交換(?:という形|移植)|crossover|ported|Other Music Game)/i.test(full)
  ) {
    tags.push('port');
  }
  if (
    /(?:天下一音ゲ祭|Tenkaichi|KING\s*of\s*Performai|\bKoP\b|\bKOP\b|全国頂上決戦|ブロック決勝|決勝課題曲|店舗予選|公式大会|チャンピオンシップ)/i.test(full)
  ) {
    tags.push('tenkaichi');
  }
  if (
    /(?:(?:元|前|次)?課題曲|マップ\s*\d*|ep\.[IVX\d]+|エピソード|Linked\s*(?:VERSE|GATE)|伝導(?:解禁|対象)?|UNLOCK\s*CHALLENGE|アンロックチャレンジ|通常解禁|マップ解禁|エリア|コースモード|クラス認定|Task\s*Track|Map\s*\d)/i.test(full)
  ) {
    tags.push('map_task');
  }
  if (
    /(?:とは[、,]|を意味する|由来|語源|神話|聖書|ギリシャ語|ラテン語|フランス語|ドイツ語|イタリア語|スペイン語|ロシア語|アラビア語|サンスクリット|ヘブライ語|英語で|逆読み|アナグラム|モールス信号|造語|[ハニホヘトイロ](?:長調|短調)|(?:Major|minor)\s*は|元ネタ|オマージュ|セルフカバー|フレーズ(?:を)?引用|続編|アンサーソング|シリーズ(?:第\d|の)|合作名義|別名義|読み方は|ストーリー|世界観|stands for|named after|mythology|means\s+"|sequel|homage)/i.test(full)
  ) {
    tags.push('lore');
  }
  if (
    /(?:公募|楽曲コンテスト|コンテスト|採用曲|入賞|グランプリ|最優秀|\bBMS\b|\bBOF[U\d]*\b|\bG2R\d*\b|イロドリミドリ|Irodorimidori|言ノ葉プロジェクト|書き下ろし|テーマソング|イメージソング|\d+周年|記念(?:曲|楽曲)|オリジナル楽曲コンテスト|プロジェクトセカイ|プロセカ|contest|anniversary)/i.test(full)
  ) {
    tags.push('contest');
  }
  if (
    /(?:削除|復活|WORLD'S\s*END|ワールズエンド|エイプリルフール|4月1日|April\s*Fools|ギミック|ソフラン|BPM変化|一時停止|完全停止|ダメージノーツ|専用演出|専用背景|ノーツ数.*(?:最多|最少|更新|突破)|BPM.*(?:最速|最高|最低|最大)|最長|最短|ジャケット変更|音源変更|譜面変更|中国版|国際版|ロケテスト|removed|revived|location\s*test)/i.test(full)
  ) {
    tags.push('special');
  }

  return tags;
}

export const CHUNITHM_GLOSSARY_RULES = Object.freeze([
  // 一、游戏机种、厂牌与企划名
  ['ゲキチュウマイ', '音击/中二/舞萌（ゲキチュウマイ）'],
  ['オンゲキ', 'オンゲキ（音击）'],
  ['maimai でらっくす', 'maimai DX'],
  ['maimaiでらっくす', 'maimai DX'],
  ['maimai FiNALE', 'maimai FiNALE'],
  ['maimai', 'maimai'],
  ['CHUNITHM', 'CHUNITHM'],
  ['イロドリミドリ', 'イロドリミドリ（彩绿）'],
  ['言ノ葉プロジェクト', '言之叶企划（言ノ葉プロジェクト）'],
  ['東方Project', '东方Project'],
  ['プロジェクトセカイ', '世界计划（Project SEKAI）'],
  ['SOUND VOLTEX', 'SOUND VOLTEX'],
  ['太鼓の達人', '太鼓达人'],
  ['グルーヴコースター', 'GROOVE COASTER'],
  ['beatmania IIDX', 'beatmania IIDX'],
  ["pop'n music", "pop'n music"],
  ['ノスタルジア', 'NOSTALGIA'],
  ['シンクロニカ', 'Synchronica'],
  ['バンダイナムコ', '万代南梦宫'],
  ['コナミ', 'KONAMI'],
  ['タイトー', 'TAITO'],
  ['セガ', 'SEGA'],
  ['バラエティ', 'VARIETY'],
  ['オリジナル', 'ORIGINAL'],
  ['ニコニコ', 'niconico'],

  // 二、大型赛事、活动与公募
  ['天下一音ゲ祭', '天下一音游祭'],
  ['KING of Performai', 'KING of Performai（KOP）'],
  ['全国頂上決戦', '全国总决赛'],
  ['ブロック決勝課題曲', '赛区决赛课题曲'],
  ['ブロック決勝', '赛区决赛'],
  ['決勝課題曲', '决赛课题曲'],
  ['店舗予選', '店铺预选赛'],
  ['公式大会', '官方大赛'],
  ['ロケテスト', '场测（Location Test）'],
  ['オリジナル楽曲コンテスト', '原创乐曲大赛'],
  ['楽曲コンテスト', '乐曲大赛'],
  ['公募楽曲', '公募乐曲'],
  ['公募', '公募'],
  ['採用曲', '入选曲'],
  ['最優秀賞', '最优秀奖'],
  ['グランプリ', '大奖（Grand Prix）'],
  ['BMSイベント', 'BMS 活动'],
  ['BMS', 'BMS'],
  ['BOF', 'BOF'],
  ['エイプリルフール', '愚人节'],

  // 三、地图、课题曲与解禁机制
  ['元課題曲', '原课题曲'],
  ['前課題曲', '前一首课题曲'],
  ['次課題曲', '下一首课题曲'],
  ['最終課題曲', '最终课题曲'],
  ['課題曲', '课题曲'],
  ['マップ解禁', '地图解禁'],
  ['通常解禁', '常驻解禁'],
  ['通常配信', '常驻配信'],
  ['先行配信時期', '先行配信时期'],
  ['先行配信', '先行配信'],
  ['限定配信', '限时配信'],
  ['追加配信', '追加配信'],
  ['伝導解禁', '传导解禁'],
  ['伝導対象', '传导对象'],
  ['伝導', '传导'],
  ['連動解禁', '联动解禁'],
  ['連動イベント', '联动活动'],
  ['連動', '联动'],
  ['UNLOCK CHALLENGE', 'UNLOCK CHALLENGE'],
  ['Linked GATE', 'Linked GATE'],
  ['Linked VERSE', 'Linked VERSE'],
  ['エピソード', '章节（Episode）'],
  ['マップ', '地图'],
  ['対応キャラクター', '对应角色'],

  // 四、移植、制作、版本与删复状态
  ['相互移植企画', '相互移植企划'],
  ['相互移植', '相互移植'],
  ['逆移植', '反向移植'],
  ['移植曲', '移植曲'],
  ['移植', '移植'],
  ['同時収録', '同期收录'],
  ['新規収録', '新收录'],
  ['書き下ろし楽曲', '专门谱写的原创曲'],
  ['書き下ろし', '专门谱写'],
  ['ロングバージョン', '完整版（Long ver.）'],
  ['フルバージョン', '完整版（Full ver.）'],
  ['ゲームサイズ', '游戏剪辑版（Game Size）'],
  ['オリジナルサウンドトラック', '原声带（OST）'],
  ['サウンドトラック', '原声带'],
  ['アレンジ', '改编（Arrange）'],
  ['リミックス', '混音（Remix）'],
  ['セルフカバー', '本人翻唱/重编'],
  ['カバー', '翻唱（Cover）'],
  ['インストゥルメンタル', '纯音乐版（Instrumental）'],
  ['ボーカル', '人声（Vocal）'],
  ['アニメ', '动画'],
  ['ゲーム', '游戏'],
  ['主題歌', '主题曲'],
  ['オープニングテーマ', '片头曲（OP）'],
  ['エンディングテーマ', '片尾曲（ED）'],
  ['挿入歌', '插曲'],
  ['削除曲', '已删除曲目'],
  ['削除', '删除'],
  ['復活', '复活'],
  ['ジャケット', '曲绘'],

  // 五、谱面与音游机制术语
  ["WORLD'S END", "WORLD'S END"],
  ['ワールズエンド', "WORLD'S END"],
  ['譜面制作', '谱面制作'],
  ['譜面定数', '谱面定数'],
  ['譜面', '谱面'],
  ['ノーツ数', '物量（Note 数）'],
  ['コンボ数', '连击数'],
  ['BPM変化', '变速（BPM 变化）'],
  ['ソフラン', '变速（Soflan）'],
  ['一時停止', '谱面暂停'],
  ['ギミック', '特殊机关（Gimmick）'],
  ['ダメージノーツ', '扣血键（Damage Note）'],
  ['フリック', 'Flick 键'],
  ['スライド', 'Slide 长条'],
  ['エアー', 'Air 抬手键'],
  ['縦連', '纵连'],
  ['トリル', '交互'],
  ['理論値', '理论值'],

  // 六、音乐调式与乐理词汇（完整 24 大小调）
  ['ハ長調', 'C 大调'],
  ['イ短調', 'A 小调'],
  ['ト長調', 'G 大调'],
  ['ホ短調', 'E 小调'],
  ['ニ長調', 'D 大调'],
  ['ロ短調', 'B 小调'],
  ['イ長調', 'A 大调'],
  ['嬰ヘ短調', '升 F 小调'],
  ['ホ長調', 'E 大调'],
  ['嬰ハ短調', '升 C 小调'],
  ['ロ長調', 'B 大调'],
  ['嬰ト短調', '升 G 小调'],
  ['嬰ヘ長調', '升 F 大调'],
  ['変ト長調', '降 G 大调'],
  ['嬰ニ短調', '升 D 小调'],
  ['変ホ短調', '降 E 小调'],
  ['変ニ長調', '降 D 大调'],
  ['変ロ短調', '降 B 小调'],
  ['変イ長調', '降 A 大调'],
  ['ヘ短調', 'F 小调'],
  ['変ホ長調', '降 E 大调'],
  ['ハ短調', 'C 小调'],
  ['変ロ長調', '降 B 大调'],
  ['ト短調', 'G 小调'],
  ['ヘ長調', 'F 大调'],
  ['ニ短調', 'D 小调'],
  ['変拍子', '变拍子'],
  ['転調', '转调'],

  // 七、曲名词源、神话与语种
  ['メソポタミア神話', '美索不达米亚神话'],
  ['ギリシャ神話', '希腊神话'],
  ['ギリシア神話', '希腊神话'],
  ['ローマ神話', '罗马神话'],
  ['北欧神話', '北欧神话'],
  ['ケルト神話', '凯尔特神话'],
  ['エジプト神話', '埃及神话'],
  ['インド神話', '印度神话'],
  ['日本神話', '日本神话'],
  ['旧約聖書', '《旧约圣经》'],
  ['新約聖書', '《新约圣经》'],
  ['古代ギリシャ語', '古希腊语'],
  ['ラテン語', '拉丁语'],
  ['フランス語', '法语'],
  ['ドイツ語', '德语'],
  ['イタリア語', '意大利语'],
  ['スペイン語', '西班牙语'],
  ['ロシア語', '俄语'],
  ['サンスクリット語', '梵语'],
  ['アナグラム', '字母易位词（Anagram）'],
]);

const SORTED_GLOSSARY = [...CHUNITHM_GLOSSARY_RULES].sort((a, b) => b[0].length - a[0].length);

export function localizeSongIntelJaToZh(jaInput) {
  const paragraphs = (Array.isArray(jaInput) ? jaInput : String(jaInput || '').split(/\n+/))
    .map((p) => p.trim())
    .filter(Boolean);

  const matchedMap = new Map();
  const zhParagraphs = [];

  for (const rawLine of paragraphs) {
    let line = rawLine
      .replace(/^・\s*/, '')
      .replace(/\*\d+/g, '')
      .replace(/\[編集\]/g, '')
      .trim();

    const quoteMasks = [];
    line = line.replace(/([「『])([^」』]+)([」』])/g, (full, lq, inner, rq) => {
      let innerLocalized = inner
        .replace(/第([一二三四五六七八九十\d]+)回\s*天下一音ゲ祭/g, '第$1届天下一音游祭')
        .replace(/天下一音ゲ祭/g, '天下一音游祭');
      const token = `__IQ_${quoteMasks.length}__`;
      quoteMasks.push({ token, raw: `${lq}${innerLocalized}${rq}` });
      return token;
    });

    const SENTENCE_PATTERNS = [
      [/(\d{4}\/\d{1,2}\/\d{1,2})追加(?:配信)?[、,\s]*/g, '$1 追加配信，'],
      [/(\d{4}\/\d{1,2}\/\d{1,2})\s*ULTIMA追加/gi, '$1 追加 ULTIMA 谱面'],
      [/(\d{4}\/\d{1,2}\/\d{1,2})\s*第(\d+)回ロケテスト先行収録/g, '$1 第 $2 次场测先行收录'],
      [
        /([A-Z0-9\s\-+]+?)\s*(ep\.[IVX\d]+)\s*マップ(\d*)(元課題曲|前課題曲|次課題曲|課題曲)/gi,
        (_, ver, ep, num, kind) => {
          const kindZh = { 元課題曲: '原课题曲', 前課題曲: '前一首课题曲', 次課題曲: '下一首课题曲', 課題曲: '课题曲' }[kind] || '课题曲';
          const mapLabel = num ? `地图 ${num} ` : '地图';
          return `${ver.trim()} ${ep} ${mapLabel}${kindZh}`;
        },
      ],
      [
        /([A-Za-z0-9\u3040-\u30FF\u4E00-\u9FFF]+)部門の(ブロック決勝課題曲|全国頂上決戦課題曲|決勝課題曲|課題曲)として([^に]+)に移植(?:\(([^)]+)\)|（([^）]+)）)?された。?/g,
        (_, dept, role, target, paren1, paren2) => {
          const note = paren1 || paren2;
          const notePart = note ? `（${note}）` : '';
          return `作为 ${dept} 部门的${role}移植至 ${target}${notePart}。`;
        },
      ],
      [/先行配信時期は異なるが[、,]\s*([^と]+)と交換という形/g, '虽先行配信时间不同，但形式上为与 $1 进行曲目交换'],
      [/([^に]+)に(?:相互)?移植された。?/g, '移植至 $1。'],
      [/([^から]+)からの移植(?:曲)?(?:である|です)?。?/g, '为自 $1 移植而来的曲目。'],
      [/([^と]+)と同時収録(?:された)?。?/g, '与 $1 同期收录。'],
      [/^([^、。]+)とは[、,]\s*/g, '“$1”意指'],
      [/([A-G](?:[#♯b♭])?\s*(?:major|minor|Major|Minor))は([ハニホヘトイロ嬰変]+(?:長調|短調))を意味する。?/g, '$1 即指$2。'],
      [/([^は。]+)は([^を。]+)を意味する。?/g, '$1 意为 $2。'],
      [/読み方は(__IQ_\d+__|[^。、]+)。?/g, '读作 $1。'],
      [/として書き下ろされた(?:楽曲)?。?/g, '专门谱写的乐曲。'],
      [/として収録された。?/g, '的形式收录。'],
      [/として登場(?:した)?。?/g, '登场。'],
      [/の女神。?/g, '中的女神。'],
      [/の神。?/g, '中的神祇。'],
      [/の続編(?:にあたる)?(?:楽曲)?。?/g, '的续作乐曲。'],
      [/の別名義。?/g, '的另一名义。'],
      [/による合作名義。?/g, '的合作名义。'],
      [/のボーカル曲。?/g, '的人声曲。'],
      [/のインスト曲。?/g, '的纯音乐曲。'],
    ];

    for (const [re, rep] of SENTENCE_PATTERNS) {
      line = line.replace(re, rep);
    }

    for (const [jaTerm, zhTerm] of SORTED_GLOSSARY) {
      if (line.includes(jaTerm)) {
        matchedMap.set(jaTerm, zhTerm);
        if (jaTerm === 'maimai' && line.includes('maimai DX')) continue;
        line = line.split(jaTerm).join(zhTerm);
      }
    }

    for (let i = quoteMasks.length - 1; i >= 0; i--) {
      const { token, raw } = quoteMasks[i];
      line = line.split(token).join(raw);
    }

    line = line
      .replace(/、/g, '，')
      .replace(/，+/g, '，')
      .replace(/。+/g, '。')
      .replace(/，。/g, '。')
      .trim();

    zhParagraphs.push(line);
  }

  const joined = zhParagraphs.join('\n').replace(/[「『][^」』]+[」』]/g, '');
  const hiraganaCount = (joined.match(/[\u3041-\u3096]/g) || []).length;
  const totalNonSpace = Math.max(1, joined.replace(/\s+/g, '').length);
  const unmatchedKanaRatio = Number((hiraganaCount / totalNonSpace).toFixed(3));

  return {
    zhParagraphs,
    matchedGlossary: Array.from(matchedMap.entries()),
    unmatchedKanaRatio,
    needsPolish: unmatchedKanaRatio > 0.08,
  };
}
