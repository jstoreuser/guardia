// Everybody seated or standing at the size of the interview, same light: node elenco.mjs [scale] -> out/elenco.png
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
const url = await page.evaluate((st) => {
  const L = (st._L || ['chofer', 'boina', 'ovejero', 'barbudo', 'mastin', 'canoso', 'ibarra', 'marta']), W = 190, H = 190, out = document.createElement('canvas'); out.width = W * 4; out.height = H * 2; const og = out.getContext('2d');
  L.forEach((who, i) => {
    const rub = !!RB[who]; if (rub) RBV = who;
    const [, hg] = PX.mk(W * 3, H * 3, true); delete ACTOR.prueba; const E = actua('prueba', rub ? { modo: 'sentado', pose: 'rest', ya: 1 } : { modo: 'hablar', pose: 'rest', ya: 1 }, 1e6 + 700);
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#8d8457'; hg.fillRect(0, 0, W * 3, H * 3);
    const s = 1.86, top = E.X[0] ? Math.max(...E.X.map((p) => p[1])) : 440; hg.translate(W * 1.5 - 120 * s, 26 * 3 - (496 - top - 60) * s + 20); hg.scale(s, s);
    figura(hg, { who: rub ? 'ruben' : who, E, z: 2, giro: 0, st, resp: 0 }); og.putImageData(PX.down(hg, W, H), (i % 4) * W, (i >> 2) * H);
  });
  return out.toDataURL();
}, JSON.parse(process.argv[2] || '{}'));
writeFileSync(path.join(dir, 'out', 'elenco.png'), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
