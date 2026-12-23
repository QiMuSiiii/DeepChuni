// Story chapters are split where they should be: one numbered chapter per entry, none running into the next.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../worker/index.js';

const asset = async name => (await worker.fetch(new Request('https://stories.test/asset/' + name), {})).json();
const { shards } = JSON.parse(readFileSync(new URL('../src/chunithm-stories139.json', import.meta.url), 'utf8'));
const listed = new Map((await asset('chunithm-story-index')).stories.map(s => [s.id, s]));
const chapter = text => Number(String(text).match(/^\s*EPISODE\s*(\d+)/i)?.[1]) || null;
let stories = 0;
const unlisted = [];
for (const { stories: all } of Object.values(shards)) for (const story of Object.values(all)) {
  stories++;
  if (!listed.has(story.id)) unlisted.push(story.id);
  else assert.equal(listed.get(story.id).epCount, story.episodes.length, story.id + ' chapter count');
}
assert.ok(stories > 400, 'stories: ' + stories);
assert.deepEqual(unlisted, ['deepchuni/whalpen'], 'only the site\'s own story stays out of the official index');

const larva = Object.values((await asset('chunithm-stories-metaverse-cross')).stories).find(s => s.id === 'metaverse/Cross-the-Verse/larva');
assert.equal(larva.episodes.length, 8);
for (const [i, { title, body }] of larva.episodes.entries()) {
  assert.equal(chapter(title), i + 1, title);
  assert.doesNotMatch(body, /EPISODE\s*\d/i, title + ' holds only its own text');
}
for (const [i, name, text] of [[4, '红色闪光', '海伯里昂'], [5, '胜利的突破口', '海伯里昂'], [6, '最糟糕，却也是最好的时机', '威廉'], [7, '少女的梦坠入大地', '摧毁了海伯利安号一个浮游装置后']]) {
  assert.ok(larva.episodes[i].title.includes(name), larva.episodes[i].title);
  assert.ok(larva.episodes[i].body.includes(text), name);
}
console.log('PASS story-archive-chapters: ' + stories + ' stories match the index; the eight Larva chapters are complete and separate.');
