// node senales-cuerpo.mjs [page.html] [out/senales-cuerpo.png]: the signs on the whole figure, seated and on the stretcher, one person per skin
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [src = path.join(dir, 'out', 'prueba.html'), out = path.join(dir, 'out', 'senales-cuerpo.png')] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), page = await b.newPage({ viewport: { width: 1400, height: 900 } });
page.on('pageerror', (e) => { console.error('PAGEERROR', e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const r = await page.evaluate(() => {
  const info = { rbv: RBV, altura: HEIGHT.ruben, nombre: RB[RBV] && RB[RBV].t };
  const SIG = [{}, { palidez: 0.9 }, { ictericia: 0.9 }, { cianosis: 0.9 }];
  const quien = ['caso', ...['claro', 'medio', 'moreno', 'ebano'].map((tez, i) => SORTEO.registra({ ...SORTEO.crea(70 + i, { tez, sexo: i % 2 ? 'm' : 'f', edad: 45, nombre: tez, arriba: 'remera' }), id: 'C' + tez }).id)];
  const W = 120, H = 150, out = document.createElement('canvas'); out.width = W * quien.length; out.height = H * SIG.length * 2; const og = out.getContext('2d');
  const era = RBV;
  SIG.forEach((a, r) => quien.forEach((k, c) => {
    RBV = k;
    for (const [modo, dy] of [['sentado', 0], ['camilla', 1]]) {
      const [, hg] = PX.mk(W * 3, H * 3, true); hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#8d8457'; hg.fillRect(0, 0, W * 3, H * 3);
      const st = SENAL.st(a);
      if (modo === 'sentado') { hg.translate(W * 1.5 - 120 * 0.9, -40); hg.scale(0.9, 0.9); retrato(hg, { who: 'ruben', modo: 'sentado', z: 1.6, st }); }
      else { hg.translate(-30, H * 1.2); hg.scale(0.45, 0.45); echado(hg, st); }
      og.putImageData(PX.down(hg, W, H), c * W, (r * 2 + dy) * H);
    }
  }));
  RBV = era;
  return { info, url: out.toDataURL() };
});
console.log(JSON.stringify(r.info));
writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64'));
await b.close();
