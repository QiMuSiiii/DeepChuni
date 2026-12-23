// Uploaded pictures in the ranking are not downloaded again while they are the same, and disappear at once when the
// player leaves the public ranking.
import assert from 'node:assert/strict';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB = localDB(), env = { DB, DATA_KEY: '63'.repeat(32) };
const picture = text => 'data:image/webp;base64,' + Buffer.from(text).toString('base64');
const save = avatarData => DB.prepare('UPDATE sources SET preferences=? WHERE id=?').bind(JSON.stringify(avatarData ? { avatarData } : {}), 'source-a').run();
const get = etag => worker.fetch(new Request('https://ranking.test/api/leaderboard/avatar/source-a', { headers: etag ? { 'If-None-Match': etag } : {} }), env, { waitUntil() {} });

try {
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind('user-a', 'user-a', 'A', 'h', 's', 1).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES('source-a','user-a','lxns','lxns','1','x','{}',1,'{}')").run();

  await save(picture('first'));
  const first = await get(), etag = first.headers.get('etag');
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('content-type'), 'image/webp');
  assert.equal(first.headers.get('cache-control'), 'private, no-cache', 'the browser has to ask every time');
  assert.equal(await first.text(), 'first');
  const same = await get(etag);
  assert.equal(same.status, 304);
  assert.equal((await same.arrayBuffer()).byteLength, 0);
  assert.equal(same.headers.get('cache-control'), 'private, no-cache');

  await save(picture('second'));
  const second = await get(etag);
  assert.equal(second.status, 200);
  assert.equal(await second.text(), 'second');

  // Without a picture of their own: the small default one.
  await save(null);
  const fallback = await get(etag);
  assert.equal(fallback.status, 200);
  assert.ok((await fallback.arrayBuffer()).byteLength < 45 * 1024);
  assert.equal(fallback.headers.get('cache-control'), 'private, no-store');

  await save(picture('second'));
  for (const mode of ['anonymous', 'private']) {
    await DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({ leaderboard: { mode } }), 'user-a').run();
    const hidden = await get(second.headers.get('etag'));
    assert.equal(hidden.status, 404, mode + ': no picture, and no confirmation of the stored one');
    assert.equal(hidden.headers.get('cache-control'), 'private, no-store');
  }
  console.log('PASS leaderboard-avatar-cache');
} finally {
  DB.close?.();
}
