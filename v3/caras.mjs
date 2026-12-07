// Heads at the size of the interview: node caras.mjs <who,who> [scale] -> out/caras.png. Columns: front, 3/4, profile, back, talks, shut, pain, looks down, sweat and pale
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
const [quienes = 'chofer', s = '3', cols = '9'] = process.argv.slice(2);
const url = await page.evaluate(({ L, s, n }) => {
  const V = [[0, {}], [-32, {}], [80, {}], [180, {}], [0, { mo: 1 }], [0, { blink: 1 }], [0, { wince: 1 }], [0, { baja: 1, look: 1 }], [0, { sweat: 2, pale: 1, gota: 3 }]].slice(0, n), W = Math.round(48 * s), H = Math.round(40 * s), out = document.createElement('canvas'); out.width = W * V.length; out.height = H * L.length; const og = out.getContext('2d');
  L.forEach((who, j) => V.forEach(([giro, st], i) => {
    const rub = !!RB[who]; if (rub) RBV = who;
    const [, hg] = PX.mk(W * 3, H * 3, true); delete ACTOR.prueba; const E = actua('prueba', { modo: 'quieto', pose: 'rest', ya: 1 }, 1e6 + 700);
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#8d8457'; hg.fillRect(0, 0, W * 3, H * 3);
    const k = s; hg.setTransform(k, 0, 0, k, W * 1.5 - 120 * k, H * 1.5 - (496 - E.X[HUESOS.IX.cabeza][1] - 34) * k); figura(hg, { who: rub ? 'ruben' : who, E, z: 2, giro, st, resp: 0, ojo: 420 }); og.putImageData(PX.down(hg, W, H), i * W, j * H);
  }));
  return out.toDataURL();
}, { L: quienes.split(','), s: +s, n: +cols });
writeFileSync(path.join(dir, 'out', 'caras.png'), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
