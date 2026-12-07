// Art bench: node lab.mjs <sheet> [zoom]   -> out/lab-<sheet>.png   (sheets live in lab-sheets.js)
import path from 'node:path';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const [sheet = 'ruben', zoom = '2'] = process.argv.slice(2);
const order = ['pix.js', 'huesos.js', 'cuerpo.js', 'rostros.js', 'gente.js'];
const shim = 'const CASO = { paciente: {} }; const stage = { dataset: {} }, $ = () => ({ dataset: {}, classList: { contains: () => false } });';
const js = order.map((f) => readFileSync(path.join(dir, 'src/px', f), 'utf8')).join('\n').replace('ANIM_PACK)', () => readFileSync(path.join(dir, 'src/anim.json'), 'utf8') + ')');
const html = `<!doctype html><meta charset="utf-8"><body><style>body{margin:0;background:#1b1612;display:flex;flex-wrap:wrap;gap:10px;padding:10px;align-items:flex-start}canvas{display:block}</style><script>${shim}
${js}\n${readFileSync(path.join(dir, 'lab-sheets.js'), 'utf8')}\nfor (const c of SHEETS[${JSON.stringify(sheet)}]()) document.body.append(c);</script>`;
writeFileSync(path.join(dir, 'out', 'lab.html'), html);
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +zoom });
page.on('pageerror', (e) => console.error('page error', e.stack));
page.on('console', (m) => console.log('console:', m.text()));
await page.goto(pathToFileURL(path.join(dir, 'out', 'lab.html')).href);
await page.waitForTimeout(400);
const box = await page.evaluate(() => { const r = [...document.querySelectorAll('canvas')].map((c) => c.getBoundingClientRect()); return { w: Math.max(...r.map((x) => x.right)) + 10, h: Math.max(...r.map((x) => x.bottom)) + 10 }; });
await page.screenshot({ path: path.join(dir, 'out', `lab-${sheet}.png`), clip: { x: 0, y: 0, width: Math.min(1500, box.w), height: Math.min(900, box.h) } });
await b.close();
