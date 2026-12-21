import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import checkedPages from './songIntelWikiPages159.json' with { type: 'json' };

export function intelSongs(cn, snapshots, deleted) {
  const songs = new Map(cn.songs.map(song => [Number(song.id), { ...song, inCn: true }]));
  for (const [, snap] of Object.entries(snapshots).sort(([a], [b]) => Number(b) - Number(a))) {
    const catalog = snap.gzip ? JSON.parse(gunzipSync(Buffer.from(snap.gzip, 'base64'))) : snap;
    const rows = catalog.songs || catalog.data?.songs || catalog;
    if (!Array.isArray(rows)) throw Error('Unknown historical catalog format');
    for (const song of [...rows, ...(catalog.worldsEndSongs || [])]) {
      const id = Number(song.id);
      const prev = songs.get(id);
      if (!prev) songs.set(id, song);
      else if (!prev.jp_release_date && (song.jp_release_date || song.release_date)) {
        prev.jp_release_date = song.jp_release_date || song.release_date;
      }
    }
  }
  for (const song of deleted.songs) {
    const id = Number(song.id);
    const prev = songs.get(id);
    if (!prev?.inCn) songs.set(id, { ...song, ...prev, jp_release_date: song.jp_release_date || song.release_date || prev?.jp_release_date, deleted: true });
    else if (!prev.jp_release_date) prev.jp_release_date = song.jp_release_date || song.release_date;
  }
  return songs;
}

// Case matters: DJ YOSHITAKA's FLOWER and ASTERISM's Flower are different songs.
export const titleKey = s => String(s).normalize('NFKC').replace(/[〜～]/g, '~').replace(/[‐‑–]/g, '-').replace(/\s+/g, '');
function titleIndex(names) {
  const keys = new Set(names);
  const equivalent = new Map();
  for (const name of keys) {
    const key = titleKey(name);
    equivalent.set(key, equivalent.has(key) ? null : name);
  }
  return title => keys.has(title) ? title : equivalent.get(titleKey(title));
}

export function intelSources(workDir) {
  const read = name => JSON.parse(fs.readFileSync(path.join(workDir, name), 'utf8'));
  const records = read('baobao159/chuni_extra.json');
  const findRecord = titleIndex(Object.keys(records));
  const findPage = titleIndex(read('wikiwiki-pages158.json'));
  return (song, direct) => {
    const name = findRecord(song.title);
    const row = name && records[name];
    // The archive's wiki_title can be the display title rather than the actual WikiName.
    const base = row?.wiki_title || song.title;
    const checked = checkedPages[song.id];
    const page = checked || findPage(base + '(楽曲名)') || findPage(base) || findPage(song.title + '(楽曲名)') || findPage(song.title);
    const local = direct?.status === 'ok' && direct.page === page && direct.lines?.length ? direct : null;
    const wikiPage = (local || (checked || row?.wiki_title) && row?.wiki_comment?.trim()) && page;
    const wiki = wikiPage ? 'https://wikiwiki.jp/chunithmwiki/' + encodeURIComponent(wikiPage) : '';
    return { row, local, wiki, checked };
  };
}

