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

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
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

    // Set Desktop 1440x900
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    // Switch to sample-rainbow demo and OLD 30
    await send('Runtime.evaluate', {
      expression: `(() => {
        activate(demoAccount('sample-rainbow'));
        tab = 'records';
        recordsView = 'b50';
        rankingMode = 'old30';
        page = 1;
        render();
      })()`
    });
    await sleep(600);

    const artifactDir = 'C:\\Users\\Cheems\\.gemini\\antigravity\\brain\\5a08d48e-911b-4f08-8e24-89ab9271cb80';
    const shotOld30 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v58_desktop_old30.png'), Buffer.from(shotOld30.result.data, 'base64'));
    console.log('Saved v58_desktop_old30.png');

    // Switch to NEW 20
    await send('Runtime.evaluate', {
      expression: `(() => {
        rankingMode = 'new20';
        page = 1;
        render();
      })()`
    });
    await sleep(600);

    const shotNew20 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v58_desktop_new20.png'), Buffer.from(shotNew20.result.data, 'base64'));
    console.log('Saved v58_desktop_new20.png');

    ws.close();
  } finally {
    edge.kill();
  }
}

run().catch(console.error);
