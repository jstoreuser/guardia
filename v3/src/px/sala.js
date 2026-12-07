/* ================= the consulting room =================
   Same perspective as the game's floor plan (metres -> world pixels), so figures land where the logic puts them.
   World -> stage: x * CZ.s - CZ.x, y * CZ.s - CZ.y. The frame is tight on whoever sits at the counter. Lists marked "world"
   go inside that transform; the rest are in stage units. */
const CZ = { s: 1.2, x: 552.6, y: 177, W: 640, H: 512 };
const RM = { K: 687.5, VX: 720, VY: 410, EYE: 1.2, ZB: 5.5, X0: 1.0, X1: 2.12, DH: 2.2 };
const RP = (X, h, z = RM.ZB) => [RM.VX + X * RM.K / z, RM.VY + (RM.EYE - h) * RM.K / z];
const WQ = (Xa, ha, Xb, hb, z) => pxPG([RP(Xa, hb, z), RP(Xb, hb, z), RP(Xb, ha, z), RP(Xa, ha, z)]);

/* the patient's chair, 44 cm wide and 96 to the top of its back: what the window shows of it is the bowed rail, the posts and the
   spindles. Every bar is round: light on its left, dark on its right (world, at the chair spot) */
const SILLA_H = 0.96;
function salaSilla(q, z) {
  const A = RP(-0.24, SILLA_H, z), B = RP(0.2, 0.5, z), e = RM.K / z, s = (n) => Math.round(n / q) * q, x0 = s(A[0]), w = s(B[0] - A[0]), L = [], y0 = A[1], alto = s(0.062 * e), comba = 0.012 * e, n = Math.round(w / q);
  const barra = (x, y, an, l, T = ['w0', 'w1', 'w2', 'w2', 'w1', 'w1', 'w0', 'k3']) => { const m = Math.max(3, Math.round(an / q)); for (let i = 0; i < m; i++) L.push([T[Math.min(7, Math.floor((i + 0.5) / m * 8))], pxR(x + i * q, y, q, l)]); };
  for (let i = 0; i < 5; i++) { const x = x0 + s(w * (0.16 + i * 0.17) - 0.009 * e); barra(x, y0 + alto - 2 * q, 0.018 * e, 300); L.push(['k3', pxR(x, y0 + alto, s(0.018 * e), 2 * q)]); }
  /* turned posts, with a ring */
  for (const x of [x0, x0 + w - s(0.034 * e)]) { barra(x, y0 + alto * 0.5, 0.034 * e, 320); const y = s(y0 + alto + 0.07 * e); L.push(['w3', pxR(x - q, y, s(0.034 * e) + 2 * q, q)], ['w1', pxR(x - q, y + q, s(0.034 * e) + 2 * q, 2 * q)], ['k3', pxR(x - q, y + 3 * q, s(0.034 * e) + 2 * q, q)]); }
  /* the rail, polished in the middle by every back that leaned on it */
  for (let i = -2; i < n + 2; i++) {
    const t = (i + 0.5) / n * 2 - 1, y = s(y0 - comba * (1 - t * t)), x = x0 + i * q, pul = Math.abs(t) < 0.45 + 0.08 * Math.sin(i * 1.7), punta = i < 0 || i >= n, d = punta ? 2 * q : 0;
    L.push([pul ? 'w3' : 'w2', pxR(x, y + d, q, q)], [pul ? 'w2' : 'w1', pxR(x, y + q + d, q, q)], ['w1', pxR(x, y + 2 * q + d, q, alto - 4 * q - d)], ['w0', pxR(x, y + s(alto * 0.62), q, alto - s(alto * 0.62) - d)], ['k3', pxR(x, y + alto - q - d, q, q)]);
  }
  for (const [a, l, h] of [[0.12, 0.2, 0.42], [0.55, 0.28, 0.6], [0.3, 0.14, 0.7]]) L.push(['w0', pxR(x0 + s(w * a), y0 + s(alto * h), s(w * l), q)]);
  return L;
}
const tramo = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/* ---------- the curtain ----------
   One strip of cloth with a fixed number of folds. e: where its free edge is; p: how the folds share the width
   (over 1 they are bunched towards the rail's start, under 1 towards the free edge). The same cloth is drawn gathered
   by the camera and moving by the curtain's own canvas. */
