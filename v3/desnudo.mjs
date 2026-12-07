// The drawn bodies in plain underwear, front and side, next to the same people dressed: node desnudo.mjs -> out/desnudo.png, out/vestido.png
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const [a, v, d] = await page.evaluate((base) => {
  const Z = 1.6, W = Math.round(110 * Z), H = Math.round(200 * Z), { fijo } = CUERPO.S, D = CUERPO.DIBUJO;
  /* underwear: briefs on everyone, a top on the women; the rest is skin */
  const desnudo = (p) => {
    const tez = p.piel || RB[p.id].piel, piel = { r: CUERPO.NUM[tez] }, f = p.sexo === 'f';
    const slip = (x, y) => (Math.abs(x) < 60 && y > 214 && y < 262 ? fijo('k2') : 0), top = (x, y) => (f && Math.abs(x) < 46 && y > 328 && y < 360 ? fijo('k2') : 0);
    return { piel: tez, P: ['desnudo', 'brazos', 'piernasDesnudas'], est: { abrigo: { ...piel }, pantalon: { ...piel, d: slip }, desnudo: { ...piel, vello: f ? 0 : 1, d: (x, y, z, o) => slip(x, y) || top(x, y) || (f ? 0 : D.desnudo(x, y, z, o)) } } };
  };
  const pinta = (lista, cols, f) => {
    const out = document.createElement('canvas'); out.width = cols * W; out.height = Math.ceil(lista.length / cols) * H; const og = out.getContext('2d');
    lista.forEach((it, i) => {
      ROPA[it.who] = it.ropa;
      const [, hg] = PX.mk(W * 3, H * 3, true), s = 1.02 * Z * (HEIGHT[it.who] || 1.72) / 1.8; delete ACTOR[it.who]; const E = actua(it.who, { modo: 'parado', k: 0.2 }, 1e6);
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#a8925f'; hg.fillRect(0, 0, W * 3, H * 3); hg.translate(W * 1.5 - 120 * s, (H - 14) * 3 - 496 * s); hg.scale(s, s);
      figura(hg, { who: it.who, E, z: 3.4, giro: it.giro || 0, st: {}, resp: 0 });
      og.putImageData(PX.down(hg, W, H), (i % cols) * W, Math.floor(i / cols) * H);
      og.fillStyle = '#261c15'; og.font = '11px sans-serif'; og.fillText(f(it), (i % cols) * W + 4, Math.floor(i / cols) * H + H - 3);
    });
    return out.toDataURL();
  };
  const P = Array.from({ length: 10 }, (_, i) => SORTEO.registra(SORTEO.crea(base + i)));
  /* the extremes of the mould, on the faces of the first ones */
  const X = [['m', { peso: -1 }, 'magro'], ['m', { peso: 1, barriga: 1 }, 'gordo'], ['m', { musculo: 1 }, 'musculoso'], ['m', { edad: 85 }, 'velho'], ['f', { peso: -1 }, 'magra'], ['f', { peso: 1 }, 'gorda'], ['f', { busto: 1 }, 'busto 1'], ['f', { edad: 85 }, 'velha']];
  const base0 = { peso: 0, musculo: 0, barriga: 0, busto: 0.5, edad: 40, piernas: 0, hombros: 0, cuello: 0 };
  const E = X.map(([sx, c, t], i) => { const q = P.find((p) => p.sexo === sx), cuerpo = { ...base0, sexo: sx, ...c }; return SORTEO.registra({ ...q, id: `x${i}`, nombre: t, edad: c.edad || 40, cuerpo }); });
  const T = [...P, ...E].map((p) => ({ p, vestido: ROPA[p.id], nu: desnudo(p) }));
  const nome = (it) => (it.giro ? '' : `${it.p.nombre} ${it.p.sexo === 'f' ? 'F' : 'M'}${it.p.id[0] === 's' ? ' ' + it.p.edad : ''}`);
  const a = pinta(T.flatMap((t) => [{ who: t.p.id, p: t.p, ropa: t.nu }, { who: t.p.id, p: t.p, ropa: t.nu, giro: 90 }]), 12, nome);
  const v = pinta(T.slice(0, 12).flatMap((t) => [{ who: t.p.id, p: t.p, ropa: t.vestido }, { who: t.p.id, p: t.p, ropa: t.vestido, giro: 90 }, { who: t.p.id, p: t.p, ropa: t.nu }]), 12, nome);
  const DB = ['chofer', 'boina', 'ovejero', 'barbudo', 'mastin', 'canoso'].map((k) => { const p = { id: k, nombre: k, sexo: 'm', piel: ROPA[k].piel }; return { p, vestido: ROPA[k], nu: desnudo(p) }; });
  const d = pinta(DB.flatMap((t) => [{ who: t.p.id, p: t.p, ropa: t.vestido }, { who: t.p.id, p: t.p, ropa: t.vestido, giro: 90 }, { who: t.p.id, p: t.p, ropa: t.nu }, { who: t.p.id, p: t.p, ropa: t.nu, giro: 90 }]), 12, nome);
  DB.forEach((t) => { ROPA[t.p.id] = t.vestido; });
  return [a, v, d];
}, +(process.env.SEMILLA || 1));
writeFileSync(path.join(dir, 'out', 'desnudo.png'), Buffer.from(a.split(',')[1], 'base64'));
writeFileSync(path.join(dir, 'out', 'vestido.png'), Buffer.from(v.split(',')[1], 'base64'));
writeFileSync(path.join(dir, 'out', 'dibujados.png'), Buffer.from(d.split(',')[1], 'base64'));
await b.close();
