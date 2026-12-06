import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = path.join(process.cwd(), 'temp_edge_profile');
const port = 9223;

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--disable-gpu',
    'http://127.0.0.1:3106/'
  ]);

  try {
    await sleep(2500);
    const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await resp.json();
    const pageTarget = targets.find(t => t.type === 'page' && t.url.includes('3106'));
    if (!pageTarget) throw new Error('No page target found');

    const wsUrl = pageTarget.webSocketDebuggerUrl;
    console.log('Connected directly to Page CDP at', wsUrl);

    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    const pending = new Map();
    ws.onmessage = e => {
      const msg = JSON.parse(e.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    };

    function send(method, params = {}) {
      return new Promise(resolve => {
        const curId = id++;
        pending.set(curId, resolve);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });
    }

    await send('Page.enable');
    await send('DOM.enable');
    await send('Runtime.enable');

    await sleep(2000);

    // Switch to sample-rainbow demo
    const switchRes = await send('Runtime.evaluate', {
      expression: `(async () => {
        const demo = personalDemoPresets().find(p => p.id === 'sample-rainbow') || personalDemoPresets()[0];
        activate(demoAccount('sample-rainbow'));
        tab = 'records';
        recordsView = 'b50';
        rankingMode = 'official';
        page = 1;
        render();
        await new Promise(r => setTimeout(r, 800));
        return {
          currentDemo: current?.player?.name,
          recordsView,
          cardsCount: document.querySelectorAll('#cards .scorecard').length
        };
      })()`,
      awaitPromise: true,
      returnByValue: true
    });
    console.log('Switch result:', switchRes.result?.value);

    // Inspect songs: 怒槌, Reverberate, MarbleBlue
    const songsEval = await send('Runtime.evaluate', {
      expression: `(() => {
        const cards = Array.from(document.querySelectorAll('#cards .scorecard'));
        const findSong = name => {
          const card = cards.find(c => c.querySelector('.songtitle')?.textContent?.trim() === name);
          if (!card) return null;
          return {
            title: name,
            level: card.querySelector('.diffname')?.textContent?.trim() + ' ' + card.querySelector('.level')?.textContent?.trim(),
            score: card.querySelector('.scorevalue')?.textContent?.trim(),
            outsideRatingText: card.querySelector('.cardbottom span')?.textContent?.trim(),
            place: card.querySelector('.record-place')?.textContent?.trim(),
            group: card.querySelector('.b50-group')?.textContent?.trim()
          };
        };

        const filterBtns = Array.from(document.querySelectorAll('.b50-scope-filter button')).map(b => ({
          text: b.textContent.trim(),
          active: b.classList.contains('active')
        }));

        return {
          totalCards: cards.length,
          filterBtns,
          hasB50CohortContainer: !!document.querySelector('.b50-cohort-container'),
          ikazuchi: findSong('怒槌'),
          reverberate: findSong('Reverberate'),
          marbleBlue: findSong('MarbleBlue.')
        };
      })()`,
      returnByValue: true
    });
    console.log('Songs inspection in Rainbow demo:');
    console.log(JSON.stringify(songsEval.result?.value, null, 2));

    // Desktop screenshot (1440x900)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(400);

    const artifactDir = 'C:\\Users\\Cheems\\.gemini\\antigravity\\brain\\5a08d48e-911b-4f08-8e24-89ab9271cb80';
    const shotDesktop = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v58_rainbow_b50_desktop.png'), Buffer.from(shotDesktop.result.data, 'base64'));
    console.log('Saved Desktop screenshot to v58_rainbow_b50_desktop.png');

    // Mobile screenshot (390x844) focused on 怒槌
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await sleep(400);

    await send('Runtime.evaluate', {
      expression: `(() => {
        const ikazuchiCard = Array.from(document.querySelectorAll('#cards .scorecard')).find(c => c.querySelector('.songtitle')?.textContent?.trim() === '怒槌');
        if (ikazuchiCard) ikazuchiCard.scrollIntoView({ block: 'center' });
      })()`
    });
    await sleep(400);

    const shotMobile = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v58_rainbow_b50_mobile_ikazuchi.png'), Buffer.from(shotMobile.result.data, 'base64'));
    console.log('Saved Mobile screenshot (focused on 怒槌) to v58_rainbow_b50_mobile_ikazuchi.png');

    // Test NEW 20 filter click
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('[data-b50-scope="new20"]');
        if (btn) btn.click();
      })()`
    });
    await sleep(400);

    const new20Eval = await send('Runtime.evaluate', {
      expression: `(() => {
        const cards = Array.from(document.querySelectorAll('#cards .scorecard'));
        return {
          cardsCount: cards.length,
          title: document.querySelector('#listTitle')?.textContent?.trim(),
          firstPlace: cards[0]?.querySelector('.record-place')?.textContent?.trim(),
          firstGroup: cards[0]?.querySelector('.b50-group')?.textContent?.trim(),
          firstTitle: cards[0]?.querySelector('.songtitle')?.textContent?.trim(),
          firstRating: cards[0]?.querySelector('.cardbottom span')?.textContent?.trim()
        };
      })()`,
      returnByValue: true
    });
    console.log('NEW 20 click inspection:');
    console.log(JSON.stringify(new20Eval.result?.value, null, 2));

    const shotNew20 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v58_rainbow_b50_new20.png'), Buffer.from(shotNew20.result.data, 'base64'));
    console.log('Saved NEW 20 screenshot to v58_rainbow_b50_new20.png');

    ws.close();
  } finally {
    edge.kill();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
