// The opening exchange, page photos at each line: node saluda.mjs [WxH]  -> out/sal-N.png
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [w, h] = (process.argv[2] || '1440x780').split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.stack));
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('#btnProx');
let antes = '', n = 0, t0 = 0;
for (let i = 0; i < 400 && n < 9; i++) {
  const s = await page.evaluate(() => `${__guardia.ui.dijo} | ${[...document.querySelectorAll('.bubble.on')].map((e) => e.dataset.src)} | ${__guardia.ui.busy}`);
  if (s !== antes && /\|/.test(s) && / \| <b/.test(s)) { antes = s; t0 ||= Date.now(); await page.waitForTimeout(650); await page.screenshot({ path: path.join(dir, 'out', `sal-${n++}.png`) }); console.log(Date.now() - t0, s); }
  if (n && s.endsWith('false') && Date.now() - t0 > 14000) break;
  await page.waitForTimeout(60);
}
await b.close();
