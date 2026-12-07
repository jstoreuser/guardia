// node libro-mostrador.mjs [page]: the closed guide on the counter shows only its small cover, never the big one over it
import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [src = path.join(dir, 'prototipo.html')] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), page = await b.newPage({ viewport: { width: 1440, height: 780 } });
page.on('pageerror', (e) => { console.error('PAGEERROR', e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
for (const cerrado of [true, false]) {
  await page.evaluate(async (c) => { if (c) document.querySelector('[data-act="cerrar-guia"]')?.click(); await new Promise((r) => setTimeout(r, 900)); PAP.guardar(PAP.get('guia')); await new Promise((r) => setTimeout(r, 600)); }, cerrado);
  const r = await page.evaluate(() => { const g = PAP.get('guia').el, t = g.querySelector('.tapa'), m = g.querySelector('.hojap__mini'); return { chico: g.classList.contains('chico'), cerrada: g.classList.contains('cerrada'), tapa: getComputedStyle(t).visibility, mini: getComputedStyle(m).display, hojas: [...g.querySelectorAll('.libro *')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility === 'visible').length }; });
  console.log(cerrado ? 'cerrado' : 'abierto', JSON.stringify(r));
  if (cerrado) await page.screenshot({ path: path.join(dir, 'out', 'libro-mostrador.png'), clip: { x: 0, y: 470, width: 560, height: 200 } });
  if (!r.chico || r.tapa !== 'hidden' || r.mini === 'none' || r.hojas) { console.error('FAIL: on the counter the big book shows'); process.exitCode = 1; }
  /* the small book is a book: drawn for the size it is seen at, one art pixel = one pixel of the game, standing (taller than wide) */
  const t = await page.evaluate(() => {
    const g = PAP.get('guia').el, c = g.querySelector('.tapita canvas'), sk = parseFloat(getComputedStyle(g).getPropertyValue('--sk'));
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { arte: parseFloat(c.style.width) * sk / c.width, u: PX.u, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  });
  console.log('tapita', JSON.stringify(t));
  if (Math.abs(t.arte / t.u - 1) > 0.03) { console.error('FAIL: the small book is not drawn at the game\'s pixel size'); process.exitCode = 1; }
  if (!(t.h > t.w * 1.15 && t.w >= 20)) { console.error('FAIL: the small book is not a standing book'); process.exitCode = 1; }
  await page.evaluate(() => { PAP.abrir(PAP.get('guia'), true); document.querySelector('[data-act="abrir-guia"]')?.click(); });
  await page.waitForTimeout(900);
}
await b.close();
