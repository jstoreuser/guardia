/* ================= bodies =================
   A character is a set of garments modelled as solids around the skeleton of huesos.js, turned into a skin once, and moved
   by the bones. It is drawn straight into the art's own pixels: every pixel knows which cloth it belongs to, where on the
   cloth it is (so pockets, zips and buttons travel with it) and how the light of the tube falls on it, and takes one step
   of that cloth's ramp. The head is the drawn portrait, set on the neck bone between what is behind it and what is in front.
   Units: the 240x520 figure box (482 units = the whole height). Rest pose: standing, arms 42 degrees away from the body. */
const CUERPO = (() => {
  const H = HUESOS, { rot, mul, inv, add, sub, esc, uni, dot, cruz, entre, slerp, IX, NOM } = H;
  const BR = [0.669, -0.743, 0], J0 = {
    cadera: [0, 236, 0], lumbar: [0, 266, 0], pecho: [0, 316, -2], cuello: [0, 388, -8], cabeza: [0, 410, -3],
    claviI: [17, 380, -5], brazoI: [55.6, 375, -6.7], musloI: [23, 232, 0], piernaI: [25, 128, 3], pieI: [26, 22, -5], dedosI: [27, 7, 19],
  };
  J0.antebI = add(J0.brazoI, esc(BR, 78)); J0.manoI = add(J0.antebI, esc(BR, 68));
  for (const n of Object.keys(J0)) if (n.endsWith('I')) J0[n.slice(0, -1) + 'D'] = [-J0[n][0], J0[n][1], J0[n][2]];
  const dirs = Object.fromEntries(Object.keys(H.TE).map((k) => [k, uni(sub(J0[H.TE[k][0]], J0[k]))]));
  const AL = NOM.map((n) => inv(H.alinea(n, dirs))), LEG = H.len(sub(J0.musloI, J0.piernaI)) + H.len(sub(J0.piernaI, J0.pieI));

  /* ---------- solids ---------- */
  const { min, max, abs, sqrt, hypot, exp, sin } = Math;
  const cla = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { x = cla((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const smin = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k / 4; };
  const cono = (x, y, z, a, b, r1, r2, ap = 1) => { /* a round bar from a to b; ap flattens it front to back */
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = cla(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return hypot(x - a[0] - dx * t, y - a[1] - dy * t, (z - a[2] - dz * t) / ap) - r1 - (r2 - r1) * t;
  };
  /* ---------- the body, measured ----------
     The median of seven Rocketbox men (medidas.js), slice by slice: the trunk in horizontal slices round the spine, each leg round
     its bones, each arm across it. A point is outside by how far it is from the slice's edge along its own ray. Every garment is
     this body grown by its ease, and hanging: below the chest the cloth falls instead of following the waist in. */
  const MD = MEDIDAS, NR = MD.rayos, TAU = Math.PI * 2;
  const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  /* the radius of a slice table at row f (fractional) and angle a: smooth across the rows, straight between two rays */
  const radio = (R, f, a) => {
    const n = R.length, i = Math.floor(f), t = f - i, A = ((((a / TAU) * NR) % NR) + NR) % NR, j = Math.floor(A) % NR, u = A - Math.floor(A), j2 = (j + 1) % NR;
    const fila = (k) => { const r = R[k < 0 ? 0 : k > n - 1 ? n - 1 : k]; return r[j] + (r[j2] - r[j]) * u; };
    return cr(fila(i - 1), fila(i), fila(i + 1), fila(i + 2), t);
  };
  const enFila = (v, f) => { const i = Math.min(Math.floor(f), v.length - 2), t = f - i; return v[i] + (v[i + 1] - v[i]) * t; };
  /* cloth hanging from what is above it: a row is at least the row above less k per unit of height; only from below the armpit */
  const cuelga = (R, dy, k, hasta) => { const S = R.map((r) => r.slice()); for (let i = Math.min(hasta, S.length - 1) - 1; i >= 0; i--) for (let j = 0; j < NR; j++) S[i][j] = max(S[i][j], S[i + 1][j] - k * dy); return S; };
  /* hanging cloth has no belts nor folds: two passes of [1,2,1] down it */
  const liso = (S) => { for (let p = 0; p < 2; p++) S = S.map((r, i) => r.map((v, j) => (2 * v + (S[i - 1] || r)[j] + (S[i + 1] || r)[j]) / 4)); return S; };
  const caidas = new Map(), cae = (que, k, cima = 344) => { const key = que + k + '/' + cima; if (!caidas.has(key)) { const T = MD[que]; caidas.set(key, k ? liso(cuelga(T.r, T.dy || T.dt, k, que === 'tronco' ? Math.round((cima - T.y0) / T.dy) : T.r.length - 1)) : T.r); } return caidas.get(key); };
  /* the trunk (and anything worn on it): e the ease, k how the cloth hangs (0: it follows the body), abre how it opens below the hip,
     cima where it starts hanging from (the bust for a top, the waist for a skirt) */
  const tronco = (x, y, z, e = 0, k = 0, abre = 0, cima = 344) => {
    const T = MD.tronco, R = cae('tronco', k, cima), f = cla((y - T.y0) / T.dy, 0, R.length - 1), dz = z - enFila(T.cz, f);
    return hypot(x, dz) - radio(R, f, Math.atan2(x, dz)) - e - (y < T.y0 ? abre * (T.y0 - y) : 0);
  };
  /* where the front of the trunk is at the middle, with ease e (for what lies on it: a tie) */
  const frente = (y, e = 0) => { const T = MD.tronco, f = cla((y - T.y0) / T.dy, 0, T.r.length - 1); return enFila(T.cz, f) + radio(T.r, f, 0) + e; };
  /* the leg on the +x side (sim() gives the other) */
  const pierna = (x, y, z, e = 0, k = 0) => {
    const L = MD.pierna, R = cae('pierna', k), f = cla((y - L.y0) / L.dy, 0, R.length - 1), dx = x - enFila(L.cx, f), dz = z - enFila(L.cz, f);
    return hypot(dx, dz) - radio(R, f, Math.atan2(dx, dz)) - e;
  };
  /* the arm on the +x side, straight down its bones from the shoulder joint to t1 */
  const BU = uni(cruz(BR, [0, 0, 1])), BV = cruz(BU, BR);
  const brazo = (x, y, z, e = 0, t1 = 150, t0 = -6) => {
    const B = MD.brazo, p = [x - J0.brazoI[0], y - J0.brazoI[1], z - J0.brazoI[2]], t = dot(p, BR), q = [p[0] - BR[0] * t, p[1] - BR[1] * t, p[2] - BR[2] * t];
    const a = dot(q, BU), b = dot(q, BV), f = cla((t - B.t0) / B.dt, 0, B.r.length - 1);
    return max(hypot(a, b) - radio(B.r, f, Math.atan2(b, a)) - e, t0 - t, t - t1);
  };
  const cuerpoDesnudo = (x, y, z) => max(smin(max(tronco(x, y, z), y - 402), cono(x, y, z, [0, 380, -8], [0, 426, 1], 16.5, 15), 10), MD.tronco.y0 - y);
  const brazoDesnudo = (x, y, z) => smin(brazo(x, y, z, -0.6, 148), max(tronco(x, y, z, -1), y - 396, 40 - x), 6);
  const piernaDesnuda = (x, y, z) => max(min(max(tronco(x, y, z), y - 250, MD.tronco.y0 - y), max(pierna(x, y, z), y - 236)), 14 - y);
  const ejeCuello = (y) => -9 + (y - 384) * 0.26; /* z of the neck's axis */
  /* a sleeve: the arm grown by e, from the shoulder to t1 */
  const manga = (x, y, z, e, t1) => brazo(x, y, z, e, t1);
  /* a collar: a band of cloth that goes round the neck, higher at the nape, open at the throat */
  const solapa = (r0, caida, alto, gr, abre) => (x, y, z) => {
    const yy = y + (z + 8) * (z > -8 ? 0.34 : 0.1), t = 405 - yy, ro = hypot(x, (z - ejeCuello(yy)) * 1.06);
    const hoja = max(abs(ro - r0 - t * caida) * 0.86 - gr, -t, t - alto - (z < -8 ? 7 : 0));
    return z > 0 ? max(hoja, (2 + t * abre - x) * 0.8) : hoja;
  };
  const abertura = { campera: (y) => 8 + (392 - y) * 0.045, bata: (y) => 11 + (392 - y) * 0.03, saco: (y) => 11 + (392 - y) * 0.02 };
  const abrigo = (e, k, abre, yb, op, em, fin) => (x, y, z) => {
    const c = smin(max(tronco(x, y, z, e, k, abre), y - 402, yb - y), manga(x, y, z, em, 78 + fin), 13);
    return max(c, 19.5 - hypot(x, z - ejeCuello(y)) - (y < (z < -8 ? 394 : 372) ? 40 : 0), z > 2 ? op(y) - x : -99);
  };
  /* hand, in its own axes: a towards the fingers, b towards the thumb, c out of the palm */
  const DED = [[7.6, 19, 2.9], [2.6, 21.5, 3], [-2.5, 20.5, 2.9], [-7.3, 16, 2.5]];
  const mano = (f) => (a, b, c) => {
    let d = cono(a, b, c, [-4, 0, 0], [8, 0, 0], 7.4, 8), e;
    const q = [abs(a - 12) - 8, abs(b) - 7.6, abs(c) - 2.4];
    d = smin(d, hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - 2.6, 4);
    /* abierta: the fingers spread; apunta: the index out and the rest in a fist */
    DED.forEach(([y0, l, r], i) => {
      const cerrado = f === 'puno' || (f === 'apunta' && i > 0), y = f === 'abierta' ? y0 * 1.32 : y0;
      const k = cerrado ? null : f === 'plana' ? 0.06 : f === 'abierta' || f === 'apunta' ? 0.02 : 0.3 + i * 0.08, A = [21, y, 0.4];
      if (cerrado) { const B = [27, y * 0.96, 5], C = [17, y * 0.92, 11.5]; e = min(cono(a, b, c, A, B, r + 0.7, r + 0.5), cono(a, b, c, B, C, r + 0.5, r)); } else {
        const s = l * 0.5, B = [21 + s * Math.cos(k), y * 1.04, 0.4 + s * sin(k)], C = [B[0] + s * Math.cos(k * 2.4), y * 1.02, B[2] + s * sin(k * 2.4)];
        e = min(cono(a, b, c, A, B, r, r * 0.95), cono(a, b, c, B, C, r * 0.95, r * 0.76));
      }
      d = smin(d, e, 1.6);
    });
    const p = f === 'puno' || f === 'apunta' ? [[6, 8, 3], [16, 11, 8], [24, 5, 12.4]] : f === 'abierta' ? [[4, 7, 1], [11, 17, 2.4], [17, 24, 3.4]] : [[4, 7, 1], [13, 14, 3], [22, 16.4, 5]];
    d = smin(d, min(cono(a, b, c, p[0], p[1], 4.4, 3.6), cono(a, b, c, p[1], p[2], 3.5, 2.8)), 2.4);
    return d;
  };
  const zapato = (x, y, z) => {
    const X = x - 27 - (z > 0 ? z * 0.04 : 0), w = z > 14 ? 12.6 - (z - 14) * 0.14 : 10 + max(0, z + 16) * 0.087, h = z > 4 ? 13 - (z - 4) * 0.2 : 16, q = hypot(X / w, (y - 3) / h, (z - 8) / 27);
    return max((q - 1) * 9, -y, y - 18);
  };

  /* ---------- from a solid to a skin: surface nets, looking only near the surface ---------- */
  function piel(f, [x0, x1, y0, y1, z0, z1], c, tag) {
    const nx = Math.ceil((x1 - x0) / c) + 2, ny = Math.ceil((y1 - y0) / c) + 2, nz = Math.ceil((z1 - z0) / c) + 2, F = new Float32Array(nx * ny * nz).fill(9), at = (i, j, k) => (k * ny + j) * nx + i, S = 4;
    const v = (i, j, k) => f(x0 + i * c, y0 + j * c, z0 + k * c);
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
      const m = v(i + 1.5, j + 1.5, k + 1.5);
      if (abs(m) > c * 5.4) { if (m < 0) for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) for (let d = 0; d < S; d++) if (i + d < nx && j + b < ny && k + a < nz) F[at(i + d, j + b, k + a)] = -9; continue; }
      for (let a = k; a < min(nz, k + S); a++) for (let b = j; b < min(ny, j + S); b++) for (let d = i; d < min(nx, i + S); d++) F[at(d, b, a)] = v(d, b, a);
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0, n = 0, sx = 0, sy = 0, sz = 0;
      const g = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
      for (let q = 0; q < 8; q++) if (g[q] < 0) m++;
      if (!m || m === 8) continue;
      for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const e = a ^ (1 << b); if (e < a || (g[a] < 0) === (g[e] < 0)) continue; const t = g[a] / (g[a] - g[e]), l = [a & 1, (a >> 1) & 1, a >> 2]; l[b] += t; sx += l[0]; sy += l[1]; sz += l[2]; n++; }
      const x = x0 + (i + sx / n) * c, y = y0 + (j + sy / n) * c, z = z0 + (k + sz / n) * c, e = 0.7;
      id[at(i, j, k)] = P.length / 3;
      P.push(x, y, z);
      N.push(...uni([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]));
    }
    const quad = (a, b, d, e, s) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (s) I.push(a, b, d, a, d, e); else I.push(a, d, b, a, e, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = F[at(i, j, k)] < 0;
      if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
      if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
      if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
    }
    return { P, N, I, tag };
  }
  const espejo = (m, tag) => ({ P: m.P.map((v, i) => (i % 3 ? v : -v)), N: m.N.map((v, i) => (i % 3 ? v : -v)), I: m.I.map((_, i) => m.I[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]), tag });
  const sim = (f) => (x, y, z) => f(abs(x), y, z);

  /* ---------- which bones carry each point ---------- */
  const brazoT = (x, y, z) => { const p = [x - J0.brazoI[0], y - J0.brazoI[1], z - J0.brazoI[2]], t = dot(p, BR); return [t, hypot(p[0] - BR[0] * t, p[1] - BR[1] * t, p[2])]; };
  function columna(y, W, k) {
    const a = ss(232, 276, y), b = ss(268, 322, y);
    W.cadera = (W.cadera || 0) + k * (1 - a); W.lumbar = (W.lumbar || 0) + k * a * (1 - b); W.pecho = (W.pecho || 0) + k * a * b;
  }
  const PESO = {
    torso(x, y, z) {
      const s = x < 0 ? 'D' : 'I', X = abs(x), [t, r] = brazoT(X, y, z), W = {}, A = ss(-10, 20, t) * ss(34, 21, r) * ss(36, 54, X), c = (1 - A) * ss(20, 56, X) * ss(336, 372, y) * 0.6;
      const b = ss(66, 92, t), m = ss(138, 148, t) * 0.4;
      W['brazo' + s] = A * (1 - b); W['anteb' + s] = A * b * (1 - m); W['mano' + s] = A * b * m; W['clavi' + s] = c;
      columna(y, W, 1 - A - c);
      /* a long coat follows the legs a little */
      if (y < 214) { const f = ss(220, 140, y) * 0.7 * (1 - A), l = ss(-16, 16, x); for (const k in W) W[k] *= 1 - f; W.musloI = f * l; W.musloD = f * (1 - l); }
      return W;
    },
    /* what goes into the belt moves with the belt */
    metida(x, y, z) {
      const W = PESO.torso(x, y, z), s = x < 0 ? 'D' : 'I', f = ss(312, 264, y) * (1 - W['brazo' + s] - W['anteb' + s] - W['mano' + s]);
      for (const k of ['cadera', 'lumbar', 'pecho']) W[k] *= 1 - f;
      W.cadera += f;
      return W;
    },
    falda(x, y) { const f = ss(258, 198, y) * 0.96, l = ss(-12, 12, x); return { cadera: 1 - f, musloI: f * l, musloD: f * (1 - l) }; },
    cuello(x, y) { const t = ss(390, 412, y), p = ss(392, 376, y); return { pecho: p, cuello: (1 - p) * (1 - t * 0.5), cabeza: (1 - p) * t * 0.5 }; },
    pecho: (x, y) => { const t = ss(392, 406, y) * 0.35; return { pecho: 1 - t, cuello: t }; },
    pierna(x, y) {
      const l = ss(-7, 7, x), t = ss(244, 200, y), k = ss(140, 116, y), f = ss(26, 14, y) * 0.6, W = { cadera: 1 - t };
      for (const [s, v] of [['I', l], ['D', 1 - l]]) { W['muslo' + s] = t * v * (1 - k); W['pierna' + s] = t * v * k * (1 - f); W['pie' + s] = t * v * k * f; }
      return W;
    },
    zapI: (x, y, z) => ({ pieI: 1 - ss(12, 22, z), dedosI: ss(12, 22, z) }), zapD: (x, y, z) => ({ pieD: 1 - ss(12, 22, z), dedosD: ss(12, 22, z) }),
    manoI: () => ({ manoI: 1 }), manoD: () => ({ manoD: 1 }), cabeza: () => ({ cabeza: 1 }),
  };
  /* ---------- the wardrobe ---------- */
  const MB = { b: [0, 0, 1], c: [-0.743, -0.669, 0] };
  const enMano = (g) => (x, y, z) => { const p = [x - J0.manoI[0], y - J0.manoI[1], z - J0.manoI[2]]; return g(dot(p, BR), dot(p, MB.b), dot(p, MB.c)); };
  const cajaMano = [120, 186, 214, 292, -20, 24], memo = new Map();
  const una = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  /* a shirt tucked in: as wide as the body down to the belt, a little fuller just over it (it blouses), and only inside the
     trousers from the waistband down; tucked in from higher up it drew a waist narrower than the belt under it */
  const metida = (y) => { const dentro = ss(261, 253, y); return 7 * dentro - 1.8 * ss(292, 268, y) * (1 - dentro); };
  const PIEZAS = {
    campera: () => [[piel(sim(abrigo(6, 0.07, 0, 222, abertura.campera, 4.5, 66)), [-176, 176, 214, 408, -52, 52], 3.4), 'torso', 'abrigo'], [piel(sim(solapa(24.4, 0.74, 15.5, 2.1, 0.56)), [-52, 52, 366, 414, -46, 40], 1.7), 'pecho', 'cuelloA']],
    bata: () => [[piel(sim(abrigo(7, 0.04, 0.1, 112, abertura.bata, 3.5, 66)), [-176, 176, 104, 408, -60, 60], 3.6), 'torso', 'abrigo'], [piel(sim(solapa(23.6, 0.72, 16, 1.9, 0.6)), [-52, 52, 366, 414, -46, 40], 1.7), 'pecho', 'cuelloA']],
    saco: () => [[piel(sim(abrigo(6.5, 0.05, 0.08, 190, abertura.saco, 3.5, 66)), [-176, 176, 182, 408, -56, 56], 3.6), 'torso', 'abrigo']],
    camisa: () => [[piel(sim((x, y, z) => max(tronco(x, y, z, -1.5 - metida(y), 0.07), y - 402, 255 - y, y > 346 ? x - 34 : -99, 17.6 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0))), [-60, 60, 248, 404, -46, 46], 3.4), 'metida', 'camisa']],
    camisaFina: () => [[piel(sim((x, y, z) => max(tronco(x, y, z, -0.5 - metida(y) * 0.8, 0.04), y - 402, 255 - y, y > 346 ? x - 34 : -99, 17.6 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0))), [-60, 60, 248, 404, -46, 46], 3.4), 'metida', 'camisa']],
    /* on the stretcher: the bare trunk with its neck, and the shirt fallen open over the arms */
    desnudo: () => [[piel(sim(cuerpoDesnudo), [-60, 60, 210, 440, -48, 50], 3), 'torso', 'desnudo']],
    brazos: () => [[piel(sim(brazoDesnudo), [-176, 176, 214, 408, -40, 40], 2.6), 'torso', 'desnudo']],
    piernasDesnudas: () => [[piel(sim(piernaDesnuda), [-62, 62, 4, 252, -46, 46], 3.2), 'pierna', 'desnudo']],
    abierta: () => [[piel(sim(abrigo(4, 0.07, 0, 222, (y) => min(47, 27 + (395 - y) * 0.36), 3, 66)), [-176, 176, 214, 408, -52, 52], 3.2), 'torso', 'abrigo']],
    camisaSola: () => [[piel(sim((x, y, z) => max(smin(max(tronco(x, y, z, 2.5 - metida(y) * 1.7, 0.07), y - 402, 255 - y), manga(x, y, z, 3, 144), 13), 18 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0))), [-166, 166, 214, 408, -48, 48], 3.4), 'metida', 'abrigo']],
    /* a polo: short sleeves, and the arms that come out of them */
    chomba: () => [[piel(sim((x, y, z) => { const c = smin(max(tronco(x, y, z, 3.5 - metida(y) * 1.7, 0.07), y - 402, 255 - y), manga(x, y, z, 5, 62), 13); return max(c, 18 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0)); }), [-166, 166, 214, 408, -48, 48], 3.4), 'metida', 'abrigo'],
      [piel(sim((x, y, z) => brazo(x, y, z, -0.6, 146, 50)), [-176, 176, 214, 408, -48, 48], 3), 'torso', 'piel']],
    /* a T-shirt worn out over the belt: short sleeves, a round neck */
    remera: () => [[piel(sim((x, y, z) => { const c = smin(max(tronco(x, y, z, 4.7 + 3 * ss(284, 250, y), 0.07), y - 402, 238 - y), manga(x, y, z, 5.4, 46), 13); return max(c, 16.4 - hypot(x, z - ejeCuello(y)) - (y < 386 ? 40 : 0)); }), [-166, 166, 228, 408, -48, 48], 3.4), 'torso', 'abrigo'],
      [piel(sim((x, y, z) => brazo(x, y, z, -0.6, 146, 36)), [-176, 176, 214, 408, -48, 48], 3), 'torso', 'piel']],
    /* a jumper: long sleeves, out over the belt, ribbed at the hem, the cuffs and the neck */
    buzo: () => [[piel(sim((x, y, z) => max(smin(max(tronco(x, y, z, 6.1, 0.07), y - 402, 230 - y), manga(x, y, z, 5, 142), 13), 17.2 - hypot(x, z - ejeCuello(y)) - (y < 388 ? 40 : 0))), [-166, 166, 220, 408, -50, 50], 3.4), 'torso', 'abrigo']],
    /* a skirt to the knee, a little open at the hem; it goes with the thighs */
    falda: () => [[piel(sim((x, y, z) => max(tronco(x, y, z, 4, 0.06, 0.06, 262), y - 272, 134 - y)), [-72, 72, 128, 276, -56, 60], 3.4), 'falda', 'falda']],
    /* the same polo pulled up to the shoulders, on the stretcher: rolled at the edge */
    chombaSubida: () => [[piel(sim((x, y, z) => { const rollo = 4.5 * ss(374, 364, y), c = smin(max(tronco(x, y, z, 3.5 + rollo, 0.07), y - 402, (z > -24 ? 361 : 232) - y), manga(x, y, z, 5, 62), 9); return max(c, 18 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0)); }), [-166, 166, 214, 408, -48, 52], 3.2), 'torso', 'abrigo'], PIEZAS.chomba()[1]],
    tunica: () => [[piel(sim((x, y, z) => max(tronco(x, y, z, 0.5, 0.05, 0.06), y - 402, 168 - y, 17.6 - hypot(x, z - ejeCuello(y)) - (y < 384 ? 40 : 0))), [-66, 66, 160, 404, -52, 52], 3.6), 'torso', 'camisa']],
    cuelloCamisa: () => [[piel(sim(solapa(19.4, 0.5, 15, 1.6, 0.42)), [-40, 40, 370, 412, -40, 30], 1.5), 'pecho', 'cuelloC']],
    corbata: () => PIEZAS.lazo(5), corbataSola: () => PIEZAS.lazo(-0.4),
    lazo: (g) => [[piel((x, y, z) => { const s = frente(y, 3.5 - g) - x * x * 0.012, w = y > 376 ? 5.6 : 5 + (376 - y) * 0.045, n = y > 376 ? 4.6 : 1.8; return max(abs(x) - w, abs(z - s - 0.6) - n, 268 + abs(x) - y, y - 389); }, [-16, 16, 262, 394, 0, 46], 1.9), 'torso', 'corbata']],
    esteto: () => { const C = [[0, 399, -31], [20, 397, -22], [27, 388, 0], [24, 372, 22], [21, 344, 37], [19, 312, 42]]; return [[piel((x, y, z) => { const X = abs(x); let d = hypot(x + 19, y - 303, z - 43) - 6.5; for (let i = 0; i < 5; i++) d = min(d, cono(X, y, z, C[i], C[i + 1], 2.1, 2.1)); return d; }, [-34, 34, 292, 406, -38, 54], 1.9), 'torso', 'esteto']]; },
    cuello: () => [[piel((x, y, z) => max(cono(x, y, z, [0, 372, -12], [0, 426, 1], 17.2, 15.4), 372 - y), [-24, 24, 366, 440, -38, 24], 3), 'cuello', 'cogote']],
    pantalon: () => PIEZAS.piernas(0), pantalonFino: () => PIEZAS.piernas(-7),
    piernas: (g) => [[piel(sim((x, y, z) => max(smin(max(tronco(x, y, z, 4 + g), y - 262, MD.tronco.y0 - y), pierna(x, y, z, 4 + g, g < 0 ? 0 : 0.12), 8), 12 - y)), [-66, 66, 4, 270, -46, 50], 3.6), 'pierna', 'pantalon']],
    zapatos: () => { const z = piel(zapato, [6, 48, -3, 24, -24, 42], 2.6); return [[z, 'zapI', 'zapato'], [espejo(z), 'zapD', 'zapato']]; },
    cabeza: () => [[piel((x, y, z) => (hypot(x / 19, (y - 444) / 30, (z - 4) / 20) - 1) * 18, [-26, 26, 408, 482, -24, 34], 5), 'cabeza', 'cabeza']],
  };
  /* a mould (molde.js) bends the drawn piece into this person: G and NG are where its points and normals go; P stays, so what is painted on it stays put */
  function forma(m, M) {
    const G = new Float32Array(m.n * 3), NG = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) { const r = M.lleva([m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], m.b.subarray(i * 4, i * 4 + 4), m.w.subarray(i * 4, i * 4 + 4)); G[i * 3] = r[0]; G[i * 3 + 1] = r[1]; G[i * 3 + 2] = r[2]; }
    for (let t = 0; t < m.I.length; t += 3) {
      const A = m.I[t] * 3, B = m.I[t + 1] * 3, C = m.I[t + 2] * 3, u = [G[B] - G[A], G[B + 1] - G[A + 1], G[B + 2] - G[A + 2]], v = [G[C] - G[A], G[C + 1] - G[A + 1], G[C + 2] - G[A + 2]], n = cruz(u, v);
      for (const q of [A, B, C]) { NG[q] += n[0]; NG[q + 1] += n[1]; NG[q + 2] += n[2]; }
    }
    /* the winding of the nets may face either way: keep the side the drawn normal says is out */
    for (let i = 0; i < m.n; i++) { const j = i * 3, l = hypot(NG[j], NG[j + 1], NG[j + 2]) || 1, s = NG[j] * m.N[j] + NG[j + 1] * m.N[j + 1] + NG[j + 2] * m.N[j + 2] < 0 ? -1 : 1; NG[j] *= s / l; NG[j + 1] *= s / l; NG[j + 2] *= s / l; }
    return { ...m, G, NG, V: new Float32Array(m.n * 3), M: new Float32Array(m.n * 3) };
  }
  const enMolde = (k, M, f) => (M ? una(k + '|' + M.id, () => f().map((m) => forma(m, M))) : f());
  const pieza = (k, M) => enMolde(k, M, () => una(k, () => PIEZAS[k]().map(([m, w, t]) => carga(m, PESO[w], t))));
  const manoDe = (forma, lado, M) => enMolde(`mano${forma}${lado}`, M, () => manoSola(forma, lado));
  const manoSola = (forma, lado) => una(`mano${forma}${lado}`, () => {
    const m = una(`mano${forma}`, () => piel(enMano(mano(forma)), cajaMano, 1.5)), out = [carga(lado === 'I' ? m : espejo(m), PESO['mano' + lado], 'piel')];
    if (forma === 'panuelo') { const p = una('trapo', () => piel(enMano((a, b, c) => (hypot((a - 22) / 22, (b + 1) / (15 + 3 * sin(a * 0.5)), (c - 9) / 6.4) - 1) * 6), [112, 190, 206, 296, -24, 26], 2.2)); out.push(carga(lado === 'I' ? p : espejo(p), PESO['mano' + lado], 'trapo')); }
    return out;
  });
  /* flat arrays, four bones a point */
  /* which garment goes over which where two of them touch: units towards the eye that only count for what hides what */
  const ENCIMA = { pantalon: (y) => -4 * ss(140, 190, y), abrigo: (y, z) => 3 * ss(264, 240, y) + 24 * ss(224, 206, y) * ss(6, 16, z) }; // the knee pushes the front of a long coat, it does not come through
  function carga(m, peso, tag) {
    const n = m.P.length / 3, b = new Uint8Array(n * 4), w = new Float32Array(n * 4), s = new Float32Array(n);
    if (ENCIMA[tag]) for (let i = 0; i < n; i++) s[i] = ENCIMA[tag](m.P[i * 3 + 1], m.P[i * 3 + 2]);
    for (let i = 0; i < n; i++) {
      const W = Object.entries(peso(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2])).filter((e) => e[1] > 0.004).sort((p, q) => q[1] - p[1]).slice(0, 4), s = W.reduce((t, e) => t + e[1], 0);
      W.forEach(([k, v], j) => { b[i * 4 + j] = IX[k]; w[i * 4 + j] = v / s; });
    }
    return { P: new Float32Array(m.P), N: new Float32Array(m.N), I: new Uint32Array(m.I), b, w, s, n, tag, V: new Float32Array(n * 3), M: new Float32Array(n * 3) };
  }

  /* ---------- poses ---------- */
  /* bones of the body for a pose of any clip */
  function arma(p, Mo) {
    const J = Mo ? Mo.J : J0, L = Mo ? H.len(sub(J.musloI, J.piernaI)) + H.len(sub(J.piernaI, J.pieI)) : LEG, Q = p.q.map((q, i) => mul(q, AL[i])), X = [];
    const c = IX.cadera, centro = esc(add(J.musloI, J.musloD), 0.5), m = [p.p[0] * L, J.pieI[1] + p.p[1] * L, p.p[2] * L];
    X[c] = sub(m, rot(Q[c], sub(centro, J.cadera)));
    const e = { Q, X, J, Mo, sigue(d) { NOM.forEach((n, i) => { const q = H.PADRE[n]; if (!q || (d != null && i < d)) return; X[i] = add(X[IX[q]], rot(Q[IX[q]], sub(J[n], J[q]))); }); } };
    e.sigue();
    return e;
  }
  /* an arm that reaches for a point of the chest. g: { s side, a point (rest coordinates of the trunk), codo where the elbow goes,
     dedos direction of the fingers, palma direction of the palm, w how much; raiz: all of it measured from the floor under him, not from the chest } */
  function alcanza(E, g) {
    const { Q, X } = E, s = g.s, A = IX['brazo' + s], B = IX['anteb' + s], C = IX['mano' + s], T = IX.pecho, al = (v) => (s === 'D' ? v : [-v[0], v[1], v[2]]), R = (v) => (g.raiz ? v : rot(Q[T], v));
    const J = E.J || J0, meta = g.raiz ? g.a : add(X[T], rot(Q[T], sub(E.Mo ? E.Mo.tronco(al(g.a)) : al(g.a), J.pecho))), l1 = H.len(sub(J['anteb' + s], J['brazo' + s])), l2 = H.len(sub(J['mano' + s], J['anteb' + s])), d0 = sub(meta, X[A]), d = min(H.len(d0), l1 + l2 - 1), u = uni(d0);
    const polo = R(al(g.codo)), h = uni(sub(polo, esc(u, dot(polo, u)))), ca = cla((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = sqrt(1 - ca * ca);
    const codo = add(X[A], add(esc(u, l1 * ca), esc(h, l1 * sa))), r = s === 'I' ? BR : [-BR[0], BR[1], 0];
    const gira = (i, hacia) => mul(entre(rot(Q[i], r), hacia), Q[i]), qa = gira(A, uni(sub(codo, X[A]))), qb = gira(B, uni(sub(meta, codo)));
    /* hand: fingers and palm decide it whole */
    const fa = uni(R(al(g.dedos))), pa0 = R(al(g.palma)), pa = uni(sub(pa0, esc(fa, dot(pa0, fa)))), r0 = r, p0 = s === 'I' ? MB.c : [-MB.c[0], MB.c[1], 0];
    const base = (f, p) => { const n = cruz(f, p); return mul3(f, p, n); }, qc = mul(base(fa, pa), inv(base(r0, p0)));
    Q[A] = slerp(Q[A], qa, g.w); Q[B] = slerp(Q[B], qb, g.w); Q[C] = slerp(Q[C], qc, g.w);
    E.sigue(IX['brazo' + s]);
  }
  const mul3 = (x, y, z) => { const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return uni(q); };

  /* ---------- cloth: ramps, and what is drawn on each garment ---------- */
  const RA = (s) => s.split(' '), RAMPA = {
    azul: RA('n0 n1 n2 n3 b1'), negro: RA('k0 k1 k2 s1 s2'), bordo: RA('k2 r0 r1 r2 r3'), celeste: RA('b0 b1 b2 b3 b4'), blanco: RA('c1 c2 c3 c4 c5'), crema: RA('c0 c1 c2 c3 c4'), gris: RA('s1 s3 s4 s5 s6'),
    jean: RA('k1 s0 s1 s2 s3'), oscuro: RA('k0 k1 k2 k3 s2'), marino: RA('n0 n1 n2 n3 n3'), verde: RA('t1 t2 t3 t4 t5'), tierra: RA('k2 k3 w0 w1 w2'), zapato: RA('k0 k1 k2 k3 s3'), suela: RA('k0 k0 k1 k2 k3'),
    humano: RA('h1 h2 h3 h4 h5'), rosado: RA('v1 v2 v3 v4 v5'), raya: RA('b0 b1 b1 b2 b3'), palido: RA('p0 p1 p2 p3 c3'), descolor: RA('h1 d2 d3 d4 c4'), zorro: RA('k1 k2 k3 w0 w1'), perro: RA('k3 w0 w1 w2 w3'), gris2: RA('s0 s1 s2 s3 s4'), barba: RA('h0 p0 p1 p2 p3'), canas: RA('c1 c2 c3 c4 c5'), canoso: RA('s0 s2 s3 s4 s5'), naranja: RA('k3 f0 f1 f2 a3'), rojizo: RA('v8 v7 v6 v4 v5'), miel: RA('w0 w1 w2 w3 w4'), rojo: RA('k2 r0 r1 r2 r3'), carpincho: RA('k3 w0 w1 w2 w3'), ebano: RA('e0 e1 e2 e3 e4'),
    /* the same skins with an illness on them (rostros.js, SENAL): pale, yellow, blue; each slight and marked */
    descolorC: RA('v1 qp2 qp3 qp4 qp5'), palidoC: RA('p1 p2 p3 c4 c5'), cenizoM: RA('w0 qm2 qm3 qm4 qm5'), cenizoM2: RA('k3 p0 p1 p2 p3'), cenizoE: RA('e0 qe2 qe3 qe4 qe5'), cenizoE2: RA('e0 qf2 qf3 qf4 qf5'),
    icteroL: RA('h1 qj2 qj3 qj4 qj5'), ictero: RA('qi1 qi2 qi3 qi4 qi5'), icteroCL: RA('v1 v2 ql3 ql4 ql5'), icteroC: RA('v1 qk2 qk3 qk4 qk5'), icteroM: RA('w0 w1 qn3 qn4 qn5'), morado: RA('h1 qd2 qd3 qd4 qd5'),
  };
  const NP = Object.keys(PXPAL), RGB = NP.map((n) => [1, 3, 5].map((i) => parseInt(PXPAL[n].slice(i, i + 2), 16))), NUM = Object.fromEntries(Object.entries(RAMPA).map(([k, l]) => [k, l.map((n) => NP.indexOf(n))]));
  const fijo = (n) => -1 - NP.indexOf(n);
  let dR = null, dV = 0; /* what a painted detail says: another ramp, or a step up or down */
  const boton = (x, y, cx, cy, r) => hypot(x - cx, y - cy) < r;
  /* x, y, z: where on the garment. Returns 0 or a fixed colour; dR and dV change the cloth itself */
  /* what he carries in the breast pocket: the case says it ("bolsillo"), any jacket shows it */
  const BOLSILLO = {
    cigarrillos(x, y, z) {
      if (z < 4 || x < -47 || x > -25 || y < 333 || y > 364) return 0;
      if (y < 336) return fijo('k1'); // the mouth of the pocket
      if (x < -44 || x > -28) return 0;
      if (y < 352) return fijo(x > -30 ? 'c2' : y > 341 && y < 346 ? 'r2' : y > 350.4 ? 'c5' : 'c4');
      if (y < 354.6) return fijo('s4');
      for (const [a, h] of [[-42.6, 363], [-38.4, 359], [-34.4, 361]]) if (x > a && x < a + 3.2 && y < h) return fijo(y > h - 5.6 ? 'a2' : 'c5');
      return 0;
    },
  };
  const DIBUJO = {
    campera(x, y, z, o) {
      const X = abs(x), op = abertura.campera(y);
      if (z > 8 && X < op + 3.4 && y < 392 && X < 46) { dV = X < op + 1.7 ? -0.5 : 0.1; if (X < op + 1.5 && (y * 0.5 | 0) % 2 && o.cierre) return fijo(o.cierre); }
      if (y < 236 && X < 70) { dV = (Math.floor(x * 0.42) & 1) ? -0.55 : 0; }
      if (z > 6 && y < 300 && y > 262 && abs(X - 36 - (y - 280) * 0.22) < 1.5) dV = -0.8;
      if (o.parche && z > 4 && x > 28 && x < 41 && y > 345 && y < 353) return fijo(y > 350.6 || y < 346.8 ? 'a0' : 'a2');
      if (o.parche && z > 4 && x > 30.5 && x < 38.5 && y > 348 && y < 349.8) return fijo('k2');
    },
    cardigan(x, y, z, o) {
      const X = abs(x), op = abertura.campera(y);
      if (X < 70) dV = (Math.floor((y + (Math.floor(x * 0.2) & 1) * 3) * 0.28) & 1) * -0.22;
      if (z > 8 && X < op + 6 && X < 46) { dV = X > op + 4.8 ? -0.6 : 0.12; for (let i = 0; i < 5; i++) if (x < 0 && boton(x, y, -op - 2.6, 352 - i * 26, 2.1)) return fijo('k1'); }
      if (y < 236 && X < 70) dV = (Math.floor(x * 0.4) & 1) ? -0.5 : 0;
      if (z > 6 && X > 22 && X < 46 && y > 266 && y < 269) dV = -0.8;
    },
    abrigo(x, y, z) { const X = abs(x), op = abertura.campera(y); if (z > 8 && X < op + 2 && X < 46) dV = -0.4; if (z > 6 && y < 300 && y > 262 && abs(X - 36 - (y - 280) * 0.22) < 1.5) dV = -0.8; },
    bata(x, y, z) {
      const X = abs(x), op = abertura.bata(y);
      if (z > 8 && X < op + 1.8 && X < 46) dV = -0.5;
      if (z > 4 && x > 24 && x < 44 && y > 324 && y < 350) { if (y > 346 || x < 25.6 || x > 42.4 || y < 325.8) dV = -0.7; }
      if (z > 4 && y >= 346 && y < 357) { if (x > 28 && x < 30.6) return fijo('r2'); if (x > 33 && x < 35.6) return fijo('n2'); }
      if (z > 4 && X > 22 && X < 46 && y > 186 && y < 226 && (y > 222 || X < 23.6 || X > 44.4 || y < 188)) dV = -0.7;
      if (z < -4 && X < 1.2 && y < 250) dV = -0.8;
      if (z < -8 && X < 30 && y > 252 && y < 260) dV = y < 253.8 ? -1 : 0.2;
    },
    saco(x, y, z) { const X = abs(x), op = abertura.saco(y); if (z > 8 && X < op + 5 && X < 46) dV = X > op + 3.6 ? -0.6 : 0.1; if (y < 198) dV = -0.4; },
    camisa(x, y, z, o) {
      const X = abs(x);
      if (z > 4 && X < 1) dV = -0.7; else if (z > 4 && X > 4.4 && X < 5.4) dV = -0.4;
      if (z > 4) for (let i = 0; i < 7; i++) if (boton(x, y, 0, 374 - i * 22, 1.7)) return fijo(o.boton || 'c4');
    },
    uniforme(x, y, z) {
      const X = abs(x);
      if (z > 4 && X > 4.6 && X < 5.6) dV = -0.4;
      if (z > 4 && X > 22 && X < 46 && y > 318 && y < 352) { if (y > 342) dV = y < 343.6 || X < 23.4 || X > 44.6 ? -0.9 : 0.12; else if (X < 23.4 || X > 44.6 || y < 319.4) dV = -0.6; if (boton(X, y, 34, 345, 1.6)) return fijo('c4'); }
      if (z > 4 && x > 27 && x < 41 && y > 354 && y < 361) return fijo(y < 355.4 ? 'a0' : 'a3');
    },
    /* white cotton with navy bands and, between them, a thin light blue one; the bands go round the sleeves */
    rayado(x, y, z, o) {
      const X = abs(x), [t, r] = brazoT(X, y, z), m = t > 14 && X > 46, f = (((m ? t * 1.02 + 4 : 392 - y) % 23) + 23) % 23;
      if (m && t > 58) { dV = -0.2; return 0; }
      if (z > 4 && X < 7.4 && y > 336) {
        if (y > 374 && X < (y - 374) * 0.34) { dR = NUM[o.piel]; dV = -1.2; return 0; }
        dV = X > 6.2 ? -0.7 : X < 0.8 ? -0.5 : 0.1;
        return boton(x, y, 0, 360, 1.7) || boton(x, y, 0, 345, 1.7) ? fijo('c3') : 0;
      }
      if (f < 7) { dR = NUM.azul; dV = -0.3; } else if (f > 13.4 && f < 16.6) dR = NUM.raya;
      if (z > 4 && x < -24 && x > -48 && y > 310 && y < 338 && (x < -46.6 || x > -25.4 || y < 311.6 || y > 336.6)) dV -= 0.8;
    },
    buzo(x, y, z) {
      const X = abs(x), [t, r] = brazoT(X, y, z), m = t > 14 && X > 46;
      if (m ? t > 124 : y < 244) { dV = (Math.floor((m ? z * 0.5 + r : x) * 0.42) & 1) ? -0.5 : 0.05; return 0; }
      if (!m && y > 384) dV = (Math.floor(x * 0.42) & 1) ? -0.45 : 0;
    },
    falda(x, y, z) { if (y > 262) { dV = y < 263.6 ? -0.9 : 0.1; return 0; } if (z > 0 && abs(x - 14) < 0.8 && y > 170) dV = -0.6; },
    tunica(x, y, z) { if (z > 4 && abs(x) < 1) dV = -0.6; if (z > 4) for (let i = 0; i < 6; i++) if (boton(x, y, 0, 366 - i * 30, 1.8)) return fijo('s4'); if (z > 4 && x > 5 && x < 13 && y > 352 && y < 358) return fijo('a2'); },
    pantalon(x, y, z) { if (y > 249) { if (z > 6 && abs(x) < 6) return fijo(abs(x) < 3.4 && y > 252 && y < 259 ? 'a0' : 'a2'); return fijo(y > 259.5 || y < 250.4 ? 'k1' : 'k2'); } if (z > 6 && abs(x) < 1 && y > 214) dV = -0.8; if (z > 0 && y < 246 && abs(abs(x) - 39 - (246 - y) * 0.16) < 1.1 && y > 214) dV = -0.8; },
    desnudo(x, y, z, o) {
      const X = abs(x);
      if (z < 0) return 0;
      if (hypot(X - 21, y - 343) < 3.2) dV = -1.1;
      if (hypot(x, (y - 286) * 0.8) < 2.6) dV = -1.7;
      if (X < 1.2 && y > 322 && y < 366) dV = -0.45;
      if (y > 372 && y < 384 && X > 5 && X < 34 && abs(y - 374 - X * 0.2) < 1.3) dV = -0.6;
      if (o.vello && y > 326 && y < 370 && X < 22 && (sin(Math.floor(x / 1.6) * 127.1 + Math.floor(y / 2.6) * 311.7) * 43758.5 % 1 > 0.88)) dV = -0.6;
    },
    corbata(x, y) { if (y > 376) dV = 0.4; else if (((x + y) % 18 + 18) % 18 < 4) dV = 0.9; },
    zapato(x, y, z) { if (y < 3.4) dR = NUM.suela; if (z > 3 && z < 17 && abs(abs(x) - 27) < 4.4 && (z | 0) % 4 < 1) dV = 1; if (z > 24 && z < 25.4) dV = -0.8; },
  };
  /* ---------- cloth ----------
     It is not a smooth solid with bands of light: it is matt, it falls in folds (a round back and a sharp valley) and it creases where the body bends.
     The folds are a height over the garment; the light is worked out with them, so they turn with the arm */
  const RU = new Float32Array(4096); { let s = 7; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; RU[i] = s / 2147483647; } }
  const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, c = y - j, u = a * a * (3 - 2 * a), v = c * c * (3 - 2 * c), g = (p, q) => RU[(p & 63) + (q & 63) * 64]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const doblez = (s) => Math.pow(abs(sin(s * 0.5)), 0.7), campana = (c, a) => exp(-c * c / a);
  /* height of the folds, in units; f: how much this cloth folds */
  function arruga(tag, x, y, z, f) {
    const X = abs(x), L = x > 0 ? 1 : 0;
    if (tag === 'pantalon') {
      const w = ruido(x * 0.09 + 9, y * 0.05 + L * 7) * 5, m = ruido(x * 0.07 + 31 + L * 5, y * 0.045 + z * 0.05);
      return f * (doblez((y - 128 + z * 0.7 + X * 0.3) * 0.34 + w) * campana(y - 130, 520) * 2.2 + doblez((y - 26 + z * 0.5) * 0.4 + w) * campana(y - 30, 420) * 2.6 + doblez((y - 224 + X * 1.1) * 0.3 + w * 0.5) * campana(y - 218, 320) * 1.9 + abs(m - 0.5) * 5 * ss(250, 225, y) + (z > 2 ? max(0, 1.4 - abs(X - 25)) * 1.5 * ss(212, 195, y) : 0));
    }
    if (tag !== 'abrigo' && tag !== 'camisa') return 0;
    const [t, r] = brazoT(X, y, z);
    if (tag === 'abrigo' && t > 12 && X > 46 && r < 26) {
      const c = t - 78, u = z * 0.6 + (L ? 3 : -2), w = ruido(t * 0.06 + L * 11, z * 0.08 + 3) * 4.4;
      return f * (doblez((c + u * 1.3) * 0.36 + w) * campana(c, 760) * 3 + doblez((t - 138 + z * 0.4) * 0.52 + w) * campana(t - 134, 260) * 2.2 + doblez((t - 20 + z * 1.1) * 0.22 + w * 0.6) * campana(t - 26, 560) * 2.2 + abs(ruido(t * 0.05 + 40 + L * 9, z * 0.1 + r * 0.02) - 0.5) * 5);
    }
    const w = ruido(x * 0.05 + 5, y * 0.04 + 2) * 5, baja = ss(252, 200, y);
    return f * (doblez((X * 0.8 - y) * 0.2 + z * 0.04 + w * 0.5) * campana(X - 45, 420) * campana(y - 334, 1300) * 2.8 + doblez((y + X * 0.5) * 0.27 + w) * campana(y - 250, 420) * 2.3
      + abs(ruido(x * 0.055 + z * 0.02 + 17, y * 0.022 + 6 + L * 3) - 0.5) * 6.4 + abs(ruido(x * 0.12 + 50, y * 0.075 + z * 0.03) - 0.5) * 2.6 + doblez(x * 0.16 + w * 0.8) * baja * 3.2);
  }
  /* the folds do not change while he moves: they are worked out once for every point of the garment */
  const alturas = (m, f) => { if (m.Hf !== f) { m.Hf = f; m.H = new Float32Array(m.n); for (let i = 0; i < m.n; i++) m.H[i] = arruga(m.tag, m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], f); } return m.H; };
  /* the weave, in steps of light: what breaks the clean edge between two tones */
  const TRAMA = {
    lisa: (u, v) => (ruido(u * 0.55, v * 0.55) - 0.5) * 0.5,
    jean: (u, v) => (ruido((u + v) * 0.22, (u - v) * 0.75) - 0.5) * 0.95 + (ruido(u * 0.06 + 20, v * 0.05) - 0.5) * 0.7,
    lana: (u, v) => (Math.floor((v + (Math.floor(u * 0.22) & 1) * 2.4) * 0.3) & 1 ? -0.16 : 0.16) + (ruido(u * 0.5, v * 0.5) - 0.5) * 0.6,
    pano: (u, v) => (ruido(u * 0.4, v * 0.4) - 0.5) * 0.7 + (ruido(u * 0.05 + 9, v * 0.05) - 0.5) * 0.4,
  };

  /* ---------- drawing ---------- */
  const LUZ = uni([-0.46, 0.72, 0.56]), LUZC = uni([-0.3, 0.46, 0.84]);
  let W = 0, HH = 0, zb, tri, b1, b2, pz, hb;
  const tam = (w, h) => { if (w * h > (zb ? zb.length : 0)) { zb = new Float32Array(w * h); tri = new Int32Array(w * h); b1 = new Float32Array(w * h); b2 = new Float32Array(w * h); pz = new Uint8Array(w * h); hb = new Float32Array(w * h); } W = w; HH = h; };
  const FAR = -1e9;
  /* o: { w, h pixels, k pixels per unit, cx, py where the point between the feet falls, D distance of the eye, ojo its height, giro, E bones, P pieces,
       est { tag -> ramp, drawing, options }, osc steps of darkness }
     Returns { atras, frente } images cut to what the body covers, x0 and y0 of that cut, and where the head goes */
  function dibuja(o) {
    tam(o.w, o.h);
    const { k, cx, py, D, E } = o, resp = o.resp || 0, tumba = o.tumba, LZ = tumba ? LUZC : LUZ, n = W * HH, gi = (o.giro || 0) * Math.PI / 180, cg = Math.cos(gi), sg = Math.sin(gi), ey = o.ojo;
    let X0 = W, Y0 = HH, X1 = -1, Y1 = -1;
    zb.fill(FAR, 0, n);
    /* bones as matrices, already turned towards the eye */
    const M = NOM.map((nm, i) => { const q = E.Q[i], a = rot(q, [1, 0, 0]), b = rot(q, [0, 1, 0]), c = rot(q, [0, 0, 1]), j = (E.J || J0)[nm], t = sub(E.X[i], rot(q, j)), g = (v) => [v[0] * cg + v[2] * sg, v[1], v[2] * cg - v[0] * sg]; return [...g(a), ...g(b), ...g(c), ...g(t)]; });
    /* tumba: seen from above, lying with the head to the left */
    const pr = (v) => { const s = D / max(30, D - v[2]), a = v[0] * s * k, b = (ey + (v[1] - ey) * s) * k; return tumba ? [cx - b, py - a, s] : [cx + a, py - b, s]; };
    const piezas = o.P;
    for (let p = 0; p < piezas.length; p++) {
      const m = piezas[p], { P, V, M: R, I } = m, G = m.G || P, N = m.NG || m.N;
      for (let i = 0; i < m.n; i++) {
        const y0 = P[i * 3 + 1], ai = resp && y0 > 250 && y0 < 388 ? resp * sin((y0 - 250) * 0.02276) : 0, y = G[i * 3 + 1], x = G[i * 3] * (1 + ai * 0.016), z = G[i * 3 + 2] * (1 + ai * 0.05), nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
        let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0;
        for (let j = i * 4; j < i * 4 + 4; j++) { const w = m.w[j]; if (!w) break; const t = M[m.b[j]]; a += w * (t[0] * x + t[3] * y + t[6] * z + t[9]); b += w * (t[1] * x + t[4] * y + t[7] * z + t[10]); c += w * (t[2] * x + t[5] * y + t[8] * z + t[11]); d += w * (t[0] * nx + t[3] * ny + t[6] * nz); e += w * (t[1] * nx + t[4] * ny + t[7] * nz); f += w * (t[2] * nx + t[5] * ny + t[8] * nz); }
        const s = D / max(30, D - c);
        const sa = a * s * k, sb = (ey + (b - ey) * s) * k;
        if (tumba) { V[i * 3] = cx - sb; V[i * 3 + 1] = py - sa; R[i * 3] = -e; R[i * 3 + 1] = d; } else { V[i * 3] = cx + sa; V[i * 3 + 1] = py - sb; R[i * 3] = d; R[i * 3 + 1] = e; }
        V[i * 3 + 2] = c + m.s[i]; R[i * 3 + 2] = f;
      }
      for (let t = 0; t < I.length; t += 3) {
        const A = I[t] * 3, B = I[t + 1] * 3, C = I[t + 2] * 3, ax = V[A], ay = V[A + 1], bx = V[B], by = V[B + 1], qx = V[C], qy = V[C + 1], ar = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
        if (ar >= 0) continue; /* y goes down: what faces the eye turns the other way */
        const x0 = max(0, Math.ceil(min(ax, bx, qx) - 0.5)), x1 = min(W - 1, Math.floor(max(ax, bx, qx) - 0.5)), y0 = max(0, Math.ceil(min(ay, by, qy) - 0.5)), y1 = min(HH - 1, Math.floor(max(ay, by, qy) - 0.5)), az = V[A + 2], bz = V[B + 2], qz = V[C + 2];
        if (x0 > x1 || y0 > y1) continue;
        if (x0 < X0) X0 = x0; if (x1 > X1) X1 = x1; if (y0 < Y0) Y0 = y0; if (y1 > Y1) Y1 = y1;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const X = x + 0.5, Y = y + 0.5, u = ((X - ax) * (qy - ay) - (Y - ay) * (qx - ax)) / ar, v = ((bx - ax) * (Y - ay) - (by - ay) * (X - ax)) / ar;
          if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
          const z = az + (bz - az) * u + (qz - az) * v, i = y * W + x;
          if (z <= zb[i]) continue;
          zb[i] = z; tri[i] = t; b1[i] = u; b2[i] = v; pz[i] = p;
        }
      }
    }
    /* light, one pixel at a time */
    if (X1 < 0) X0 = Y0 = X1 = Y1 = 0;
    const bw = X1 - X0 + 1, atras = new ImageData(bw, Y1 - Y0 + 1), frente = new ImageData(bw, Y1 - Y0 + 1), hc = E.X[IX.cabeza], corte = (hc[2] * cg - hc[0] * sg) + 28, mira = rot(E.Q[IX.cabeza], [0, 0, 1]), nuca = mira[2] * cg - mira[0] * sg < 0, osc = o.osc || 0, lod = min(1, k / 0.85); // from far away neither the weave nor the small folds are seen
    /* first the folds, pixel by pixel on the garment at rest */
    for (let y = Y0; y <= Y1; y++) for (let x = X0, i = y * W + X0; x <= X1; x++, i++) {
      if (zb[i] === FAR) continue;
      const m = piezas[pz[i]], e = o.est[m.tag];
      if (!e || !(e.g || e.hh)) { hb[i] = 0; continue; }
      const t = tri[i], v = b1[i], w = b2[i], u = 1 - v - w;
      if (!e.hh) { const H = alturas(m, e.f == null ? 1 : e.f); hb[i] = H[m.I[t]] * u + H[m.I[t + 1]] * v + H[m.I[t + 2]] * w; continue; }
      const A = m.I[t] * 3, B = m.I[t + 1] * 3, C = m.I[t + 2] * 3, P = m.P;
      const rx = P[A] * u + P[B] * v + P[C] * w, ry = P[A + 1] * u + P[B + 1] * v + P[C + 1] * w, rz = P[A + 2] * u + P[B + 2] * v + P[C + 2] * w;
      hb[i] = e.hh(rx, ry, rz);
    }
    const alto = (i, j) => j >= 0 && j < n && zb[j] !== FAR && pz[j] === pz[i] && abs(zb[j] - zb[i]) < 9 ? hb[j] : hb[i];
    for (let y = Y0; y <= Y1; y++) for (let x = X0, i = y * W + X0; x <= X1; x++, i++) {
      const z = zb[i];
      if (z === FAR) continue;
      const m = piezas[pz[i]], e = o.est[m.tag];
      if (!e) continue;
      const t = tri[i], A = m.I[t] * 3, B = m.I[t + 1] * 3, C = m.I[t + 2] * 3, v = b1[i], w = b2[i], u = 1 - v - w, R = m.M, P = m.P;
      let nx = R[A] * u + R[B] * v + R[C] * w, ny = R[A + 1] * u + R[B + 1] * v + R[C + 1] * w, nz = R[A + 2] * u + R[B + 2] * v + R[C + 2] * w;
      const l = 1 / (hypot(nx, ny, nz) || 1), rx = P[A] * u + P[B] * v + P[C] * w, ry = P[A + 1] * u + P[B + 1] * v + P[C + 1] * w, rz = P[A + 2] * u + P[B + 2] * v + P[C + 2] * w;
      nx *= l; ny *= l; nz *= l;
      const tela = e.g && TRAMA[e.g];
      let hondo = 0;
      if (tela || e.hh) {
        const gx = (alto(i, i + 1) - alto(i, i - 1)) * k * 0.5, gy = (alto(i, i - W) - alto(i, i + W)) * k * 0.5;
        nx -= gx * 1.35 * lod; ny -= gy * 1.35 * lod;
        const q = 1 / hypot(nx, ny, nz); nx *= q; ny *= q; nz *= q;
        hondo = (alto(i, i + 2) + alto(i, i - 2) + alto(i, i - 2 * W) + alto(i, i + 2 * W)) * 0.25 - hb[i]; // the bottom of a fold gets no light
      }
      let d = nx * LZ[0] + ny * LZ[1] + nz * LZ[2], som = 0;
      /* whatever stands between this pixel and the tube */
      if (d > 0) for (let s = 1; s < 8; s++) {
        const g = s * s * 0.75 + 3, sx = x + Math.round(LZ[0] * g * k), sy = y - Math.round(LZ[1] * g * k);
        if (sx < 0 || sy < 0 || sx >= W || sy >= HH) break;
        const q = zb[sy * W + sx] - (z + LZ[2] * g);
        if (q > 2.4 && q < 34) { som = 1; break; }
      }
      dR = null; dV = 0; e.lod = lod;
      const fix = e.d ? e.d(rx, ry, rz, e) : 0;
      let L = som ? 0.95 + 0.5 * max(0, d) * 0.6 : 1.05 + 2.75 * max(0, d) + 0.35 * ny;
      if (tela) { // matt: the light goes round it and there is no shine
        const q = (d + 0.3) / 1.3;
        L = (som ? 0.75 + 0.9 * max(0, q) : 0.8 + 2.35 * max(0, q) + 0.3 * ny) + min(0, q) * 0.8 - max(0, hondo) * 0.8 + tela(m.tag === 'abrigo' && abs(rx) > 60 ? ry - rx : rx + rz * 0.7, m.tag === 'abrigo' && abs(rx) > 60 ? rz * 1.5 : ry) * (som ? 0.3 : 0.5) * lod * lod + dV + (e.v || 0);
      } else if (e.cara) { // skin takes the light round its edges; hair is matt
        const q = (d + 0.16) / 1.16;
        L = (som ? 0.7 + 0.8 * max(0, q) : 0.75 + 2.85 * max(0, q) + 0.3 * ny) + min(0, q) * 0.9 - max(0, hondo) * 0.7 + dV + (e.v || 0);
      } else if (d <= 0) L = 0.95 + d * 0.9 + dV; else L += dV + (e.v || 0);
      /* an edge in front of something leaves a thin dark line on what is behind */
      const up = i >= W ? zb[i - W] : z, lf = x ? zb[i - 1] : z, rg = x < W - 1 ? zb[i + 1] : z, dn = y < HH - 1 ? zb[i + W] : z, mx = max(up, lf, rg, dn);
      if (mx - z > 5) L -= 1.1; else if (mx - z > 1.5 && mx < z + 5 && ((i >= W && pz[i - W] !== pz[i]) || (x && pz[i - 1] !== pz[i]))) L -= 0.8;
      L -= osc;
      const ra = dR || e.r;
      let c, px;
      if (fix) { c = -1 - fix; const s = Math.round((som || d < 0 ? 1 : 0) + osc); if (s) c = baja(c, s); px = RGB[c]; } else {
        /* between two colours of the cloth there are two more: bands you can see, and no grain */
        const N = tela ? 2 : 3, q = cla(Math.floor((L - 0.5) * N + 0.5) / N, 0, 4), a = Math.floor(q), p = RGB[ra[a]], s = RGB[ra[min(4, a + 1)]], t = q - a;
        px = [p[0] + (s[0] - p[0]) * t, p[1] + (s[1] - p[1]) * t, p[2] + (s[2] - p[2]) * t];
      }
      const out = (nuca ? m.tag === 'cuelloA' || m.tag === 'cuelloC' : z > corte && (m.tag === 'abrigo' || m.tag === 'piel' || m.tag === 'trapo')) ? frente.data : atras.data;
      const j = ((y - Y0) * bw + x - X0) * 4;
      out[j] = px[0]; out[j + 1] = px[1]; out[j + 2] = px[2]; out[j + 3] = 255;
    }
    const h = (p) => { const r = add(hc, rot(E.Q[IX.cabeza], sub(p, (E.J || J0).cabeza))); return pr([r[0] * cg + r[2] * sg, r[1], r[2] * cg - r[0] * sg]); };
    const [a, b] = (E.Mo ? E.Mo.cab : [[0, 404, 4], [0, 470, 4]]).map(h);
    return { atras, frente, x0: X0, y0: Y0, hues: E.X.map((p) => pr([p[0] * cg + p[2] * sg, p[1], p[2] * cg - p[0] * sg])), cab: { x: a[0], y: a[1], rot: Math.atan2(b[0] - a[0], a[1] - b[1]), e: hypot(b[0] - a[0], b[1] - a[1]) / 66, mira: mira[0] * cg + mira[2] * sg, atras: nuca } };
  }
  const OSC = Object.fromEntries(['c5 c4 c3 c2 c1 c0 k3 k2 k1', 'e5 e4 e3 e2 e1 e0 k2', 's6 s5 s4 s3 s2 s1 s0 k0', 'a4 a3 a2 a1 a0 w0 k2', 'b4 b3 b2 b1 b0 n2 n1', 'n3 n2 n1 n0', 'r3 r2 r1 r0 k2', 'v5 v4 v3 v2 v1 v0 k2', 'k3 k2 k1 k0'].flatMap((l) => { const a = l.split(' '); return a.slice(1).map((n, i) => [NP.indexOf(a[i]), NP.indexOf(n)]); }));
  const baja = (c, s) => { while (s-- > 0 && OSC[c] != null) c = OSC[c]; return c; };
  const molde = (c) => MOLDE.crea(c, J0);
  return { J0, molde, arma, alcanza, dibuja, pieza, manoDe, NUM, DIBUJO, BOLSILLO, RAMPA, PIEZAS, S: { smin, cono, ss, cla, ruido, doblez, campana, NUM, fijo, piel, tinta: (r, v) => { if (r) dR = r; dV = v; } } };
})();
