// The 3D window over http: node tres.mjs [shots] → out/t-NN.png. Serves out/pub (index.html + cine.js + m/)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), pub = path.join(dir, 'out', 'pub');
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(pub, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(pub) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(3888);
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 1440, height: 780 } });
await page.addInitScript(() => localStorage.setItem('guardia.visual', '3d')); // the 3D window is what is checked
const errs = []; page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); }); page.on('response', (r) => { if (r.status() >= 400) { errs.push(r.url()); console.error('HTTP', r.status(), r.url()); } }); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) { errs.push(m.text()); console.error('CONSOLE', m.text()); } });
await page.goto('http://127.0.0.1:3888/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => TRES.ok || !document.getElementById('tres'), null, { timeout: 30000 });
console.log('tres', await page.evaluate(() => TRES.ok));
let n = 0; const shot = async (t) => page.screenshot({ path: path.join(dir, 'out', `t-${String(++n).padStart(2, '0')}-${t}.png`), clip: await page.locator('#win').boundingBox() });
await shot('puerta');
await page.click('#btnProx');
for (let i = 0; i < +(process.argv[2] || 6); i++) { await page.waitForTimeout(1500); await shot('entra'); }
await page.waitForFunction(() => { const { ui } = window.__guardia; return !ui.busy && ui.pos === 'silla'; }, null, { timeout: 60000 });
await page.waitForTimeout(2500); await shot('sentado');
await page.evaluate(() => document.querySelectorAll('#cuerpoP button').forEach((e) => { e.dataset.pide = '1'; })); await page.waitForTimeout(200); await shot('cajas');
const cp = await page.evaluate(() => [...document.querySelectorAll('#cuerpoP button')].map((e) => [e.dataset.d, e.style.left, e.style.top]));
console.log('cuerpoP', JSON.stringify(cp));
console.log(errs.length ? 'ERRORS ' + errs.length : 'no errors');
await b.close(); srv.close();
