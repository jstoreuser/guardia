/* ================= the rubber stamps, seen from above like everything that lies on the desk =================
   A steel tray comes out of the right edge. Each stamp rests on its own ink pad: when it leaves, the wet pad shows. */
const TINTAS = { alta: ['b0', 'b1', 'b2', 'b3'], obs: ['f0', 'a0', 'a1', 'a2'], pase: ['r0', 'r1', 'r2', 'r3'] };
const SELLO_W = 124, SELLO_H = 112;
/* the block from above: turned knob at the back, the card that says what it is at the front */
function pxSello(cls, q) {
  const T = TINTAS[cls], s = (n) => Math.round(n / q) * q, W = s(SELLO_W), H = s(SELLO_H), kx = s(W / 2), ky = s(32);
  const anillo = (r, c) => [c, pxE(kx, ky, r)];
  return [
    /* rubber, a hair wider than the wood */
    [T[2], pxR(0, q, W, H - q)], [T[1], pxR(0, H - 2 * q, W, 2 * q)], [T[3], pxR(0, q, q, H - 2 * q)],
    /* wooden block */
    ['k2', pxR(q, 0, W - 2 * q, H - 2 * q)], ['w1', pxR(2 * q, q, W - 4 * q, H - 5 * q)], ['w3', pxR(2 * q, q, W - 4 * q, q)], ['w2', pxR(2 * q, 2 * q, q, H - 6 * q)], ['w0', pxR(2 * q, H - 5 * q, W - 4 * q, q)], ['w0', pxR(W - 3 * q, 2 * q, q, H - 6 * q)],
    ...[[0.16, 7, 0.3], [0.7, 12, 0.18], [0.1, 22, 0.14], [0.78, 25, 0.12], [0.14, 38, 0.1], [0.8, 41, 0.1]].map(([x, y, w]) => ['w0', pxR(s(W * x), s(y), s(W * w), q)]),
    /* the knob: shadow on the wood, brass collar, turned wood with its rings, and where the palm has polished it */
    ['k3', pxE(kx + 2 * q, ky + 3 * q, 27)], anillo(27, 'k2'), anillo(25, 'a0'), ['a2', `M${kx - 24} ${ky - 4} A24 24 0 0 1 ${kx - 2} ${ky - 24} L${kx - 2} ${ky - 20} A20 20 0 0 0 ${kx - 20} ${ky - 4}Z`],
    anillo(21.5, 'k2'), anillo(20, 'w1'), ['w2', pxE(kx - q, ky - q, 16)], ['w0', pxE(kx, ky, 12)], ['w2', pxE(kx - q * 0.5, ky - q * 0.5, 10)], ['w3', pxE(kx - 2 * q, ky - 2 * q, 6.4)], ['w4', pxR(kx - 4 * q, ky - 4 * q, 2 * q, q)],
    /* the card */
    ['k2', pxR(4 * q, s(60), W - 8 * q, H - s(60) - 4 * q)], ['c5', pxR(5 * q, s(60) + q, W - 10 * q, H - s(60) - 6 * q)], ['c3', pxR(5 * q, H - 6 * q, W - 10 * q, q)],
  ];
}
/* the tray: one hollow per stamp with its pad of wet felt */
function pxBandeja(q, w, h, sellos, x0, paso) {
  const s = (n) => Math.round(n / q) * q, L = [];
  L.push(['s1', pxR(0, 0, w, h)], ['s2', pxR(0, q, w, h - 4 * q)], ['s5', pxR(0, q, w, q)], ['s3', pxR(0, 2 * q, w, q)], ['s0', pxR(0, h - 2 * q, w, 2 * q)], ['s3', pxR(0, q, q, h - 4 * q)]);
  for (const [x, y, l] of [[30, 10, 60], [230, 14, 90], [420, 9, 44], [610, 13, 80], [120, h - 14, 70], [500, h - 12, 110]]) L.push(['s1', pxR(s(x), s(y), s(l), q)]);
  sellos.forEach((S, i) => {
    const T = TINTAS[S.cls], x = s(x0 + i * paso - SELLO_W / 2) - 2 * q, y = s(22) - 2 * q, W = s(SELLO_W) + 4 * q, H = s(SELLO_H) + 4 * q;
    L.push(['s4', pxR(x, y + q, W, H)], ['s0', pxR(x, y, W, H)], [T[0], pxR(x + q, y + 2 * q, W - 2 * q, H - 3 * q)], [T[1], pxR(x + 2 * q, y + 3 * q, W - 4 * q, H - 5 * q)]);
    /* the felt is more worn where the rubber lands */
    for (let k = 0; k < 70; k++) { const r = ((k * 7919 + i * 131) % 997) / 997, t = ((k * 3571 + i * 577) % 991) / 991; L.push([k % 3 ? T[0] : T[2], pxR(x + s(8 + r * (W - 20)), y + s(8 + t * (H - 18)), k % 4 ? q : 2 * q, q)]); }
  });
  for (const x of [8, w - 14]) for (const y of [8, h - 16]) L.push(['s5', pxR(s(x), s(y), 2 * q, 2 * q)], ['s0', pxR(s(x) + q, s(y) + q, q, q)]);
  return L;
}
/* ---------- what it leaves on the paper: the size of the rubber, the frame in art squares, the words on the letters' own grid ---------- */
function goma(S) {
  const T = TINTAS[S.cls], p = Math.max(1, Math.round(PX.u * KS * devicePixelRatio)), n = LETRA * KS * devicePixelRatio / 18.667, W = Math.round(SELLO_W / PX.u) * p, H = Math.round(SELLO_H / PX.u) * p, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }), chica = `${18.667 * n}px "Jersey 10"`, grande = `${26.667 * n}px "Jersey 15"`, lin = S.t.split(' ');
  g.fillStyle = PXPAL[T[1]];
  const marco = (d, e) => { g.fillRect(d + p, d, W - 2 * (d + p), e); g.fillRect(d + p, H - d - e, W - 2 * (d + p), e); g.fillRect(d, d + p, e, H - 2 * (d + p)); g.fillRect(W - d - e, d + p, e, H - 2 * (d + p)); };
  marco(0, 2 * p);
  g.font = grande;
  const f = Math.max(...lin.map((t) => g.measureText(t).width)) <= W - 4 * p ? grande : chica, ch = 10 * n, cg = f === grande ? 15 * n : ch, filas = [[chica, S.pase ? 'Pase a' : 'Guardia', ch], ...lin.map((t) => [f, t, cg]), [chica, S.hora, ch]];
  const aire = (H - 4 * p - filas.reduce((a, x) => a + x[2], 0)) / (filas.length + 1);
  let y = 2 * p;
  for (const [fu, t, c] of filas) { y += aire + c; g.font = fu; g.fillText(t, Math.round((W - g.measureText(t).width) / 2), Math.round(y)); }
  /* no greys, and the hand never presses evenly: one corner takes less ink, and the rubber has its pores */
  const im = g.getImageData(0, 0, W, H), d = im.data, se = Math.floor(Math.random() * 1e6), az = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + se) * 43758.5453; return v - Math.floor(v); }, flojo = Math.random() < 0.5 ? 0 : W;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (j * W + i) * 4, lejos = 1 - Math.hypot((i - flojo) / W, (j - H) / H);
    d[o + 3] = d[o + 3] > 110 && az(Math.floor(i / p), Math.floor(j / p)) > 0.035 + Math.max(0, lejos) ** 3 * 0.3 ? 255 : 0;
  }
  g.putImageData(im, 0, 0);
  cv.className = 'goma';
  cv.style.width = `${W / KS / devicePixelRatio}px`; cv.style.height = `${H / KS / devicePixelRatio}px`;
  return cv;
}
/* ---------- the filing drawer, pulled out of the cabinet and looked at from above its front ----------
   Two steel sides with their rails, the dark bottom, and at the near end the front with its pull and its card. */
