/* ================= the handbook seen from above: boards, page edges, gutter; its plates and its folded corners ================= */
/* g: the open book; w x h the whole paper, st 0..4 = how much has been turned */
function pxLibro(q, w, h, st) {
  const s = (n) => Math.round(n / q) * q, W = s(w), Hh = s(h), m = s(16), c = s(W / 2), L = [];
  /* cloth boards with a worn edge and brass corners */
  L.push(['t0', pxR(0, 0, W, Hh)], ['t2', pxR(q, q, W - 2 * q, Hh - 2 * q)], ['t3', pxR(q, q, W - 2 * q, q)], ['t3', pxR(q, q, q, Hh - 2 * q)], ['t1', pxR(q, Hh - 2 * q, W - 2 * q, q)], ['t1', pxR(W - 2 * q, q, q, Hh - 2 * q)]);
  for (let i = 0; i < 90; i++) { const r = ((i * 7919) % 997) / 997, e = i % 4; L.push([i % 3 ? 't3' : 't1', e < 2 ? pxR(s(r * (W - 8)) + q, e ? Hh - 3 * q : 2 * q, q, q) : pxR(e === 2 ? 2 * q : W - 3 * q, s(r * (Hh - 8)) + q, q, q)]); }
  L.push(['t1', pxR(c - 4 * q, 0, 8 * q, Hh)], ['t0', pxR(c - 4 * q, 0, q, Hh)], ['t0', pxR(c + 3 * q, 0, q, Hh)]);
  /* the block of pages: one line per sheet of the pile, more on the side that has been read */
  const pila = (n, lado) => { for (let i = n; i >= 1; i--) { const x = lado < 0 ? m - i * q : c, ww = c - m + i * q; L.push([i % 2 ? 'c3' : 'c5', pxR(x, m - q, ww, Hh - 2 * m + 2 * q)], ['c2', pxR(lado < 0 ? x : W - m + i * q - q, m - q, q, Hh - 2 * m + 2 * q)]); } };
  pila(1 + st, -1); pila(5 - st, 1);
  L.push(['c2', pxR(m - q, Hh - m, W - 2 * m + 2 * q, q)]);
  return L;
}
/* ---------- the same book closed: cloth over boards, gilt frame, brass corners, a pasted label, and the pages showing below ----------
   A small relief (heights in art pixels) lit from the upper left, so the cloth, the hinge and the corners belong to one light. */
