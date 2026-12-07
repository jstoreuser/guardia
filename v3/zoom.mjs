// Close look at a region: node zoom.mjs <scene> <name> "<js>" [waitMs] [x,y,w,h in game units] [scale]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const [scene, name, js = '', ms = '1500', box = '0,0,640,462', scale = '2'] = process.argv.slice(2);
const [x, y, w, h] = box.split(',').map(Number);
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: +scale });
page.on('pageerror', (e) => console.error('page error', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href}#${scene}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
if (js) console.log(await page.evaluate(js));
await page.waitForTimeout(+ms);
await page.screenshot({ path: path.join(dir, 'out', `z-${name}.png`), clip: { x, y, width: w, height: h } });
await b.close();