const CAJA = { y: 236, w: 428, h: 612, frente: 84, paso: 41, lado: 20 };
function pxCajon(q, w, h) {
  const s = (n) => Math.round(n / q) * q, l = s(CAJA.lado), L = [['s0', pxR(0, 0, w, h)], ['k2', pxR(l, 2 * q, w - 2 * l, h)]];
  for (let y = s(14), i = 0; y < h; y += s(CAJA.paso), i++) L.push(['k3', pxR(l + 2 * q, y, w - 2 * l - 4 * q, q)], ['k1', pxR(l + 2 * q, y + q, w - 2 * l - 4 * q, 2 * q)]);
  for (const x of [0, w - l]) L.push(['s2', pxR(x + q, q, l - 2 * q, h)], ['s4', pxR(x + q, q, q, h)], ['s1', pxR(x + l - 4 * q, q, 2 * q, h)], ['s5', pxR(x + 3 * q, q, q, h)]);
  L.push(['s1', pxR(l, 0, w - 2 * l, 3 * q)], ['s3', pxR(l, q, w - 2 * l, q)]);
  return L;
}
function pxCajonFrente(q, w, h) {
  const s = (n) => Math.round(n / q) * q, cx = s(w / 2), L = [['s0', pxR(0, 0, w, h)], ['s4', pxR(q, q, w - 2 * q, 3 * q)], ['s5', pxR(q, q, w - 2 * q, q)], ['g1', pxR(q, 4 * q, w - 2 * q, h - 6 * q)], ['g2', pxR(2 * q, 5 * q, w - 4 * q, h - 9 * q)], ['g3', pxR(2 * q, 5 * q, w - 4 * q, q)]];
  for (const [x, y, n] of [[26, 30, 40], [330, 52, 50], [60, 64, 26], [300, 24, 22]]) L.push(['g1', pxR(s(x), s(y), s(n), q)]);
  /* card in its frame, and the pull */
  L.push(['s1', pxR(cx - s(74), s(18), s(148), s(32))], ['s4', pxR(cx - s(74) + q, s(18) + q, s(148) - 2 * q, s(32) - 2 * q)], ['c5', pxR(cx - s(74) + 3 * q, s(18) + 3 * q, s(148) - 6 * q, s(32) - 5 * q)]);
  L.push(['k2', pxR(cx - s(46), s(60) + 2 * q, s(96), s(12)), { a: 0.7 }], ['s1', pxR(cx - s(48), s(58), s(96), s(13))], ['s4', pxR(cx - s(48) + q, s(58) + q, s(96) - 2 * q, 2 * q)], ['s3', pxR(cx - s(48) + q, s(58) + 3 * q, s(96) - 2 * q, s(5))]);
  return L;
}
