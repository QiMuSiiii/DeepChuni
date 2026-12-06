import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

if (!process.env.ADMIN_TOKEN) throw new Error('请在环境变量中配置 ADMIN_TOKEN 后再运行人工后台验收');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const userDataDir = path.join(process.cwd(), 'temp_edge_profile_admin');
const port = 9224;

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
    `http://127.0.0.1:3106/admin?token=${encodeURIComponent(process.env.ADMIN_TOKEN)}`
  ]);

  try {
    await sleep(2500);
    const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await resp.json();
    const pageTarget = targets.find(t => t.type === 'page' && t.url.includes('admin'));
    if (!pageTarget) throw new Error('没有找到后台页面，请核对本机服务和管理权限');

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

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    const artifactDir = 'C:\\Users\\Cheems\\.gemini\\antigravity\\brain\\5a08d48e-911b-4f08-8e24-89ab9271cb80';

    // 1. Screenshot Users panel
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v60_admin_users.png'), Buffer.from(shot1.result.data, 'base64'));
    console.log('Saved v60_admin_users.png');

    // 2. Click tabFeedbacks
    await send('Runtime.evaluate', {
      expression: `(() => {
        const tab = document.querySelector('#tabFeedbacks');
        if (tab) tab.click();
      })()`
    });
    await sleep(1200);

    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'v60_admin_feedbacks.png'), Buffer.from(shot2.result.data, 'base64'));
    console.log('Saved v60_admin_feedbacks.png');

    ws.close();
  } finally {
    edge.kill();
  }
}

run().catch(console.error);
