// Hair styles on women, big: node cabelo.mjs -> out/cabelo.png
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const url = await page.evaluate(() => {
  const C = ['corto', 'raya', 'rulos', 'recogido', 'largo', 'rapado'].flatMap((estilo, k) => [
    { sexo: 'f', edad: 30 + k * 7, tez: 'claro', pelo: { estilo, color: 'castano' } },
    { sexo: 'f', edad: 70, tez: 'moreno', pelo: { estilo, color: 'canoso' }, ancho: 0.6 },
  ]);
  const S = 3, W = 80 * S, H = 118 * S, sts = [{}, { mo: 1, look: 1 }];
  const out = document.createElement('canvas'); out.width = C.length * W; out.height = sts.length * H; const g = out.getContext('2d');
  g.fillStyle = '#a8925f'; g.fillRect(0, 0, out.width, out.height); g.imageSmoothingEnabled = false;
  C.forEach((c, i) => { RB['g' + i] = CARA.crea(c); sts.forEach((st, j) => {
    const [cv, hg] = PX.mk(80 * 3, 118 * 3, true); hg.setTransform(1, 0, 0, 1, 0, 0); hg.translate(-80 * 3, -12 * 3); hg.scale(3, 3); hg.translate(0, 0);
    hg.save(); hg.translate(120 + 0, 30); hg.scale(1, 1); hg.translate(-120, 0); PX.paint(hg, [rostro('g' + i, st, false)], 1); hg.restore();
    const im = PX.down(hg, 80, 118); const [c2, g2] = PX.mk(80, 118, true); g2.putImageData(im, 0, 0); g.drawImage(c2, 0, 0, 80, 118, i * W, j * H, W, H);
  }); });
  return out.toDataURL();
});
writeFileSync(path.join(dir, 'out', 'cabelo.png'), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