function pxTapa(W, H) {
  const N = W * H, alt = new Float32Array(N), alb = new Float32Array(N * 3), bri = new Float32Array(N);
  let s = 90210; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gx = 64, gr = Array.from({ length: gx * gx }, rnd), su = (t) => t * t * (3 - 2 * t);
  const G64 = (i, j) => gr[(j & 63) * gx + (i & 63)], nube = (x, y) => { const i = Math.floor(x / 11), j = Math.floor(y / 11), u = su(x / 11 - i), v = su(y / 11 - j); return (G64(i, j) * (1 - u) + G64(i + 1, j) * u) * (1 - v) + (G64(i, j + 1) * (1 - u) + G64(i + 1, j + 1) * u) * v; };
  const put = (x, y, c, a, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = y * W + x; if (c) { alb[o * 3] = c[0]; alb[o * 3 + 1] = c[1]; alb[o * 3 + 2] = c[2]; } if (a !== undefined) alt[o] = a; if (b !== undefined) bri[o] = b; };
  const PANO = [61, 92, 76], LOMO = [44, 66, 56], ORO = [196, 150, 74], LATA = [190, 152, 84], HOJA = [222, 208, 168];
  const base = H - 6, lomo = 9, bis = 13; // the board ends here; the spine; the hinge
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y >= base) { // seen from above and a little from the front: the block of pages, and the back board under it
      const hoja = y < H - 2 && x > 3 && x < W - 3, v = 0.72 + 0.2 * ((x * 7919) % 13) / 13;
      put(x, y, hoja ? HOJA.map((c) => c * v * (y === base ? 0.5 : y % 2 ? 1 : 0.86)) : LOMO, 1, 0);
      continue;
    }
    const n = nube(x, y), tela = ((x + y) & 1) * 0.16 + (rnd() - 0.5) * 0.22;
    if (x < lomo) { const k = (x + 0.5) / lomo, nervio = [0.1, 0.3, 0.5, 0.7, 0.9].some((f) => Math.abs(y - f * base) < 2.2); put(x, y, LOMO, 1.4 + 2.6 * Math.sin(Math.PI * Math.min(1, k * 0.62 + 0.08)) + (nervio ? 0.9 : 0) + tela * 0.7, 0.1); continue; }
    if (x < bis) { put(x, y, LOMO.map((c) => c * 0.86), 1.6 + Math.abs(x - (lomo + bis - 1) / 2) * 0.9 + tela * 0.5, 0); continue; }
    const d = Math.min(x - bis, W - 1 - x, y, base - 1 - y), borde = Math.min(1, Math.max(0, (3.4 - Math.min(W - 1 - x, y, base - 1 - y) + (n - 0.5) * 5) / 3.4)); // the cloth goes pale where it is always touched
    const g = 1 + (n - 0.5) * 0.09 + (nube(x * 0.4 + 70, y * 0.4) - 0.5) * 0.1;
    put(x, y, PANO.map((c, i) => (c * g) * (1 - borde * 0.55) + [134, 150, 122][i] * borde * 0.55), 4 - Math.max(0, 1.6 - d) * 0.9 + tela, 0.06);
  }
  /* gilt: a double frame pressed into the cloth, rubbed off here and there */
  const marco = (m, gap) => { const x0 = bis + m, x1 = W - 1 - m, y0 = m, y1 = base - 1 - m; for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (nube(x * 1.7, y * 1.3) > gap) put(x, y, ORO, 3.2, 0.7); for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) if (nube(x * 1.3, y * 1.7) > gap) put(x, y, ORO, 3.2, 0.7); };
  marco(8, 0.13); marco(10, 0.2);
  /* the label: paper, its own thickness, a printed double rule, one corner coming up */
  const cx = Math.round((bis + W) / 2), ew = Math.round((W - bis) * 0.35), ey = Math.round(base * 0.16), eh = Math.round(base * 0.28);
  for (let y = ey; y < ey + eh; y++) for (let x = cx - ew; x <= cx + ew; x++) {
    const a = Math.min(x - cx + ew, cx + ew - x), c = Math.min(y - ey, ey + eh - 1 - y), n = nube(x * 1.9 + 40, y * 1.9), e = Math.min(a, c);
    if (a + c < 2 + (n > 0.7 ? 1 : 0) || (e === 0 && rnd() < 0.12)) continue;
    const punta = cx + ew - x + (ey + eh - 1 - y) < 8, v = 0.93 + n * 0.1 - Math.max(0, 4 - e) * 0.035, raya = (e === 3 || e === 5) && a >= e && c >= e;
    put(x, y, raya ? [112, 66, 44] : [236 * v, 224 * v, 188 * v], punta ? 6.4 : 4.9 + (rnd() - 0.5) * 0.1, 0);
  }
  /* a stethoscope stamped in gold */
  const ox = cx, oy = Math.round(base * 0.64), oro = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (nube(x * 2 + 9, y * 2) > 0.2) put(Math.round(x) + i, Math.round(y) + j, ORO, 3.1, 0.75); };
  const curva = (a, b1, c, d) => { for (let t = 0; t <= 1; t += 0.012) { const u = 1 - t; oro(ox + u * u * u * a[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * c[0] + t * t * t * d[0], oy + u * u * u * a[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * c[1] + t * t * t * d[1]); } };
  curva([-15, -27], [-15, -12], [-9, -4], [0, -2]); curva([15, -27], [15, -12], [9, -4], [0, -2]);
  curva([-15, -27], [-14, -31], [-11, -32], [-8, -32]); curva([15, -27], [14, -31], [11, -32], [8, -32]);
  curva([0, -2], [1, 16], [-2, 27], [9, 27]); curva([9, 27], [18, 27], [20, 20], [19, 13]);
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const q = Math.hypot(x, y); if (q < 6.2 && (q > 4 || q < 2)) put(ox + 19 + x, oy + 7 + y, ORO, 3.1, 0.75); }
  /* brass on the two corners that hit every table */
  for (const ab of [0, 1]) for (let j = 0; j < 17; j++) for (let i = 0; i < 17 - j; i++) {
    const x = W - 1 - i, y = ab ? base - 1 - j : j, filo = i + j >= 15, rem = Math.hypot(i - 5, j - 5) < 1.5;
    put(x, y, LATA.map((c) => c * (0.9 + nube(x * 3, y * 3) * 0.2)), (filo ? 5 : 5.6) - Math.max(0, 1 - Math.min(i, j)) * 1.2 + (rem ? 1 : 0), 0.9);
  }
  /* somebody rested the mate on it, and it has been dropped more than once */
  const tin = new Float32Array(N).fill(1);
  for (let a = 0; a < 6.28; a += 0.012) { const R = 17 + Math.sin(a * 3) * 0.6, x = Math.round(bis + (W - bis) * 0.3 + Math.cos(a) * R), y = Math.round(base * 0.86 + Math.sin(a) * R), o = y * W + x; if (y < base && a > 0.5 && nube(x * 2, y * 2 + 90) > 0.3) tin[o] = 0.76; }
  for (const [x0, y0, l, k] of [[0.62, 0.47, 22, 0.35], [0.3, 0.5, 13, -0.6], [0.78, 0.88, 16, -0.3]]) for (let i = 0; i < l; i++) { const x = Math.round(W * x0 + i), y = Math.round(base * y0 + i * k), o = y * W + x; if (alb[o * 3 + 2] < 120) { alt[o] -= 0.8; tin[o] = 1.16; } }
  /* light */
  const out = new Uint8ClampedArray(N * 4), h = (x, y) => alt[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o++) {
    const dx = h(x - 1, y) - h(x + 1, y), dy = h(x, y - 1) - h(x, y + 1), m = y >= base ? 1 : Math.max(0.42, 1 - (dx + dy) * 0.16), som = Math.max(0, Math.max(h(x - 2, y - 2), h(x - 1, y - 1)) - alt[o] - 0.5), luz = m * (1 - Math.min(0.4, som * 0.16)) * (1.1 - 0.16 * y / H) * tin[o], esp = bri[o] * Math.max(0, -(dx + dy) * 0.12 + 0.06) * 150;
    for (let i = 0; i < 3; i++) out[o * 4 + i] = Math.round((alb[o * 3 + i] * luz + esp) / 5) * 5;
    out[o * 4 + 3] = 255;
  }
  for (const [x, y] of [[0, 0], [0, H - 1], [W - 1, 0], [W - 1, H - 1]]) out[(y * W + x) * 4 + 3] = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((!x || !y || x === W - 1 || y === H - 1) && out[(y * W + x) * 4 + 3]) for (let i = 0; i < 3; i++) out[(y * W + x) * 4 + i] = [20, 27, 24][i];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(out, W, H), 0, 0);
  return cv;
}
/* ---------- the same guide when it lies on the counter: drawn pixel by pixel for that size (W x H art pixels), never a shrunk cover.
   A hardcover lying flat, seen from above and a little from the front: cloth boards, the spine with its bands, a gilt title,
   brass corners, the block of pages under the front board, and its shadow on the counter. Light from the upper left. */
