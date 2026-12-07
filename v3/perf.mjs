// Cost of one forced camera frame, seated and on the bed. node perf.mjs
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1920, height: 950 } });
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#silla`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const time = () => page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 40; i++) CAM.frame(); return ((performance.now() - t) / 40).toFixed(2); });
console.log('seated ms/frame', await time());
await page.click('#btnCama span'); await page.waitForTimeout(4500);
console.log('bed ms/frame', await time());
await b.close();
