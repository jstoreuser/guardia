// Bodies from moulds, all in the same clothes: node molde.mjs -> out/molde.png (rows: standing, walking, sitting)
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href + '?z=' + (process.env.Z || 1), { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
const url = await page.evaluate((ropa) => {
  const C = [{}, { peso: -0.8 }, { peso: 1 }, { musculo: 1 }, { peso: 0.3, barriga: 1, edad: 66 }, { edad: 82, peso: -0.3 },
    { sexo: 'f' }, { sexo: 'f', peso: -0.7, busto: 0.2 }, { sexo: 'f', peso: 0.9, busto: 0.9 }, { sexo: 'f', musculo: 0.8 }, { sexo: 'f', edad: 78, peso: 0.2 }];
  const Z = +(new URLSearchParams(location.search).get('z') || 1), N = C.length, W = 110 * Z, H = 190 * Z;
  const out = document.createElement('canvas'); out.width = N * W; out.height = 3 * H; const og = out.getContext('2d');
  C.forEach((c, i) => { const id = 'p' + i; MOLDES[id] = CUERPO.molde(c); ROPA[id] = ROPA[ropa]; RB[id] = RB.chofer; });
  const modos = [() => ({ modo: 'parado', k: 0.2 }), () => ({ modo: 'camina', ph: 1.1, amp: 1 }), () => ({ modo: 'sentado', pose: 'chest', ya: 1 })];
  modos.forEach((f, j) => { for (let i = 0; i < N; i++) {
    const [, hg] = PX.mk(W * 3, H * 3, true), id = 'p' + i; delete ACTOR[id]; const E = actua(id, f(i), 1e6); hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#a8925f'; hg.fillRect(0, 0, W * 3, H * 3); hg.translate(W * 1.5 - 120 * 1.02 * Z, (H - 8) * 3 - 496 * 1.02 * Z); hg.scale(1.02 * Z, 1.02 * Z);
    figura(hg, { who: id, E, z: 3.4, giro: j === 1 ? 24 : 0, st: {}, resp: 0 }); og.putImageData(PX.down(hg, W, H), i * W, j * H);
  } });
  return out.toDataURL();
}, process.env.ROPA || 'chofer');
writeFileSync(path.join(dir, 'out', `molde-${process.env.ROPA || 'chofer'}.png`), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
