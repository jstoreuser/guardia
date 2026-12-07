// The clothes on every body, moving: node ropa.mjs -> out/ropa-<who>.png
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
for (const who of ['chofer', 'boina', 'ovejero', 'barbudo', 'mastin', 'canoso', 'ibarra', 'marta']) {
  const url = await page.evaluate((who) => {
    const rub = !!RB[who], q = rub ? 'ruben' : who, N = 10, W = 110, H = 190; if (rub) RBV = who;
    const out = document.createElement('canvas'); out.width = N * W; out.height = 3 * H; const og = out.getContext('2d');
    const modos = [(i) => ({ modo: 'camina', ph: i * 0.4, amp: 1 }), (i) => ({ modo: i % 2 ? 'sentarse' : 'pararse', k: i / 9 }), (i) => ({ modo: i < 5 ? 'sentado' : 'hablar', pose: ['rub', 'chest', 'brow', 'rest', 'rest'][i % 5], ya: 1 })];
    modos.forEach((f, j) => { for (let i = 0; i < N; i++) {
      const [hi, hg] = PX.mk(W * 3, H * 3, true); delete ACTOR.prueba; const E = actua('prueba', f(i), 1e6 + i * 700); hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#a8925f'; hg.fillRect(0, 0, W * 3, H * 3); hg.translate(W * 1.5 - 120 * 1.02, (H - 8) * 3 - 496 * 1.02); hg.scale(1.02, 1.02);
      figura(hg, { who: q, E, z: 3.4, giro: j ? (i % 3 - 1) * 24 : [0, 0, 0, 0, 24, 24, -24, -24, 60, 180][i], st: {}, resp: 0 }); og.putImageData(PX.down(hg, W, H), i * W, j * H);
    } });
    return out.toDataURL();
  }, who);
  const { writeFileSync } = await import('node:fs'); writeFileSync(path.join(dir, 'out', `ropa-${who}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
