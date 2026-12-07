// The entrance seen by its own clock: node entrada2.mjs <js condition> <every ms> <count> [clip x,y,w,h] [who shot]   -> out/e2-NN.png
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [cond, paso = '80', n = '12', clip = '440,60,200,460', antes = "document.getElementById('btnProx').click()", escena = 'llegada'] = process.argv.slice(2), [x, y, w, h] = clip.split(',').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href}#${escena}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.evaluate(antes);
/* photographs inside the page, so that taking them does not slow the walk */
const fotos = await page.evaluate(({ cond, paso, n }) => new Promise((ok) => {
  const f = new Function(`return ${cond}`), F = []; let t = 0;
  const cv = [...document.querySelectorAll('.vista canvas')].filter((c) => c.id !== 'telon' && c.offsetParent && c.width > 200);
  const una = (now) => { if (!F.length ? f() : now - t >= paso - 4) { t = now; const o = document.createElement('canvas'); o.width = cv[0].width; o.height = cv[0].height; const g = o.getContext('2d'); cv.forEach((c) => g.drawImage(c, 0, 0)); F.push([o.toDataURL(), `${doorDeg.toFixed(0)} z${(ruben._p || {}).z?.toFixed(2)} ${ruben.dataset.anda}`]); } if (F.length < n) requestAnimationFrame(una); else ok(F); };
  requestAnimationFrame(una);
}), { cond, paso: +paso, n: +n });
const { writeFileSync } = await import('node:fs');
fotos.forEach(([u, s], i) => { writeFileSync(path.join(dir, 'out', `e2-${String(i).padStart(2, '0')}.png`), Buffer.from(u.split(',')[1], 'base64')); console.log(i, s); });
await b.close();