const TELA = { N: 13, COL: ['t1', 't2', 't3', 't4', 't5', 't6', 't5', 't4', 't3', 't2'] };
function telaTono(x, e, p) {
  const t = Math.pow(Math.min(1, Math.max(0, x / e)), 1 / p), f = t * TELA.N, i = Math.floor(f), k = f - i, w = 0.86 + 0.14 * (((i * 7) % 5) / 4);
  return TELA.COL[Math.min(9, Math.floor(k * 10 * w))];
}
const CORT = { W: 54, TIE: 286 };
/* gathered at the left edge, with the plate that says where it leads (stage units) */
function salaCortina(q, st = {}) {
  const L = [], n = Math.round(CORT.W / q), dy = st.plateDown ? 2 * q : 0, tie = CORT.TIE, pl = [3, 5, 4, 6, 4, 5], cs = ['t2', 't4', 't5', 't4', 't3', 't2'];
  L.push(['s2', pxR(0, 6, 190, 2 * q)], ['s4', pxR(0, 6, 190, q)]);
  for (let i = 0, f = 0, k = 0; i < n; i++) { L.push([cs[Math.floor((k / pl[f % 6]) * 5)], pxR(i * q, 6 + 2 * q, q, CZ.H)]); if (++k >= pl[f % 6]) { k = 0; f++; L.push(['s5', pxR(i * q, 6, q, 3 * q)]); } }
  L.push(['k2', pxR(n * q, 6 + 2 * q, q, CZ.H)]);
  L.push(['c1', pxR(0, tie - 2 * q, (n + 1) * q, 5 * q)], ['c3', pxR(0, tie - 2 * q, (n + 1) * q, q)], ['c0', pxR(0, tie + 2 * q, (n + 1) * q, q)]);
  if (st.plate === false) return L;
  const px = 10, py = CORT.TIE + 24 + dy, pw = 98, ph = 34, hot = st.plateHot;
  for (const cx of [px + 10, px + 34]) L.push(['s5', pxR(cx, tie + 3 * q, q, py - tie - 2 * q)]);
  L.push(['k1', pxR(px + 2 * q, py + 2 * q, pw, ph), { a: 0.6 }]);
  L.push([hot ? 'a3' : 'a2', pxR(px, py, pw, ph)], ['a4', pxR(px, py, pw, q)], ['a0', pxR(px, py + ph - 2 * q, pw, 2 * q)], ['a1', pxR(px + pw - q, py, q, ph)], ['k2', pxR(px + 2 * q, py + 2 * q, q, q)], ['k2', pxR(px + pw - 3 * q, py + 2 * q, q, q)]);
  return L;
}
/* the post and the head rail of the window, over everything (stage units) */
function salaMarco(q) {
  return [['s1', pxR(0, 0, 640, 2 * q)], ['s3', pxR(0, 2 * q, 640, q)], ['s1', pxR(640 - 3 * q, 0, 3 * q, CZ.H)], ['s3', pxR(640 - 3 * q, 0, q, CZ.H)]];
}

/* the curtain in movement: its own canvas, over everything the window shows, redrawn on every frame */
const TELON = (() => {
  const CIERRA = 540, QUIETA = 130, ABRE = 680;
  let cv, g, im, aw, ah, raf = 0;
  const pal = {};
  const rgb = (n) => pal[n] || (pal[n] = [1, 3, 5].map((i) => parseInt(PXPAL[n].slice(i, i + 2), 16)));
  function size() {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'telon'; cv.className = 'px'; cv.hidden = true; document.querySelector('.vista').append(cv); g = cv.getContext('2d'); }
    aw = Math.round(CZ.W / PX.u); ah = Math.round(CZ.H / PX.u);
    cv.width = aw; cv.height = ah; cv.style.width = `${aw * PX.u}px`; cv.style.height = `${ah * PX.u}px`;
    im = g.createImageData(aw, ah);
  }
  /* e: free edge on the rail (art pixels); p: how the folds are shared; v: speed, the hem stays behind */
  function pinta(e, p, v) {
    const d = im.data;
    d.fill(0);
    const fila = new Array(aw + 80).fill(null);
    const tono = (x, ee) => { const n = telaTono(x, ee, p); return rgb(n); };
    for (let x = 0; x < fila.length; x++) fila[x] = x < e ? tono(x + 0.5, e) : null;
    for (let y = 0; y < ah; y++) {
      const h = y / ah, lag = v * (h * h * 0.75 + h * 0.25), ee = Math.max(2, e - lag), k = e / ee;
      for (let x = 0; x < aw; x++) {
        const o = (y * aw + x) * 4;
        if (x < ee) {
          const c = y < 3 ? rgb(y === 0 ? 's4' : 's2') : fila[Math.min(fila.length - 1, Math.floor(x * k))] || rgb('t3');
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
        } else if (x < ee + 5) { d[o] = 11; d[o + 1] = 9; d[o + 2] = 8; d[o + 3] = 150 - (x - ee) * 30; }
      }
    }
    g.putImageData(im, 0, 0);
  }
  const inOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  /* medio: with the window covered; fin: once the cloth is still again */
  function pasa(medio, fin) {
    cancelAnimationFrame(raf);
    if (!cv) size();
    const E0 = CORT.W / PX.u, E1 = aw + 12, t0 = performance.now();
    let hecho = false, antes = E0, tA = t0, v = 0;
    cv.hidden = false;
    const step = (now) => {
      const t = now - t0;
      let e, p;
      if (t < CIERRA) { const k = inOut(t / CIERRA); e = E0 + (E1 - E0) * k; p = 1 + 1.5 * (1 - k) * Math.min(1, t / 120); }
      else if (t < CIERRA + QUIETA) { e = E1; p = 1; if (!hecho) { hecho = true; medio(); } }
      else {
        if (!hecho) { hecho = true; medio(); }
        const k = Math.min(1, (t - CIERRA - QUIETA) / ABRE), m = Math.min(1, k / 0.84), s = k > 0.84 ? Math.sin(((k - 0.84) / 0.16) * Math.PI) * 3.5 * (1 - k) * 6 : 0;
        e = E1 + (E0 - E1) * inOut(m) + Math.max(0, s);
        p = 1 / (1 + 1.5 * Math.sin(Math.PI * Math.min(1, m)));
      }
      const dt = Math.max(1, now - tA), nv = ((e - antes) / dt) * 16;
      v += (nv * 1.5 - v) * 0.35; antes = e; tA = now;
      pinta(e, p, v);
      if (t < CIERRA + QUIETA + ABRE) { raf = requestAnimationFrame(step); return; }
      cv.hidden = true; raf = 0;
      fin();
    };
    raf = requestAnimationFrame(step);
  }
  const corta = () => { cancelAnimationFrame(raf); raf = 0; if (cv) cv.hidden = true; };
  return { pasa, corta, size, get anda() { return !!raf; } };
})();
