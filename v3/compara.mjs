// Our average man and woman next to Microsoft Rocketbox people, all at the same height: node compara.mjs <folder of Rocketbox shots>
// Rocketbox shots come from visual/modelos-src/pose_shot.py (<name>-f.png front, <name>-s.png side, arms 48 deg down like ours).
// -> out/compara.png (the people side by side) and out/compara-silueta.png (our outline in red over the Rocketbox average in grey), widths in the console.
import path from 'node:path';
import { writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), rb = process.argv[2];
if (!rb) throw new Error('usage: node compara.mjs <folder of Rocketbox shots>');
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1500, height: 1300 } });
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
/* ours: the average body of each sex, dressed and in underwear, front and side, on a clear background */
const nos = await page.evaluate(() => {
  const W = 240, H = 440, { fijo } = CUERPO.S;
  const desnudo = (id, sexo) => {
    const tez = RB[id].piel, piel = { r: CUERPO.NUM[tez] }, f = sexo === 'f';
    const slip = (x, y) => (Math.abs(x) < 60 && y > 214 && y < 262 ? fijo('k2') : 0), top = (x, y) => (f && Math.abs(x) < 46 && y > 328 && y < 360 ? fijo('k2') : 0);
    return { piel: tez, P: ['desnudo', 'brazos', 'piernasDesnudas'], est: { abrigo: { ...piel }, pantalon: { ...piel, d: slip }, desnudo: { ...piel, d: (x, y) => slip(x, y) || top(x, y) } } };
  };
  const foto = (who, ropa, giro) => {
    ROPA[who] = ropa;
    const [, hg] = PX.mk(W * 3, H * 3, true), s = 2.6; delete ACTOR[who]; const E = actua(who, { modo: 'parado', k: 0.2 }, 1e6);
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, W * 3, H * 3); hg.translate(W * 1.5 - 120 * s, (H - 6) * 3 - 496 * s); hg.scale(s, s);
    figura(hg, { who, E, z: 3.4, giro, st: {}, resp: 0 });
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(PX.down(hg, W, H), 0, 0); return c.toDataURL();
  };
  const out = {};
  for (const [sexo, semilla] of [['m', 3], ['f', 2]]) {
    let p = null; for (let i = semilla; !p; i++) { const q = SORTEO.crea(i); if (q.sexo === sexo) p = q; }
    p = SORTEO.registra({ ...p, id: `med${sexo}`, edad: 35, altura: 1.75, cuerpo: { sexo, edad: 35, peso: 0, musculo: 0, barriga: 0, busto: 0.5, piernas: 0, hombros: 0, cuello: 0 } });
    const v = ROPA[p.id], n = desnudo(p.id, sexo);
    out[sexo] = { vf: foto(p.id, v, 0), vs: foto(p.id, v, 90), nf: foto(p.id, n, 0), ns: foto(p.id, n, 90) };
    ROPA[p.id] = v;
  }
  return out;
});
/* the sheet: everything cropped to the figure and scaled to one height */
const shots = readdirSync(rb).filter((f) => f.endsWith('-f.png')).map((f) => f.slice(0, -6));
const url = (f) => `data:image/png;base64,${readFileSync(path.join(rb, f)).toString('base64')}`;
const rbs = Object.fromEntries(shots.map((n) => [n, { f: url(`${n}-f.png`), s: url(`${n}-s.png`) }]));
const [hoja, silueta, medidas] = await page.evaluate(async ({ nos, rbs }) => {
  const HT = 420, load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
  /* crop to the opaque pixels and scale so head to sole is HT */
  const recorta = async (src) => {
    const im = await load(src), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = HT / (y1 - y0 + 1), w = Math.round((x1 - x0 + 1) * k), o = document.createElement('canvas'); o.width = w; o.height = HT;
    const og = o.getContext('2d'); og.imageSmoothingEnabled = im.width < 300 ? false : true; og.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, w, HT); return o;
  };
  const alfa = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Float32Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 40 ? 1 : 0; return { a, w: c.width }; };
  const R = {}; for (const [n, v] of Object.entries(rbs)) R[n] = { f: await recorta(v.f), s: await recorta(v.s) };
  const N = {}; for (const [sx, v] of Object.entries(nos)) N[sx] = { vf: await recorta(v.vf), vs: await recorta(v.vs), nf: await recorta(v.nf), ns: await recorta(v.ns) };
  const homem = Object.keys(R).filter((n) => /Male/.test(n) && !/Female/.test(n)), mulher = Object.keys(R).filter((n) => /Female/.test(n));
  /* sheet 1: a row per sex, ours first, then Rocketbox */
  const GAP = 14, LAB = 22, linha = (sx, nomes) => [['nosso vestido', N[sx].vf, N[sx].vs], ['nosso sem roupa', N[sx].nf, N[sx].ns], ...nomes.map((n) => [n.replace(/_/g, ' '), R[n].f, R[n].s])];
  const linhas = [linha('m', homem), linha('f', mulher)];
  const largura = Math.max(...linhas.map((l) => l.reduce((s, [, f, sd]) => s + f.width + sd.width + GAP * 2, 0)));
  const H1 = document.createElement('canvas'); H1.width = largura; H1.height = linhas.length * (HT + LAB + 20); const g1 = H1.getContext('2d');
  g1.fillStyle = '#d8d2c4'; g1.fillRect(0, 0, H1.width, H1.height); g1.font = '13px sans-serif';
  /* marks every eighth of the height: the classic canon is 8 heads */
  linhas.forEach((l, r) => {
    const y0 = r * (HT + LAB + 20) + 10; let x = 6;
    g1.strokeStyle = 'rgba(60,40,20,.25)'; for (let k = 0; k <= 8; k++) { g1.beginPath(); g1.moveTo(0, y0 + (HT * k) / 8 + 0.5); g1.lineTo(largura, y0 + (HT * k) / 8 + 0.5); g1.stroke(); }
    for (const [t, f, sd] of l) { g1.drawImage(f, x, y0); g1.drawImage(sd, x + f.width + 4, y0); g1.fillStyle = '#261c15'; g1.fillText(t, x, y0 + HT + 16); x += f.width + sd.width + GAP * 2; }
  });
  /* sheet 2: our outline in red over where the Rocketbox people are (darker = more of them) */
  const media = (nomes, v) => { const W = Math.max(...nomes.map((n) => R[n][v].width)), m = new Float32Array(W * HT);
    for (const n of nomes) { const { a, w } = alfa(R[n][v]), o = Math.round((W - w) / 2); for (let y = 0; y < HT; y++) for (let x = 0; x < w; x++) m[y * W + x + o] += a[y * w + x] / nomes.length; } return { m, W }; };
  const H2 = document.createElement('canvas'); H2.width = 8 * 380; H2.height = HT + 50; const g2 = H2.getContext('2d'); g2.fillStyle = '#f2efe8'; g2.fillRect(0, 0, H2.width, H2.height); g2.font = '14px sans-serif';
  const medidas = {}; let px = 0;
  for (const [sx, nomes] of [['m', homem], ['f', mulher]]) for (const [v, q] of [['f', 'n'], ['f', 'v'], ['s', 'n'], ['s', 'v']]) {
    const { m, W } = media(nomes, v), nosso = alfa(N[sx][q + v]), o = Math.round((W - nosso.w) / 2), ox = px + Math.round((380 - W) / 2);
    const im = g2.getImageData(ox, 10, W, HT);
    for (let i = 0; i < W * HT; i++) { const k = m[i]; if (k > 0) { const j = i * 4; im.data[j] = 242 - 150 * k; im.data[j + 1] = 239 - 150 * k; im.data[j + 2] = 232 - 120 * k; } }
    /* our edge: a pixel of ours with an empty neighbour */
    const nos2 = (x, y) => (x < 0 || y < 0 || x >= nosso.w || y >= HT ? 0 : nosso.a[y * nosso.w + x]);
    for (let y = 0; y < HT; y++) for (let x = 0; x < nosso.w; x++) if (nos2(x, y) && (!nos2(x - 1, y) || !nos2(x + 1, y) || !nos2(x, y - 1) || !nos2(x, y + 1))) { const X = x + o; if (X < 0 || X >= W) continue; const j = (y * W + X) * 4; im.data[j] = 220; im.data[j + 1] = 30; im.data[j + 2] = 20; }
    g2.putImageData(im, ox, 10); g2.fillStyle = '#261c15'; g2.fillText(`${sx === 'm' ? 'homem' : 'mulher'} ${v === 'f' ? 'frente' : 'perfil'}, nosso ${q === 'n' ? 'sem roupa' : 'vestido'}`, px + 12, HT + 36);
    /* the width of the run through the middle, every twentieth of the height from the top: the trunk where the arms are apart */
    const run = (get, w, y) => { const c = Math.round(w / 2); if (!get(c, y)) return 0; let a = c, b = c; while (a > 0 && get(a - 1, y)) a--; while (b < w - 1 && get(b + 1, y)) b++; return b - a + 1; };
    const rbGet = (x, y) => m[y * W + x] > 0.5;
    medidas[`${sx}-${v}-${q}`] = Array.from({ length: 19 }, (_, i) => { const y = Math.round(((i + 1) * HT) / 20); return [((i + 1) * 5), run(rbGet, W, y), run(nos2, nosso.w, y)]; });
    px += 380;
  }
  return [H1.toDataURL(), H2.toDataURL(), medidas];
}, { nos, rbs });
writeFileSync(path.join(dir, 'out', 'compara.png'), Buffer.from(hoja.split(',')[1], 'base64'));
writeFileSync(path.join(dir, 'out', 'compara-silueta.png'), Buffer.from(silueta.split(',')[1], 'base64'));
for (const [k, rows] of Object.entries(medidas)) { console.log(`\n${k}  (% from the top: Rocketbox / ours, px of ${420})`); console.log(rows.map(([p, r, o]) => `${p}%: ${r}/${o}`).join('  ')); }
await b.close();
