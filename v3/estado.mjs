// The patient's state is his from the corridor on, not an answer: node estado.mjs [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [width, height] = (process.argv[2] || '1440x780').split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width, height } });
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) process.exitCode = 1; };
page.on('pageerror', (e) => ok(false, e.stack));
await page.goto(pathToFileURL(path.join(dir, 'prototipo.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
/* what the face is really drawn with */
await page.evaluate(() => { window.__st = {}; const h = rostro; rostro = (k, st, t) => { if (k === RBV) window.__st = { ...st }; return h(k, st, t); }; });
const cara = () => page.evaluate(() => __st);
await page.click('#btnProx');
await page.waitForFunction(() => __st.sweat !== undefined, null, { timeout: 15000 });
{ const s = await cara(); ok(s.sweat === 2 && s.pale === 1, `first time he is seen, coming in: sweating and pale (${s.sweat}, ${s.pale})`); }
await page.waitForFunction(() => ui.pos === 'silla' && !ui.busy, null, { timeout: 20000 });
ok(await page.evaluate(() => !G.has('diaforesis')), 'nobody asked him about sweating yet');
const antes = await cara();
await page.screenshot({ path: path.join(dir, 'out', 'st-silla.png') });
await page.evaluate(() => ask('sudor')); await page.waitForTimeout(2500);
{ const s = await cara(); ok(s.sweat === antes.sweat && s.pale === antes.pale, 'asking about it does not change him'); ok(await page.evaluate(() => G.has('diaforesis')), 'but it gets written down'); }
/* a case can move him from one state to another */
await page.evaluate(() => ESTADO.pasa('grave')); await page.waitForFunction(() => __st.pale === 2 && __st.sweat === 2, null, { timeout: 5000 }).catch(() => {});
{ const s = await cara(); ok(s.pale === 2 && s.sweat === 2, `getting worse shows on the face (${s.sweat}, ${s.pale})`); }
await page.screenshot({ path: path.join(dir, 'out', 'st-grave.png') });
await page.evaluate(() => ESTADO.pasa('bien')); await page.waitForFunction(() => !__st.pale && !__st.sweat, null, { timeout: 5000 }).catch(() => {});
{ const s = await cara(); ok(!s.pale && !s.sweat, `and so does getting better (${s.sweat}, ${s.pale})`); }
await page.screenshot({ path: path.join(dir, 'out', 'st-bien.png') });
await page.evaluate(() => escena('silla')); await page.waitForTimeout(700);
ok(await page.evaluate(() => ESTADO.id) === 'dolor', 'starting again puts him back in the state of the case');
await b.close();
