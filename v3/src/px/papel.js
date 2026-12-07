/* ================= the paper itself =================
   No sheet on this desk is clean: every one is a small picture on the same grid as the rest of the drawing. Pulp and fibres, age
   at the edges, nicks and tired corners, the folds it was carried in, and what fell on it. Each kind has its own history and
   every sheet its own accidents (the seed is its name), so the same paper always looks the same.
   PAPEL.viste(element, kind, seed, w, h) leaves it in --tx (and --txm for the small sheet on the counter). */
const PAPEL = (() => {
  /* luz: how much one step of shade changes it; holes, folds and stains in parts of the sheet, sizes in art pixels */
  const K = {
    hoja: { c: [241, 230, 201], dobla: { h: [0.335, 0.668] }, aros: [[0.87, 0.44, 21]], dedos: 3, perfora: 1, viejo: 1 },
    rx: { c: [236, 227, 202], dobla: { h: [0.5], v: [0.49] }, arruga: 15, grasa: [[0.74, 0.5, 17], [0.62, 0.6, 8]], viejo: 1.5, roto: 1, dedos: 2 },
    res: { c: [239, 235, 216], barras: 1, guias: 1, dedos: 1, viejo: 0.4 },
    ecg: { c: [247, 231, 223], dobla: { v: [0.25, 0.5, 0.75] }, corte: 1, dedos: 1, viejo: 0.5, t: [201, 120, 106] },
    indic: { c: [241, 231, 205], block: 1, carbon: 1, dedos: 2, viejo: 0.8 },
    nota: { c: [226, 179, 148], dobla: { h: [0.52] }, arruga: 3, dedos: 1, viejo: 0.8 },
    contar: { c: [240, 232, 206], espiral: 1, aros: [[0.12, 0.93, 17]], dedos: 2, viejo: 0.7 },
    final: { c: [242, 232, 206], dobla: { h: [0.5] }, clip: 1, dedos: 2, viejo: 0.8 },
    carton: { c: [217, 179, 112], aros: [[0.8, 0.84, 23]], dedos: 4, viejo: 1.3, carton: 1 },
    pagina: { c: [239, 230, 200], dedos: 2, viejo: 1.2, libro: 1 },
    suelto: { c: [241, 230, 201], dedos: 1, viejo: 0.6, recto: 1 },
    foto: { c: [245, 241, 230], dedos: 2, viejo: 0.5, recto: 1 },
  };
  const azar = (txt) => { let a = 2166136261; for (const x of txt) a = Math.imul(a ^ x.charCodeAt(0), 16777619); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* smooth noise on a lattice of n pixels */
  function nube(r, W, H, n) {
    const a = Math.ceil(W / n) + 2, g = Array.from({ length: a * (Math.ceil(H / n) + 2) }, () => r() * 2 - 1), s = (t) => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.floor(x / n), j = Math.floor(y / n), u = s(x / n - i), v = s(y / n - j), o = j * a + i; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + a] * (1 - u) + g[o + a + 1] * u) * v; };
  }
  function pinta(kind, seed, W, H, mini) {
    const P = K[kind], r = azar(`${kind}${seed}`), N = W * H, luz = new Float32Array(N), tin = new Float32Array(N * 4), hay = new Uint8Array(N).fill(1);
    const en = (x, y) => x >= 0 && y >= 0 && x < W && y < H, suma = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (en(x, y)) luz[y * W + x] += v; };
    const falta = (x, y) => { if (en(x, y)) hay[y * W + x] = 0; };
    /* a colour laid over the paper */
    const moja = (x, y, c, a) => { x = Math.round(x); y = Math.round(y); if (!en(x, y)) return; const o = (y * W + x) * 4, k = 1 - tin[o + 3]; if (a <= 0) return; tin[o] += c[0] * a * k; tin[o + 1] += c[1] * a * k; tin[o + 2] += c[2] * a * k; tin[o + 3] += a * k; };
    const mancha = (cx, cy, R, f) => { for (let y = Math.floor(cy - R - 3); y <= cy + R + 3; y++) for (let x = Math.floor(cx - R - 3); x <= cx + R + 3; x++) f(x, y, Math.hypot(x - cx, y - cy), Math.atan2(y - cy, x - cx)); };

    /* pulp: clouds, grain and fibres */
    const n1 = nube(r, W, H, 26), n2 = nube(r, W, H, 9), n3 = nube(r, W, H, 5), k = P.carton ? 1.7 : 1;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o++) {
      luz[o] += (n1(x, y) * 0.9 + n2(x, y) * 0.65) * k - 0.1;
      const g = r(); if (g < 0.09 * k) luz[o] -= 0.9; else if (g > 0.955) luz[o] += 0.8;
      const b = Math.min(x, y, W - 1 - x, H - 1 - y), e = Math.max(0, 1 - b / (mini ? 4 : 13)); // it yellows from the outside in
      if (!P.libro) luz[o] -= e * e * (2.2 + n3(x, y) * 2.4) * P.viejo;
    }
    const L = mini ? 0.35 : 1;
    for (let i = N / 115 * k; i > 0; i--) { let x = r() * W, y = r() * H, a = r() * 6.28; const v = r() < 0.62 ? -1.05 : 1, n = 2 + r() * 5; for (let j = 0; j < n; j++) { suma(x, y, v); x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.9; } }
    for (let i = N / 3400 * L; i > 0; i--) { const x = r() * W, y = r() * H, a = 0.1 + r() * 0.22; moja(x, y, [94, 68, 40], a); if (r() < 0.2) moja(x + 1, y, [94, 68, 40], a * 0.7); }

    /* printed on continuous stationery: pale bars, and the strip with the holes that pull it */
    if (P.barras) for (let y = 0; y < H; y++) if (Math.floor((y + 6) / 18) % 2) for (let x = 0; x < W; x++) moja(x, y, [150, 182, 150], 0.13);
    if (P.guias && !mini) { for (const c of [4, W - 5]) for (let y = 6; y < H - 3; y += 11) { for (const [a, b] of [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1], [0, 2], [0, -2]]) falta(c + a, y + b); suma(c + 2, y, -3); suma(c + 1, y + 2, 2); } for (let y = 0; y < H; y += 3) { moja(8, y, [120, 96, 64], 0.4); moja(W - 9, y, [120, 96, 64], 0.4); } }

    /* folds: the sheet turns there, one side catches the light, and the fibre is broken along the line */
    const lado = mini ? 3 : 9;
    for (const f of (P.dobla || {}).h || []) { let y0 = f * H + (r() - 0.5) * 3, d = 0; for (let x = 0; x < W; x++) { if (r() < 0.05) d += r() < 0.5 ? -1 : 1; d *= 0.97; const y = Math.round(y0 + d); suma(x, y, r() < 0.86 ? -3.4 : 1); suma(x, y + 1, r() < 0.8 ? 2.4 : 0); for (let j = 1; j <= lado; j++) { suma(x, y - j, -1.5 * (1 - j / lado)); suma(x, y + 1 + j, 1.1 * (1 - j / lado)); } } }
    for (const f of (P.dobla || {}).v || []) { let x0 = f * W + (r() - 0.5) * 3, d = 0; for (let y = 0; y < H; y++) { if (r() < 0.05) d += r() < 0.5 ? -1 : 1; d *= 0.97; const x = Math.round(x0 + d); suma(x, y, r() < 0.86 ? -3.2 : 1); suma(x + 1, y, r() < 0.8 ? 2.4 : 0); for (let j = 1; j <= lado; j++) { suma(x - j, y, 1.1 * (1 - j / lado)); suma(x + 1 + j, y, -1.5 * (1 - j / lado)); } } }
    if (P.dobla && P.dobla.h && P.dobla.v) for (const fy of P.dobla.h) for (const fx of P.dobla.v) mancha(fx * W, fy * H, 3, (x, y, d) => { if (d < 1.2 && r() < 0.6) falta(x, y); else if (d < 3) suma(x, y, -2 * r()); }); // where two folds cross, it has worn through

    /* it was crumpled in a pocket: straight creases, each one the edge between two little planes */
    for (let i = (P.arruga || 0) * (mini ? 0.5 : 1); i > 0; i--) {
      let x = r() * W, y = r() * H, a = r() * 6.28; const n = (0.25 + r() * 0.5) * Math.min(W, H), nx = -Math.sin(a), ny = Math.cos(a), s = r() < 0.5 ? 1 : -1, an = mini ? 3 : 5 + r() * 6;
      for (let j = 0; j < n; j++) { const f = Math.min(1, j / 6, (n - j) / 6); suma(x, y, -2.8 * f); suma(x + nx * s, y + ny * s, 2.2 * f); for (let q = 2; q < an; q++) { suma(x + nx * s * q, y + ny * s * q, 1.2 * f * (1 - q / an)); suma(x - nx * s * (q - 1), y - ny * s * (q - 1), -1.2 * f * (1 - q / an)); } x += Math.cos(a); y += Math.sin(a); if (r() < 0.03) a += (r() - 0.5) * 0.9; }
    }

    /* what fell on it */
    for (const [fx, fy, R] of mini ? [] : P.aros || []) {
      const b = r() * 6.28, cx = fx * W, cy = fy * H, c = [134, 98, 52];
      mancha(cx, cy, R, (x, y, d, a) => { const w = Math.sin(a * 3 + b) * 0.7, roto = Math.sin(a + b) * 0.5 + 0.5, e = Math.abs(d - R - w); if (d < R - 1) moja(x, y, c, 0.035); if (e < 0.9) moja(x, y, c, (0.16 + 0.2 * roto) * (r() < 0.9 ? 1 : 0.4)); else if (e < 2 && r() < 0.5) moja(x, y, c, 0.1 * roto); });
      for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = R + 3 + r() * 7; moja(cx + Math.cos(a) * d, cy + Math.sin(a) * d, c, 0.3); }
    }
    for (const [fx, fy, R] of P.grasa || []) { const q = mini ? R * W / 143 : R, b = r() * 6; mancha(fx * W, fy * H, q, (x, y, d, a) => { const R2 = q * (0.86 + 0.14 * Math.sin(a * 2 + b) + 0.06 * Math.sin(a * 5)); if (d < R2) moja(x, y, [168, 132, 66], d > R2 - 1.3 ? 0.3 : 0.17); }); }
    /* fingers: the same corners everybody grabs */
    for (let i = mini ? 0 : P.dedos; i > 0; i--) {
      const izq = r() < 0.5, cx = izq ? 3 + r() * 9 : W - 4 - r() * 9, cy = H * (0.12 + r() * 0.8), ar = 0.3 + r() * 0.5, t = P.carbon && i > 1 ? [52, 74, 128] : [86, 72, 58];
      mancha(cx, cy, 8, (x, y, d) => { const dx = x - cx, dy = y - cy, u = dx * Math.cos(ar) + dy * Math.sin(ar), v = -dx * Math.sin(ar) + dy * Math.cos(ar), e = Math.hypot(u / 4.6, v / 7), s = Math.hypot(u, v * 0.8 + 2); if (e < 1 && Math.floor(s + n3(Math.abs(x), Math.abs(y))) % 2 === 0) moja(x, y, t, (P.carbon && i > 1 ? 0.2 : 0.15) * (1.1 - e)); });
    }
    if (P.carbon && !mini) for (let i = 0; i < 3; i++) { const x0 = r() * W * 0.7 + 10, y0 = H * (0.2 + r() * 0.5); for (let j = 0; j < 18 + r() * 24; j++) for (let q = 0; q < 2; q++) if (r() < 0.5) moja(x0 + j, y0 + q + j * 0.12, [52, 74, 128], 0.11); }

    /* how it was held: punched for the binder, torn off a pad, off a spiral, out of the machine, or under a rusty clip */
    const hueco = (cx, cy, R) => mancha(cx, cy, R, (x, y, d) => { if (d < R) falta(x, y); else if (d < R + 1.1) suma(x, y, y > cy ? 2.5 : -3.5); });
    if (P.perfora && !mini) for (const f of [0.385, 0.615]) hueco(3.6, f * H, 2);
    if (P.block) { for (let x = 0, n = 1; x < W; x++) { if (r() < 0.4) n = Math.floor(r() * 3); for (let y = 0; y < n; y++) falta(x, y); if (x % 4 === 3) falta(x, n); suma(x, n, 3); } }
    if (P.espiral) for (let x = 6; x < W - 4; x += mini ? 4 : 8) { const ab = r() < 0.6; for (let y = mini ? 0 : 2; y < (mini ? 2 : 5); y++) for (let j = 0; j < (mini ? 1 : 3); j++) falta(x + j, y); if (ab) for (let y = 0; y < 2; y++) for (let j = 0; j < 2; j++) falta(x + (r() < 0.5 ? 0 : 1) + j, y); }
    if (P.corte) for (let y = 0; y < H; y++) { if (y % 3) falta(W - 1, y); if (r() < 0.3) falta(W - 2, y); }
    if (P.clip && !mini) for (const [x0, w, a, b] of [[W * 0.5, 7, 0, 22], [W * 0.5 + 2, 3, 0, 17]]) for (let y = a; y < b; y++) for (const x of [x0, x0 + w]) if (r() < 0.8) moja(x, y, [142, 78, 34], 0.34);
    /* corners and nicks */
    if (!P.recto && !P.libro) {
      const q = mini ? 1 : 2 + Math.round(P.viejo), esq = [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]], dobla = Math.floor(r() * 2) + 2;
      esq.forEach(([x, y, sx, sy], i) => {
        const n = Math.floor(r() * q) + (i === dobla ? 2 : 0);
        for (let a = 0; a <= n; a++) for (let b = 0; b + a < n; b++) falta(x + a * sx, y + b * sy);
        if (mini) return;
        const m = n + 3 + Math.round(r() * 4); for (let a = 0; a <= m; a++) { suma(x + a * sx, y + (m - a) * sy, -2.6); suma(x + (a + 1) * sx, y + (m - a) * sy, 1.8); } // it was bent once and went back
      });
      for (let i = (W + H) / 40 * P.viejo * L; i > 0; i--) { const v = r() < 0.5, t = r() * (v ? H : W), f = r() < 0.5, n = 1 + Math.floor(r() * 3); if (P.block && !v && !f) continue; for (let j = 0; j < n; j++) falta(v ? (f ? 0 : W - 1) : t + j, v ? t + j : (f ? H - 1 : 0)); }
      if (P.roto && !mini) { const y0 = H * 0.5; for (let x = 0; x < 11; x++) { falta(W - 1 - x, Math.round(y0 + Math.sin(x) * 0.8)); if (x < 4) falta(W - 1 - x, Math.round(y0) + 1); suma(W - 1 - x, Math.round(y0 + Math.sin(x) * 0.8) + 1, 3); } } // the fold has begun to tear
    }
    /* thickness: light on the edge that faces the tube, shade on the other, whatever its outline became */
    const no = (x, y) => !en(x, y) || !hay[y * W + x];
    if (!P.libro) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (no(x, y)) continue; if (no(x, y - 1) || no(x - 1, y)) luz[y * W + x] += 4; else if (no(x, y + 1) || no(x + 1, y)) luz[y * W + x] -= 5; }

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data;
    const som = [0.023, 0.028, 0.038]; // paper darkens towards brown, not towards grey
    for (let o = 0; o < N; o++) {
      const v = Math.round(luz[o] * 1.25) / 1.25, a = tin[o * 4 + 3], q = o * 4;
      for (let j = 0; j < 3; j++) { const b = v > 0 ? P.c[j] + (255 - P.c[j]) * Math.min(1, v * 0.09) : P.c[j] * (1 + Math.max(-12, v) * som[j]); D[q + j] = b * (1 - a) + tin[q + j]; }
      D[q + 3] = hay[o] ? 255 : 0;
    }
    g.putImageData(im, 0, 0);
    return cv.toDataURL();
  }
  const hechos = new Map();
  function url(kind, seed, W, H, mini) {
    const key = [kind, seed, W, H, mini].join();
    if (!hechos.has(key)) { if (hechos.size > 60) hechos.delete(hechos.keys().next().value); hechos.set(key, pinta(kind, seed, W, H, mini)); }
    return hechos.get(key);
  }
  const vestidos = new Map();
  function viste(el, kind, seed, w, h, sk) {
    if (!K[kind]) return;
    vestidos.set(el, [kind, seed, w, h, sk]);
    const u = PX.u, W = Math.round(w / u), H = Math.round(h / u);
    el.classList.add('conpapel');
    el.style.setProperty('--tx', `url("${url(kind, seed, W, H)}")`);
    if (!sk) return;
    el.style.setProperty('--txm', `url("${url(kind, seed, Math.max(8, Math.round(w * sk / u)), Math.max(8, Math.round(h * sk / u)), true)}")`);
  }
  PX.onScale(() => { for (const [el, a] of [...vestidos]) if (el.isConnected) viste(el, ...a); else vestidos.delete(el); });
  /* which paper each thing is made of */
  const clase = (cls) => { const c = ` ${cls} `; return [['hoja', 'hoja'], ['rx', 'rx'], ['res--ecg', 'ecg'], ['res', 'res'], ['indic', 'indic'], ['nota', 'nota'], ['contar', 'contar'], ['final', 'final'], ['fotos', 'final'], ['foto', 'foto'], ['carpeta', 'carton'], ['ficha', 'carton']].find(([a]) => c.includes(` ${a} `))?.[1]; };
  return { viste, clase };
})();
