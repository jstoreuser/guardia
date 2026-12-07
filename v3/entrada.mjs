// Frames of the patient's entrance: node entrada.mjs [out] [every ms] [count]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [name = 'ent', paso = '450', n = '20'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1440, height: 780 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.stack));
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.click('#btnProx');
const t0 = Date.now();
for (let i = 0; i < +n; i++) { const falta = t0 + 1000 + i * paso - Date.now(); if (falta > 0) await page.waitForTimeout(falta); const ms = Date.now() - t0; const s = await page.evaluate(() => `${doorDeg.toFixed(0)} ${ruben.dataset.light} ${ruben.dataset.pose}`); await page.screenshot({ path: path.join(dir, 'out', `${name}-${String(i).padStart(2, '0')}.png`), clip: { x: 0, y: 0, width: 556, height: 446 } }); console.log(i, ms, s); }
await b.close();
