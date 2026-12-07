/* ================= the counter and the console under the window (game units) =================
   What is fixed (boards, steel lip with the slot, green pad) is one picture behind everything. What moves when it is
   touched (telephone, call box, mate) is a strip of its own, redrawn only when its state changes. */
const CON = { Y: 784, H: 116, TOP: 816 };

/* ---------- the internal telephone from above: amber body, black handset lying along its left side, keys, one lamp ----------
   (x, y): top left corner. The coiled cord leaves the near end of the handset and goes into the body, always in one piece. */
function pxTelefono(x, y, q, st = {}) {
  const s = (n) => Math.round(n / q) * q, up = st.up === 2, hov = st.up === 1, W = 46 * q, H = 33 * q, L = [];
  x = s(x); y = s(y);
  const R = (c, a, b, w, h, o) => L.push([c, pxR(x + a * q, y + b * q, w * q, h * q), o || {}]);
  /* shadow and body: a slab with its corners cut, lighter at the back edge, its front edge in shade */
  R('k2', 2, 2, 46, 33, { a: 0.65 });
  R('k0', 1, 0, 44, 33); R('k0', 0, 1, 46, 31);
  R('a1', 1, 1, 44, 31); R('a2', 1, 1, 44, 28); R('a3', 2, 1, 42, 1); R('a3', 1, 2, 1, 26); R('a0', 1, 31, 44, 1); R('a1', 44, 2, 1, 27);
  /* the bed of the handset, sunk in the body, with its two pads and the hook between them */
  R('a0', 3, 3, 13, 27); R('f0', 4, 4, 11, 25); R('k2', 5, 5, 9, 8); R('k2', 5, 20, 9, 8); R('k3', 6, 6, 7, 6); R('k3', 6, 21, 7, 6);
  R(up ? 's5' : 's3', 8, 15, 3, 3); if (up) R('s6', 8, 15, 3, 1);
  /* card with the extension, lamp */
  R('a0', 19, 3, 18, 6); R('c5', 20, 4, 16, 4); for (const [a, w] of [[21, 5], [27, 3], [31, 4]]) R('c1', a, 5, w, 1); R('c2', 21, 7, 9, 1);
  R('a0', 39, 3, 5, 6); R(up ? 'r3' : 'r0', 40, 4, 3, 4); if (up) { R('c5', 40, 4, 1, 1); R('r2', 41, 7, 2, 1); } else R('r1', 40, 4, 1, 1);
  /* keypad */
  R('a0', 19, 11, 25, 19); R('k2', 20, 12, 23, 17);
  for (let f = 0; f < 4; f++) for (let c = 0; c < 3; c++) {
    const a = 21 + c * 7, b = 13 + f * 4, n = f * 3 + c, on = st.dial && Math.floor(st.dial / 24) === n % 5;
    R(on ? 'a4' : 'c5', a, b, 6, 3); R(on ? 'a3' : 'c2', a, b + 2, 6, 1); R(on ? 'a1' : 'c0', a + 2, b, 2, 1);
  }
  /* coiled cord: a row of loops seen from above, from the near end of the handset to the side of the body */
  const rulo = (pts) => pts.forEach(([a, b], i) => { R('k0', a, b, 3, 3); R('k3', a, b, 2, 1); R(i % 2 ? 's1' : 'k2', a + 1, b + 1, 1, 1); });
  if (up) rulo([[-2, 26], [-4, 25], [-6, 24], [-8, 22], [-10, 20], [-11, 18], [-12, 16], [-12, 13], [-12, 10], [-12, 7], [-13, 4], [-13, 1], [-14, -2], [-14, -5]]);
  else {
    rulo([[-2, 27], [-4, 28], [-6, 29], [-8, 29], [-10, 28], [-12, 26], [-13, 24], [-13, 22], [-13, 19], [-13, 17], [-12, 15], [-10, 13], [-8, 12], [-6, 12], [-4, 13], [-2, 14]]);
    /* handset: two cups and a narrower grip, rounded, with the light of the tube along its back */
    const dx = hov ? -1 : 0, dy = hov ? -1 : 0, M = (c, a, b, w, h, o) => R(c, a + dx, b + dy, w, h, o), so = hov ? 3 : 2;
    for (const [a, b, w, h] of [[3, 2, 13, 10], [5, 10, 9, 13], [3, 21, 13, 10]]) R('k2', a + so, b + so - 1, w, h, { a: 0.55 });
    for (const b of [1, 21]) { M('k0', 4, b, 11, 11); M('k0', 3, b + 1, 13, 9); M('k1', 4, b + 1, 11, 9); M('s0', 5, b + 1, 9, 8); M('s1', 5, b + 2, 1, 5); M('s2', 6, b + 1, 6, 1); }
    M('k0', 5, 11, 9, 11); M('k1', 6, 10, 7, 13); M('s0', 7, 9, 5, 15); M('s1', 7, 9, 1, 15); M('s3', 7, 13, 1, 6); M('s4', 6, 2, 2, 1); M('s4', 6, 22, 2, 1);
  }
  return L;
}
/* ---------- the key of the corner: a steel plate, a round amber key with a question mark, and the card under it. st: 0 off, 1 ready, 2 lit and sunk ---------- */
function pxLlave(q, w, h, st) {
  const s = (n) => Math.round(n / q) * q, W = s(w) - 2 * q, H = s(h) - 2 * q, cx = s(W / 2), cy = s(26), A = [['s1', 's3', 's4'], ['a0', 'a2', 'a3'], ['a1', 'a3', 'a4']][st], d = st === 2 ? q : 0, L = [];
  L.push(['k2', pxR(2 * q, 2 * q, W, H), { a: 0.6 }], ['s0', pxR(0, 0, W, H)], ['s2', pxR(q, q, W - 2 * q, H - 2 * q)], ['s4', pxR(q, q, W - 2 * q, q)], ['s1', pxR(q, H - 2 * q, W - 2 * q, q)]);
  for (const a of [2 * q, W - 3 * q]) for (const b of [3 * q, H - 4 * q]) L.push(['s5', pxR(a, b, q, q)]);
  L.push(['s0', pxE(cx, cy, 22)], ['s3', pxE(cx + q * 0.5, cy + q, 21)], ['k0', pxE(cx, cy, 19.6)]);
  if (st !== 2) L.push(['k0', pxE(cx + q, cy + 2 * q, 18)]);
  L.push([A[0], pxE(cx, cy + d, 17.6)], [A[1], pxE(cx - q * 0.5 + d * 0.5, cy - q * 0.5 + d, 15.6)]);
  const p = (a, b, c, e) => L.push([st ? 'k2' : 's1', pxR(cx + a * q, cy + d + b * q, c * q, e * q)]);
  p(-3, -4, 2, 2); p(-2, -5, 4, 2); p(1, -4, 2, 4); p(-1, -1, 3, 2); p(-1, 0, 2, 2); p(-1, 3, 2, 2);
  L.push(['s0', pxR(s(15), s(50), s(30), H - s(50) - 3 * q)], [st ? 'c5' : 'c3', pxR(s(15) + q, s(50) + q, s(30) - 2 * q, H - s(50) - 5 * q)]);
  return L;
}
/* the mate from above: a ring of metal, the yerba wet on the side of the straw */
function pxMateArriba(x, y, q, st = {}) {
  const l = st.mate ? q : 0, L = [];
  L.push([null, pxE(x - 5, y + 6, 27, 25), { s: 'w0', w: q }], ['k2', pxE(x + 2 * q + l, y + 3 * q + l, 27), { a: 0.7 }]);
  y -= l;
  L.push(['k3', pxE(x, y, 27)], ['w0', pxE(x - q * 0.5, y - q * 0.5, 25.4)], ['w1', `M${x - 24} ${y + 4} A24 24 0 0 1 ${x + 2} ${y - 24} L${x + 2} ${y - 20} A20 20 0 0 0 ${x - 20} ${y + 4}Z`]);
  L.push(['k1', pxE(x, y, 20.6)], ['s3', pxE(x, y, 19.6)], ['s6', `M${x - 19} ${y + 2} A19 19 0 0 1 ${x + 4} ${y - 19} L${x + 3} ${y - 15} A15 15 0 0 0 ${x - 15} ${y + 2}Z`], ['s1', pxE(x + q * 0.5, y + q * 0.5, 15.4)], ['g1', pxE(x, y, 14.6)]);
  for (let k = 0; k < 34; k++) { const a = k * 2.4, r = 1.6 + (k % 12) * 1.05; L.push([['g3', 'g2', 'g4', 'g0'][k % 4], pxR(x - 3 + Math.cos(a) * r * 0.8, y + 1 + Math.sin(a) * r, q, q)]); }
  L.push(['t0', pxE(x + 6, y - 3, 6.4, 7)], ['g0', pxE(x + 5, y - 2, 4, 5)], ['c4', pxR(x + 1, y + 2, q, q)]);
  L.push([null, `M${x + 6} ${y - 4} L${x + 31} ${y - 27}`, { s: 'k1', w: 3.4 * q, cap: 'butt' }], [null, `M${x + 6} ${y - 4} L${x + 30} ${y - 26}`, { s: 's4', w: 2 * q, cap: 'butt' }], [null, `M${x + 5} ${y - 5} L${x + 29} ${y - 27}`, { s: 's6', w: 0.8 * q, cap: 'butt' }], [null, `M${x + 26} ${y - 22} L${x + 33} ${y - 29}`, { s: 'a3', w: 2.6 * q, cap: 'butt' }]);
  return L;
}
/* ---------- the strip, from above: clock let into the wood, mate, call button, telephone (local units: y 0 is game y 784) ---------- */
function consolaCosas(q, st) {
  const L = [], y0 = CON.TOP - CON.Y, H = CON.H, s = (n) => Math.round(n / q) * q;
  L.push(['w1', pxR(0, y0, 640, H - y0)], ['k2', pxR(0, y0, 640, q)], ['w0', pxR(0, y0 + q, 640, q)], ['w0', pxR(0, H - q, 640, q)]);
  for (const [x, y, w] of [[126, 8, 40], [196, 22, 24], [410, 10, 50], [430, 60, 44], [140, 74, 60], [604, 30, 30], [2, 40, 8], [300, 76, 70]]) L.push(['w0', pxR(s(x), s(y0 + y), s(w), q)], ['w2', pxR(s(x + 12), s(y0 + y) + 3 * q, s(w * 0.6), q)]);
  L.push(['s4', pxR(14, y0 + 13, 108, 58)], ['s1', pxR(13, y0 + 12, 108, 58)], ['s2', pxR(14, y0 + 13, 106, 56)], ['s4', pxR(14, y0 + 13, 106, q)], ['s0', pxR(20, y0 + 18, 94, 44)], ['k0', pxR(22, y0 + 20, 92, 40)], ['s3', pxR(20, y0 + 62, 94, q)]);
  for (const x of [16, 118 - q]) L.push(['s5', pxR(x, y0 + 15, q, q)], ['s5', pxR(x, y0 + 65, q, q)]);
  L.push(pxMateArriba(s(170), s(y0 + 45), q, st));
  /* call button: a steel plate screwed to the wood, a round key that sinks */
  { const x = s(222), y = s(y0 + 14), W = s(178), h = s(54), on = st.prox, dn = st.proxDown, A = on ? (st.proxLit ? ['a0', 'a3', 'a4'] : ['a0', 'a2', 'a3']) : ['s1', 's3', 's4'], cx = x + s(34), cy = y + s(27);
    L.push(['k2', pxR(x + 2 * q, y + 2 * q, W, h), { a: 0.6 }], ['s1', pxR(x, y, W, h)], ['s2', pxR(x + q, y + q, W - 2 * q, h - 2 * q)], ['s4', pxR(x + q, y + q, W - 2 * q, q)]);
    for (const [a, b] of [[3 * q, 3 * q], [W - 4 * q, 3 * q], [3 * q, h - 4 * q], [W - 4 * q, h - 4 * q]]) L.push(['s5', pxR(x + a, y + b, q, q)]);
    L.push(['s0', pxE(cx, cy, 23)], ['s3', pxE(cx + q * 0.5, cy + q, 22)], ['k0', pxE(cx, cy, 20.5)]);
    if (!dn) L.push(['k0', pxE(cx + 2 * q, cy + 2 * q, 18)]);
    L.push([A[0], pxE(cx, cy, 18.4)], [A[1], pxE(cx - (dn ? 0 : q * 0.5), cy - (dn ? 0 : q * 0.5), dn ? 16 : 16.4)], [A[2], `M${cx - 13} ${cy - 1} A13 13 0 0 1 ${cx + 1} ${cy - 13} L${cx + 1} ${cy - 9} A9 9 0 0 0 ${cx - 9} ${cy - 1}Z`]);
    L.push(['s0', pxR(x + s(68), y + s(13), s(100), s(30))], ['c5', pxR(x + s(68) + q, y + s(13) + q, s(100) - 2 * q, s(30) - 2 * q)], ['c3', pxR(x + s(68) + q, y + s(43) - 2 * q, s(100) - 2 * q, q)]);
  }
  L.push(pxTelefono(506, y0 + 7, q, st));
  return L;
}
const CONSOLA = (() => {
  const cv = document.createElement('canvas');
  cv.className = 'px'; cv.id = 'consolaPx';
  $('consola').prepend(cv);
  let last = '', tick = 0;
  function frame(now) {
    const tel = $('tel'), px = $('btnProx');
    tick++;
    const st = { up: ui.tel ? 2 : tel.matches(':hover') ? 1 : 0, dial: tel.classList.contains('discando') ? (tick % 5) * 24 : 0, mate: $('mate').matches(':hover') ? 1 : 0,
      prox: !px.disabled, proxLit: px.classList.contains('llama') ? Math.floor(now / 500) % 2 : px.matches(':hover') ? 1 : 0, proxDown: px.matches(':active') ? 1 : 0 };
    const key = JSON.stringify(st) + PX.u;
    if (key === last) return;
    last = key;
    PX.render(cv, 640, CON.H, (g, sc) => PX.paint(g, consolaCosas(1 / sc, st), sc));
  }
  return { frame };
})();

