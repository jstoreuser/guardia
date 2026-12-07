/* ================= texturas procedurales: piso de granito, azulejos, pintura, techo, escritorio ================= */
/* Se pintan una vez, píxel por píxel, con la misma perspectiva que el SVG: cada píxel sabe en qué pared cae y dónde. */
function hexOf(name) {
  const s = getComputedStyle(document.documentElement).getPropertyValue('--g-' + name).trim().replace('#', '');
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function hash2(i, j, s) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul((s | 0) + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* ruido fractal en una baldosa de 256×256 que se repite sin costura */
const NT = 256;
const NOISE = (() => {
  const out = new Float32Array(NT * NT);
  let amp = 0.5, total = 0;
  for (let o = 0, per = 8; o < 5; o++, per *= 2, amp *= 0.5) {
    const cell = NT / per;
    for (let y = 0; y < NT; y++) {
      const gy = y / cell, j = Math.floor(gy), fy = gy - j, w = fy * fy * (3 - 2 * fy), j0 = j % per, j1 = (j + 1) % per;
      for (let x = 0; x < NT; x++) {
        const gx = x / cell, i = Math.floor(gx), fx = gx - i, u = fx * fx * (3 - 2 * fx), i0 = i % per, i1 = (i + 1) % per;
        const a = hash2(i0, j0, o), b = hash2(i1, j0, o), c = hash2(i0, j1, o), d = hash2(i1, j1, o);
        out[y * NT + x] += amp * (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w);
      }
    }
    total += amp;
  }
  for (let k = 0; k < out.length; k++) out[k] /= total;
  return out;
})();
/* x, y en celdas de la octava más gruesa: los detalles bajan hasta 1/16 de celda */
function nz(x, y) {
  x *= 32; y *= 32;
  x = ((x % NT) + NT) % NT; y = ((y % NT) + NT) % NT;
  const i = x | 0, j = y | 0, fx = x - i, fy = y - j, i1 = (i + 1) & 255, j1 = (j + 1) & 255;
  const a = NOISE[j * NT + i], b = NOISE[j * NT + i1], c = NOISE[j1 * NT + i], d = NOISE[j1 * NT + i1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/* superficie que ve el rayo desde el ojo por el punto (sx, sy) de la pantalla */
function roomHit(sx, sy, out = {}) {
  const dx = (sx - VX) / K, dy = (VY - sy) / K;
  let z = ZB, kind = 0; // 0 fondo, 1 piso, 2 techo, 3 izquierda, 4 derecha
  if (dy < 0) { const zf = -EYE / dy; if (zf < z) { z = zf; kind = 1; } }
  if (dy > 0) { const zc = (HC - EYE) / dy; if (zc < z) { z = zc; kind = 2; } }
  if (dx !== 0) { const zs = XW / Math.abs(dx); if (zs < z) { z = zs; kind = dx < 0 ? 3 : 4; } }
  out.kind = kind; out.X = dx * z; out.h = EYE + dy * z; out.z = z;
  return out;
}
const WALL_FX = {
  stains: {
    0: [{ u: -2.25, w: 0.55, top: 4.0, len: 1.95 }, { u: 2.6, w: 0.28, top: 4.0, len: 0.95 }, { u: 0.15, w: 0.2, top: 4.0, len: 0.45 }],
    3: [{ u: 4.7, w: 0.45, top: 4.0, len: 1.5 }],
    4: [{ u: 4.35, w: 0.55, top: 4.0, len: 0.75 }],
  },
  peels: {
    0: [{ u: -1.05, h: 3.55, rx: 0.36, ry: 0.2 }, { u: -2.0, h: 2.95, rx: 0.28, ry: 0.22 }, { u: 0.5, h: 2.78, rx: 0.12, ry: 0.08 }, { u: 2.95, h: 1.72, rx: 0.16, ry: 0.1 }, { u: -2.95, h: 1.74, rx: 0.2, ry: 0.11 }, { u: 1.75, h: 3.45, rx: 0.22, ry: 0.12 }],
    3: [{ u: 4.0, h: 2.3, rx: 0.4, ry: 0.26 }, { u: 3.3, h: 3.4, rx: 0.3, ry: 0.2 }],
    4: [{ u: 3.5, h: 2.0, rx: 0.2, ry: 0.16 }, { u: 4.4, h: 1.68, rx: 0.45, ry: 0.11 }, { u: 5.15, h: 2.6, rx: 0.12, ry: 0.26 }],
  },
};
const TILE = 0.15, TB = 0.1, TT = 1.5;
let PAL = null;
function palette() {
  if (PAL) return PAL;
  const n = ['paint', 'paint-dark', 'plaster', 'plaster-light', 'stain', 'stain-tint', 'ceiling', 'tile', 'tile-hi', 'tile-grout', 'tile-trim', 'tile-chip', 'tile-repair', 'baseboard',
    'floor', 'floor-dark', 'floor-light', 'floor-mid', 'floor-rust', 'wood', 'wood-dark', 'wood-light', 'wood-grain'];
  PAL = {};
  for (const k of n) PAL[k] = hexOf(k);
  return PAL;
}
const mixc = (o, c, t) => { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; };
const mulc = (o, k) => { o[0] *= k; o[1] *= k; o[2] *= k; };
const setc = (o, c) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };
/* línea fina antialiasada: d distancia al centro, w ancho, fp tamaño del píxel (en las mismas unidades) */
const lineCov = (d, w, fp) => clamp01((w * 0.5 + fp * 0.5 - d) / fp) * Math.min(1, w / fp + 0.15);

function wallAlb(u, h, wall, fpu, fph, o) {
  const C = PAL;
  if (h < TB) {
    setc(o, C.baseboard);
    mulc(o, 0.85 + 0.3 * nz(u * 60, h * 60));
    if (h > TB - 0.012) mulc(o, 1.35);
  } else if (h < TT) {
    const tu = u / TILE + (wall === 0 ? 0.5 : 0), tv = (h - TB) / TILE, i = Math.floor(tu), j = Math.floor(tv), fu = tu - i, fv = tv - j;
    const hv = hash2(i, j, wall * 7 + 3);
    setc(o, hv < 0.03 ? C['tile-repair'] : C.tile);
    mulc(o, 0.92 + 0.12 * hash2(i, j, wall * 7 + 4) + (nz(tu * 3, tv * 3) - 0.5) * 0.1);
    if (fv > 0.86) mixc(o, C['tile-hi'], (fv - 0.86) * 2.2);
    if (fv < 0.1) mulc(o, 0.9 + fv);
    if (fu < 0.08) mixc(o, C['tile-hi'], (0.08 - fu) * 2);
    if (fu > 0.92) mulc(o, 1 - (fu - 0.92) * 1.2);
    // desportilladas: más cerca del piso, del radiador y bajo la ventana
    let chance = 0.015 + 0.22 * Math.exp(-(h - TB) / 0.22);
    if (wall === 4 && u > 3.6 && u < 5.0 && (h < 0.95 || h > 1.25)) chance += 0.2;
    if (wall === 0 && u < -2.4 && h < 0.6) chance += 0.12;
    if (hash2(i, j, wall * 7 + 5) < chance) {
      const cn = Math.floor(hash2(i, j, wall * 7 + 6) * 4), cx = cn & 1, cy = cn >> 1;
      const rr = 0.2 + 0.3 * hash2(i, j, wall * 7 + 8) + (nz(tu * 11, tv * 11) - 0.5) * 0.25;
      const dd = Math.hypot(fu - cx, (fv - cy) * 1.1);
      if (dd < rr) { setc(o, C['tile-chip']); mulc(o, 0.82 + 0.25 * nz(tu * 40, tv * 40)); if (dd > rr - 0.06) mulc(o, 0.55); }
    }
    // pastina, más sucia abajo
    const gw = 0.03, fu2 = Math.min(fu, 1 - fu), fv2 = Math.min(fv, 1 - fv);
    const g = Math.max(lineCov(fu2, gw, fpu / TILE), lineCov(fv2, gw, fph / TILE));
    if (g > 0) { const gc = [C['tile-grout'][0], C['tile-grout'][1], C['tile-grout'][2]]; mulc(gc, 1 - 0.45 * Math.exp(-(h - TB) / 0.3)); mixc(o, gc, g); }
    mulc(o, 1 - 0.32 * Math.exp(-(h - TB) / 0.25) * (0.6 + 0.8 * nz(u * 5, h * 5)));
  } else if (h < TT + 0.065) {
    setc(o, C['tile-trim']);
    const f = (h - TT) / 0.065;
    mulc(o, 0.8 + 0.45 * f);
    if (f < 0.12) mulc(o, 0.6);
  } else {
    setc(o, C.paint);
    mulc(o, 0.93 + (nz(u * 1.2 + wall * 31, h * 1.2) - 0.5) * 0.2 + (nz(u * 7, h * 7) - 0.5) * 0.06);
    mulc(o, 1 + (nz(u * 18 + wall * 9, h * 0.6) - 0.5) * 0.08);
    mulc(o, 1 - 0.28 * Math.exp(-(HC - h) / 0.55) - 0.12 * Math.exp(-(h - TT) / 0.15));
    for (const p of WALL_FX.peels[wall] || []) {
      if (Math.abs(u - p.u) > p.rx * 2.6 || Math.abs(h - p.h) > p.ry * 2.6) continue;
      const wu = (nz(u * 4 + p.u * 7, h * 4) - 0.5) * 3.2 * p.rx, wh = (nz(u * 4 + 31, h * 4 + p.h * 5) - 0.5) * 3.2 * p.ry;
      const e = ((u + wu - p.u) / p.rx) ** 2 + ((h + wh - p.h) / p.ry) ** 2;
      const g = Math.exp(-e), q = nz(u * 13 + p.u * 3, h * 13 + p.h) + g * 0.42 + (nz(u * 47, h * 47) - 0.5) * 0.18;
      if (q > 0.8) { if (nz(u * 4 + 9, h * 4) > 0.5) { setc(o, C.plaster); mulc(o, 0.72 + 0.4 * nz(u * 60, h * 60)); } else { setc(o, C['tile-repair']); mulc(o, 0.75 + 0.25 * nz(u * 40, h * 40)); } if (q < 0.815) mixc(o, C['plaster-light'], 0.35); }
      else if (q > 0.775) mulc(o, 0.78);
    }
  }
  for (const st of WALL_FX.stains[wall] || []) {
    if (h > st.top || h < st.top - st.len * 1.5) continue;
    const t = (st.top - h) / st.len, du = (u - st.u) / (st.w * (1 + 0.6 * t));
    if (Math.abs(du) > 2.5) continue;
    const f = Math.exp(-du * du) * (1 - smooth(0.5, 1.05, t + (nz(u * 4, h * 4) - 0.5) * 1.8)) + (nz(u * 2.6 + 7, h * 2.6) - 0.5) * 1.1 + (nz(u * 11, h * 11) - 0.5) * 0.5;
    if (f > 0.42) {
      const k = smooth(0.42, 0.5, f);
      const kk = k * (0.7 + 0.3 * smooth(0.5, 0.9, f));
      o[0] *= 1 - kk * (1 - C['stain-tint'][0]) * 0.6; o[1] *= 1 - kk * (1 - C['stain-tint'][1]) * 0.6; o[2] *= 1 - kk * (1 - C['stain-tint'][2]) * 0.6;
      for (const lv of [0.46, 0.6]) { const l = Math.exp(-(((f - lv) / 0.02) ** 2)); if (l > 0.02) mixc(o, C.stain, l * 0.22); }
    }
    // chorreaduras finas debajo de la mancha
    const dr = Math.abs(u - st.u - st.w * 0.3) / 0.01, dr2 = Math.abs(u - st.u + st.w * 0.45) / 0.008;
    if (t > 0.8 && t < 1.45) { const k = (Math.exp(-dr * dr) + Math.exp(-dr2 * dr2)) * (1 - smooth(1.1, 1.45, t)); if (k > 0.02) mixc(o, C.stain, k * 0.3); }
  }
}
function floorAlb(X, z, fpx, fpz, o) {
  const C = PAL;
  setc(o, C.floor);
  mulc(o, 0.94 + (nz(X * 3, z * 3) - 0.5) * 0.2 + (nz(X * 25, z * 25) - 0.5) * 0.1);
  const fp = Math.sqrt(fpx * fpz), fade = clamp01(1 - fp / 0.014);
  if (fade > 0) {
    const c = 0.013, gx = X / c, gz = z / c, i = Math.floor(gx), j = Math.floor(gz), hsh = hash2(i, j, 91);
    if (hsh < 0.6) {
      const cx = i + 0.25 + 0.5 * hash2(i, j, 92), cz = j + 0.25 + 0.5 * hash2(i, j, 93), rad = 0.16 + 0.26 * hash2(i, j, 94);
      const d = Math.hypot(gx - cx, gz - cz), cov = clamp01((rad - d) / Math.max(fp / c, 0.08) + 0.5) * fade;
      if (cov > 0) { const k = hsh / 0.6; mixc(o, k < 0.4 ? C['floor-dark'] : k < 0.72 ? C['floor-light'] : k < 0.9 ? C['floor-mid'] : C['floor-rust'], cov * 0.85); }
    }
  }
  const fade2 = clamp01(1 - fp / 0.04);
  if (fade2 > 0) {
    const c = 0.045, gx = X / c, gz = z / c, i = Math.floor(gx), j = Math.floor(gz), hsh = hash2(i, j, 81);
    if (hsh < 0.22) {
      const cx = i + 0.3 + 0.4 * hash2(i, j, 82), cz = j + 0.3 + 0.4 * hash2(i, j, 83), rad = 0.15 + 0.2 * hash2(i, j, 84);
      const d = Math.hypot(gx - cx, (gz - cz) * 1.3) + (nz(X * 90, z * 90) - 0.5) * 0.12, cov = clamp01((rad - d) / Math.max(fp / c, 0.05) + 0.5) * fade2;
      if (cov > 0) mixc(o, hsh < 0.1 ? C['floor-light'] : C['floor-dark'], cov * 0.8);
    }
  }
  // juntas de las baldosas de 40 cm
  const sx = X + 0.2, sz = z + 0.1, dx = Math.abs(sx - Math.round(sx / 0.4) * 0.4), dz = Math.abs(sz - Math.round(sz / 0.4) * 0.4);
  const j = Math.max(lineCov(dx, 0.004, fpx), lineCov(dz, 0.004, fpz));
  if (j > 0) mulc(o, 1 - 0.38 * j);
  // tierra contra las paredes y camino gastado de la puerta al escritorio
  const dw = Math.min(XW - Math.abs(X), ZB - z);
  mulc(o, 1 - 0.38 * Math.exp(-dw / 0.16) * (0.7 + 0.6 * nz(X * 8, z * 8)));
  const ax = 1.56, az = 5.4, bx = -0.25, bz = 2.0, px = X - ax, pz = z - az, vx = bx - ax, vz = bz - az;
  const t = clamp01((px * vx + pz * vz) / (vx * vx + vz * vz)), dpx = px - vx * t, dpz = pz - vz * t, dp = Math.hypot(dpx, dpz);
  mulc(o, 1 + 0.07 * Math.exp(-((dp / 0.45) ** 2)) - 0.05 * Math.exp(-((dp / 0.6) ** 2)) * (nz(X * 14, z * 4) - 0.3));
}
function ceilAlb(X, z, o) {
  const C = PAL;
  setc(o, C.ceiling);
  mulc(o, 0.9 + (nz(X * 1.5, z * 1.5) - 0.5) * 0.25);
  mulc(o, 1 - 0.3 * Math.exp(-Math.min(XW - Math.abs(X), ZB - z) / 0.35));
  const dx = (X + 2.1) / 0.9, dz = (z - 5.0) / 0.6, f = Math.exp(-(dx * dx + dz * dz)) + (nz(X * 3 + 40, z * 3) - 0.5) * 1.6;
  if (f > 0.4) { mixc(o, C['stain-tint'], 0.4 * smooth(0.4, 0.55, f)); const l = Math.exp(-(((f - 0.44) / 0.025) ** 2)); if (l > 0.02) mixc(o, C.stain, l * 0.2); }
}
function deskAlb(X, z, fpx, fpz, o) {
  const C = PAL;
  const r = z * 62 + (nz(X * 2.5, z * 22) - 0.5) * 9 + (nz(X * 0.8 + 20, z * 3) - 0.5) * 18 + Math.sin(X * 2.2) * 3;
  const contrast = clamp01(1.25 - fpz * 62 * 0.5);
  let g = 0.5 + 0.5 * Math.sin(r);
  g = g * g;
  setc(o, C['wood-dark']);
  mixc(o, C.wood, 0.4 + 0.45 * (g * contrast + 0.5 * (1 - contrast)));
  mulc(o, 0.9 + (nz(X * 2, z * 14) - 0.5) * 0.35);
  // rayones
  const cs = 0.05, ci = Math.floor(X / cs), cj = Math.floor(z / cs);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const ii = ci + a, jj = cj + b, hs = hash2(ii, jj, 51);
    if (hs > 0.55) continue;
    const x0 = (ii + hash2(ii, jj, 52)) * cs, z0 = (jj + hash2(ii, jj, 53)) * cs, ang = (hash2(ii, jj, 54) - 0.5) * 1.1, len = 0.02 + 0.06 * hash2(ii, jj, 55);
    const ux = Math.cos(ang), uz = Math.sin(ang), qx = X - x0, qz = z - z0, along = qx * ux + qz * uz;
    if (along < 0 || along > len) continue;
    const d = Math.abs(-qx * uz + qz * ux);
    const cov = lineCov(d, 0.0012, Math.max(fpx, fpz * 0.4));
    if (cov > 0) mixc(o, C['wood-light'], cov * 0.55);
  }
  // borde del lado del médico más gastado, aros de taza, quemadura
  if (z < 0.78) mixc(o, C['wood-light'], (0.78 - z) * 1.1 * nz(X * 6, z * 30));
  for (const [cx, cz, R] of [[0.25, 1.32, 0.038], [-0.12, 1.4, 0.034], [0.46, 0.72, 0.036]]) {
    const d = Math.abs(Math.hypot(X - cx, z - cz) - R), cov = lineCov(d, 0.003, Math.max(fpx, fpz * 0.5));
    if (cov > 0) mulc(o, 1 - 0.3 * cov * nz(X * 20, z * 20) * 1.6);
  }
  const bd = Math.hypot((X + 0.6) / 0.012, (z - 1.18) / 0.008);
  if (bd < 1.6) mulc(o, 0.45 + 0.35 * clamp01(bd - 0.6));
  mulc(o, 1 - 0.25 * Math.exp(-(0.9 - Math.abs(X)) / 0.05));
}

/* pinta una región de la pantalla (x0, y0, w, h en px del escenario) con escala f */
function paintPlate(canvas, x0, y0, w, h, f, mode, rows) {
  palette();
  const W = Math.round(w * f), H = Math.round(h * f);
  if (!rows || rows[0] === 0) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext('2d');
  const r0 = rows ? rows[0] : 0, r1 = rows ? Math.min(H, rows[1]) : H;
  if (r1 <= r0) return false;
  const img = ctx.createImageData(W, r1 - r0), d = img.data, o = [0, 0, 0], acc = [0, 0, 0], hit = {};
  const px = 1 / f, skipDesk = mode === 'room' && !rows;
  for (let j = r0; j < r1; j++) {
    const sy = y0 + (j + 0.5) * px;
    for (let i = 0; i < W; i++) {
      const sx = x0 + (i + 0.5) * px, k = ((j - r0) * W + i) * 4;
      if (mode === 'desk') {
        const dy = (VY - sy) / K, dx = (sx - VX) / K;
        if (dy >= 0) { d[k + 3] = 0; continue; }
        const z = (EYE - HD) / -dy, X = dx * z;
        const cov = clamp01((0.9 - Math.abs(X)) * (K / z) * f + 0.5) * clamp01((sy - 615.2) * f + 0.5);
        if (cov <= 0 || z < 0.3) { d[k + 3] = 0; continue; }
        deskAlb(X, z, px * z / K, px * z * z / ((EYE - HD) * K), o);
        d[k] = o[0] * 255; d[k + 1] = o[1] * 255; d[k + 2] = o[2] * 255; d[k + 3] = cov * 255;
        continue;
      }
      if (skipDesk && sy > 618) { const zz = (EYE - HD) / ((sy - VY) / K); if (Math.abs((sx - VX) / K * zz) < 0.88) { d[k + 3] = 255; continue; } }
      roomHit(sx, sy, hit);
      const ss = hit.kind === 1 ? 2 : 1; // el piso lejano tiene mucho detalle por píxel: dos muestras verticales
      acc[0] = acc[1] = acc[2] = 0;
      for (let s = 0; s < ss; s++) {
        if (ss > 1) roomHit(sx, sy + (s - 0.5) * 0.5 * px, hit);
        const z = hit.z, fpH = px * z / K;
        if (hit.kind === 0) wallAlb(hit.X, hit.h, 0, fpH, fpH, o);
        else if (hit.kind === 1) floorAlb(hit.X, z, fpH, px * z * z / (EYE * K), o);
        else if (hit.kind === 2) ceilAlb(hit.X, z, o);
        else wallAlb(z, hit.h, hit.kind, px * z * z / (XW * K), fpH, o);
        acc[0] += o[0]; acc[1] += o[1]; acc[2] += o[2];
      }
      d[k] = (acc[0] / ss) * 255; d[k + 1] = (acc[1] / ss) * 255; d[k + 2] = (acc[2] / ss) * 255; d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, r0);
  return r1 < H;
}
function buildPlates() {
  const f = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
  paintPlate($('plate'), 0, 0, 1440, 900, f, 'room');
  const dp = $('deskPlate');
  paintPlate(dp, 0, 600, 1440, 300, f, 'desk');
  Object.assign(dp.style, { top: '600px', height: '300px' });
}
/* zona de la camilla en alta resolución, para cuando la cámara se acerca */
/* se pinta de a franjas, en ratos libres, para no trabar ninguna animación */
let camPlateRow = 0, camPlateBusy = false;
function buildCamPlate() {
  const c = $('plateCam');
  if (c.classList.contains('ready') || camPlateBusy) return;
  camPlateBusy = true;
  const f = Math.min(3, 2.5 * Math.max(1, window.devicePixelRatio || 1)), band = 6;
  const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 40));
  const work = (dl) => {
    let more = true;
    do { more = paintPlate(c, 0, 278, 576, 360, f, 'room', [camPlateRow, camPlateRow + band]); camPlateRow += band; } while (more && dl.timeRemaining() > 6);
    if (more) { idle(work); return; }
    Object.assign(c.style, { left: '0px', top: '278px', width: '576px', height: '360px' });
    c.classList.add('ready');
    camPlateBusy = false;
  };
  idle(work);
}
