// Frames of anybody moving in the room: node salida.mjs <name> "<js>" [every ms] [count] [scene]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [name, js, paso = '300', n = '24', esc = 'silla'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1440, height: 780 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#${esc}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
await page.evaluate(js);
const t0 = Date.now();
for (let i = 0; i < +n; i++) { const f = t0 + i * paso - Date.now(); if (f > 0) await page.waitForTimeout(f); await page.screenshot({ path: path.join(dir, 'out', `${name}-${String(i).padStart(2, '0')}.png`), clip: { x: 0, y: 0, width: 556, height: 446 } }); }
await b.close();
