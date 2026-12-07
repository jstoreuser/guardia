// 24 drawn patients standing, to their heights; then gestures: node sorteo.mjs -> out/sorteo.png, out/gestos.png
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const [a, g] = await page.evaluate((base) => {
  const Z = 1.6, W = Math.round(110 * Z), H = Math.round(200 * Z);
  const pinta = (lista, cols, f) => {
    const out = document.createElement('canvas'); out.width = cols * W; out.height = Math.ceil(lista.length / cols) * H; const og = out.getContext('2d');
    lista.forEach((it, i) => {
      const [, hg] = PX.mk(W * 3, H * 3, true), s = 1.02 * Z * (HEIGHT[it.who] || 1.72) / 1.8; delete ACTOR[it.who]; const E = actua(it.who, it.m, 1e6);
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#a8925f'; hg.fillRect(0, 0, W * 3, H * 3); hg.translate(W * 1.5 - 120 * s, (H - 14) * 3 - 496 * s); hg.scale(s, s);
      figura(hg, { who: it.who, E, z: 3.4, giro: it.giro || 0, st: it.st || {}, resp: 0 });
      og.putImageData(PX.down(hg, W, H), (i % cols) * W, Math.floor(i / cols) * H);
      og.fillStyle = '#261c15'; og.font = '11px sans-serif'; og.fillText(f(it), (i % cols) * W + 4, Math.floor(i / cols) * H + H - 3);
    });
    return out.toDataURL();
  };
  const P = Array.from({ length: 24 }, (_, i) => SORTEO.registra(SORTEO.crea(base + i)));
  const a = pinta(P.map((p) => ({ who: p.id, m: { modo: 'parado', k: 0.2 }, p })), 12, (it) => `${it.p.nombre} ${it.p.edad} ${it.p.altura.toFixed(2)}`);
  const G = ['chest', 'rub', 'brow', 'apunta', 'abre'], Q = P.slice(0, 4);
  const g = pinta(Q.flatMap((p) => G.map((pose) => ({ who: p.id, m: { modo: 'sentado', pose, ya: 1 }, giro: 18, st: { wince: pose === 'chest' ? 1 : 0 }, pose }))), 10, (it) => it.pose);
  return [a, g];
}, +(process.env.SEMILLA || 1));
writeFileSync(path.join(dir, 'out', 'sorteo.png'), Buffer.from(a.split(',')[1], 'base64'));
writeFileSync(path.join(dir, 'out', 'gestos.png'), Buffer.from(g.split(',')[1], 'base64'));
await b.close();
