import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const production = process.argv.includes('--production');
const server = production ? null : await previewServer();
let browser;
try {
  browser = await chromium.launch({channel:'chrome', headless:true});
  const page = await browser.newPage({ viewport:{width:390,height:844} });
  await page.goto(production ? 'https://deepchuni.xyz' : server.url, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof window.openTrophyGuide158 === 'function');
  await page.evaluate(() => window.openTrophyGuide158());
  const guide = page.locator('#trophyGuideDialog158');
  const rule = guide.getByText('角色同名称号 · 获取条件', {exact:true});
  assert.equal(await guide.locator('[data-tr-rarity="ultima"]').count(), 0);
  assert.equal(await rule.count(), 0);
  await guide.locator('[data-tr-rarity="platina"]').click();
  await rule.waitFor();
  await guide.locator('#trophySearch158').fill('明坂 芹菜');
  await guide.getByText(/150 级白金、200 级虹/).first().waitFor();
  assert.equal(await rule.count(), 1);
  await guide.locator('[data-tr-rarity="rainbow"]').click();
  assert.equal(await rule.count(), 0);
  await guide.locator('#trophySearch158').fill('');
  await guide.locator('[data-tr-rarity="special"]').click();
  await guide.locator('[data-rarity="special"]').first().waitFor();
  await guide.getByText('关闭', {exact:true}).click();
  await page.evaluate(() => window.openSongIntelExplorer158());
  await page.locator('#intelSearch158').fill('Daphnis');
  const song = page.locator('.intel-list-item158').filter({has:page.getByText('Daphnis',{exact:true})}).first();
  await song.click();
  const inline = song.locator('[data-inline-box]');
  await inline.getByText(/四部曲的终章/).waitFor();
  assert.match(await inline.getByRole('link',{name:/CHUNITHM Wiki/}).getAttribute('href'), /wikiwiki/);
  await inline.locator('.intel-related-trophies160').getByText(/MASTER.*SSS\+/).first().waitFor();
  assert.ok(!/\b(?:Spirit|Tribute|Legend)\s+of\s+/i.test(await inline.locator('.intel-related-trophies160').innerText()));
  assert.equal(await page.locator('a[href*="baobao-owo"]').count(), 0);
  assert.ok(!/fdshijing|曲目导览/i.test(await page.locator('body').innerText()));
  await inline.locator('[data-inline-detail158]').click();
  await page.locator('#detailDialog[open] #dt223Tab_intel').click(); // v223 detail tabs: 情报与称号
  await page.locator('#detailDialog[open] #detailSongIntel158').getByText(/四部曲的终章/).waitFor();
  await page.locator('#detailDialog[open] .intel-related-trophies160').getByText(/需在 2024\/11\/14/).waitFor();
  assert.ok(!/\b(?:Spirit|Tribute|Legend)\s+of\s+/i.test(await page.locator('#detailDialog[open] .intel-related-trophies160').innerText()));
  console.log('Mobile Chrome verified trophy filters, character lookup, song search and chart detail.');
} finally {
  await browser?.close();
  await server?.close();
}
