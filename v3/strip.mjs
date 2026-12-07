// Film strip of the window: node strip.mjs <scene> <name> "<js>" <every ms> <frames> [columns]   -> out/s-<name>.png
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const [scene, name, js, every = '100', frames = '16', cols = '4'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.error('page error', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#${scene}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
const url = await page.evaluate(async ([js, every, frames, cols]) => {
  const c = document.querySelector('#cam'), t = document.querySelector('#telon'), o = document.createElement('canvas'), W = c.width, H = c.height, dt = [];
  o.width = cols * (W + 4); o.height = Math.ceil(frames / cols) * (H + 4);
  const g = o.getContext('2d');
  eval(js);
  const t0 = performance.now();
  let i = 0, last = t0;
  await new Promise((done) => { const f = (n) => { dt.push(n - last); last = n; if (n - t0 >= i * every) { const x = (i % cols) * (W + 4), y = Math.floor(i / cols) * (H + 4); g.drawImage(c, x, y); if (!t.hidden) g.drawImage(t, x, y); i++; } if (i < frames) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  dt.sort((a, b) => a - b);
  return [o.toDataURL(), dt[Math.floor(dt.length / 2)], dt[Math.floor(dt.length * 0.95)], dt[dt.length - 1]];
}, [js, +every, +frames, +cols]);
console.log('frame ms: median', url[1].toFixed(1), 'p95', url[2].toFixed(1), 'max', url[3].toFixed(1));
writeFileSync(path.join(dir, 'out', `s-${name}.png`), Buffer.from(url[0].split(',')[1], 'base64'));
await b.close();