function pxLivro(W, H) {
  const out = new Uint8ClampedArray(W * H * 4);
  const bw = Math.max(12, Math.min(W - 2, Math.round((H - 2) * 0.72))), bh = Math.min(H - 2, Math.round(bw / 0.72));
  const x0 = Math.floor((W - 1 - bw) / 2), y0 = 0, pg = Math.max(3, Math.round(bh * 0.09)), base = bh - pg; // the front board ends at base; pages below
  const PANO = [61, 92, 76], LOMO = [40, 60, 51], ORO = [204, 160, 82], LATA = [188, 150, 86], HOJA = [226, 212, 172], LINEA = [20, 27, 24];
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = a; };
  const luz = (c, x, y, k = 1) => c.map((v) => v * k * (1.1 - 0.22 * (y / bh) - 0.08 * ((x - x0) / bw)));
  const ruido = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7 / 7;
  /* shadow on the counter, one pixel down and right */
  for (let y = y0 + 2; y <= y0 + bh + 1; y++) for (let x = x0 + 2; x <= x0 + bw + 1; x++) put(x, y, [6, 10, 8], 70);
  for (let y = y0 + 1; y <= y0 + bh; y++) for (let x = x0 + 1; x <= x0 + bw; x++) put(x, y, [6, 10, 8], 150);
  const lomo = Math.max(3, Math.round(bw * 0.14));
  for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) {
    const i = x - x0, j = y - y0;
    if (j >= base) { // the block of pages, lines of sheets, and the back board around it
      const hoja = i > lomo - 1 && i < bw - 1 && j < bh - 1;
      put(x, y, hoja ? luz(HOJA, x, y, j === base ? 0.62 : (j - base) % 2 ? 0.96 : 0.84) : luz(LOMO, x, y, 0.8));
      continue;
    }
    if (i < lomo) { // the spine: rounded, with raised bands
      const k = 0.78 + 0.34 * Math.sin(Math.PI * (i + 0.5) / lomo) - (i === lomo - 1 ? 0.18 : 0);
      const banda = [0.16, 0.32, 0.68, 0.84].some((f) => Math.round(f * base) === j);
      put(x, y, luz(LOMO, x, y, banda && i > 0 ? k * 1.32 : banda ? k : k * (Math.round(0.16 * base) === j - 1 || Math.round(0.84 * base) === j - 1 ? 0.8 : 1))); // raised bands: a ridge of cloth, darker under it
      continue;
    }
    const borde = Math.min(bw - 1 - i, j, base - 1 - j) < 1; // the cloth is worn pale on the edges that are always touched
    const k = 0.96 + ruido(x, y) * 0.08 + ((i + j) & 1) * 0.03;
    put(x, y, luz(borde ? PANO.map((c, n) => c * 0.55 + [140, 156, 128][n] * 0.45) : PANO, x, y, k));
  }
  /* gilt: a single frame pressed in, and the title in two printed lines */
  const fx0 = x0 + lomo + 2, fx1 = x0 + bw - 3, fy0 = y0 + 2, fy1 = y0 + base - 3;
  for (let x = fx0; x <= fx1; x++) for (const y of [fy0, fy1]) if (ruido(x, y) > 0.12) put(x, y, luz(ORO, x, y));
  for (let y = fy0; y <= fy1; y++) for (const x of [fx0, fx1]) if (ruido(x, y) > 0.12) put(x, y, luz(ORO, x, y));
  const cx = Math.round((fx0 + fx1) / 2), ty = fy0 + Math.max(3, Math.round((fy1 - fy0) * 0.2));
  const titulo = [[Math.round((fx1 - fx0) * 0.62), 0], [Math.round((fx1 - fx0) * 0.44), 3]];
  for (const [l, dy] of titulo) for (let x = cx - (l >> 1); x < cx - (l >> 1) + l; x++) { put(x, ty + dy, luz(ORO, x, ty + dy, 1.05)); put(x, ty + dy + 1, luz(ORO, x, ty + dy + 1, 0.72)); }
  /* an emblem under the title: a small gilt cross in a ring */
  const ey = Math.round(ty + 4 + (fy1 - ty - 4) * 0.5);
  if (fy1 - ey > 4) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const r = Math.hypot(x, y); if ((r > 2.4 && r < 3.5) || (Math.abs(x) + Math.abs(y) <= 1 && (x === 0 || y === 0))) put(cx + x, ey + y, luz(ORO, cx + x, ey + y, 0.95)); }
  /* brass on the two outer corners */
  for (const [yy, s] of [[y0, 1], [y0 + base - 1, -1]]) for (let a = 0; a < 3; a++) for (let b = 0; b < 3 - a; b++) put(x0 + bw - 1 - a, yy + s * b, luz(LATA, x0 + bw - 1 - a, yy + s * b, a + b === 2 ? 0.8 : 1.08));
  /* a dark outline, the corners rounded off */
  for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) if (x === x0 || y === y0 || x === x0 + bw - 1 || y === y0 + bh - 1) put(x, y, LINEA);
  for (const [x, y] of [[x0, y0], [x0 + bw - 1, y0], [x0, y0 + bh - 1], [x0 + bw - 1, y0 + bh - 1]]) put(x, y, [8, 12, 10], 0);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(out, W, H), 0, 0);
  return cv;
}
/* ---------- the plate of the physical exam (200 x 280); where each number goes is in the exam catalog (lamina) ---------- */
function pxTorso(q) {
  const I = 'k3', F = 'c1', l = (d, w = 1, c = I) => [null, d, { s: c, w: w * q, cap: 'butt' }], L = [];
  const lado = (x) => (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${x < 0 ? 200 - a : a} ${b}`);
  for (const k of [1, -1]) {
    const e = lado(k);
    /* shading first: hatching on the side away from the lamp */
    if (k < 0) for (let y = 70; y < 268; y += 2 * q * 1.5) L.push(l(e(`M${46 + (y > 170 ? 2 : 0)} ${y} L${58 + (y % 7)} ${y - 5}`), 1, F));
    L.push(l(e('M82 0 C83 14 83 24 80 31 C74 39 54 40 38 48 C24 55 21 74 19 96 C16 130 11 160 8 194 C6 220 4 240 2 280'), 1.4));
    L.push(l(e('M44 92 C42 120 38 150 36 176 C33 206 30 240 28 280'), 1.2), l(e('M44 92 C44 110 49 132 51 152 C53 172 52 188 48 206 C45 226 43 250 42 280'), 1.2));
    /* neck, collar bone, shoulder */
    L.push(l(e('M86 4 C89 22 93 36 97 47'), 1, 'c0'), l(e('M95 50 C82 44 64 46 46 50')), l(e('M95 54 C82 49 66 51 52 55'), 1, F));
    /* ribs */
    for (let i = 0; i < 7; i++) { const y = 66 + i * 12.4; L.push(l(e(`M${94 - i * 0.6} ${y} C${82 - i} ${y - 7} ${62 - i * 0.4} ${y - 4} ${48 + i * 0.4} ${y + 13}`), 1, 'c0')); }
    L.push(l(e('M97 142 C88 148 72 160 56 182'), 1.2), l(e('M54 96 C62 112 78 114 91 106'), 1));
    L.push(['k3', pxR(k > 0 ? 66 : 132, 102, 2 * q, q)]);
    /* belly and groin */
    L.push(l(e('M84 170 C80 196 82 226 86 250'), 1, F), l(e('M48 238 C62 258 80 272 96 280'), 1, 'c0'));
  }
  L.push(l('M97 52 L96 138'), l('M103 52 L104 138'), l('M96 138 L100 148 L104 138'), l('M100 150 L100 204', 1, F), l('M100 214 L100 270', 1, F), l('M97 209 L103 209', 1.4));
  /* what lies underneath, in red chalk as in the old plates: the heart, the gall bladder */
  L.push(l('M100 96 C112 88 128 96 132 112 C134 124 124 132 112 130 C102 126 96 112 100 96', 1.2, 'r2'), l('M108 92 C108 84 116 82 120 90', 1.2, 'r2'), l('M72 158 C66 160 62 170 68 176 C74 176 78 166 76 158', 1.2, 'g1'));
  return L;
}
/* a stethoscope, the vignette of the first chapter (200 x 150) */
const pxEsteto = (q) => { const l = (d, w, c = 'k3') => [null, d, { s: c, w, cap: 'butt' }]; return [
  l('M58 14 C60 46 74 62 92 72 C104 80 108 92 106 106 C102 134 134 144 148 124', 4 * q), l('M126 14 C124 46 110 62 92 72', 4 * q), l('M58 14 C60 46 74 62 92 72 C104 80 108 92 106 106 C102 134 134 144 148 124', q, 'c1'), l('M126 14 C124 46 110 62 92 72', q, 'c1'),
  l('M58 16 C58 8 62 4 68 3', 2 * q, 'c0'), l('M126 16 C126 8 122 4 116 3', 2 * q, 'c0'), ['k3', pxE(70, 3, 4)], ['k3', pxE(114, 3, 4)],
  ['k3', pxE(156, 108, 20)], ['c4', pxE(156, 108, 20 - q)], ['k3', pxE(156, 108, 13)], ['c5', pxE(156, 108, 13 - q)], ['c2', 'M146 114 A12 12 0 0 0 166 114 L162 110 A8 8 0 0 1 150 110Z'],
]; };
/* a corner somebody has been folding for years: 44 x 44, the sheet below shows through */
function pxPunta(q, w, izq) {
  const n = Math.round(w / q), L = [], X = (i, k = 1) => (izq ? i : n - i - k) * q;
  for (let j = 0; j < n; j++) { const k = j + 1; // width of the missing triangle on this row
    L.push(['c3', pxR(X(0, k), j * q, k * q, q)]);
  }
  for (let j = 0; j < n; j++) { const k = n - j; L.push(['k3', pxR(X(j, k), j * q, k * q, q)]); if (j && k > 2) L.push([j < 3 ? 'a4' : 'a3', pxR(X(j + 1, k - 2), j * q, (k - 2) * q, q)]); }
  return L;
}
Object.assign(PXI, {
  libro: (g, sc, w, h, arg) => { if (arg[1] === 'd') g.translate(-w, 0); PX.paint(g, pxLibro(1 / sc, w * 2, h, +arg[0]), sc); }, // each half is its own piece, so the left one can fold over
  tapa: (g, sc, w, h) => { g.imageSmoothingEnabled = false; g.drawImage(pxTapa(Math.round(w * sc), Math.round(h * sc)), 0, 0, w, h); },
  tapita: (g, sc, w, h) => { g.imageSmoothingEnabled = false; g.drawImage(pxLivro(Math.round(w * sc), Math.round(h * sc)), 0, 0, w, h); }, // sc: art pixels per unit
  torso: (g, sc, w) => { const k = w / 200; g.scale(k, k); PX.paint(g, pxTorso(1 / (sc * k)), sc * k); },
  esteto: (g, sc, w) => { const k = w / 200; g.scale(k, k); PX.paint(g, pxEsteto(1 / (sc * k)), sc * k); },
  punta: (g, sc, w, h, arg) => PX.paint(g, pxPunta(1 / sc, w, arg === 'i'), sc),
});
