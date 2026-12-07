// The side paths: patient's idle questions, lab errand, jefe at the door, discharge. node flow2.mjs [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const size = process.argv[2] || '1440x780';
const [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge', args: process.env.URL ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
const page = await b.newPage({ viewport: { width, height } });
if (process.env.URL) await page.addInitScript(() => localStorage.setItem('guardia.visual', '3d')); // served: the 3D window is what is checked
page.on('pageerror', (e) => console.error('PAGE ERROR', e.stack));
await page.goto(`${process.env.URL || pathToFileURL(path.join(dir, 'prototipo.html')).href}#silla`, { waitUntil: 'networkidle' });
if (process.env.URL) await page.waitForFunction(() => TRES.ok, null, { timeout: 30000 });
const shot = (t) => page.screenshot({ path: path.join(dir, 'out', `g-${t}.png`) });
const wait = (ms) => page.waitForTimeout(ms);
const st = (js) => page.evaluate(`(() => { const { G, PAP, ui } = window.__guardia; const s = G.s; return (${js}); })()`);
const libre = () => page.waitForFunction(() => { const { ui, G } = window.__guardia; return !ui.busy && !ui.jefe && !G.s.end; }, null, { timeout: 60000 });
await wait(27500); await shot('1-animarse'); console.log('idle line:', await page.textContent('#bPac'));
await page.click('#hgEst'); await wait(1500);
await page.locator('[data-order="troponina"], [data-order^="tropo"]').first().click(); await page.locator('[data-order^="hemograma"]').first().click(); await wait(500);
await page.focus('#inCv'); await page.keyboard.press('Enter'); await wait(1200); await page.click('[data-act="dar-indic"]'); await wait(2500); await shot('2-labo');
await page.waitForFunction(() => window.__guardia.G.s.pending.length && window.__guardia.ui.pos === 'silla' && !window.__guardia.ui.busy, null, { timeout: 60000 }); await wait(600); await shot('3-labo-espera');
await page.click('#tel'); await wait(500); await page.click('[data-marca="lab"]'); await wait(4500); await shot('4-llamo-labo'); await page.click('[data-act="colgar"]');
// both lab results come out of the slot together, nobody walks in
await page.waitForFunction(() => window.__guardia.PAP.all().some((p) => p.res), null, { timeout: 180000 }); await wait(1200); await shot('5-sale');
console.log('printed together', await st('PAP.all().filter((p) => p.res).map((p) => p.id).join() + " | pending " + s.pending.length'));
await page.locator('.res.chico').first().click(); await wait(900); await shot('8-resultado');
await page.click('[data-dx="reflujo"], [data-dx]:nth-child(1)');
await page.click('.hg__dest'); await wait(600);
// Observación/alta land on the sheet where it is or after dragging it
const t = await page.evaluate(() => { const r = document.querySelector('[data-sello="alta"] .sello__hueco').getBoundingClientRect(), d = document.querySelector('.hg__dest').getBoundingClientRect(), h = document.querySelector('.hg__h').getBoundingClientRect(); return { hx: h.x + h.width / 2, hy: h.y + h.height / 2, dx: r.x + r.width / 2 - d.x - d.width / 2, dy: r.y + r.height / 2 - d.y - d.height / 2 }; });
await page.mouse.move(t.hx, t.hy); await page.mouse.down(); await page.mouse.move(t.hx + t.dx, t.hy + t.dy, { steps: 8 }); await page.mouse.up(); await wait(300);
await page.click('[data-sello="alta"]'); await wait(800); await shot('9-alta');
await libre(); await page.locator('.hoja [data-act="dar-hoja"]').click(); await wait(6500); await shot('10-jefe');
await page.click('[data-act="jefe-no"]'); await wait(5500); await shot('11-se-va');
await page.waitForFunction(() => window.__guardia.PAP.get('final'), null, { timeout: 20000 }); await wait(900); await shot('12-final');
await page.click('[data-act="restart"]'); await wait(900); await shot('13-de-nuevo');
await page.click('#btnProx'); await page.waitForFunction(() => window.__guardia.ui.pos === 'silla', null, { timeout: 20000 }); console.log('next patient came in');
console.log('papers after restart', await st('PAP.all().map((p) => p.id).join()'));
await b.close();
