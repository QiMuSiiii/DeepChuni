import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v189',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v189',
  BROWSER: {}
};
// 2. HTTP Production & Preview Check on /api/mp/* (v191 opened on deepchuni.xyz!)
{
  const prodRes = await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms'), env);
  assert.equal(prodRes.status, 200, 'deepchuni.xyz MUST enable /api/mp/rooms in v191');

  const prevRes = await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/mp/rooms'), env);
  assert.equal(prevRes.status, 200, 'workers.dev MUST allow /api/mp/rooms');
  const prevJson = await prevRes.json();
  assert.ok(Array.isArray(prevJson.rooms));

  // Full API lifecycle for Draw (你画我猜) on workers.dev:
  const postPrev = (p, bodyObj) => worker.fetch(new Request('https://deepchuni.qimusi.workers.dev' + p, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.qimusi.workers.dev' },
    body: JSON.stringify(bodyObj)
  }), env);

  const cRes = await postPrev('/api/mp/rooms', { nickname: '画手小王', mode: 'draw', pool: 'hot14', rounds: 3, turnSec: 60, isPublic: true });
  assert.equal(cRes.status, 200);
  const created = await cRes.json();
  const code = created.room.code;
  const hostSelf = created.self;
  assert.match(code, /^[A-Z0-9]{6}$/);

  const jRes = await postPrev(`/api/mp/rooms/${code}/join`, { nickname: '猜手小李' });
  assert.equal(jRes.status, 200);
  const joined = await jRes.json();
  const guestSelf = joined.self;
  assert.equal(joined.room.players.length, 2);

  // Public room list shows the created room
  const listRes = await (await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/mp/rooms'), env)).json();
  assert.ok(listRes.rooms.some(r => r.code === code), 'Public lobby lists active room');

  // Start game -> picking phase
  const startData = await (await postPrev(`/api/mp/rooms/${code}/start`, { pid: hostSelf.id, ptok: hostSelf.token })).json();
  assert.equal(startData.room.status, 'picking');
  const drawerId = startData.room.round.drawerId;
  const drawerSelf = drawerId === hostSelf.id ? hostSelf : guestSelf;
  const guesserSelf = drawerId === hostSelf.id ? guestSelf : hostSelf;

  // Fetch drawer & guesser views: ONLY drawer sees candidates!
  const drawerPoll1 = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${drawerSelf.id}&ptok=${drawerSelf.token}`), env)).json();
  const guesserPoll1 = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(drawerPoll1.room.round.candidates.length, 3, 'Drawer receives 3 song candidates');
  assert.equal(guesserPoll1.room.round.candidates.length, 0, 'Guesser must NOT see candidates');

  // Drawer picks candidate #0 -> playing phase
  const pickedSong = drawerPoll1.room.round.candidates[0];
  const pickData = await (await postPrev(`/api/mp/rooms/${code}/pick`, { pid: drawerSelf.id, ptok: drawerSelf.token, songId: pickedSong.id })).json();
  assert.equal(pickData.room.status, 'playing');
  assert.equal(pickData.room.round.answer.id, pickedSong.id, 'Drawer sees answer');

  // Drawer sends vector strokes
  const drawData = await (await postPrev(`/api/mp/rooms/${code}/draw`, {
    pid: drawerSelf.id, ptok: drawerSelf.token, op: 'strokes',
    strokes: [{ c: '#ef4444', w: 6, pts: [40, 40, 120, 120, 220, 90] }]
  })).json();
  assert.equal(drawData.room.round.strokes.length, 1);

  // Guesser polls -> sees stroke AND answer is STRICTLY null!
  const guesserPlay = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(guesserPlay.room.round.strokes.length, 1, 'Guesser receives live strokes');
  assert.equal(guesserPlay.room.round.answer, null, 'Guesser must NEVER receive secret answer during play');

  // Revision poll unchanged check
  const unchangedPoll = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=${guesserPlay.rev}&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(unchangedPoll.unchanged, true, 'Unchanged rev returns tiny 30-byte delta');

  // Guesser guesses exact title -> wins round -> transitions to reveal (since only 1 guesser!)
  const guessData = await (await postPrev(`/api/mp/rooms/${code}/guess`, { pid: guesserSelf.id, ptok: guesserSelf.token, text: pickedSong.title })).json();
  assert.equal(guessData.room.status, 'reveal', 'All guessers solved -> transitions to reveal');
  assert.ok(guessData.room.players.find(p => p.id === guesserSelf.id).score >= 100, 'Guesser scored points');
  assert.ok(guessData.room.players.find(p => p.id === drawerSelf.id).score >= 30, 'Drawer received drawing bonus');
}
console.log('PASS mp-rooms-draw: the drawer alone sees the candidates and the answer, polling is incremental, a correct guess scores.');
