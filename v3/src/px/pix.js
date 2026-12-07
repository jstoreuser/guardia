/* ================= pixel engine =================
   Every picture of the game is drawn as vector shapes at three times the art resolution, sampled down to one
   integer pixel grid (no blended edges) and mapped to one authored palette with ordered dithering.
   Light is painted before the palette, so a gradient of light comes out as dither, not as a soft blur. */
const PXPAL = {
  k0: '#0b0908', k1: '#17110d', k2: '#261c15', k3: '#382a1f',
  w0: '#4a3524', w1: '#62482f', w2: '#7e5e3c', w3: '#9c7a4e', w4: '#b8976a',
  a0: '#8a5a22', a1: '#b07a30', a2: '#d09c4a', a3: '#e8c27a', a4: '#f6e3ae',
  c0: '#575039', c1: '#787052', c2: '#9a9170', c3: '#bcb28c', c4: '#d9d0aa', c5: '#efe8c9',
  t0: '#18221e', t1: '#263630', t2: '#384d43', t3: '#4f685a', t4: '#6d8875', t5: '#93ab96', t6: '#b9cbb5',
  s0: '#1d2223', s1: '#2f3738', s2: '#485254', s3: '#667172', s4: '#8b9693', s5: '#b3bcb6', s6: '#d8ddd3',
  n0: '#0c121c', n1: '#152234', n2: '#24384f', n3: '#3b5672',
  b0: '#33475a', b1: '#4f6b80', b2: '#7594a5', b3: '#a3bcc4', b4: '#cbdcda',
  r0: '#3f1512', r1: '#6b241d', r2: '#96392a', r3: '#bf5a3d', r4: '#dd8a62',
  f0: '#7a3d1c', f1: '#a85a26', f2: '#cc7c34',
  p0: '#51473d', p1: '#6f6356', p2: '#8f8372', p3: '#aea390',
  y0: '#6f5d3e', y1: '#8c7850', y2: '#a8925f', y3: '#c4ad74', y4: '#dcc68c', y5: '#efdca6',
  h0: '#3a241d', h1: '#5f3c2f', h2: '#8a5c45', h3: '#b08062', h4: '#cfa57f', h5: '#e8caa4',
  v0: '#43211c', v1: '#82493b', v2: '#ad6d56', v3: '#cf9277', v4: '#e5b196', v5: '#f5d3b8', v6: '#d98a74', v7: '#c9705c', v8: '#a9584c',
  e0: '#24150f', e1: '#382219', e2: '#523224', e3: '#6e4632', e4: '#8e5f44', e5: '#b0805f',
  d2: '#8f6f5a', d3: '#b59576', d4: '#cfb796',
  g0: '#39452f', g1: '#4a5a3e', g2: '#5f7350', g3: '#7a8c62', g4: '#98a67a',
  /* what an illness does to a face (rostros.js, senales): for drawing with only, like the fair skin. Yellow skin (qi strong,
     qj slight; qk, ql the fair one; qn the brown one), yellow whites of the eyes (qy), a flush on brown and black skin (qr), blue lips (qc), a dusky face (qd),
     the colour gone from fair (qp), brown (qm) and black skin (qe slight, qf strong), a bruise (qh: fresh red-purple to black, qh6 the yellow of an old one) */
  qi1: '#5e432b', qi2: '#8b6a3e', qi3: '#b2904f', qi4: '#d0b064', qi5: '#e6cd88',
  qj2: '#8b6142', qj3: '#b38a5a', qj4: '#d3ad72', qj5: '#eacb96',
  qk2: '#ae8048', qk3: '#cfa563', qk4: '#e4c27a', qk5: '#f2da9e', ql3: '#d0a070', ql4: '#e6bd8a', ql5: '#f4d6a8',
  qn3: '#86683a', qn4: '#a88a48', qn5: '#c4a660',
  qy1: '#e6d684', qy2: '#d4bd52', qr1: '#8e5440', qr2: '#5e2a22',
  qc1: '#80708a', qc2: '#5e506c', qc3: '#3c3548',
  qd2: '#74605f', qd3: '#957f80', qd4: '#b09a98', qd5: '#c9b8b2',
  qp2: '#a6826e', qp3: '#c9a58e', qp4: '#dfc4ae', qp5: '#efdccc',
  qm2: '#6e5846', qm3: '#8a735c', qm4: '#a69078', qm5: '#bfac94',
  qe2: '#3e2d25', qe3: '#584538', qe4: '#755f50', qe5: '#937d6c', qf2: '#463c37', qf3: '#615650', qf4: '#7e736b', qf5: '#9d928a',
  qh1: '#6a4458', qh2: '#4a2c40', qh3: '#7d6a4a', qh4: '#8a4656', qh5: '#a5707e', qh6: '#8a8550',
  /* a wound: the inflamed skin round it (qw) and raw skin where it was scraped off (qg), fair, brown and black; stubble darker than each skin (qb, lit and shaded) */
  qw1: '#c9786a', qw2: '#8c4a3a', qw3: '#5c2a20', qg1: '#d08a78', qg2: '#9a5a48', qg3: '#6a3428',
  qb1: '#a88a78', qb2: '#7e6256', qb3: '#957a66', qb4: '#6c5446', qb5: '#664c36', qb6: '#4a3626', qb7: '#442c22', qb8: '#2e1d17',
};
const PX = (() => {
  const SS = 3, PXL = 2.1;
  let u = PXL, dpr = 1;
  const names = Object.keys(PXPAL), MAPA = names.map((n) => n[0] !== 'v' && n[0] !== 'q'); // the fair skin and the signs are for drawing with, not for what other colours are rounded to
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb = names.map((n) => hex(PXPAL[n]));
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lab = ([r, g, b]) => {
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  /* for every colour: the nearest palette entry, the best partner to mix it with, and how far along the way it is.
     A colour that sits on a palette entry stays flat; only what falls between two entries is dithered. */
  let L1 = null, L2 = null, LT = null;
  function lut() {
    if (L1) return;
    L1 = new Uint8Array(32768); L2 = new Uint8Array(32768); LT = new Uint8Array(32768);
    const pl = rgb.map(lab), W = [1.6, 1, 1];
    const d2 = (a, b) => (a[0] - b[0]) ** 2 * W[0] + (a[1] - b[1]) ** 2 * W[1] + (a[2] - b[2]) ** 2 * W[2];
    for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
      const c = lab([r * 8 + 4, g * 8 + 4, b * 8 + 4]), k = (r << 10) | (g << 5) | b;
      let best = 0, bd = 1e9;
      for (let i = 0; i < pl.length; i++) { if (!MAPA[i]) continue; const d = d2(c, pl[i]); if (d < bd) { bd = d; best = i; } }
      /* partner: the entry whose segment from the nearest passes closest to the colour */
      let sec = best, st = 0, se = bd;
      const p = pl[best];
      for (let i = 0; i < pl.length; i++) {
        if (i === best || !MAPA[i]) continue;
        const q = pl[i], len = d2(q, p);
        if (len > 0.03) continue;
        const t = Math.max(0, Math.min(0.5, ((c[0] - p[0]) * (q[0] - p[0]) * W[0] + (c[1] - p[1]) * (q[1] - p[1]) + (c[2] - p[2]) * (q[2] - p[2])) / len));
        const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], e = d2(c, m);
        const hue = ((q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2) * 2.5 * t, sc = e + 0.3 * len * t + hue;
        if (sc < se - 1e-7) { se = sc; sec = i; st = t; }
      }
      L1[k] = best; L2[k] = sec; LT[k] = Math.round(Math.max(0, (st - 0.27) / 0.23) * 255);
    }
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => Math.round(((x + 0.5) / 16) * 510));
  function quant(g, w, h) { g.putImageData(paleta(g.getImageData(0, 0, w, h)), 0, 0); }
  /* x0, y0: where this piece sits in the whole picture, so that the dither keeps its place */
  function paleta(im, x0 = 0, y0 = 0) {
    lut();
    const d = im.data, w = im.width, h = im.height;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
      const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      const c = rgb[LT[k] > BAYER[(((y + y0) & 3) << 2) | ((x + x0) & 3)] ? L2[k] : L1[k]];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    return im;
  }
  /* 3x3 samples -> one pixel: the colour most of the samples agree on, so an edge never leaves a blended pixel */
  function down(hg, aw, ah, x0 = 0, y0 = 0) {
    const W = aw * SS, src = hg.getImageData(x0 * SS, y0 * SS, W, ah * SS).data, out = new ImageData(aw, ah), d = out.data, ks = new Int32Array(9), at = new Int32Array(9), s32 = new Uint32Array(src.buffer), d32 = new Uint32Array(d.buffer);
    for (let y = 0, o = 0; y < ah; y++) for (let x = 0; x < aw; x++, o += 4) {
      /* most of the picture is flat: nine equal samples need no vote */
      const p = y * 3 * W + x * 3, v = s32[p];
      if (v === s32[p + 1] && v === s32[p + 2] && v === s32[p + W] && v === s32[p + W + 1] && v === s32[p + W + 2] && v === s32[p + 2 * W] && v === s32[p + 2 * W + 1] && v === s32[p + 2 * W + 2]) { if (v >>> 24 > 127) d32[o >> 2] = v | 0xff000000; continue; }
      let n = 0;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const q = ((y * 3 + j) * W + x * 3 + i) * 4;
        at[n] = q; ks[n++] = src[q + 3] < 128 ? -1 : ((src[q] >> 3) << 10) | ((src[q + 1] >> 3) << 5) | (src[q + 2] >> 3);
      }
      let pick = 4, best = 0;
      for (let a = 0; a < 9 && best < 5; a++) { let c = 0; for (let b = 0; b < 9; b++) if (ks[b] === ks[a]) c++; if (c > best || (c === best && a === 4)) { best = c; pick = a; } }
      const q = at[pick];
      if (ks[pick] < 0) continue;
      d[o] = src[q]; d[o + 1] = src[q + 1]; d[o + 2] = src[q + 2]; d[o + 3] = 255;
    }
    return out;
  }
  /* ---------- light by ramp ----------
     Every colour knows the next darker and the next lighter one of its own ramp. Light moves a pixel along its ramp, in
     whole steps with a narrow band of dither between them: nothing changes hue, and big flat walls stay clean. */
  const CAD = ['c5 c4 c3 c2 c1 c0 k3 k2 k1', 't6 t5 t4 t3 t2 t1 t0 k1', 's6 s5 s4 s3 s2 s1 s0 k0', 'w4 w3 w2 w1 w0 k3 k2 k1', 'a4 a3 a2 a1 a0 w0 k2 k1', 'b4 b3 b2 b1 b0 n2 n1 n0', 'n3 n2 n1 n0 k0', 'r4 r3 r2 r1 r0 k2 k1', 'f2 f1 f0 k2 k1', 'y5 y4 y3 y2 y1 y0 k3 k2', 'h5 h4 h3 h2 h1 h0 k1', 'p3 p2 p1 p0 k3 k2', 'g4 g3 g2 g1 g0 k2 k1'];
  let OSC = null, CLA = null;
  function rampas() {
    const at = (n) => names.indexOf(n);
    OSC = names.map((_, i) => i); CLA = names.map((_, i) => i);
    for (const c of CAD) c.split(' ').forEach((n, i, l) => { if (i && OSC[at(l[i - 1])] === at(l[i - 1])) OSC[at(l[i - 1])] = at(n); if (i && n[0] === l[0][0]) CLA[at(n)] = at(l[i - 1]); });
  }
  /* nivel(x, y) in local units: how many steps darker (negative: lighter). Sampled every 4 pixels, the rest is interpolated */
  function luz(g, w, h, nivel, x0 = 0, y0 = 0) {
    lut(); if (!OSC) rampas();
    const im = g.getImageData(x0, y0, w, h), d = im.data, C = 4, gw = Math.ceil(w / C) + 2, gh = Math.ceil(h / C) + 2, m = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) m[j * gw + i] = nivel((i * C + x0) * u, (j * C + y0) * u);
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
      if (d[o + 3] < 128) continue;
      const fx = x / C, fy = y / C, i = fx | 0, j = fy | 0, ax = fx - i, ay = fy - j, k = j * gw + i;
      const v = (m[k] * (1 - ax) + m[k + 1] * ax) * (1 - ay) + (m[k + gw] * (1 - ax) + m[k + gw + 1] * ax) * ay;
      const n = Math.floor(v + 0.5);
      let c = L1[((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3)];
      for (let s = 0; s < n; s++) c = OSC[c];
      for (let s = 0; s > n; s--) c = CLA[c];
      const q = rgb[c];
      d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
    }
    g.putImageData(im, x0, y0);
  }
  /* the same darkness without steps: the picture keeps its pixels, the light has none. nivel 1: one step of any ramp */
  function sombra(g, w, h, nivel) {
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const v = nivel((x + 0.5) * u, (y + 0.5) * u), k = Math.pow(0.74, v); d[o] *= k; d[o + 1] *= k * (1 - Math.max(0, v) * 0.012); d[o + 2] *= k * (1 - Math.max(0, v) * 0.03); }
    g.putImageData(im, 0, 0);
  }
  /* ---------- display lists ----------
     shape: [fill, pathData, { s: stroke, w: width, a: alpha, cap, join, op }]   (fill: palette name, css colour, gradient, or null)
     gradient: { l: [x0, y0, x1, y1], st: [[offset, colour, alpha?], ...] } or { r: [cx, cy, radius, innerRadius?], st }
     group: { items, at: [x, y], rot: [deg, cx, cy], sc: [sx, sy, cx, cy], a, clip, lod } */
  const paths = new Map();
  const P2 = (d) => { let p = paths.get(d); if (!p) { if (paths.size > 6000) paths.clear(); p = new Path2D(d); paths.set(d, p); } return p; };
  const col = (c, a) => { const h = PXPAL[c] || c; if (a == null) return h; const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
  function ink(g, f) {
    if (typeof f === 'string') return col(f);
    const gr = f.l ? g.createLinearGradient(...f.l) : g.createRadialGradient(f.r[0], f.r[1], f.r[3] || 0, f.r[0], f.r[1], f.r[2]);
    for (const [o, c, a] of f.st) gr.addColorStop(o, col(c, a));
    return gr;
  }
  function paint(g, list, scale = 1) {
    for (const it of list) {
      if (!it) continue;
      if (Array.isArray(it)) {
        if (typeof it[1] !== 'string') { paint(g, it, scale); continue; }
        const [f, d, o] = it, p = P2(d);
        if (o && (o.a != null || o.op)) { g.save(); if (o.a != null) g.globalAlpha *= o.a; if (o.op) g.globalCompositeOperation = o.op; }
        if (f) { g.fillStyle = ink(g, f); g.fill(p, o && o.e ? 'evenodd' : 'nonzero'); }
        if (o && o.s) { g.strokeStyle = ink(g, o.s); g.lineWidth = o.w || 1.6; g.lineCap = o.cap || 'round'; g.lineJoin = o.join || 'round'; g.stroke(p); }
        if (o && (o.a != null || o.op)) g.restore();
        continue;
      }
      if (it.lod && scale < it.lod) continue;
      if (it.max && scale >= it.max) continue;
      g.save();
      if (it.at) g.translate(it.at[0], it.at[1]);
      if (it.rot) { g.translate(it.rot[1], it.rot[2]); g.rotate(it.rot[0] * Math.PI / 180); g.translate(-it.rot[1], -it.rot[2]); }
      if (it.sc) { const [sx, sy, cx = 0, cy = 0] = it.sc; g.translate(cx, cy); g.scale(sx, sy); g.translate(-cx, -cy); }
      if (it.a != null) g.globalAlpha *= it.a;
      if (it.clip) g.clip(P2(it.clip));
      paint(g, it.items, scale * (it.sc ? Math.abs(it.sc[1]) : 1));
      g.restore();
    }
  }
  /* path helpers */
  const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  const E = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  const PG = (pts) => 'M' + pts.map((p) => `${+p[0].toFixed(2)} ${+p[1].toFixed(2)}`).join('L') + 'Z';
  const LN = (pts) => 'M' + pts.map((p) => `${+p[0].toFixed(2)} ${+p[1].toFixed(2)}`).join('L');
  const mk = (w, h, read) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', read ? { willReadFrequently: true } : undefined)]; };
  /* ---------- a picture: draw(g) in local units at 3x, post(g) at art resolution (light), then the palette ---------- */
  function render(cv, w, h, draw, o = {}) {
    const unit = o.u || u, aw = Math.max(1, Math.round(w / unit)), ah = Math.max(1, Math.round(h / unit));
    const [, hg] = mk(aw * SS, ah * SS, true);
    hg.scale(SS / unit, SS / unit);
    draw(hg, 1 / unit);
    cv.width = aw; cv.height = ah;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.putImageData(down(hg, aw, ah), 0, 0);
    if (o.post) { g.save(); g.scale(1 / unit, 1 / unit); o.post(g); g.restore(); }
    if (!o.libre) quant(g, aw, ah);
    cv.style.width = `${(aw * unit).toFixed(3)}px`; cv.style.height = `${(ah * unit).toFixed(3)}px`;
    cv.style.imageRendering = 'pixelated';
    return cv;
  }
  const mounts = new Map();
  /* a picture that lives in the page: redrawn when the window changes size or when its state changes */
  function mount(el, w, h, draw, o) {
    let cv = el.querySelector(':scope > canvas.px');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'px'; el.prepend(cv); }
    mounts.set(el, { cv, w, h, draw, o });
    render(cv, w, h, draw, o);
    return cv;
  }
  const redraw = (el) => { const m = mounts.get(el); if (m) render(m.cv, m.w, m.h, m.draw, m.o); };
  const hooks = [];
  function setScale(ks) {
    dpr = window.devicePixelRatio || 1;
    const p = Math.max(1, Math.round(PXL * ks * dpr)), nu = p / (ks * dpr);
    if (Math.abs(nu - u) < 1e-6) return;
    u = nu;
    for (const [el, m] of mounts) { if (!el.isConnected) { mounts.delete(el); continue; } render(m.cv, m.w, m.h, m.draw, m.o); }
    hooks.forEach((f) => f());
  }
  return { SS, paint, quant, paleta, luz, sombra, down, render, mount, redraw, setScale, onScale: (f) => hooks.push(f), mk, col, R, E, PG, LN, get u() { return u; } };
})();
