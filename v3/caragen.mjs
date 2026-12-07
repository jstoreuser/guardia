// Faces by parts, big: node caragen.mjs -> out/caragen.png (each face, then the same face in pain and talking)
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const url = await page.evaluate(() => {
  const C = [
    { sexo: 'm', edad: 58, tez: 'medio', pelo: { estilo: 'entradas', color: 'canoso' }, barba: 'bigote' },
    { sexo: 'm', edad: 30, tez: 'claro', pelo: { estilo: 'corto', color: 'castano' }, barba: 'sombra' },
    { sexo: 'm', edad: 72, tez: 'moreno', pelo: { estilo: 'calvo', color: 'blanco' }, anteojos: 1, ancho: 1 },
    { sexo: 'm', edad: 24, tez: 'ebano', pelo: { estilo: 'rulos', color: 'negro' }, barba: 'candado', ancho: -0.5 },
    { sexo: 'm', edad: 45, tez: 'medio', pelo: { estilo: 'raya', color: 'negro' }, barba: 'barba', mandibula: 1 },
    { sexo: 'f', edad: 26, tez: 'claro', pelo: { estilo: 'largo', color: 'rubio' } },
    { sexo: 'f', edad: 52, tez: 'medio', pelo: { estilo: 'recogido', color: 'castano' }, anteojos: 1 },
    { sexo: 'f', edad: 34, tez: 'ebano', pelo: { estilo: 'rulos', color: 'negro' } },
    { sexo: 'f', edad: 78, tez: 'claro', pelo: { estilo: 'corto', color: 'blanco' } },
    { sexo: 'f', edad: 40, tez: 'moreno', pelo: { estilo: 'largo', color: 'negro' }, largo: 1 },
  ];
  const S = 3, W = 80 * S, H = 118 * S, sts = [{}, { wince: 1, sweat: 2, gota: 3 }, { mo: 1, look: 1 }, { pale: 2 }];
  const out = document.createElement('canvas'); out.width = C.length * W; out.height = sts.length * H; const g = out.getContext('2d');
  g.fillStyle = '#a8925f'; g.fillRect(0, 0, out.width, out.height); g.imageSmoothingEnabled = false;
  C.forEach((c, i) => { RB['g' + i] = CARA.crea(c); sts.forEach((st, j) => {
    const [cv, hg] = PX.mk(80 * 3, 118 * 3, true); hg.setTransform(1, 0, 0, 1, 0, 0); hg.translate(-80 * 3, -12 * 3); hg.scale(3, 3); hg.translate(0, 0);
    hg.save(); hg.translate(120 + 0, 30); hg.scale(1, 1); hg.translate(-120, 0); PX.paint(hg, [rostro('g' + i, st, false)], 1); hg.restore();
    const im = PX.down(hg, 80, 118); const [c2, g2] = PX.mk(80, 118, true); g2.putImageData(im, 0, 0); g.drawImage(c2, 0, 0, 80, 118, i * W, j * H, W, H);
  }); });
  return out.toDataURL();
});
writeFileSync(path.join(dir, 'out', 'caragen.png'), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
