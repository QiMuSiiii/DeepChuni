import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && !!current?.demoScope && !queryBusy);

  // 1. Production includes the handcam cover maker and the annual report in export tools.
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();

  const initial = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    const sections = [...d.querySelectorAll('.toolbox-section-head')].map(el => ({
      id: el.dataset.toolboxSection,
      title: el.textContent.trim()
    }));
    const items = [...d.querySelectorAll('.toolbox-item')].map(el => ({
      id: el.dataset.toolboxId,
      cat: el.dataset.toolboxCat,
      title: el.querySelector('strong')?.textContent.trim() || '',
      pin: el.querySelector('.toolbox-pin-badge')?.textContent.trim() || '',
      nav: Boolean(el.querySelector('.toolbox-nav-hint')),
      hasIcon: Boolean(el.querySelector('.toolbox-item-ico svg')),
      hasDescNode: Boolean(el.querySelector('.toolbox-item-desc')),
      hasTooltip: Boolean(el.getAttribute('title'))
    }));
    const optgroups = [...d.querySelectorAll('.toolbox-slot-select[data-slot-index="0"] optgroup')].map(g => g.label);
    return {
      sections,
      items,
      optgroups,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel')),
      activeOnClose: Boolean(document.activeElement?.closest('.dialoghead'))
    };
  });

  assert.equal(initial.items.length, 33, `Expected 33 tools, got ${initial.items.length}`);
  assert.equal(initial.items.some(i => i.id === 'annual-report'), true, 'Annual report must be available on production');
  assert.equal(initial.items.some(i => i.id === 'challenges' && i.cat === 'practice'), true, '挑战课题 should be grouped in 抽曲与谱面');
  assert.equal(initial.items.filter(i=>i.id==='motion-labels' && i.cat==='practice' && i.title==='谱面标记').length,1);
  assert.deepEqual(
    initial.sections.map(s => s.title),
    ['推分与规划', '抽曲与谱面', '分表与导图', '资料与装扮', '查分与社区']
  );
  for (const [catId, expected] of [['push', 6], ['practice', 8], ['export', 7], ['archive', 6], ['social', 6]]) {
    const count = initial.items.filter(i => i.cat === catId).length;
    assert.equal(count, expected, `Unexpected tool count for ${catId}: ${count}`);
  }
  assert.ok(initial.items.some(i => i.id === 'b50-export' && i.cat === 'export'), '导出分表 should be in 分表与导图');
  assert.equal(initial.items.find(i => i.id === 'cmd-guide').nav, true, '指令速查 opens another page, so it carries the arrow');
  assert.deepEqual(
    initial.items.filter(i => i.cat === 'export').map(i => [i.id, i.title]),
    [['mixed-b50', '自定义分表'], ['b50-export', '导出成绩分表'], ['scores', '导出定数表'], ['op-report', '导出 OP 图'],
      ['tierlist', '夯？人上人？拉完了……'], ['handcam', '手元封面'], ['annual-report', '年度报告']],
    '分表与导图 lists one entry per image type with unified names'
  );
  assert.ok(!initial.items.some(i => i.id === 'const-table'), 'the separate const-table tool is merged into scores');
  assert.ok(initial.items.some(i => i.id === 'penguinDressup' && i.cat === 'archive'), '企鹅装扮 should be grouped in 资料与装扮');
  assert.ok(initial.items.every(i => i.hasIcon), 'Every tool card should render an SVG icon');
  assert.ok(initial.items.every(i => !i.hasDescNode), 'Tool cards must stay single-line title-only without cluttering subtitle text');
  assert.ok(initial.items.every(i => i.hasTooltip), 'Tool cards retain description as native hover title attribute');
  assert.equal(initial.items.find(i => i.id === 'rating')?.pin, '快捷 1');
  assert.equal(initial.items.find(i => i.id === 'op')?.pin, '快捷 2');
  assert.equal(initial.items.find(i => i.id === 'op')?.title, '补 OP');
  assert.equal(initial.items.find(i => i.id === 'growth')?.title, '成长记录');
  assert.equal(initial.items.find(i => i.id === 'tierlist')?.title, '夯？人上人？拉完了……');
  assert.equal(initial.items.find(i => i.id === 'random')?.pin, '快捷 3');
  assert.equal(initial.items.find(i => i.id === 'mixed-b50')?.nav, true);
  assert.deepEqual(initial.optgroups, ['推分与规划', '抽曲与谱面', '分表与导图', '资料与装扮', '查分与社区']);
  assert.equal(initial.activeInCustom, false);
  assert.equal(initial.activeOnClose, false, 'Opening Toolbox must not leave focus on the close button');
  // Exercise the frame contract independently of the offline chart pack.
  await page.route('**/motion/index.html', route=>route.fulfill({
    contentType:'text/html',
    body:`<!doctype html><html><body>
      <button id="edit">标记</button><span id="role"></span>
      <dialog id="exit"><button id="stay">取消</button><button id="discard">放弃</button></dialog>
      <script>
       const send=(type,dirty)=>parent.postMessage({type,dirty},location.origin);
       const dlg=document.querySelector('dialog');
       onmessage=e=>{
        if(e.origin!==location.origin||e.source!==parent)return;
        if(e.data.type==='motion-session')document.querySelector('#role').textContent=e.data.loggedIn?'player':'guest';
        if(e.data.type==='motion-exit'&&!dlg.open)dlg.showModal();
       };
       document.querySelector('#edit').onclick=()=>send('motion-dirty',true);
       document.querySelector('#stay').onclick=()=>dlg.close();
       document.querySelector('#discard').onclick=()=>send('motion-close');
       onkeydown=e=>{if(e.key==='Escape'&&!dlg.open){e.preventDefault();send('motion-request-exit')}};
       send('motion-ready');
      </script></body></html>`
  }));
  async function motionDialog(role){
    await page.locator('.toolbox-cat-pill[data-toolbox-cat="practice"]').click();
    await page.locator('#toolboxDialog [data-toolbox-id="motion-labels"]').click();
    const parent=page.locator('#motionWorkbenchDialog');
    const editor=page.frameLocator('#motionWorkbench');
    await editor.getByText(role,{exact:true}).waitFor();
    assert(await page.locator('#toolboxDialog').isVisible(),'Opening workbench preserves toolbox '+role);
    for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height});
      const box=await parent.boundingBox(),frame=await page.locator('#motionWorkbench').boundingBox();
      assert(box.width<=width+1&&box.height<=height+1&&frame.width>=width-2&&
        frame.height>=height-68&&frame.y+frame.height<=height+1,
        role+' '+width+'x'+height+' '+JSON.stringify({box,frame}));
      assert.equal(await parent.evaluate(d=>d.scrollWidth-d.clientWidth),0,'motion overflow '+role+' '+width);
    }
    await editor.locator('#edit').click();
    await parent.getByText('尚未保存').waitFor();
    // An unrelated same-origin window must not be allowed to close the editor.
    await page.evaluate(()=>postMessage({type:'motion-close'},location.origin));
    await page.keyboard.press('Escape');
    await editor.locator('#stay').click();
    assert(await parent.isVisible(),role+' dirty cancel leaves the workbench open');
    await page.goBack();
    await editor.locator('#stay').click();
    await parent.locator('.close').click();
    await editor.locator('#discard').click();
    await parent.waitFor({state:'detached'});
    await page.waitForFunction(()=>!history.state?.motionWorkbenchKey);
    assert(await page.locator('#toolboxDialog .toolbox-cat-pill[data-toolbox-cat="practice"][aria-selected="true"]').isVisible(),role+' category restored');
    await page.locator('.toolbox-cat-pill[data-toolbox-cat="all"]').click();
  }
  await motionDialog('guest');


  // 2. Category filtering + Esc peels category filter back to 全部 before closing dialog
  await page.locator('#toolboxDialog .toolbox-cat-pill[data-toolbox-cat="export"]').click();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 7);
  assert.equal(await page.locator('#toolboxDialog .toolbox-section-head').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true, 'First Esc must peel category filter');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 33);

  // 3. `/` focuses search input, keyword/alias search works, empty state resets, and Esc peels search query
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'toolboxSearchInput');
  await page.locator('#toolboxSearchInput').fill('大肥鹅');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['qq-bot']
  );
  await page.locator('#toolboxSearchInput').fill('nonexistent_keyword_xyz');
  await page.locator('#toolboxDialog .toolbox-empty').waitFor();
  await page.locator('#toolboxResetFilter').click();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 33);

  await page.locator('#toolboxSearchInput').fill('tier');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 1);
  await page.locator('#toolboxSearchInput').fill('梯度表');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['tierlist']
  );
  await page.locator('#toolboxSearchInput').fill('补OP');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['op']
  );
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true, 'Esc with active search must clear search first');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 33);

  assert.equal(await page.locator('.toolbox-slot-select option[value="handcam"]').count(), 3);
  assert.equal(await page.locator('.toolbox-slot-select option[value="annual-report"]').count(), 3);
  await page.locator('#toolboxSearchInput').fill('年报');
  assert.deepEqual(await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)), ['annual-report']);
  await page.locator('#toolboxDialog [data-toolbox-id="annual-report"]').click();
  await page.locator('#annualReportDialog[open]').waitFor();
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'annualReportDialog');
  assert.equal(await page.locator('#toolboxDialog').evaluate(d => d.open), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('annualReportDialog').open);
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'toolboxDialog');
  assert.equal(await page.locator('#toolboxSearchInput').inputValue(), '年报');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('toolboxSearchInput')?.value === '' && document.querySelectorAll('#toolboxDialog .toolbox-item').length === 33);
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'toolboxDialog');

  // 3b. Verify corresponding tool dialog titles: 补 OP -> 补 OP, 成长记录 -> 成长记录, 夯？人上人？拉完了…… -> keeps 梯度表 inside tool
  await page.locator('#toolboxDialog [data-toolbox-id="op"]').click();
  await page.locator('#recommendDialog[open]').waitFor();
  assert.equal((await page.locator('#recommendDialog .dialoghead h2').textContent())?.trim(), '补 OP');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('recommendDialog')?.open);

  await page.locator('#toolboxDialog [data-toolbox-id="growth"]').click();
  await page.locator('#growth79Dialog[open]').waitFor();
  assert.equal((await page.locator('#growth79Dialog .dialoghead h2').textContent())?.trim(), '成长记录');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('growth79Dialog')?.open);

  await page.locator('#toolboxDialog [data-toolbox-id="tierlist"]').click();
  await page.locator('#arcadeHubDialog151[open]').waitFor();
  assert.equal((await page.locator('#arcadeHubDialog151 [data-arcade-tab="tierlist"]').textContent())?.trim(), '梯度表');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('arcadeHubDialog151')?.open);

  // 4. Live pending To-Do count updates automatically when returning from stacked #todoQueueDialog105
  assert.equal(await page.locator('#toolboxDialog [data-toolbox-todo-count]').count(), 0);
  await page.locator('#toolboxDialog [data-toolbox-id="todo"]').click();
  await page.locator('#todoQueueDialog105[open]').waitFor();
  await page.evaluate(() => {
    window.DeepChuni105.addTodo(rows[0]);
  });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('todoQueueDialog105')?.open);
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true);
  assert.equal(await page.locator('#toolboxDialog [data-toolbox-todo-count]').textContent(), '1 待打');

  // 5. Responsive geometry across all 6 mandatory viewports (3 cols >= 860px, 2 cols < 860px, 0 overflow)
  for (const [w, h, expectedCols] of [
    [1440, 900, 3],
    [1024, 768, 3],
    [768, 1024, 2],
    [812, 375, 2],
    [375, 812, 2],
    [320, 568, 2]
  ]) {
    await page.setViewportSize({ width: w, height: h });
    const g = await page.evaluate(() => {
      const d = document.getElementById('toolboxDialog');
      const grid = d.querySelector('.toolbox-grid');
      const cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
      return {
        pageOverflow: document.documentElement.scrollWidth - innerWidth,
        dlgOverflow: d.scrollWidth - d.clientWidth,
        cols
      };
    });
    assert.equal(g.pageOverflow, 0, `Page horizontal overflow at ${w}x${h}: ${g.pageOverflow}`);
    assert.equal(g.dlgOverflow, 0, `Toolbox dialog horizontal overflow at ${w}x${h}: ${g.dlgOverflow}`);
    assert.equal(g.cols, expectedCols, `Expected ${expectedCols} columns at ${w}x${h}, got ${g.cols}`);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  // 6. Records page 工具箱 dropdown includes 全部工具… and opens #toolboxDialog cleanly
  await page.locator('.tab[data-tab="records"]').click();
  await page.locator('#evolutionRecordTools .insight-tool-menu > summary').click();
  await page.locator('#evolutionRecordTools .insight-all-tools-btn').waitFor({ state: 'visible' });
  await page.locator('#evolutionRecordTools .insight-all-tools-btn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  assert.equal(await page.locator('#evolutionRecordTools .insight-tool-menu').evaluate(e => e.open), false);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  // 7. Newly registered user with unbound datasource (current.empty) can open Toolbox via #emptyToolbox
  await page.locator('.tab[data-tab="profile"]').click();
  await page.locator('#siteAccountBtn').click();
  await page.locator('#switchAuth').click();
  await page.locator('#siteUsername').fill('toolbox_empty_user');
  await page.locator('#sitePassword').fill('toolbox-empty-pass-99');
  await page.locator('#authSubmit').click();
  await page.locator('#emptyToolbox').waitFor({ state: 'visible' });
  await page.locator('#emptyToolbox').click();
  await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 33);

  await motionDialog('player');
  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await ctx.close();
  console.log('PASS tests/toolbox-ux.mjs');
} finally {
  await browser.close();
  await server.close();
}
