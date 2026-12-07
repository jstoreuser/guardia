// Painting only what moved must give the same picture as painting everything (a curve cut by the edge may round a pixel differently): node parcial.mjs
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' });
let bad = 0;
for (const [W, H] of [[1440, 780], [1280, 720], [1920, 950]]) {
  const page = await b.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const run = (ms) => page.evaluate(async (ms) => {
    const cv = document.getElementById('cam'), g = cv.getContext('2d'), out = [], px = () => new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer), end = performance.now() + ms;
    while (performance.now() < end) {
      await new Promise((r) => setTimeout(r, 110));
      const now = performance.now();
      CAM[window.__ctl ? 'frame' : 'paso'](now); const a = px(); CAM.frame(now); const c = px();
      let n = 0, at = ''; for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) { n++; at ||= `${i % cv.width},${Math.floor(i / cv.width)}`; }
      out.push([n, at]);
    }
    return out;
  }, ms);
  const ver = async (t, ms) => { const r = await run(ms), m = r.filter((x) => x[0] > 8); if (m.length) bad++; console.log(m.length ? 'BAD' : 'ok ', `${W}x${H}`, t, `${r.length} frames`, m.slice(0, 4).join(' | ')); };
  if (process.argv[2]) await page.evaluate(() => { window.__ctl = 1; });
  await page.click('#btnProx'); await ver('he comes in', 8000);
  await page.evaluate(() => yaDice(NURSE.nombre, 'Enseguida, doctor.')); await ver('the nurse at the door', 4000);
  await page.close();
}
await b.close();
process.exit(bad ? 1 : 0);
