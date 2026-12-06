import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = path.join(process.cwd(), 'temp_edge_profile_v61');
const port = 9226;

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
    await sleep(1500);

    const artifactDir = 'C:\\Users\\Cheems\\.gemini\\antigravity\\brain\\5a08d48e-911b-4f08-8e24-89ab9271cb80';

    // 1. Mobile viewport 390x844
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });

    // Load account with 150日达成 title to verify title plate
    await send('Runtime.evaluate', {
      expression: `(() => {
        // Activate a demo with a non-image trophy
        const a = demoAccount('sample-rainbow');
        if (a && a.player) {
          a.player.trophy = { id: 5036, name: 'CHUNITHM NEW ログイン150日達成！', color: 'gold' };
        }
        activate(a);
        tab = 'profile';
        render();
      })()`
    });
    await sleep(600);

    // Check mobile widths
    const widthCheck = await send('Runtime.evaluate', {
      expression: `(() => {
        return {
          docWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          winWidth: window.innerWidth,
          headerWidth: document.querySelector('header').scrollWidth
        };
      })()`,
      returnByValue: true
    });
    console.log('Mobile width check:', JSON.stringify(widthCheck.result.result.value));

    // Capture screenshot of mobile profile
    const shotMobileProfile = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v61_mobile_profile_title_plate.png'), Buffer.from(shotMobileProfile.result.data, 'base64'));
    console.log('Saved v61_mobile_profile_title_plate.png');

    // 2. Switch to Records tab (乐曲成绩)
    await send('Runtime.evaluate', {
      expression: `(() => {
        document.querySelector('.tabs [data-tab=\"records\"]').click();
      })()`
    });
    await sleep(600);

    // Open filter panel
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('#mobileFilterBtn');
        if (btn) btn.click();
      })()`
    });
    await sleep(600);

    const shotMobileRecordsFilter = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v61_mobile_records_filter.png'), Buffer.from(shotMobileRecordsFilter.result.data, 'base64'));
    console.log('Saved v61_mobile_records_filter.png');

    // Close filters
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('#closeFilters');
        if (btn) btn.click();
      })()`
    });
    await sleep(400);

    // 3. Switch to Category OP tab (分类 OP)
    await send('Runtime.evaluate', {
      expression: `(() => {
        document.querySelector('.tabs [data-tab=\"op\"]').click();
      })()`
    });
    await sleep(600);

    const shotMobileOP = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v61_mobile_category_op.png'), Buffer.from(shotMobileOP.result.data, 'base64'));
    console.log('Saved v61_mobile_category_op.png');

    // Check filter values in JS
    const filterValues = await send('Runtime.evaluate', {
      expression: `(() => {
        const checkedDiffs = [...document.querySelectorAll('[data-group=\"diff\"]:checked')].map(x => x.value);
        const opMode = document.querySelector('[name=\"opAggregation\"]:checked')?.value;
        return { checkedDiffs, opMode };
      })()`,
      returnByValue: true
    });
    console.log('Filter values check:', JSON.stringify(filterValues.result.result.value));

    // 4. Desktop Viewport 1440x900
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await send('Runtime.evaluate', {
      expression: `(() => {
        tab = 'profile';
        render();
      })()`
    });
    await sleep(600);

    const shotDesktopProfile = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v61_desktop_profile_title_plate.png'), Buffer.from(shotDesktopProfile.result.data, 'base64'));
    console.log('Saved v61_desktop_profile_title_plate.png');

    ws.close();
  } finally {
    edge.kill();
  }
}

run().catch(console.error);
