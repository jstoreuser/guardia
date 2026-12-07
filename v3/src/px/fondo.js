/* ================= the back of the room =================
   The one thing that stays from patient to patient. Every object is listed with its real size in metres (MED) and painted
   straight on the art's own pixels, twice: its colour and how far it stands out from the wall. The tube, the light box and
   the corridor then light that relief (edges, folds, cast shadows, contact shadows) and what comes out is kept as three
   pictures that only have to be added: what is always there, what the tube adds, what the open door adds. */
const MED = {
  /* x0, x1 along the wall, h0, h1 from the floor, d how far it stands out */
  tubo: { x0: -0.76, x1: 0.48, h0: 2.86, h1: 2.96, z: 4.9 },              // a 36 W tube is 1.20 m
  azulejo: 0.15, guarda: [1.5, 1.555], zocalo: 0.1, baldosa: 0.2,
  negatoscopio: { x0: -1.62, x1: -0.86, h0: 1.72, h1: 2.24, d: 0.1 },     // two bodies, for films of 35 x 43 cm
  radiador: { x0: -1.6, n: 9, paso: 0.07, h0: 0.12, h1: 0.74, d: 0.14 },
  gases: { x0: -0.7, x1: -0.24, h0: 1.6, h1: 1.71, d: 0.035 },
  cartel: { x0: -0.2, x1: 0.1, h0: 1.82, h1: 2.24, d: 0.002 },            // A3
  reloj: { x: 0.56, h: 2.5, r: 0.15, d: 0.045 },
  perchero: { x0: 0.27, x1: 0.77, h0: 1.74, h1: 1.81, d: 0.02 },
  bata: { x: 0.45, h0: 0.71, h1: 1.74 },
  llave: { x0: 0.8, x1: 0.88, h0: 1.12, h1: 1.24, d: 0.012 },
  tacho: { x0: 0.5, x1: 0.8, h1: 0.52, z: 5.2, d: 0.3 },
  cano: { h: 3.08, r: 0.026, d: 0.09 },
  puerta: { x0: RM.X0, x1: RM.X1, h1: RM.DH, marco: 0.08, banderola: [2.3, 2.72] }, // a leaf a stretcher goes through: 1.12 x 2.20
};
const FONDO = (() => {
  const { min, max, abs, sqrt, hypot, sin, cos, floor, round, PI, exp } = Math;
  const rgbDe = {}, C = (n) => (typeof n === 'string' ? rgbDe[n] || (rgbDe[n] = [1, 3, 5].map((i) => parseInt((PXPAL[n] || n).slice(i, i + 2), 16))) : n);
  const mez = (a, b, t) => { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const por = (a, k) => C(a).map((v) => v * k);
  const cla = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { x = cla((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const az = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
  const ruido = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (az(i, j) * (1 - u) + az(i + 1, j) * u) * (1 - v) + (az(i, j + 1) * (1 - u) + az(i + 1, j + 1) * u) * v; };
  const nube = (x, y) => ruido(x, y) * 0.55 + ruido(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + ruido(x * 4.3 + 2, y * 4.3 + 7) * 0.15;
  const LIN = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2)), GAM = new Uint8ClampedArray(4097).map((_, i) => { const x = i / 2048; return round(255 * Math.pow(x < 0.5 ? x : 0.5 + 0.5 * (1 - exp(-(x - 0.5) / 0.5)), 1 / 2.2)); }); // up to twice white, with a soft shoulder
  const gam = (v) => GAM[v >= 2 ? 4096 : v <= 0 ? 0 : (v * 2048) | 0];

  let W = 0, H = 0, u = 2.1, ppm = 71, alb, Z, GL, EM, NX, NY, FIJA, TUB, COR, Tp, Ap, out, hoja = null, pas = null, vano = null, escala = 1;
  const IX = (X) => ((RM.VX + X * RM.K / RM.ZB) * CZ.s - CZ.x) / u, IY = (h) => ((RM.VY + (RM.EYE - h) * RM.K / RM.ZB) * CZ.s - CZ.y) / u;
  const ix = (X) => round(IX(X)), iy = (h) => round(IY(h)), m = (v) => max(1, round(v * ppm));
  /* one pixel: its colour, how far out it is, how much it shines */
  const pon = (i, j, c, z, g) => { if (i < 0 || j < 0 || i >= W || j >= H) return; const k = j * W + i, q = C(c); alb[k * 3] = q[0]; alb[k * 3 + 1] = q[1]; alb[k * 3 + 2] = q[2]; if (z != null) Z[k] = z; GL[k] = g || 0; };
  const caja = (x, y, w, h, c, z, g) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) pon(i, j, typeof c === 'function' ? c(i - x, j - y) : c, typeof z === 'function' ? z(i - x, j - y) : z, g); };
  const raya = (pts, c, z) => { for (let n = 1; n < pts.length; n++) { const [a, b] = pts[n - 1], [d, e] = pts[n], l = max(1, Math.ceil(max(abs(d - a), abs(e - b)))); for (let k = 0; k <= l; k++) pon(round(a + (d - a) * k / l), round(b + (e - b) * k / l), c, z); } };
  const luce = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) EM[j * W + i] = v; };

  /* ---------- the wall ---------- */
  function pared() {
    const yG = iy(MED.guarda[1]);
    for (let j = 0; j < yG; j++) for (let i = 0; i < W; i++) {
      const X = (i - IX(0)) / ppm, h = (IY(0) - j) / ppm;
      let c = mez('c3', 'c4', ss(0.35, 0.75, nube(X * 1.3 + 5, h * 1.3)) * 0.5), z = 0;
      /* damp that came down from the ceiling, with the line each rain left */
      const hum = (cx, an, baja, s) => { const d = h - (3.42 - baja * exp(-(((X - cx) / an) ** 2)) - (nube(X * 3 + s, h * 1.2) - 0.5) * 0.5); return d; };
      for (const [cx, an, baja, s] of [[-1.5, 0.75, 1.0, 1], [2.1, 0.5, 0.5, 5]]) { const d = hum(cx, an, baja, s); if (d > 0) c = mez(c, 'y1', 0.3 - 0.16 * ss(0, 0.3, d) + 0.14 * ss(0.3, 0.8, d)); if (d > 0 && d < 0.02) c = mez(c, 'y0', 0.22); }
      /* a patch somebody filled and painted with what was left in the tin */
      const p = abs(X + 0.46) < 0.2 + (ruido(h * 9, 3) - 0.5) * 0.03 && abs(h - 2.62) < 0.13 + (ruido(X * 9, 8) - 0.5) * 0.03;
      if (p) { c = mez(c, 'c5', 0.16); z = 0.0008; }
      /* paint that came off: the old green underneath */
      const f = nube(X * 5 + 20, h * 5 + 3) - 0.05 * hypot(X - 0.1, (h - 1.62) * 2.2) * 8;
      if (f > 0.5 && h < 1.95) { c = mez('t5', 'c2', 0.35); z = -0.003; }
      pon(i, j, c, z);
    }
    /* a crack from the ceiling */
    const g = [[-1.18, 3.3], [-1.15, 3.14], [-1.2, 3.02], [-1.15, 2.86], [-1.19, 2.74], [-1.17, 2.62], [-1.21, 2.5]].map(([X, h]) => [IX(X), IY(h)]);
    raya(g, 'y0', -0.006); raya([[IX(-1.2), IY(3.02)], [IX(-1.27), IY(2.94)], [IX(-1.29), IY(2.84)]], 'y1', -0.004);
    /* nails where something used to hang */
    for (const [X, h] of [[0.2, 2.62], [-0.62, 2.1]]) pon(ix(X), iy(h), 's1', 0.004);
    /* glazed tiles */
    const T = m(MED.azulejo), yZ = iy(MED.zocalo), x0 = ix(-0.02) - 40 * T;
    for (let j = yG; j < yZ; j++) for (let i = 0; i < W; i++) {
      const a = floor((i - x0) / T), b = floor((yZ - 1 - j) / T), p = (i - x0) - a * T, q = T - 1 - ((yZ - 1 - j) - b * T), r = az(a, b), borde = p === 0 || q === T - 1;
      if (borde) { pon(i, j, mez('t2', 'c0', 0.35 + 0.3 * az(a, b + 3)), 0); continue; }
      let c = mez('t4', r < 0.5 ? 't3' : 't5', abs(r - 0.5) * 0.85), z = 0.006 - (p === 1 || p === T - 1 || q === 0 || q === T - 2 ? 0.0022 : 0);
      if (az(a + 7, b + 1) > 0.972) c = mez('t6', 'b3', 0.4); // the ones replaced, never the same green
      const roto = az(a * 3 + 1, b * 5) > 0.93 && p + (T - 2 - q) < 4 + az(a, b) * 2;
      if (roto) { c = C('c2'); z = 0.001; }
      pon(i, j, c, z, roto ? 0 : 1);
      const k = j * W + i; NX[k] = (az(a, b + 11) - 0.5) * 0.1 + (p / T - 0.5) * 0.05; NY[k] = (az(a + 5, b) - 0.5) * 0.1 + (0.5 - q / T) * 0.05;
    }
    /* a tile with a hair crack across */
    { const a = x0 + (40 + 2) * T, y = yZ - 5 * T; raya([[a + 2, y + 1], [a + 4, y + 4], [a + 5, y + 6], [a + 9, y + 9]], 't2', 0.004); }
    /* the dark border and the skirting of reconstituted granite */
    const yB = iy(MED.guarda[0]);
    for (let j = yG; j < yB; j++) for (let i = 0; i < W; i++) { const p = ((i - x0) % (T * 2)) === 0; pon(i, j, p ? 'k2' : mez('t1', 't2', az(floor((i - x0) / T / 2), 4) * 0.5), 0.014 - (j === yB - 1 ? 0.004 : 0), p ? 0 : 1); }
    const y0 = iy(0);
    for (let j = yZ; j < y0; j++) for (let i = 0; i < W; i++) pon(i, j, mez('s1', 's3', ss(0.55, 0.9, az(i * 3, j * 7)) * 0.7), j === yZ ? 0.016 : 0.022, 0.4);
    /* floor: cement tiles of twenty centimetres, worn where people walk */
    for (let j = y0; j < H; j++) for (let i = 0; i < W; i++) {
      const wy = ((j + 0.5) * u + CZ.y) / CZ.s, wx = ((i + 0.5) * u + CZ.x) / CZ.s, z = RM.K * RM.EYE / max(1, wy - RM.VY), X = (wx - RM.VX) * z / RM.K, a = floor(X / MED.baldosa), b = floor((RM.ZB - z) / MED.baldosa);
      pon(i, j, (a + b) & 1 ? mez('k3', 'r0', 0.35) : mez('c1', 'c2', nube(X * 3, z * 3)), 0, 0.5);
    }
  }
  /* ---------- an X-ray: how much light goes through the film at a point (0..1) ---------- */
  const radio = {
    /* chest, front: the heart's shadow on the right of the picture */
    torax(x, y) {
      const a = x - 0.5, A = abs(a), cue = 0.1 + ss(0.0, 0.16, y) * 0.34 + ss(0.16, 0.5, y) * 0.04;
      let v = A > cue + 0.03 ? 0.03 : 0.3 + 0.12 * ss(cue - 0.12, cue, A) * (y > 0.2 ? 1 : 0); // outside the body, then the skin
      const pul = (s) => { const px = (a * s - 0.205) / (0.155 + 0.03 * ss(0.3, 0.75, y)), base = s > 0 ? 0.84 : 0.81, py = (y - 0.45) / 0.31; const d = abs(px) ** 2.3 + abs(py) ** 2.2, dom = y - (base - 0.1 * (1 - ((a * s - 0.18) / 0.19) ** 2)); return max(d - 1, dom * 9); };
      const pl = min(pul(1), pul(-1)), lung = ss(0.16, -0.12, pl);
      v += lung * (0.085 - v);
      /* ribs: at the back they go down and outwards, in front they come back */
      for (let n = 0; n < 8; n++) {
        const y0 = 0.17 + n * 0.073, at = y0 + 0.1 * (A / 0.36) ** 1.5 - 0.012, an = y0 + 0.17 - 0.12 * (A / 0.36);
        if (A > 0.04 && A < 0.375) { v += 0.2 * exp(-(((y - at) / 0.0115) ** 2)) * (y < 0.8 ? 1 : 0.3); if (n > 0 && n < 6 && A > 0.14) v += 0.09 * exp(-(((y - an) / 0.013) ** 2)); }
      }
      /* spine, mediastinum, heart, hila */
      v = max(v, 0.6 * exp(-((A / 0.062) ** 4)) * ss(0.02, 0.1, y)); v = max(v, 0.5 * exp(-((A / 0.03) ** 2)));
      for (let n = 0; n < 12; n++) if (A < 0.05) v -= 0.1 * exp(-(((y - 0.06 - n * 0.078) / 0.01) ** 2));
      const co = hypot((a - 0.045) / 0.165, (y - 0.655) / 0.12 - (a - 0.045) * 1.5); v = max(v, 0.64 * ss(1.12, 0.9, co)); if (y > 0.3 && y < 0.7) v = max(v, 0.58 * ss(0.02, 0, A - 0.05 - 0.035 * ss(0.3, 0.5, y) - (a > 0 ? 0.02 : 0)));
      v = max(v, 0.46 * ss(1, 0.4, hypot((a + 0.09) / 0.05, (y - 0.46) / 0.08))); v = max(v, 0.44 * ss(1, 0.4, hypot((a - 0.1) / 0.045, (y - 0.43) / 0.07)));
      v -= 0.16 * exp(-((a / 0.016) ** 2)) * ss(0.36, 0.26, y); // the air of the windpipe
      /* collar bones, shoulder blades, what is under the diaphragm */
      const cl = 0.155 - 0.05 * ss(0.06, 0.34, A) + 0.02 * sin(A * 18); if (A > 0.045 && A < 0.4) v += 0.3 * exp(-(((y - cl) / 0.016) ** 2));
      if (A > 0.3 && A < 0.43 && y > 0.17 && y < 0.5) v += 0.1 * ss(0.43, 0.36, A);
      if (lung < 0.3 && y > 0.66) v = max(v, ss(0.66, 0.74, y) * 0.6 * ss(cue + 0.02, cue - 0.02, A));
      if (a > 0.1 && a < 0.22 && y > 0.78) v -= 0.2 * ss(0.07, 0.03, hypot(a - 0.16, (y - 0.82) * 1.2)); // the bubble of the stomach
      return cla(v, 0.02, 0.95);
    },
    /* a hand */
    mano(x, y) {
      let v = 0.04;
      const seg = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = cla(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return [hypot(x - ax - dx * t, (y - ay - dy * t) * 1.2), t]; };
      const hueso = (ax, ay, bx, by, r) => { const [d, t] = seg(ax, ay, bx, by), g = r * (0.8 + 0.5 * abs(t - 0.5) * 2); if (d < r * 2.7) v = max(v, 0.28); if (d < g) v = max(v, 0.86 - 0.28 * ss(g, 0, d)); };
      const D = [[0.36, 0.6, 0.22, 0.4, 0.15, 0.29, 0.11, 0.2], [0.46, 0.56, 0.4, 0.3, 0.38, 0.15, 0.37, 0.05], [0.55, 0.57, 0.55, 0.31, 0.56, 0.14, 0.57, 0.03], [0.63, 0.6, 0.69, 0.36, 0.74, 0.2, 0.77, 0.1]];
      for (const p of D) for (let n = 0; n < 3; n++) { const [a, b, c, d] = p.slice(n * 2, n * 2 + 4), e = 0.12; hueso(a + (c - a) * e, b + (d - b) * e, c - (c - a) * e, d - (d - b) * e, 0.034 - n * 0.005); }
      hueso(0.36, 0.72, 0.2, 0.6, 0.036); hueso(0.18, 0.58, 0.08, 0.49, 0.028);
      if (hypot((x - 0.5) / 0.2, (y - 0.63) / 0.13) < 1) v = max(v, 0.28);
      for (const [a, b] of [[0.42, 0.74], [0.5, 0.72], [0.57, 0.73], [0.44, 0.81], [0.53, 0.8]]) { const d = hypot(x - a, y - b); if (d < 0.048) v = max(v, 0.6 + 0.25 * ss(0.02, 0.046, d)); }
      hueso(0.43, 0.9, 0.42, 1.08, 0.055); hueso(0.58, 0.88, 0.59, 1.08, 0.036);
      return v;
    },
  };
  const PLACA = [[6, 10, 18], [21, 36, 56], [66, 92, 112], [142, 170, 182], [214, 230, 226]];
  const tonoPlaca = (v) => { const t = cla(v, 0, 1) * 4, i = min(3, floor(t)); return mez(PLACA[i], PLACA[i + 1], t - i); };
  const placa = (f, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) v += f((i + (a + 0.5) / 4) / w, (j + (b + 0.5) / 4) / h); pon(x + i, y + j, tonoPlaca(v / 16), 0.101); luce(x + i, y + j, 0.95); } };

  /* ---------- what hangs on it ---------- */
  function negatoscopio() {
    const N = MED.negatoscopio, w35 = m(0.35), h43 = m(0.43), x = ix(N.x0), y = iy(N.h1), w = 2 * w35 + 7, h = h43 + 7, d = N.d;
    /* the case, painted white a long time ago */
    caja(x, y, w, h, (i, j) => (i < 1 || j < 1 || i >= w - 1 || j >= h - 1 ? mez('s4', 'c4', 0.4) : mez('s5', 'c5', 0.5)), (i, j) => d - (i === 0 || j === 0 || i === w - 1 || j === h - 1 ? 0.014 : 0), 0.3);
    for (const [a, b] of [[2, h - 2], [w - 4, h - 3], [w - 3, 1], [9, h - 2]]) pon(x + a, y + b, 'f0', d - 0.002);
    for (let n = 0; n < 2; n++) {
      const a = x + 2 + n * (w35 + 3), b = y + 2;
      caja(a, b, w35, h43, (i, j) => mez('#e9efe2', '#b9c8c0', ss(0.1, 1, hypot((i / w35 - 0.5) * 1.1, (j / h43 - 0.5) * 1.25) * 1.5)), d - 0.006);
      for (let j = 0; j < h43; j++) for (let i = 0; i < w35; i++) luce(a + i, b + j, 0.95);
    }
    placa(radio.torax, x + 2, y + 2, w35, h43);
    placa(radio.mano, x + 2 + w35 + 3 + 3, y + 2, m(0.24), m(0.3));
    /* the chrome rail that holds the films, the letter of the side, switch and cord */
    caja(x + 2, y + 1, w - 4, 1, 's6', d + 0.012, 0.6); for (let i = 0; i < 4; i++) { const a = x + 5 + [0, w35 - 7, w35 + 6, w35 + m(0.24) - 2][i]; caja(a, y + 1, 2, 2, 's2', d + 0.016); luce(a, y + 2, 0); luce(a + 1, y + 2, 0); }
    pon(x + 4, y + 5, '#e9efe2'); pon(x + 4, y + 6, '#e9efe2'); pon(x + 5, y + 6, '#e9efe2');
    caja(x + w - 7, y + h - 4, 3, 2, 'k2', d + 0.004); pon(x + w - 7, y + h - 4, 'r3', d + 0.004); luce(x + w - 7, y + h - 4, 0.9);
    const tx = x + w - 9; for (let j = y + h; j < iy(1.34); j++) pon(tx + (j > y + h + 6 ? 1 : 0), j, 's1', 0.012);
    caja(tx - 1, iy(1.34), 4, 5, (i, j) => (j === 2 && i > 0 && i < 3 ? 'k2' : 'c4'), 0.02, 0.4);
  }
  function radiador() {
    const R = MED.radiador, p = m(R.paso), x = ix(R.x0), y = iy(R.h1), y1 = iy(R.h0), h = y1 - y, w = R.n * p;
    /* cast iron, four coats of silver paint */
    for (let n = 0; n < R.n; n++) for (let j = 0; j < h; j++) for (let i = 0; i < p; i++) {
      const a = (i + 0.5) / p * 2 - 1, can = i === p - 1, cap = min(1, (j + 0.6) / 3, (h - j - 0.4) / 3), an = sqrt(max(0, 1 - a * a * 0.9)), tubo = j > 4 && j < h - 5 ? 1 : 0.6;
      if (can && tubo === 1) { pon(x + n * p + i, y + j, 's0', 0.03); continue; }
      const sucio = ruido((x + n * p + i) * 0.5, j * 0.35);
      pon(x + n * p + i, y + j, sucio > 0.93 && j > h * 0.6 ? mez('f0', 's3', 0.5) : mez('s4', 'c3', 0.35), (0.06 + 0.08 * an) * (0.55 + 0.45 * cap) + (tubo < 1 ? 0.006 : 0), 0.35);
    }
    for (const a of [1, w - 4]) caja(x + a, y1, 2, iy(0) - y1 + 3, 's3', 0.1);
    /* the valve and the pipe into the floor */
    caja(x + w - 1, y1 - 6, 4, 2, 'a1', 0.07, 0.8); caja(x + w + 1, y1 - 10, 2, 4, (i, j) => (j < 2 ? 'k2' : 'a2'), 0.09, 0.8); caja(x + w + 1, y1 - 4, 2, iy(0) - y1 + 5, 's3', (i) => 0.06 + (i ? 0 : 0.01), 0.3);
  }
  function gases() {
    const G = MED.gases, x = ix(G.x0), y = iy(G.h1), w = m(G.x1 - G.x0), h = m(G.h1 - G.h0), d = G.d;
    caja(x, y, w, h, (i, j) => mez('s5', 's6', j / h), (i, j) => d - (j === 0 || j === h - 1 || i === 0 || i === w - 1 ? 0.012 : 0), 0.7);
    [['g2', 4], ['a2', 15], ['s1', 26]].forEach(([c, a]) => { caja(x + a, y + 1, 4, 4, (i, j) => ((i === 0 || i === 3) && (j === 0 || j === 3) ? 's5' : c), d + 0.012, 0.5); caja(x + a + 1, y + 2, 2, 2, 'k2', d + 0.004); });
    /* oxygen: the flow meter and the bottle with two fingers of water */
    const a = x + 4; caja(a + 1, y - 9, 2, 10, (i, j) => (j === 4 ? 'k1' : j > 4 ? mez('b3', 'c5', 0.4) : 'c5'), d + 0.03, 1); pon(a + 1, y - 10, 'g2', d + 0.03); pon(a + 2, y - 10, 'g2', d + 0.03);
    caja(a, y + 5, 4, 2, 'g2', d + 0.05, 0.5); caja(a - 1, y + 7, 6, 10, (i, j) => (j > 5 ? mez('b3', 't6', 0.3) : mez('b4', 'c5', 0.4)), (i, j) => d + 0.04 * sqrt(max(0.1, 1 - ((i - 2.5) / 3) ** 2)), 1);
    /* suction: a coil of hose on its hook */
    for (let t = 0; t < 60; t++) { const e = t / 60 * PI * 2; pon(round(x + 17 + cos(e) * 5), round(y + 13 + sin(e) * 6), mez('y4', 'c5', 0.3), d + 0.01, 0.6); pon(round(x + 17 + cos(e) * 3.4), round(y + 13 + sin(e) * 4.6), mez('y3', 'c4', 0.3), d + 0.006, 0.6); } caja(x + 16, y + 5, 2, 3, 's3', d + 0.02);
  }
  function cartel() {
    const K = MED.cartel, x = ix(K.x0), y = iy(K.h1), w = m(K.x1 - K.x0), h = m(K.h1 - K.h0);
    caja(x, y, w, h, 'c5', (i, j) => 0.002 + 0.012 * ss(h - 6, h, j) * ss(w - 8, w, i));
    caja(x, y, w, 5, mez('b1', 'b2', 0.4)); for (let i = 3; i < w - 3; i++) if (i % 6 !== 5) pon(x + i, y + 2, 'c5');
    /* how to wash the hands, in six drawings */
    for (let n = 0; n < 6; n++) {
      const a = x + 2 + (n % 2) * 9, b = y + 7 + floor(n / 2) * 7; caja(a, b, 8, 6, mez('b4', 'c5', 0.35));
      const M = [[2, 3, 3, 2], [1, 2, 4, 2], [2, 2, 3, 3], [2, 3, 4, 1], [3, 2, 2, 3], [1, 3, 5, 1]][n]; caja(a + M[0], b + M[1], M[2], M[3], 'h3'); caja(a + M[0] + 1, b + M[1] - 1, M[2] - 1, 1, 'h4'); if (n < 2) { pon(a + 5, b, 'b2'); pon(a + 5, b + 1, 'b2'); } else pon(a + 6, b + 1 + (n % 3), 'c5');
    }
    for (const [a, b] of [[0, 0], [w - 2, 0], [0, h - 1]]) caja(x + a, y + b, 2, 1, 'y4', 0.003, 0.4);
  }
  let rel = null;
  function reloj() {
    const K = MED.reloj, cx = ix(K.x), cy = iy(K.h), r = round(K.r * ppm);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = hypot(i, j); if (d > r + 0.3) continue;
      if (d > r - 1.6) pon(cx + i, cy + j, 's1', K.d - 0.02 * abs(d - r + 0.7), 0.8); else pon(cx + i, cy + j, 'c5', 0.02, 0.15);
    }
    for (let n = 0; n < 12; n++) { const e = n * PI / 6, g = n % 3 ? [r - 3] : [r - 3, r - 4]; for (const q of g) pon(round(cx + sin(e) * q), round(cy - cos(e) * q), n % 3 ? 's3' : 'k2'); }
    rel = [cx, cy, r];
  }
  function perchero() {
    const K = MED.perchero, x = ix(K.x0), y = iy(K.h1), w = m(K.x1 - K.x0), h = m(K.h1 - K.h0);
    caja(x, y, w, h, (i, j) => mez('w1', 'w2', ruido(i * 0.22, j * 1.6)), (i, j) => K.d - (j === 0 || j === h - 1 || i === 0 || i === w - 1 ? 0.006 : 0), 0.3);
    for (const X of [0.36, 0.52, 0.68]) { const a = ix(X); caja(a, y + 1, 1, 3, 'a1', K.d + 0.02, 1); pon(a, y + 4, 'a2', K.d + 0.05, 1); pon(a + 1, y + 4, 'a1', K.d + 0.05, 1); pon(a, y - 1, 'a2', K.d + 0.04, 1); }
    for (const a of [3, w - 4]) pon(x + a, y + 2, 's1', K.d);
    /* the white coat that somebody left: hangs from its loop, so the collar falls forward and the cloth folds lengthwise */
    const B = MED.bata, cx = IX(B.x) + 0.5, y0 = iy(B.h1) + 1, L = m(B.h1 - B.h0);
    const an = (t) => 1.6 + 6.6 * ss(0.0, 0.05, t) + 4.2 * ss(0.03, 0.22, t) + 3 * ss(0.25, 1, t), cae = (t) => 1.4 * sin(t * 2.4), val = (s) => Math.pow(abs(sin(s * 0.5)), 0.6);
    /* cotton falls in long folds from the hook: round backs, narrow valleys, and no two alike */
    const pliegues = (e, t) => { const q = e * 6.4 + sin(t * 3.1 + e * 1.7) * 0.5 + (ruido(e * 2.4 + 9, t * 3) - 0.5) * 2.2; return (val(q * 1.5 + 0.7) * 0.034 + val(q * 2.7 - t * 2) * 0.014) * ss(0.06, 0.34, t) + (ruido(e * 5, t * 9) - 0.5) * 0.012; };
    for (let j = 0; j < L + 2; j++) {
      const t = j / L, a = an(t), c = cx + cae(t);
      for (let i = floor(c - a - 1); i <= c + a + 1; i++) {
        const e = (i + 0.5 - c) / a, X = i + 0.5 - c; if (abs(e) > 1 || j > L - 1 + (e > 0.1 ? 1 : 0)) continue;
        const b = 0.66 - 0.06 * t, man = abs(e) > b && t > 0.09 && t < 0.7 + (e > 0 ? 0.03 : 0);
        let z = 0.05 + 0.04 * sqrt(max(0, 1 - e * e)) + pliegues(e, t), col = mez(mez('c5', '#ffffff', 0.2), 'c3', max(0, min(1, 0.1 + (ruido(i * 0.9, j * 0.9) - 0.5) * 0.3 + (ruido(i * 0.16 + 4, j * 0.1) - 0.5) * 0.5 + 0.25 * ss(0.9, 1, t))));
        if (man) { const s = (abs(e) - (1 + b) / 2) / ((1 - b) / 2); z += 0.03 * sqrt(max(0, 1 - s * s)) + 0.012 * val((t - 0.38) * 46 + e * 3) * exp(-((t - 0.38) ** 2) / 0.006); if (t > 0.66) col = mez(col, 'c2', 0.35); }
        if (abs(abs(e) - b) * a < 0.5 && t > 0.1 && t < 0.72) col = mez(col, 'c1', 0.5);
        /* collar turned over, lapels down to the first button, the edge of the front, buttons */
        const sol = 4.8 - t * 17, A = abs(X - 0.4);
        if (t < 0.28 && t > 0.03 && abs(A - sol) < 0.5) col = mez(col, 'c1', 0.6);
        else if (t < 0.26 && t > 0.05 && A < sol - 0.5) col = mez('c2', 'c1', 0.4 + t);
        if (t >= 0.26 && abs(X - 0.4) < 0.5) col = mez(col, 'c1', 0.55);
        if (t > 0.3 && t < 0.96 && round(X - 2) === 0 && j % 13 === 4) col = C('s3');
        pon(i, j + y0, col, z, 0);
      }
    }
    const bx = round(cx + 3), by = y0 + round(L * 0.3); caja(bx, by, 5, 1, 'c3'); pon(bx + 1, by - 1, 'n3'); pon(bx + 1, by - 2, 'n3'); pon(bx + 3, by - 1, 'r2');
    caja(round(cx - 7), y0 + round(L * 0.58), 6, 1, 'c3'); caja(round(cx + 3), y0 + round(L * 0.58), 6, 1, 'c3');
  }
  function llave() {
    const K = MED.llave, x = ix(K.x0), y = iy(K.h1), w = m(K.x1 - K.x0), h = m(K.h1 - K.h0), a = x + (w >> 1);
    for (let j = 0; j < y; j++) pon(a, j, mez('c3', 'c2', 0.5), 0.02, 0.2);
    for (const h0 of [1.7, 2.2, 2.7]) caja(a - 1, iy(h0), 3, 1, 's3', 0.024);
    caja(x, y, w, h, 'k2', (i, j) => K.d - (j === 0 || i === 0 || i === w - 1 || j === h - 1 ? 0.004 : 0), 0.9);
    caja(a, y + 3, 1, 2, 'c4', K.d + 0.012); pon(a, y + 5, 'c2', K.d + 0.006);
    /* where fifty years of hands looked for it in the dark */
    for (let j = -5; j < h + 5; j++) for (let i = -4; i < w + 4; i++) { if (i >= 0 && i < w && j >= 0 && j < h) continue; const k = ((y + j) * W + x + i) * 3; if (az(i, j) > 0.5 && alb[k]) { const t = 0.14 * (1 - hypot(i - w / 2, j - h / 2) / 12); for (let q = 0; q < 3; q++) alb[k + q] *= 1 - max(0, t); } }
  }
  function tacho() {
    const K = MED.tacho, s = (v) => round(((v) * CZ.s - CZ.y) / u), sx = (X) => round(((RM.VX + X * RM.K / K.z) * CZ.s - CZ.x) / u), x = sx(K.x0), w = sx(K.x1) - x, y = s(RM.VY + (RM.EYE - K.h1) * RM.K / K.z), y1 = s(RM.VY + RM.EYE * RM.K / K.z), h = y1 - y, r = (i) => 0.3 - 0.1 * ((i + 0.5) / w * 2 - 1) ** 2;
    /* the red bag for what is contagious: pedal, lid, and the plastic turned over the edge */
    for (let j = 0; j < h; j++) { const e = round(j / h * 1.6); for (let i = e; i < w - e; i++) { const tapa = j < 4, bol = j >= 4 && j < 7 + (i * 7 % 3); pon(x + i, y + j, tapa ? mez('r2', 'r3', 0.25) : bol ? 'r3' : 'r2', r(i) + (tapa ? 0.012 : bol ? 0.006 + 0.005 * (i % 3) : 0) - (j === 0 ? 0.05 : 0), bol ? 0.8 : 0.4); } }
    const a = x + (w >> 1) - 4, b = y + 13; caja(a, b, 8, 8, 'c5', null, 0.2); for (const [i, j] of [[3, 1], [4, 1], [2, 2], [5, 2], [3, 3], [4, 3], [1, 4], [3, 4], [4, 4], [6, 4], [1, 5], [2, 6], [5, 6], [6, 5]]) pon(a + i, b + j, 'k2');
    caja(x + (w >> 1) - 3, y1 - 2, 6, 2, 's1', 0.36);
  }
  function cano() {
    const K = MED.cano, y = IY(K.h), r = K.r * ppm, x1 = ix(0.87);
    for (let j = floor(y - r); j <= y + r; j++) for (let i = 0; i < x1; i++) pon(i, j, mez('c4', 'c3', ruido(i * 0.12, 3)), K.d + K.r * sqrt(max(0, 1 - ((j - y) / r) ** 2)), 0.5);
    for (const X of [-1.5, -0.6, 0.3]) caja(ix(X), floor(y - r) - 1, 2, round(2 * r) + 3, 's3', K.d + 0.035); // brackets
    caja(x1 - 2, floor(y - r) - 1, 4, round(2 * r) + 2, 'c3', K.d + 0.034, 0.4);
  }
  /* frame and fanlight; the leaf and what is behind are put on every time */
  function marco() {
    const P = MED.puerta, x0 = ix(P.x0 - P.marco), x1 = ix(P.x1 + P.marco), y0 = iy(P.banderola[1] + P.marco), yF = iy(0), a = m(P.marco), vx = ix(P.x0), vx1 = ix(P.x1), vy = iy(P.h1);
    caja(x0, y0, x1 - x0, yF - y0, (i, j) => mez('w1', 'w0', ruido(j > a && i < a ? i * 1.3 : i * 0.14, j > a && i < a ? j * 0.12 : j * 1.3) * 0.9), (i, j) => { const b = min(i, x1 - x0 - 1 - i, j); return 0.05 - (b === 0 ? 0.02 : b === 2 ? 0.008 : 0); }, 0.35);
    const b0 = iy(P.banderola[1]), b1 = iy(P.banderola[0]), c = round((vx + vx1) / 2);
    for (const [a0, a1] of [[vx, c - 1], [c + 2, vx1]]) for (let j = b0; j < b1; j++) for (let i = a0; i < a1; i++) {
      /* the same ribbed glass as the leaf; dust in the lower corners, nobody cleans up there */
      const orilla = i === a0 || j === b0 || i === a1 - 1 || j === b1 - 1, polvo = 0.22 * ss(0.55, 1, (j - b0) / (b1 - b0)) * (0.5 + nube(i * 0.2, j * 0.3));
      if (orilla) { pon(i, j, 'w0', 0.012); continue; }
      acanalado(corredor, i, j, (R, G, B) => pon(i, j, [R * (1 - polvo) + 120 * polvo, G * (1 - polvo) + 92 * polvo, B * (1 - polvo) + 52 * polvo], 0.01));
      luce(i, j, 1);
    }
    vano = { x0: vx, y0: vy, x1: vx1, y1: yF, w: vx1 - vx, h: yF - vy };
    for (let j = vy; j < yF; j++) for (let i = vx; i < vx1; i++) pon(i, j, 'w1', 0.006);
    caja(vx, yF, vx1 - vx, 1, 'a1', 0, 1);
  }
  function lampara() {
    const K = MED.tubo, e = RM.K / K.z * CZ.s / u, X = (v) => round(((RM.VX + v * RM.K / K.z) * CZ.s - CZ.x) / u), Y = (h) => round(((RM.VY + (RM.EYE - h) * RM.K / K.z) * CZ.s - CZ.y) / u);
    return { x0: X(K.x0), x1: X(K.x1), y: Y(K.h1 - 0.02), e };
  }

  /* ---------- light ---------- */
  function ilumina() {
    const n = W * H, NS = 7, K = MED.tubo, S = Array.from({ length: NS }, (_, i) => [K.x0 + (K.x1 - K.x0) * (i + 0.5) / NS, K.h0 - 0.02, RM.ZB - K.z]), TOP = 0.36;
    const B = new Float32Array(n), tmp = new Float32Array(n), r = 5;
    /* contact shadows: how much the surroundings stand out over this point */
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, c = 0; for (let k = max(0, i - r); k <= min(W - 1, i + r); k += 2) { s += Z[j * W + k]; c++; } tmp[j * W + i] = s / c; }
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { let s = 0, c = 0; for (let k = max(0, j - r); k <= min(H - 1, j + r); k += 2) { s += tmp[k * W + i]; c++; } B[j * W + i] = s / c; }
    const Q = 8, QW = Math.ceil(W / Q), QM = new Float32Array(QW * Math.ceil(H / Q));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j >> 3) * QW + (i >> 3); if (Z[j * W + i] > QM[k]) QM[k] = Z[j * W + i]; }
    const y0 = iy(0), N = MED.negatoscopio, nx0 = ix(N.x0), nx1 = nx0 + 2 * m(0.35) + 7, ny0 = iy(N.h1), ny1 = ny0 + m(0.43) + 7;
    const CT = [1, 0.9, 0.66], CA = [0.066, 0.07, 0.064], CN = [0.5, 0.62, 0.66], CD = [1, 0.66, 0.28];
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const X = (i + 0.5 - IX(0)) / ppm, h = (IY(0) - j - 0.5) / ppm, z = Z[k], piso = j >= y0 && z < 0.1;
      const gx = cla(((i < W - 1 ? Z[k + 1] : z) - (i ? Z[k - 1] : z)) * ppm / 2, -1.1, 1.1), gy = cla(((j ? Z[k - W] : z) - (j < H - 1 ? Z[k + W] : z)) * ppm / 2, -1.1, 1.1);
      let nx = -gx + NX[k], ny = -gy + NY[k], nz = 1;
      if (piso) { nx = 0; ny = 1; nz = 0.15; }
      const l = 1 / hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      let T = 0, Tf = 0, sp = 0;
      const vx = -X, vy = RM.EYE - h, vz = RM.ZB, vl = 1 / hypot(vx, vy, vz);
      for (let q = 0; q < NS; q++) {
        const [sx, sh, so] = S[q], dx = sx - X, dy = sh - h, dz = (piso ? 1.2 : so) - z, r2 = dx * dx + dy * dy + dz * dz, il = 1 / sqrt(r2), lx = dx * il, ly = dy * il, lz = dz * il, baja = ss(-0.3, 0.06, ly); // the tray over the tube keeps the light off the ceiling
        const nl = nx * lx + ny * ly + nz * lz, e = baja / (r2 + 0.5);
        Tf += max(0, lz + 0.1) * e;
        if (nl <= 0) continue;
        /* does anything stand in the way? */
        let libre = 1;
        if (!piso) {
          const d = sqrt(dx * dx + dy * dy), lim = min(d * ppm, (TOP - z) / dz * d * ppm), sube = dz / (d * ppm), ux = dx / d, uy = -dy / d;
          for (let s = 1.5; s < lim;) {
            const a = (i + ux * s + 0.5) | 0, b = (j + uy * s + 0.5) | 0;
            if (a < 0 || b < 0 || a >= W || b >= H) break;
            const o = z + sube * s + 0.004;
            if (QM[(b >> 3) * QW + (a >> 3)] < o) { s += 4; continue; }
            if (Z[b * W + a] > o) { libre = 0; break; }
            s += s < 12 ? 1 : 1.7;
          }
        }
        if (!libre) continue;
        T += nl * e;
        if (GL[k]) { const hx = lx + vx * vl, hy = ly + vy * vl, hz = lz + vz * vl, hl = 1 / hypot(hx, hy, hz), nh = max(0, (nx * hx + ny * hy + nz * hz) * hl); sp += GL[k] * Math.pow(nh, 60) * e; }
      }
      T /= NS; Tf /= NS; sp /= NS;
      const ao = cla(1 - (B[k] - z) * 9, 0.35, 1.06), tube = 2.05 * T;
      /* the light box on the wall around it, cold */
      const dN = hypot(max(nx0 - i, 0, i - nx1), max(ny0 - j, 0, j - ny1)), neg = z < 0.09 || dN > 0 ? 0.34 * exp(-dN / 13) * (0.6 + 0.4 * (dN > 0 ? 1 : 0)) : 0.05;
      /* and what comes out of the corridor, amber: always a little, a lot when the door swings */
      const dP = hypot(max(MED.puerta.x0 - X, 0), max(h - 2.2, 0) * 1.2), pas1 = exp(-dP * 2.1), am = 0.02 * exp(-dP * 1.6) + (piso && X > 0.9 ? 0.1 : 0);
      for (let c = 0; c < 3; c++) {
        const a = LIN[alb[k * 3 + c] | 0], e = EM[k];
        FIJA[k * 3 + c] = a * e + a * (1 - e) * (CA[c] * ao * (0.75 + 0.35 * ny) + CN[c] * neg + CD[c] * am);
        TUB[k * 3 + c] = e > 0.5 ? a * 0.04 : a * (1 - e) * CT[c] * (tube + 0.05 * ao) + CT[c] * sp * 0.9;
        COR[k * 3 + c] = a * (1 - e) * CD[c] * 0.3 * pas1 * ao * (piso ? 2 : 0.5 + 0.5 * abs(nx));
      }
      Tp[k] = 2.3 * Tf; Ap[k] = ao;
    }
    /* the lamp itself hangs in front of everything: tray, caps, glass, and the glow around the glass */
    const L = lampara(), tinta = (i, j, c, e = 0) => { if (i < 0 || j < 0 || i >= W || j >= H) return; const k = (j * W + i) * 3, q = C(c); for (let a = 0; a < 3; a++) { const v = LIN[q[a] | 0]; FIJA[k + a] = v * (e ? 0.16 : 0.12); TUB[k + a] = v * (e || 0.5); COR[k + a] = v * 0.02; } };
    for (let j = max(0, L.y - 26); j < L.y + 40; j++) for (let i = max(0, L.x0 - 40); i < min(W, L.x1 + 40); i++) { const d = hypot(max(L.x0 - i, 0, i - L.x1), (j - L.y) * (j < L.y ? 2.4 : 1)), g = 0.16 * exp(-d / 5) + 0.05 * exp(-d / 16); const k = (j * W + i) * 3; for (let c = 0; c < 3; c++) TUB[k + c] += CT[c] * g; }
    for (const a of [L.x0 + 12, L.x1 - 13]) for (let j = 0; j < L.y - 4; j++) tinta(a + (j & 1), j, 's3');
    for (let i = L.x0 - 3; i < L.x1 + 3; i++) { tinta(i, L.y - 4, 's6'); tinta(i, L.y - 3, 's5'); tinta(i, L.y - 2, i % 31 ? 's4' : 's2'); }
    for (const a of [L.x0 - 3, L.x1]) for (let j = -1; j < 3; j++) for (let i = 0; i < 3; i++) tinta(a + i, L.y + j, 's3');
    for (let i = L.x0; i < L.x1; i++) { tinta(i, L.y - 1, '#ffffff', 0.9); tinta(i, L.y, '#ffffff', 1.25); tinta(i, L.y + 1, '#fff3cf', 1.1); }
  }

  /* ---------- the leaf: a picture of its own, put in perspective at whatever angle it is ---------- */
  function hacerHoja() {
    const P = MED.puerta, w = round((P.x1 - P.x0) * ppm), h = round(P.h1 * ppm), px = new Uint8ClampedArray(w * h * 3), vid = new Uint8Array(w * h), zz = new Float32Array(w * h), K = (v) => round(v * ppm);
    const p = (i, j, c, z) => { if (i < 0 || j < 0 || i >= w || j >= h) return; const k = j * w + i, q = C(c); px[k * 3] = q[0]; px[k * 3 + 1] = q[1]; px[k * 3 + 2] = q[2]; if (z != null) zz[k] = z; };
    const cj = (x, y, a, b, c, z) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) p(i, j, typeof c === 'function' ? c(i - x, j - y) : c, typeof z === 'function' ? z(i - x, j - y) : z); };
    const veta = (a, b) => (i, j) => mez('w2', 'w1', cla(ruido(i * a, j * b) * 0.8 + ruido(i * a * 3, j * b * 2) * 0.35, 0, 1));
    /* t = 0 at the hinges, on the right of the opening: the picture is drawn as it is seen closed */
    cj(0, 0, w, h, veta(0.9, 0.05), 0.02);
    const st = K(0.13), tr = K(0.15), v0 = K(0.17), v1 = K(1.08), z0 = K(1.22), z1 = h - K(0.27);
    for (const j of [v1 + 1, z1 + 2]) cj(st, j, w - 2 * st, j === v1 + 1 ? z0 - v1 - 3 : K(0.05), veta(0.06, 1.1), 0.02);
    cj(st, 0, w - 2 * st, v0 - 1, veta(0.06, 1.1), 0.02);
    /* two sunk panels below the glass */
    const c = w >> 1, mo = 3;
    for (const [a, b] of [[st, c - 2], [c + 2, w - st]]) cj(a, z0, b - a, z1 - z0, (i, j) => { const e = min(i, j, b - a - 1 - i, z1 - z0 - 1 - j); return e === 0 ? 'k3' : veta(0.5, 0.06)(i + a, j); }, (i, j) => { const e = min(i, j, b - a - 1 - i, z1 - z0 - 1 - j); return e < mo ? 0.004 : e < mo + 2 ? 0.004 + (e - mo + 1) * 0.005 : 0.016; });
    /* four panes of ribbed glass */
    const b = { x0: st, x1: w - st, y0: v0, y1: v1 };
    for (let j = b.y0; j < b.y1; j++) for (let i = b.x0; i < b.x1; i++) {
      const e = min(i - b.x0, b.x1 - 1 - i, j - b.y0, b.y1 - 1 - j), cr = abs(i - c + 0.5) < 1.6 || abs(j - (b.y0 + b.y1 >> 1) + 0.5) < 1.6;
      if (e < 1) p(i, j, 'k3', 0.008); else if (e < 2 || cr) p(i, j, veta(0.4, 0.1)(i, j), 0.014); else { vid[j * w + i] = 1; zz[j * w + i] = 0.01; }
    }
    /* kick plate, and the brass where everybody pushes */
    cj(K(0.04), h - K(0.22), w - K(0.08), K(0.2), (i, j) => mez('a1', 'a0', cla(nube(i * 0.12, j * 0.3) * 1.3 - 0.2, 0, 1)), (i, j) => 0.024 - (j === 0 ? 0.002 : 0));
    const ph = K(0.28), pw = K(0.08), py = h - K(1.16); cj(K(0.03), py, pw, ph, (i, j) => (min(i, j, pw - 1 - i, ph - 1 - j) < 1 ? 'a0' : mez('a1', 'a3', 1 - ss(0.1, 1, hypot((i - pw / 2) / pw, (j - ph / 2) / ph * 1.3) * 1.5))), (i, j) => 0.026 - (min(i, j) < 1 ? 0.003 : 0));
    for (const [a, q] of [[0, 1], [0, ph - 2], [pw - 1, 1], [pw - 1, ph - 2]]) p(K(0.03) + a, py + q, 'k3');
    /* spring hinges */
    for (const y of [K(0.1), h - K(0.22)]) cj(w - K(0.05), y, K(0.05), K(0.12), (i, j) => (j % 3 ? 's4' : 's2'), 0.03);
    /* relief: lit from above and from the left, where the tube is */
    const som = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, gx = cla((zz[j * w + min(w - 1, i + 1)] - zz[j * w + max(0, i - 1)]) * ppm / 2, -0.9, 0.9), gy = cla((zz[max(0, j - 1) * w + i] - zz[min(h - 1, j + 1) * w + i]) * ppm / 2, -0.9, 0.9), l = 1 / hypot(gx, gy, 1); som[k] = cla((gx * 0.42 - gy * 0.72 + 0.62) * l / 0.62, 0.35, 1.9); }
    hoja = { w, h, px, vid, som, W: P.x1 - P.x0 };
  }

  /* ---------- the corridor, as it is seen through the opening ---------- */
  const ZC = 8;
  /* what is at window pixel i, j on the other side of the wall */
  function corredor(i, j) {
    const wx = ((i + 0.5) * u + CZ.x) / CZ.s, wy = ((j + 0.5) * u + CZ.y) / CZ.s, X = (wx - RM.VX) * ZC / RM.K, hh = RM.EYE - (wy - RM.VY) * ZC / RM.K;
    let c, L = 0.62 + 0.5 * exp(-(((X - 2.1) / 0.9) ** 2)) * ss(0.2, 2.4, hh);
    if (hh >= 0) {
      c = hh < 1.4 ? mez('t5', 't4', nube(X * 2, hh * 2) * 0.6) : mez('c5', 'a4', 0.3);
      if (abs(hh - 1.42) < 0.03) c = C('w1');
      if (hh < 0.1) c = C('s2');
      /* the door of the next room, with its number; and a bench */
      if (X > 1.5 && X < 1.62 && hh < 2.12) c = C('w1'); if (X < 1.5 && hh < 2.06) { c = mez('w2', 'w1', ruido(X * 30, hh)); if (X < 1.46 && hh > 1.2 && hh < 1.8) c = C('a3'); }
      if (X > 2.3 && X < 2.6 && hh > 1.62 && hh < 2.02) c = X > 2.33 && X < 2.57 && hh > 1.65 && hh < 1.99 ? C(hh > 1.93 ? 'b1' : ((hh * 40) | 0) % 3 === 0 && X < 2.52 ? 'c2' : 'c5') : C('w1'); // a notice, to the side: nobody wears it as a hat
      if (X > 1.9 && X < 3.2 && hh > 0.42 && hh < 0.48) c = C('w3'); if (X > 1.9 && X < 3.2 && hh > 0.62 && hh < 0.86 && ((hh * 25) | 0) % 2) c = C('w2'); if (hh < 0.42 && (abs(X - 2.0) < 0.025 || abs(X - 2.9) < 0.025)) c = C('s2');
      /* over the doors: a pipe along the wall, the ceiling, and the globe that lights the corridor */
      if (hh > 2.5) {
        const d = hypot(X - 2.36, hh - 3.0);
        L = 0.66 + 0.55 * exp(-d * 1.9) - 0.1 * ss(0.3, 0.8, nube(X * 2.2, hh * 2.6));
        if (abs(hh - 2.82) < 0.03) { c = mez('c3', 'c1', cla((2.85 - hh) / 0.06, 0, 1)); if (((X * 100) | 0) % 62 < 4) c = C('s3'); }
        if (hh > 3.27) { c = C('c4'); L = 0.5 + 0.6 * exp(-abs(X - 2.36) * 1.5); } if (hh > 3.25 && hh < 3.28) { c = C('c1'); }
        if (abs(X - 2.36) < 0.014 && hh > 3.1) { c = C('k3'); L = 1; }
        if (d < 0.13) { c = mez('#fffdf0', '#ffe6a6', cla(d / 0.13, 0, 1)); L = 1.5; } else if (hh > 3.1 && hh < 3.14 && abs(X - 2.36) < 0.06) { c = C('a1'); L = 1; }
      }
    } else {
      const z = RM.K * RM.EYE / (wy - RM.VY), Xp = (wx - RM.VX) * z / RM.K; c = (floor(Xp / 0.3) + floor(z / 0.3)) & 1 ? mez('c3', 'a3', 0.3) : mez('c1', 'a0', 0.2); L = 0.55 + 0.3 * exp(-(((Xp - 1.9) / 0.7) ** 2));
    }
    return [c[0] * L * 1.08, c[1] * L * 0.93, c[2] * L * 0.68];
  }
  function hacerPasillo() {
    const { x0, y0, w, h } = vano;
    pas = new Float32Array(w * h * 3);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 3) pas.set(corredor(x0 + i, y0 + j), k);
  }
  /* ribbed glass: every rib shows a squeezed strip of what is behind, and light runs down its back. ve(i, j): what is behind */
  function acanalado(ve, i, j, pone) {
    const r = i & 3, dx = [-2, 0, 1, 3][r], luz = [0.84, 1.0, 1.1, 0.95][r], A = ve(i + dx, j), B = ve(i + dx, j + 1), E = ve(i + dx + (r < 2 ? 1 : -1), j - 1), v = (n, mi) => ((A[n] + B[n] + E[n]) / 3 * 0.84 + mi * 0.12) * luz;
    pone(min(255, v(0, 255)), min(255, v(1, 200)), min(255, v(2, 120)));
  }

  /* ---------- everything once, when the window changes size ---------- */
  function hace(w, h, unidad) {
    W = w; H = h; u = unidad; ppm = RM.K / RM.ZB * CZ.s / u;
    const n = w * h;
    alb = new Float32Array(n * 3); Z = new Float32Array(n); GL = new Float32Array(n); EM = new Float32Array(n); NX = new Float32Array(n); NY = new Float32Array(n);
    FIJA = new Float32Array(n * 3); TUB = new Float32Array(n * 3); COR = new Float32Array(n * 3); Tp = new Float32Array(n); Ap = new Float32Array(n); out = new ImageData(w, h);
    pared(); cano(); negatoscopio(); radiador(); gases(); cartel(); reloj(); perchero(); llave(); marco(); tacho();
    ilumina(); hacerHoja(); hacerPasillo();
    antes = '';
  }
  let antes = '', base = null;
  /* S: { tube 0..1, door 0..1, deg, min: minutes of the wall clock }, gente: ImageData of the opening with whoever is in the corridor (or null) */
  function pinta(S, gente) {
    const n = W * H, k0 = `${S.tube}|${S.door.toFixed(3)}|${S.min}`;
    if (k0 !== antes) {
      antes = k0;
      base = base && base.length === n * 4 ? base : new Uint8ClampedArray(n * 4);
      for (let k = 0, a = 0; k < n; k++, a += 4) { const b = k * 3; base[a] = gam(FIJA[b] + TUB[b] * S.tube + COR[b] * S.door); base[a + 1] = gam(FIJA[b + 1] + TUB[b + 1] * S.tube + COR[b + 1] * S.door); base[a + 2] = gam(FIJA[b + 2] + TUB[b + 2] * S.tube + COR[b + 2] * S.door); base[a + 3] = 255; }
      const [cx, cy, r] = rel, mano = (e, l) => { for (let q = -1; q <= l; q += 0.5) { const a = (round(cy - cos(e) * q) * W + round(cx + sin(e) * q)) * 4; base[a] = 24; base[a + 1] = 18; base[a + 2] = 14; } };
      mano(S.min / 720 * PI * 2, r * 0.46); mano(S.min / 60 * PI * 2, r * 0.74);
    }
    const D = out.data; D.set(base);
    const th = S.deg * PI / 180, c = cos(th), s = sin(th), { x0, y0, w, h } = vano, hw = hoja.w, hh = hoja.h, cerrada = abs(S.deg) < 12;
    const gh = gente ? gente.length / 4 / w : 0, gd = gente ? gente.dentro : 0, quien = (a, b) => { if (!gente || a < 0 || a >= w || b < 0 || b >= gh) return null; const g = (b * w + a) * 4; return gente[g + 3] ? [gente[g] * (1.02 - 0.2 * gd), gente[g + 1] * (0.86 - 0.06 * gd), gente[g + 2] * (0.62 + 0.1 * gd)] : null; };
    const ve = (i, j) => { const a = cla(i, 0, w - 1), b = cla(j, 0, h - 1), q = quien(a, b); if (q) return q; const k = (b * w + a) * 3; return [pas[k], pas[k + 1], pas[k + 2]]; };
    /* through the glass of the open leaf: the corridor, or the wall it swung in front of */
    const tras = (i, j) => { if (i >= x0 && i < x0 + w && j >= y0 && j < y0 + h) return ve(i - x0, j - y0); const k = (cla(j, 0, H - 1) * W + cla(i, 0, W - 1)) * 4; return [base[k], base[k + 1], base[k + 2]]; };
    /* how far the leaf can reach on the window at this angle */
    const X = (t) => ((RM.VX + (RM.X1 - t * hoja.W * c) * RM.K / (RM.ZB - t * hoja.W * s)) * CZ.s - CZ.x) / u, xa = min(X(1), x0), xb = max(X(1), x0 + w), dentro = S.deg > 0;
    const j1 = dentro ? H : y0 + h, j0 = dentro ? 0 : y0;
    for (let i = max(0, floor(dentro ? xa : x0)); i < min(W, dentro ? Math.ceil(xb) : x0 + w); i++) {
      const px = ((i + 0.5) * u + CZ.x) / CZ.s - RM.VX, t = (RM.K * RM.X1 - px * RM.ZB) / (hoja.W * (RM.K * c - px * s)), en = t >= 0 && t <= 1, z = RM.ZB - t * hoja.W * s, q = cla(floor((1 - t) * hw), 0, hw - 1), hueco = i >= x0 && i < x0 + w;
      if (!en && !hueco) continue;
      for (let j = j0; j < j1; j++) {
        const py = ((j + 0.5) * u + CZ.y) / CZ.s - RM.VY, alto = RM.EYE - py * z / RM.K, a = (j * W + i) * 4;
        const el = gente && hueco && (gente.delante || !en || j >= y0 + h) && !(en && !gente.delante && alto >= 0) ? quien(i - x0, j - y0) : null;
        if (el) { D[a] = el[0]; D[a + 1] = el[1]; D[a + 2] = el[2]; continue; }
        if (en && z > 0.5 && alto >= 0 && alto < MED.puerta.h1) {
          const f = cla(floor((1 - alto / MED.puerta.h1) * hh), 0, hh - 1), k = f * hw + q, kk = min(H - 1, j) * W + i;
          if (hoja.vid[k]) {
            acanalado(tras, i, j, (R, G, B) => { D[a] = R; D[a + 1] = G; D[a + 2] = B; });
          } else {
            const L = (Tp[kk] * S.tube * (0.4 + 0.6 * abs(c)) + 0.05 * S.tube) * hoja.som[k], am = 0.075 + 0.1 * S.door * (1 - t) + (t > 0.975 ? 0.35 * S.door : 0);
            D[a] = gam(LIN[hoja.px[k * 3]] * (L + am)); D[a + 1] = gam(LIN[hoja.px[k * 3 + 1]] * (L * 0.9 + am * 0.8)); D[a + 2] = gam(LIN[hoja.px[k * 3 + 2]] * (L * 0.66 + am * 0.55));
          }
        } else if (hueco && j >= y0 && j < y0 + h) { const v = ve(i - x0, j - y0); D[a] = v[0]; D[a + 1] = v[1]; D[a + 2] = v[2]; }
      }
    }
    /* the rebate of the frame keeps the top of the leaf in the dark */
    if (cerrada) for (let i = x0; i < x0 + w; i++) for (let j = 0; j < 3; j++) { const a = ((y0 + j) * W + i) * 4; for (let q = 0; q < 3; q++) D[a + q] *= 0.45 + j * 0.18; }
    /* light under the door */
    if (cerrada) for (let i = x0 + 1; i < x0 + w - 1; i++) { const a = ((y0 + h - 1) * W + i) * 4; D[a] = 226; D[a + 1] = 168; D[a + 2] = 84; }
    return out;
  }
  return { hace, pinta, get vano() { return vano; }, get lampara() { return lampara(); }, ve: { radio, tonoPlaca } };
})();