const clean = s => String(s || '').trim().replace(/^\s*[・•]\s*/, '').replace(/\s*\*\d+\b/g, '').replace(/&(?:amp|quot|lt|gt|#39);/g, x => ({'&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'"})[x]).replace(/[ \t]+/g, ' ').trim();
function factLines(value) {
  const result = [];
  for (const raw of String(value || '').split(/\r?\n/)) {
    const line = clean(raw);
    if (/^(?:もしかして|莫非是|你可能想找|你是不是想|相关条目|参考资料|採用コメント|入选感言|采[用纳]留言|视频说明[：:]|歌词解说|歌词[：:]|歌詞[：:]|作曲者コメント)/.test(line)) break;
    if (!line || /^(?:参考|雑記|杂记|详情请见|詳しくはこちら|点击展开|展示更多)$/.test(line)) continue;
    result.push(line);
  }
  return [...new Set(result)];
}

// Independently checked against the individual song pages. Keep conjecture attributed.
const editorial = {
  'Be My Friend': ['这是动画《我的朋友很少 NEXT》的片头曲。邻人部演唱，平坂读与 hotaru 作词，Tom-H@ck 作曲。联动于 2017 年 1 月先行开放，同年 2 月 9 日转为通常配信，日服在 2019 年 4 月 11 日停止配信。'],
  ']-[|/34<#!': ['并木学为弹幕射击游戏《怒首领蜂大复活》创作了这首曲子。标题用符号拼出 HIBACHI，与他为《怒首领蜂大往生》写的《緋蜂》同音。CHUNITHM 日服于 2024 年 6 月 20 日停止配信。'],
  'Daphnis': ['《Daphnis》是 Widowmaker 四部曲的终章，前三作为《Gérard》《Widow’s kiss》和《Giselle》。曲名取自希腊神话中的牧羊人达夫尼斯，他也是小说及芭蕾舞剧《达夫尼斯与克洛埃》的主角。', '本曲于 2023 年 2 月 22 日加入 CHUNITHM，最初是 SUN ep.III 第 4 区的课题曲。MASTER 谱师署名 Pizzicat a.k.a. Russianblack，借用了曲师 Sobrem a.k.a. Widowmaker 的署名格式。'],
  'ZegalltA': ['Se-U-Ra 为 CHUNITHM 创作了这首曲子。它于 2023 年 12 月 14 日作为 LUMINOUS ep.I 第 5 区课题曲登场，通关可获得ソロ・モーニア的「メタヴァース適応体」形态。', 'Wiki 根据曲名和曲风推测，它可能承接 Se-U-Ra 为 Phigros 创作的《Igallta》。这层关系尚属推测。'],
  'Altale': ['曲名由恒星 Altair（牛郎星）与英文 tale（故事）组合而成。削除改编了影像作品《ペスカドヲル》的配乐，作品在 G2R2014 的个人战总分项目夺冠。', 'CHUNITHM 在 2014 年 11 月的首次场测就收录了本曲，当时它是与 DEEMO 联动的曲目。'],
  'TiamaT:F minor': ['标题前半取自美索不达米亚神话的女神提亚马特，后半是调性记号 F 小调。本曲原为 AIR ep.VII 地图 3 的课题曲。', '第五届天下一音游祭把它选为 maimai 部门的赛区决赛曲。两作交换了曲目，来到 CHUNITHM 的是《larva》。'],
  'Surveiller et punir': ['曲名借用福柯著作《规训与惩罚》的法文原题，直译是「监视与惩罚」。书中谈到的全景监狱 Panopticon，也出现在同一曲师的 maimai 曲名中；Wiki 将两曲的关系列为推测。', '本曲在 2018 年 9 月 6 日登场，最初是 STAR ep.VII 地图 3 的课题曲。'],
  'Big Bang': ['本曲来自 WACCA 的 Lily 版本，是该作通过「エクストラゲート」解锁的 Boss 曲。CHUNITHM 国际服从 2023 年 9 月 28 日先行配信，游戏中也使用了专用背景。'],
  'FLOWER': ['DJ YOSHITAKA 的这首 TRANCE CORE 在 2011 年的 BEMANI 联动 APPEND FESTIVAL 登场，后来代表 BEMANI 参加天下一音游祭。它是初代 CHUNITHM 的默认曲之一，2021 年 11 月 4 日追加 ULTIMA。'],
  'Flower': ['这是 ASTERISM 演唱的音击歌曲，收录于特典 CD《ONGEKI Memorial Soundtrack Yuki》，也是音击主线「Winter Memory」的课题曲之一。CHUNITHM 于 2024 年 11 月 28 日追加本曲。'],
};

export function sourcedParagraphs(song, source, polished) {
  const { row, local } = source;
  const translated = factLines(row?.wiki_comment_zh);
  const directLines = factLines(local?.lines?.join('\n'));
  const japanese = directLines.length ? directLines : factLines(row?.wiki_comment);
  const origins = Array.isArray(row?.origins_zh) ? row.origins_zh.map(clean).filter(Boolean) : [];
  const notes = editorial[song.title] || (local && polished?.length ? polished : digestFacts(translated));
  const extra = digestFacts(origins.filter(line => !/^(?:参见|詳しくは)|歌[词詞]|^https?:/.test(line)), 2);
  const zh = [...new Set([...notes, ...extra.map(line => '典故 · ' + line)])];
  // Link out for the full original; keep one short, meaningful reference in the bilingual reader.
  const brief = japanese.find(line => line.length <= 25);
  const opening = (japanese[0] || '').match(/^.{1,24}(?=[。、：:（(「『 ])/u)?.[0];
  const excerpt = brief || (opening ? opening + '…' : '');
  return { zh, ja: excerpt ? [excerpt] : [], evidence: Boolean(japanese.length || translated.length) };
}

function digestFacts(lines, limit = 5) {
  return lines.flatMap(line => line.split(/(?<=[。！？])(?=[^」』》）])/u))
    .filter(line => line.trim() && line.length <= 185 && !/＼|歌词解说|歌词节选|作曲者感言/.test(line))
    .slice(0, limit)
    .map(line => line.replace(/元(?:前)?课题曲/g, '原课题曲').replace(/元次地图课题曲/g, '原下一地图课题曲'));
}
