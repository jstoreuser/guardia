// When the patient leaves, the desk is cleared into his folder, and the folder can be opened again later. node ficha.mjs [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), errs = [];
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
const page = await b.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
const url = `${pathToFileURL(path.join(dir, 'prototipo.html')).href}#sellar`;
await page.goto(url, { waitUntil: 'networkidle' });
const wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
let n = 0; const shot = (t) => page.screenshot({ path: path.join(dir, 'out', `k-${String(++n).padStart(2, '0')}-${t}.png`) });
await wait(1200);
ok(!await page.locator('#fichero').isVisible(), 'no drawer before the first patient is filed');
await ev(() => { foto('puno'); foto('piel'); G.sospechar('sca'); anotarOrden('clopidogrel_300'); anotarOrden('ketorolac_vo' in G ? 'x' : [...G.presById.keys()].find((x) => x.startsWith('ketorolac'))); });
await wait(5000); await page.focus('#inCv'); await page.keyboard.press('Enter'); await page.waitForFunction(() => ui.firmada); await page.click('[data-act="dar-indic"]');
await page.waitForFunction(() => !martaHace() && doorQuieta && !voces.cola.length, null, { timeout: 60000 }); await wait(800);
await page.click('.hg__dest'); await wait(600);
const d = await ev(() => { const c = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; return { s: c(document.querySelector('[data-sello="coronaria"] .sello__hueco')), d: c(document.querySelector('.hg__dest')), h: c(document.querySelector('.hoja .hg__h')) }; });
await page.mouse.move(...d.h); await page.mouse.down(); await page.mouse.move(d.h[0] + d.s[0] - d.d[0], d.h[1] + d.s[1] - d.d[1], { steps: 8 }); await page.mouse.up(); await wait(300);
await page.click('[data-sello="coronaria"]'); await wait(900);
const antes = await ev(() => PAP.all().filter((p) => p.id !== 'guia').map((p) => p.id)); console.log('on the desk', antes.join());
await page.click('[data-act="dar-hoja"]'); await page.waitForFunction(() => PAP.get('carpeta'), null, { timeout: 15000 }); await wait(700); await shot('junta');
await page.waitForFunction(() => PAP.get('final')); await wait(900); await shot('final');
ok((await ev(() => PAP.all().map((p) => p.id).sort().join())) === 'carpeta,final,guia', `only the folder and the summary are left: ${await ev(() => PAP.all().map((p) => p.id).join())}`);
await page.click('[data-act="restart"]'); await wait(750); await shot('archiva'); await page.waitForFunction(() => ui.pos === 'fuera' && !G.s.end, null, { timeout: 8000 }); await wait(700); await shot('mesa-limpia');
ok((await ev(() => PAP.all().map((p) => p.id).join())) === 'guia', 'the desk is clean for the next one');
const tits = await ev(() => FICHERO.fichas[0].docs.map((x) => x.t)); console.log('folder:', tits.join(' | '));
for (const t of ['Hoja de guardia', 'Indicaciones', 'Electro', 'No lo pasé', 'Su receta', 'Fotos', 'Pase de guardia']) ok(tits.some((x) => x.startsWith(t)), `it keeps: ${t}`);
console.log('KB', await ev(() => (localStorage.getItem('guardia-fichas').length / 1024) | 0));
/* another visit: it is still there, and it opens in the middle of the next case */
await page.goto('about:blank'); await page.goto(url.replace('#sellar', '#silla'), { waitUntil: 'networkidle' }); await wait(1200);
ok(await page.locator('.cajon__tab').isVisible(), 'the drawer is there on the next visit');
await page.click('.cajon__tab'); await wait(600); await shot('cajon'); await page.click('[data-ficha="0"]'); await wait(230); await shot('sale'); await wait(900);
ok(!await page.locator('[data-ficha]').count(), 'once out, its place in the drawer is empty'); ok(!await ev(() => FICHERO.fuera), 'and the drawer closes');
const docs = await page.locator('[data-doc]').count();
for (let i = 0; i < docs; i++) {
  await page.locator('[data-doc]').nth(i).click(); await wait(300); await shot(`doc-${i}`);
  const r = await ev(() => { const h = document.querySelector('.fc__h'), p = document.querySelector('.fc__p'), a = h.getBoundingClientRect(), c = p.getBoundingClientRect(), x = h.querySelector('.hojap__in'); return [a.right <= c.right + 2 && a.left >= c.left - 2 && a.bottom <= innerHeight + 1, x.scrollHeight <= x.clientHeight + 3, x.textContent.trim().length > 10]; });
  ok(r.every(Boolean), `page ${i} (${tits[i]}) fits, uncut, with its text ${r}`);
}
const dup = await ev(() => { const v = new Map(); for (const e of document.querySelectorAll('[id]')) v.set(e.id, (v.get(e.id) || 0) + 1); return [...v].filter(([, c]) => c > 1).map(([k]) => k).join(); }); ok(!dup, `no repeated ids ${dup}`);
const fuera = () => ev(() => PAP.all().filter((p) => p.id.startsWith('ficha:')).length), esta = () => page.locator('[data-ficha="0"]').count();
await page.click('[data-act="guardar-ficha"]'); await wait(260); await shot('vuelve'); await wait(1500); ok(!await fuera() && await esta() === 1, 'put away: back in its place');
/* it is a paper like any other: to the counter, and it does not go back by itself */
const centro = (s) => ev((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
const lleva = async (s, x, y) => { const [a, c] = await centro(s); await page.mouse.move(a, c); await page.mouse.down(); await page.mouse.move(a - 30, c, { steps: 3 }); await page.mouse.move(x, y, { steps: 10 }); };
await page.click('.cajon__tab'); await wait(500); await page.click('[data-ficha="0"]'); await wait(1200);
await lleva('.ficha .cp__t', 250, height * 0.74); await page.mouse.up(); await wait(500); ok(await ev(() => !PAP.all().find((p) => p.id.startsWith('ficha:')).big) && !await esta(), 'small on the counter, still out of the drawer'); await shot('mostrador');
await page.click('.cajon__tab'); await wait(500); ok(!await esta(), 'the drawer shows the gap'); await shot('hueco'); await page.click('.cajon__tab'); await wait(500);
await page.click('.ficha.chico'); await wait(600);
await lleva('.ficha .cp__t', width - 30, height * 0.6); await wait(500); await shot('arrastra'); ok(await ev(() => FICHERO.fuera), 'carried to the edge, the drawer opens'); await page.mouse.up(); await wait(1900);
ok(!await fuera() && await esta() === 1 && !await ev(() => FICHERO.fuera), 'dropped there: filed, and the drawer closes');
await page.click('[data-dx="reflujo"]'); ok(await ev(() => G.s.sospecha === 'reflujo'), 'the current case goes on');
console.log(errs.length ? `PROBLEMS ${errs.length}\n- ${errs.join('\n- ')}` : 'all fine');
await b.close();