/* ---------- the desk: boards on the right, the steel lip with its slot and the green pad under the window ---------- */
function mesaFondo(q, W) {
  const L = [], B = Math.round(150 / q) * q, s = (n) => Math.round(n / q) * q;
  L.push(['w1', pxR(640, 0, W - 640, 900)]);
  for (let j = 0; j * B < 900; j++) {
    const y = j * B;
    for (let i = 0; i < 18; i++) { const r = (i * 7919 + j * 104729) % 1000, r2 = (i * 3571 + j * 7127) % 1000; L.push([r % 3 ? 'w0' : 'w2', pxR(640 + s((r / 1000) * (W - 640)), y + s(8 + (r2 / 1000) * (B - 16)), s(40 + (r2 % 7) * 34), q)]); }
    L.push(['k3', pxR(640, y, W - 640, q)], ['w2', pxR(640, y + q, W - 640, q)]);
  }
  L.push(['k2', pxR(640, 0, 2 * q, 900)]);
  /* mat */
  const mx = 640 + s(16), my = s(14), mw = s(W - 640 - 78), mh = s(872);
  L.push(['w2', pxR(mx - q, my - q, mw + 3 * q, mh + 3 * q)], ['k1', pxR(mx - q, my - q, mw + 2 * q, mh + 2 * q)], ['h0', pxR(mx, my, mw, mh)], ['h1', pxR(mx, my, mw, q)], ['h1', pxR(mx, my, q, mh)], ['k2', pxR(mx, my + mh - q, mw, q)], ['k2', pxR(mx + mw - q, my, q, mh)]);
  /* grain, scratches and the seam all the way round */
  for (let i = 0; i < 620; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, b2 = Math.sin(i * 78.233) * 24634.6345, r = a - Math.floor(a), t = b2 - Math.floor(b2); L.push([i % 5 ? 'k2' : 'h1', pxR(mx + s(r * (mw - 12) + 6), my + s(t * (mh - 12) + 6), i % 7 ? q : 2 * q, q)]); }
  for (const [x, y, w, v] of [[0.12, 0.3, 60, 1], [0.5, 0.12, 110, 1], [0.64, 0.62, 80, 1], [0.3, 0.82, 130, 1], [0.82, 0.4, 50, 1], [0.44, 0.5, 44, 0], [0.2, 0.6, 30, 0]]) for (let i = 0; i < w / 6; i++) L.push(['h1', pxR(mx + s(x * mw + i * 6), my + s(y * mh + (v ? i * 1.1 : -i * 3)), 2 * q, q)]);
  const d = 5 * q, paso = 6 * q;
  for (let x = mx + d; x < mx + mw - d; x += paso) L.push(['h2', pxR(x, my + d, 3 * q, q)], ['h2', pxR(x, my + mh - d - q, 3 * q, q)]);
  for (let y = my + d; y < my + mh - d; y += paso) L.push(['h2', pxR(mx + d, y, q, 3 * q)], ['h2', pxR(mx + mw - d - q, y, q, 3 * q)]);
  /* steel lip, worn in the middle by everything that was ever passed over it */
  const a = s(WIN_H), b = s(MOSTR_Y), c = s(LINEA_Y);
  L.push(['s2', pxR(0, a, 640, b - a)], ['s5', pxR(0, a, 640, q)], ['s3', pxR(0, a + q, 640, 2 * q)], ['s3', pxR(s(120), a + 3 * q, s(400), q)], ['s3', pxR(s(180), a + 5 * q, s(280), q)], ['s1', pxR(0, b - 2 * q, 640, 2 * q)], ['s0', pxR(0, b, 640, q)]);
  for (const [x, y, w] of [[60, 14, 34], [86, 26, 60], [500, 12, 50], [540, 24, 26], [470, 30, 40]]) L.push(['s1', pxR(s(x), a + s(y), s(w), q)]);
  L.push(['s1', pxR(s(188), a + s(12), s(264), s(16))], ['s4', pxR(s(188), a + s(28), s(264), q)], ['k0', pxR(s(192), a + s(15), s(256), s(10))]);
  for (const x of [20, 616]) L.push(['s4', pxR(s(x), a + s(18), 2 * q, 2 * q)], ['s1', pxR(s(x) + q, a + s(18) + q, q, q)]);
  /* pad */
  L.push(['s1', pxR(0, b + q, 640, c - b)], ['s2', pxR(0, b + q, 2 * q, c - b)], ['t1', pxR(s(10), b + s(8), s(620), c - b - s(16))], ['t0', pxR(s(10), b + s(8), s(620), 2 * q)], ['t0', pxR(s(10), b + s(8), q, c - b - s(16))], ['t3', pxR(s(10), c - s(8) - q, s(620), q)]);
  for (const [x, y, w] of [[120, 60, 90], [300, 140, 140], [80, 190, 60], [430, 40, 70], [470, 200, 110], [220, 96, 40], [540, 120, 50]]) L.push(['t2', pxR(s(x), b + s(y), s(w), q)]);
  L.push([null, pxE(s(96), b + s(176), 26, 24), { s: 't0', w: q, a: 0.8 }]);
  return L;
}
const MESA = (() => {
  const holder = document.createElement('div');
  holder.id = 'mesaPx';
  let w = 0;
  function fit() {
    const W = Math.ceil(parseFloat(game.style.getPropertyValue('--w')) || 1600);
    if (!holder.isConnected) game.prepend(holder);
    if (W === w) return;
    w = W;
    PX.mount(holder, W, 900, (g, sc) => PX.paint(g, mesaFondo(1 / sc, W), sc));
  }
  return { fit };
})();
