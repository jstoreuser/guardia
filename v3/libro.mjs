// The handbook: every spread, a leaf in the air, a leaf turned by hand. node libro.mjs [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width, height } });
let mal = 0;
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) mal++; };
page.on('pageerror', (e) => { console.error(e.stack); mal++; });
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#sellar`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const E = () => page.evaluate(() => __guardia.LIBRO.estado), quieto = () => page.waitForFunction(() => !__guardia.LIBRO.estado.anda);
const caja = await page.locator('.guia').boundingBox(), clip = { x: Math.max(0, caja.x - 30), y: 0, width: Math.min(width - caja.x + 30, caja.width + 70), height: caja.height + 20 };
const shot = (n) => page.screenshot({ path: path.join(dir, 'out', `b-${n}.png`), clip });
const e0 = await E();
console.log(JSON.stringify(e0));
ok(e0.s === Math.floor(e0.donde.dolor / 2), 'it opens where the case is');
await page.click('[data-sec="preguntar"]'); await quieto();
while ((await E()).s > 0) { await page.click('.esq--i'); await page.waitForTimeout(60); await quieto(); }
for (let i = 0; i < e0.N; i++) {
  await page.waitForTimeout(120); await shot(`h${String(i).padStart(2, '0')}`);
  const c = await page.evaluate(() => [...document.querySelectorAll('#pgI .pg__c, #pgD .pg__c')].filter((x) => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1).length);
  ok(!c, `spread ${i}: nothing cut`);
  if (i < e0.N - 1) { await page.click('.esq--d'); await page.waitForTimeout(60); await quieto(); }
}
ok((await E()).s === e0.N - 1, 'the corner turns every leaf');
await page.click('[data-sec="examinar"]'); await page.waitForTimeout(250); await shot('salto'); await quieto();
ok((await E()).s === e0.donde.examinar / 2, 'a bookmark leafs back to its page');
/* by hand: take the corner half way, then let go past the middle */
const c = await page.locator('.esq--d').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2;
await page.mouse.move(x, y); await page.mouse.down();
for (const k of [0.25, 0.4, 0.65]) { await page.mouse.move(x - caja.width * k, y - 20, { steps: 4 }); await page.waitForTimeout(60); await shot(`mano${k * 100}`); }
await page.mouse.up(); await page.waitForTimeout(50); await quieto(); ok((await E()).s === e0.donde.estudios / 2, 'the leaf follows the hand');
const c2 = await page.locator('.guia').boundingBox(); ok(Math.abs(c2.x - caja.x) < 1, 'the book itself did not move');
await page.mouse.move(x - 100, y - 200); await page.mouse.wheel(0, 100); await page.waitForTimeout(80); await quieto(); ok((await E()).s === e0.donde.estudios / 2 + 1, 'wheel');
await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(80); await quieto(); ok((await E()).s === e0.donde.estudios / 2, 'arrow key');
await page.click('[data-sec="indice"]'); await quieto();
await page.click('[data-halla="aas"], .ix:has-text("AAS")'); await page.waitForTimeout(100); await quieto(); await page.waitForTimeout(150);
ok(await page.evaluate(() => { const x = document.querySelector('.gm.halla'); return !!x && /AAS/.test(x.textContent); }), 'the index leads to the drug and marks it'); await shot('halla');
await page.fill('#ask', 'hacele un electro'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); await quieto(); await page.waitForTimeout(100);
ok(await page.evaluate(() => /ECG/.test(document.querySelector('.gm.halla')?.textContent || '')), 'asking for a study opens its page');
/* the photograph is dragged by the picture */
await page.evaluate(() => { const { PAP } = __guardia; foto('puno'); });
await page.waitForFunction(() => __guardia.PAP.get('foto:puno'), null, { timeout: 9000 }); await page.waitForTimeout(600);
await page.click('[data-id="foto:puno"]'); await page.waitForTimeout(600);
const f = await page.locator('[data-id="foto:puno"] canvas').boundingBox(), P = () => page.evaluate(() => { const p = __guardia.PAP.get('foto:puno'); return [p.x, p.y, p.big]; }), p0 = await P();
await page.screenshot({ path: path.join(dir, 'out', 'b-foto.png') });
await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await page.mouse.down(); await page.mouse.move(f.x - 150, f.y - 60, { steps: 8 }); await page.mouse.up();
const p1 = await P(); ok(p1[0] < p0[0] - 100 && p1[2], 'the photograph moves when taken by the picture');
const g = await page.locator('[data-id="foto:puno"] canvas').boundingBox();
await page.mouse.move(g.x + 30, g.y + 30); await page.mouse.down(); await page.mouse.move(width * 0.3, height * 0.72, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(400);
ok(!(await P())[2], 'and goes back to the counter');
console.log(mal ? `PROBLEMS ${mal}` : 'all fine');
await b.close();
