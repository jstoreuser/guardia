// Screenshot of one scene after running some page code: node .agent/guardia/v2/peek.mjs <scene> <name> "<js>" [waitMs] [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const [scene, name, js = '', ms = '1500', size = '1440x780'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.error('page error', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href}#${scene}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
if (js) console.log(await page.evaluate(js));
await page.waitForTimeout(+ms);
await page.screenshot({ path: path.join(dir, 'out', `p-${name}.png`) });
await b.close();
