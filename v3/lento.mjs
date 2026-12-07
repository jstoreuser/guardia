// How smooth the entrance is with the CPU slowed down: node lento.mjs [times]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), rate = Number(process.argv[2] || 4);
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1440, height: 780 } });
await page.goto(pathToFileURL(path.join(dir, 'prototipo.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await page.evaluate(() => { window.__f = []; let l = performance.now(); const t = (n) => { __f.push(n - l); l = n; requestAnimationFrame(t); }; requestAnimationFrame(t); });
await page.click('#btnProx');
await page.waitForTimeout(6000);
const f = (await page.evaluate(() => __f)).sort((a, c) => a - c), q = (p) => f[Math.floor(p * (f.length - 1))].toFixed(0);
console.log(`cpu /${rate}: median ${q(0.5)} p95 ${q(0.95)} max ${q(1)} ms, ${f.length} frames`);
await b.close();
