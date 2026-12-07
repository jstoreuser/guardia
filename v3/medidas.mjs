// The measured body: node medidas.mjs <men.json> [women.json], both from visual/modelos-src/mide.py -> src/px/medidas.js (generated, do not edit by hand)
// Cleans the slices for the figure: the trunk left and right made equal, the arm taken out of the trunk above the armpit,
// each leg kept on its side of the middle, the shoulder end of the arm left to the trunk; then a light smoothing.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)), [src, srcF] = process.argv.slice(2);
if (!src) throw new Error('usage: node medidas.mjs <men.json> [women.json]');
const M = JSON.parse(readFileSync(src, 'utf8')), N = M.rays, r1 = (v) => Math.round(v * 10) / 10;
const lerp = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 0; i < T.length - 1; i++) if (y <= T[i + 1][0]) return T[i][1] + ((T[i + 1][1] - T[i][1]) * (y - T[i][0])) / (T[i + 1][0] - T[i][0]); return T[T.length - 1][1]; };
/* the measured people wear clothes: folds, belts and pockets are ironed out by n passes */
const suave = (rows, n) => {
  for (let k = 0; k < n; k++) {
    const a = rows.map((r, i) => r.map((v, j) => (2 * v + (rows[i - 1] || r)[j] + (rows[i + 1] || r)[j]) / 4));
    rows = a.map((r) => r.map((v, j) => (2 * v + r[(j + N - 1) % N] + r[(j + 1) % N]) / 4));
  }
  return rows;
};
/* one person's slices, cleaned: the trunk from just under the crotch to the neck, left and right made equal, the arm cut off above
   the armpit at the outside of the deltoid (narrower shoulders, s, cut nearer); the legs from the ankle up, never across the middle;
   the arm from below the shoulder to the wrist */
const tY = M.troncoY.filter((y) => y <= 406), pI = M.piernaY.map((y, i) => i).filter((i) => M.piernaY[i] >= 28), bI = M.brazoT.map((t, i) => i).filter((i) => M.brazoT[i] >= 14);
/* from the hip to under the bust the measured people wear belts and waistbands: there the trunk is smoothed further, height
   by height only (the rows above BELT stay as they are) */
const BELT = 322, cinto = (rows, n) => {
  for (let k = 0; k < n; k++) rows = rows.map((r, i) => (tY[i] >= BELT ? r : r.map((v, j) => (2 * v + (rows[i - 1] || r)[j] + (rows[i + 1] || r)[j]) / 4)));
  return rows;
};
const limpia = (M, s) => {
  const cap = [[342, 46 * s], [350, 53 * s], [358, 60 * s], [366, 66 * s], [370, 68 * s], [406, 99]];
  const T = cinto(suave(tY.map((y, i) => { const r = M.tronco[i].r; return r.map((v, j) => Math.min((v + r[(N - j) % N]) / 2, lerp(cap, y))); }), 3), 10);
  const P = suave(pI.map((i) => { const { cx, r } = M.pierna[i]; return r.map((v, j) => { const q = Math.sin((2 * Math.PI * j) / N); return q < -0.05 ? Math.min(v, (cx - 1) / -q) : v; }); }), 6);
  const B = suave(bI.map((i) => M.brazo[i].r.map((v) => Math.min(v, 26))), 3);
  return { T, P, B };
};
const { T, P, B } = limpia(M, 1);
/* a woman against the man, height by height: how much wider, how much deeper in front and behind (each from her own middle, so
   the way she stands does not count), and how thick her arms, thighs and calves are. The mould (molde.js) bends the man by these. */
const mujer = (() => {
  if (!srcF) return null;
  const F = JSON.parse(readFileSync(srcF, 'utf8')), L = limpia(F, F.J['L UpperArm'][0] / M.J['L UpperArm'][0]);
  const ext = (r, f) => Math.max(...r.map((v, j) => f((2 * Math.PI * j) / N) * v));
  const liso = (v) => { for (let k = 0; k < 6; k++) v = v.map((x, i) => (2 * x + (v[i - 1] ?? x) + (v[i + 1] ?? x)) / 4); return v; };
  /* under the widest of the hips (HIP) her slice already runs into the gap between the thighs: those rows keep the hip's ratio,
     and the cut is made before the smoothing so the gap does not pull the hip in */
  const HIP = 242, perfil = (f) => { const v = tY.map((y, i) => ext(L.T[i], f) / ext(T[i], f)), h = v[tY.indexOf(HIP)]; return liso(v.map((x, i) => (tY[i] < HIP ? h : x))).map((x, i) => [tY[i], Math.round(x * 1000) / 1000]); };
  const media = (A, B, de, a) => { let s = 0, n = 0; for (let i = de; i < a; i++) for (let j = 0; j < N; j++) { s += A[i][j] / B[i][j]; n++; } return Math.round((s / n) * 1000) / 1000; };
  const fila = (Y, y0, dy) => Math.round((Y - y0) / dy), pY = M.piernaY[pI[0]], pd = M.piernaY[1] - M.piernaY[0];
  return { gente: F.gente, W: perfil(Math.sin), DF: perfil(Math.cos), DB: perfil((a) => -Math.cos(a)), brazo: media(L.B, B, 2, 28),
    muslo: media(L.P, P, fila(140, pY, pd), fila(200, pY, pd)), pierna: media(L.P, P, fila(40, pY, pd), fila(118, pY, pd)), hombro: F.J['L UpperArm'][0] / M.J['L UpperArm'][0] };
})();
const data = {
  rayos: N,
  tronco: { y0: tY[0], dy: tY[1] - tY[0], cz: cinto(tY.map((y, i) => [M.tronco[i].cz]), 10).map((c) => r1(c[0])), r: T.map((r) => r.map(r1)) },
  pierna: { y0: M.piernaY[pI[0]], dy: M.piernaY[1] - M.piernaY[0], cx: pI.map((i) => r1(M.pierna[i].cx)), cz: pI.map((i) => r1(M.pierna[i].cz)), r: P.map((r) => r.map(r1)) },
  brazo: { t0: M.brazoT[bI[0]], dt: M.brazoT[1] - M.brazoT[0], r: B.map((r) => r.map(r1)) },
  hombro: M.J['L UpperArm'].map(r1),
  mujer,
};
const txt = `/* GENERATED by medidas.mjs from the Rocketbox measurements (visual/modelos-src/mide.py: ${M.gente.join(', ')}). Do not edit by hand.
   The median adult man in slices, in the units of the figure. Trunk: horizontal slices from y0 every dy, centred at x 0 and z cz,
   radius r for rays from the front (+z) towards +x. Leg (the +x one): horizontal slices round (cx, cz), the same rays. Arm (the +x one,
   straight, 48 degrees down): slices across it every dt from the shoulder joint, rays from down-and-in (towards the body) towards the front.
   mujer: the median woman${mujer ? ` (${mujer.gente.join(', ')})` : ''} against him, as ratios: W across, DF in front, DB behind, by height; the girths. */
const MEDIDAS = ${JSON.stringify(data)};
`;
writeFileSync(path.join(dir, 'src', 'px', 'medidas.js'), txt);
console.log('medidas.js', txt.length >> 10, 'KB', 'trunk', T.length, 'leg', P.length, 'arm', B.length, 'shoulder', data.hombro);
