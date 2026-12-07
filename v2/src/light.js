/* ================= luz: mapas de iluminación calculados una vez =================
   Cada píxel del mapa sabe qué superficie ve (piso, pared, tablero, un objeto o un personaje) y suma las luces
   que le llegan: la lámpara del escritorio (con sombras suaves de los objetos), el rebote de esa luz en los papeles,
   el tubo del techo, el pasillo por la puerta, la luz de sodio de la calle por la ventana y el negatoscopio.
   El grupo .light multiplica la escena; adentro, el tubo, la puerta y la lámpara de la camilla se suman (plus-lighter)
   y las siluetas de los personajes reemplazan (normal), así cada capa se enciende con solo cambiar su opacidad. */
const LIGHT_RES = 0.5;
function buildLight() {
  const S = LIGHT_RES, W = Math.round(1440 * S), H = Math.round(900 * S), N = W * H;
  const amb = hexOf('l-amb'), cLamp = hexOf('l-lamp'), cB = hexOf('l-bounce'), cF = hexOf('l-fluo'), cD = hexOf('l-door'), cS = hexOf('l-sodium'), cN = hexOf('l-negato'), cC = hexOf('l-cam');
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /* fuentes */
  const bulb = LAMP.bulb, ldir = LAMP.dir, lu = norm3(cross(ldir, [0, 1, 0])), lw = cross(ldir, lu);
  const bulbs = [[0.045, 0], [-0.045, 0], [0, 0.045], [0, -0.045], [0, 0]].map(([a, b]) => add3(add3(bulb, lu, a), lw, b));
  const lampSpot = { cIn: Math.cos(30 * Math.PI / 180), cOut: Math.cos(70 * Math.PI / 180), I: 0.18 };
  const bounce = { pos: [-0.22, 0.9, 0.95], I: 0.34 };
  const tubes = [-0.5, 0, 0.5].map((X) => [X, 3.39, 4.9]);
  const street = [4.6, 7.2, 4.5];
  const cam = { pos: add3(CAMLAMP.head, CAMLAMP.dir, 0.07), dir: CAMLAMP.dir, cIn: Math.cos(16 * Math.PI / 180), cOut: Math.cos(40 * Math.PI / 180), I: 0.75 };
  const doorPts = [];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) doorPts.push([DOOR.X0 + 0.28 + a * 0.56, 0.25 + b * 0.55, ZB - 0.05]);

  /* objetos que tapan la lámpara (cilindros verticales, en metros) */
  const T = DESK;
  const occ = [
    { x: T.tensio.X - 0.02, z: T.tensio.z, r: 0.075, h1: HD + 0.09 },
    { x: T.termo.X, z: T.termo.z, r: T.termo.r, h1: HD + 0.37 },
    { x: T.mate.X, z: T.mate.z, r: T.mate.r, h1: HD + T.mate.h },
    { x: (T.phone.X0 + T.phone.X1) / 2, z: (T.phone.z0 + T.phone.z1) / 2, r: 0.11, h1: HD + 0.15 },
    ...T.stamps.map((X) => ({ x: X, z: (T.rack.z0 + T.rack.z1) / 2, r: 0.026, h1: HD + 0.14 })),
    { x: LAMP.base[0], z: LAMP.base[2], r: 0.012, h1: LAMP.el[1] },
  ].map((o) => ({ ...o, h0: HD - 0.01 }));
  function lit(p, q) {
    const dx = q[0] - p[0], dz = q[2] - p[2], dh = q[1] - p[1];
    for (const o of occ) {
      const fx = p[0] - o.x, fz = p[2] - o.z, a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - o.r * o.r;
      const disc = b * b - 4 * a * c;
      if (disc <= 0 || a === 0) continue;
      const sq = Math.sqrt(disc), t0 = Math.max(0.001, (-b - sq) / (2 * a)), t1 = Math.min(1, (-b + sq) / (2 * a));
      if (t1 <= t0) continue;
      const hA = p[1] + dh * t0, hB = p[1] + dh * t1;
      if (Math.min(hA, hB) <= o.h1 && Math.max(hA, hB) >= o.h0) return false;
    }
    return true;
  }
  const point = (o, p, n, pos, I, c, eDir, ek, k = 1) => {
    const l = sub(pos, p), d2 = dot(l, l), d = Math.sqrt(d2);
    const ndl = (n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) / d;
    if (ndl <= 0) return;
    let e = 1;
    if (eDir) e = (1 - ek) + ek * Math.max(0, -(l[0] * eDir[0] + l[1] * eDir[1] + l[2] * eDir[2]) / d);
    const f = I * ndl * e * k / (d2 + 0.03);
    o[0] += c[0] * f; o[1] += c[1] * f; o[2] += c[2] * f;
  };
  const spot = (o, p, n, pos, dir, s, c, shadows) => {
    const l = sub(pos, p), d2 = dot(l, l), d = Math.sqrt(d2);
    const ndl = dot(n, l) / d;
    if (ndl <= 0) return;
    const ca = -dot(l, dir) / d;
    if (ca <= s.cOut) return;
    let vis = 1;
    if (shadows) { let k = 0; for (const b of bulbs) if (lit(p, b)) k++; vis = k / bulbs.length; if (!vis) return; }
    const sp = smooth(s.cOut, s.cIn, ca), f = s.I * ndl * sp * vis / (d2 + 0.02);
    o[0] += c[0] * f; o[1] += c[1] * f; o[2] += c[2] * f;
  };
  /* luz de la calle por la ventana: pasa por los vidrios de abajo y entre las tablillas de la persiana */
  const windowLight = (o, p, n) => {
    if (p[0] >= XW - 0.01) return;
    const t = (XW - p[0]) / (street[0] - p[0]), h = p[1] + t * (street[1] - p[1]), z = p[2] + t * (street[2] - p[2]);
    if (z < WIN.z0 || z > WIN.z1 || h < WIN.h0 || h > WIN.h1) return;
    const zm = (WIN.z0 + WIN.z1) / 2;
    if (Math.abs(z - zm) < 0.03 || Math.abs(h - 2.62) < 0.02) return;
    if (h > 2.78 && ((WIN.h1 - h) / 0.042) % 1 < 0.78) return;
    const l = norm3(sub(street, p)), ndl = dot(n, l);
    if (ndl <= 0) return;
    const f = 0.3 * ndl;
    o[0] += cS[0] * f; o[1] += cS[1] * f; o[2] += cS[2] * f;
  };

  /* figuras recortadas en pantalla: lo que está ahí no es la pared de atrás sino el objeto, más cerca */
  const inPoly = (x, y, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { if (((q[i][1] > y) !== (q[j][1] > y)) && (x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0])) c = !c; } return c; };
  const shape = (pts, z, n) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { pts, x0, y0, x1, y1, z, n: norm3(n) }; };
  const cylShape = (X, z, r, h0, h1, n = [0, 0.15, -1]) => { const b = hdisc(X, h0, z, r), t = hdisc(X, h1, z, r); return shape([[t.cx - t.rx, t.cy - t.ry], [t.cx + t.rx, t.cy - t.ry], [b.cx + b.rx, b.cy + b.ry * 0.6], [b.cx - b.rx, b.cy + b.ry * 0.6]], z, n); };
  const ph = T.phone;
  const objs = [
    cylShape(T.termo.X, T.termo.z, T.termo.r * 0.94, HD, HD + 0.37),
    cylShape(T.mate.X, T.mate.z, T.mate.r * 1.05, HD, HD + T.mate.h, [0, 0.5, -1]),
    shape(hull([D(ph.X0 + 0.01, ph.z1 - 0.01, HD + 0.12), D(ph.X1, ph.z1 - 0.01, HD + 0.12), D(ph.X1, ph.z0, HD), D(ph.X0 + 0.01, ph.z0, HD), D(ph.X0 + 0.02, ph.z0, HD + 0.15), D(ph.X1 - 0.02, ph.z0, HD + 0.15)]), (ph.z0 + ph.z1) / 2, [0, 0.8, -0.6]),
    ...T.stamps.map((X) => cylShape(X, (T.rack.z0 + T.rack.z1) / 2, 0.02, HD, HD + 0.12)),
    shape(hull([...circ3(add3(LAMP.hj, LAMP.dir, 0.02), LAMP.dir, LAMP.rTop * 0.8, 12), ...circ3(LAMP.mouth, LAMP.dir, LAMP.rMouth * 0.85, 16)]), LAMP.hj[2], [0, -0.4, -1]),
  ];
  const objAt = (x, y) => { for (const s of objs) if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1 && inPoly(x, y, s.pts)) return s; return null; };

  /* superficie de cada píxel */
  /* el escritorio y sus objetos van en una capa aparte, que se apaga cuando la cámara va a la camilla */
  const deskSurf = (sx, sy) => {
    const ob = objAt(sx, sy);
    const dx = (sx - VX) / K, dy = (VY - sy) / K;
    if (ob) { const z = ob.z; return { p: [dx * z, EYE + dy * z, z], n: ob.n, kind: 'obj' }; }
    if (dy < 0) {
      const z = (EYE - HD) / -dy, X = dx * z;
      if (Math.abs(X) <= 0.9 && z <= 1.475 && sy >= 615) return { p: [X, HD, z], n: [0, 1, 0], kind: 'desk' };
    }
    return null;
  };
  const surf = (sx, sy) => {
    const h = roomHit(sx, sy), p = [h.X, h.h, h.z];
    const n = h.kind === 0 ? [0, 0, -1] : h.kind === 1 ? [0, 1, 0] : h.kind === 2 ? [0, -1, 0] : h.kind === 3 ? [1, 0, 0] : [-1, 0, 0];
    return { p, n, kind: h.kind };
  };
  const ao = (s) => {
    const [X, h, z] = s.p;
    if (s.kind === 'desk' || s.kind === 'obj') return 1;
    const dw = Math.min(XW - Math.abs(X), ZB - z);
    if (s.kind === 1) return 1 - 0.55 * Math.exp(-dw / 0.28);
    if (s.kind === 2) return 0.75 - 0.35 * Math.exp(-dw / 0.5);
    const corner = s.kind === 0 ? XW - Math.abs(X) : ZB - z;
    return (1 - 0.45 * Math.exp(-h / 0.3)) * (1 - 0.3 * Math.exp(-(HC - h) / 0.5)) * (1 - 0.4 * Math.exp(-corner / 0.35));
  };
  const emissive = (s) => {
    if (s.kind === 0) {
      const [X, h] = s.p;
      if (X > NEGATO.X0 && X < NEGATO.X1 && h > NEGATO.h0 && h < NEGATO.h1) return 0.95;
      if (X > DOOR.X0 && X < DOOR.X1 && h > 2.32 && h < 2.84) return 0.85;
      if (X > DOOR.X0 + 0.168 && X < DOOR.X1 - 0.168 && h > 1.18 && h < 2.04) return 0.72;
    }
    if (s.kind === 4) { const [, h, z] = s.p; if (z > WIN.z0 && z < WIN.z1 && h > WIN.h0 && h < 2.78) return 0.85; }
    return 0;
  };

  /* hombro suave: el papel bajo la lámpara queda cálido y claro pero nunca blanco plano */
  const shoulder = (x) => (x < 0.55 ? x : 0.55 + 0.37 * (1 - Math.exp(-(x - 0.55) / 0.37)));
  const rawDesk = new Float32Array(N * 3), deskL = new Float32Array(N * 4), base = new Float32Array(N * 3), tube = new Float32Array(N * 3), door = new Float32Array(N * 3), camm = new Float32Array(N * 3);
  const o = [0, 0, 0];
  for (let j = 0; j < H; j++) {
    const sy = (j + 0.5) / S;
    for (let i = 0; i < W; i++) {
      const sx = (i + 0.5) / S, k = (j * W + i) * 3, rs = surf(sx, sy), ds = deskSurf(sx, sy);
      // base: ambiente, lámpara, rebote, calle, puerta cerrada
      for (const s of ds ? [rs, ds] : [rs]) {
        const a = ao(s), p = s.p, n = s.n;
        o[0] = amb[0] * a; o[1] = amb[1] * a; o[2] = amb[2] * a;
        spot(o, p, n, bulb, ldir, lampSpot, cLamp, s.kind === 'desk');
        point(o, p, n, bounce.pos, bounce.I, cB, [0, 1, 0], 0.75, a);
        windowLight(o, p, n);
        point(o, p, n, [1.56, 1.6, ZB - 0.05], 0.035, cD, [0, 0, -1], 0.8, a);
        point(o, p, n, [-2.07, 1.88, ZB - 0.1], 0.03, cN, [0, 0, -1], 0.6, a);
        if (s.kind === 1 && p[2] > 4.9) { const fx = smooth(DOOR.X0 - 0.06, DOOR.X0 + 0.06, p[0]) * (1 - smooth(DOOR.X1 - 0.06, DOOR.X1 + 0.06, p[0])); const g = 0.5 * Math.exp(-(ZB - p[2]) / 0.1) * fx; o[0] += cD[0] * g; o[1] += cD[1] * g; o[2] += cD[2] * g; }
        const em = emissive(s);
        if (em) { o[0] = Math.max(o[0], em); o[1] = Math.max(o[1], em); o[2] = Math.max(o[2], em); }
        if (s === rs) { base[k] = o[0]; base[k + 1] = o[1]; base[k + 2] = o[2]; }
        else { const q = (k / 3) * 4; for (let c = 0; c < 3; c++) { rawDesk[(k / 3) * 3 + c] = o[c]; deskL[q + c] = shoulder(o[c]); } deskL[q + 3] = 1; }
      }
      const s = ds || rs, p = s.p, n = s.n, a = ao(s);
      // tubo del techo
      o[0] = o[1] = o[2] = 0;
      for (const t of tubes) point(o, p, n, t, 0.42, cF, [0, -1, 0], 0.8, a);
      tube[k] = o[0]; tube[k + 1] = o[1]; tube[k + 2] = o[2];
      // pasillo con la puerta abierta
      o[0] = o[1] = o[2] = 0;
      if (s.kind === 0 && p[0] > DOOR.X0 && p[0] < DOOR.X1 && p[1] < DOOR.H) o[0] = o[1] = o[2] = 1.2;
      else for (const d of doorPts) point(o, p, n, d, 0.475, cD, [0, 0, -1], 0.85, a);
      door[k] = o[0]; door[k + 1] = o[1]; door[k + 2] = o[2];
      // lámpara de la camilla
      o[0] = o[1] = o[2] = 0;
      if (sx < 640 && sy > 230 && sy < 700) spot(o, p, n, cam.pos, cam.dir, cam, cC, false);
      camm[k] = o[0]; camm[k + 1] = o[1]; camm[k + 2] = o[2];
    }
  }

  /* siluetas: Rubén sentado, Ibarra parado en el consultorio, Rubén acostado */
  const sil = (shapes, z, n, extra) => {
    const out = new Float32Array(N * 4), nn = norm3(n);
    for (let j = 0; j < H; j++) {
      const sy = (j + 0.5) / S;
      for (let i = 0; i < W; i++) {
        const sx = (i + 0.5) / S;
        let m = 0;
        for (const sh of shapes) m = Math.max(m, sh(sx, sy));
        if (m <= 0) continue;
        const dx = (sx - VX) / K, dy = (VY - sy) / K, p = typeof z === 'function' ? z(sx, sy) : [dx * z, EYE + dy * z, z];
        o[0] = amb[0]; o[1] = amb[1]; o[2] = amb[2];
        if (extra) extra(o, p, nn);
        const k = (j * W + i) * 4;
        out[k] = o[0]; out[k + 1] = o[1]; out[k + 2] = o[2]; out[k + 3] = m;
      }
    }
    return out;
  };
  const softEll = (cx, cy, rx, ry, fe = 14) => (x, y) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return clamp01((1 - d) * Math.min(rx, ry) / fe); };
  const softPoly = (q, fe = 10) => { const s0 = shape(q, 0, [0, 0, 1]); return (x, y) => { if (x < s0.x0 - fe || x > s0.x1 + fe || y < s0.y0 - fe || y > s0.y1 + fe) return 0; if (!inPoly(x, y, q)) return 0; let dmin = 1e9; for (let i = 0, j2 = q.length - 1; i < q.length; j2 = i++) { const ax = q[j2][0], ay = q[j2][1], bx = q[i][0], by = q[i][1], vx = bx - ax, vy = by - ay, t = clamp01(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)); dmin = Math.min(dmin, Math.hypot(x - ax - vx * t, y - ay - vy * t)); } return clamp01(dmin / fe); }; };
  const people = (o2, p, n) => {
    spot(o2, p, n, bulb, ldir, lampSpot, cLamp, false);
    point(o2, p, n, bounce.pos, bounce.I * 2.2, cB, [0, 1, 0], 0.75);
    for (const t of tubes) point(o2, p, n, t, 0.42 * 0.5, cF, [0, -1, 0], 0.8);
  };
  const pat = sil([softEll(620, 420, 64, 90), softEll(541, 430, 40, 92, 12), softEll(699, 430, 40, 92, 12), softPoly([[468, 532], [540, 506], [700, 506], [772, 532], [786, 640], [454, 640]], 16)], 1.92, [0, -0.12, -1], people);
  const ib = FIG.ibJefe, iu = ib.h / 482, ix = ib.x - 120 * iu, iy = ib.foot - 496 * iu, U = (x, y) => [ix + (x + 20) * iu, iy + y * iu];
  const jefeZ = (K * (EYE - 0)) / (ib.foot - VY);
  const jefe = sil([softEll(...U(100, 88), 38 * iu, 44 * iu, 8), softPoly([U(30, 162), U(170, 162), U(178, 416), U(138, 490), U(62, 490), U(22, 416)], 12)], jefeZ, [0, 0, -1], (o2, p, n) => {
    people(o2, p, n);
    const f = 0.2; o2[0] += cLamp[0] * f; o2[1] += cLamp[1] * f; o2[2] += cLamp[2] * f;
  });
  // Marta, en los dos lugares donde se para: junto a la mesa y al lado de la camilla
  const martaAt = ([X, z], warm = 0) => {
    const p = figAt('marta', X, z), u = p.h / 482, x0 = p.x - 120 * u, y0 = p.foot - 496 * u, M = (x, y) => [x0 + (x + 20) * u, y0 + y * u];
    return sil([softEll(...M(100, 102), 46 * u, 72 * u, 8), softPoly([M(34, 160), M(166, 160), M(186, 210), M(190, 404), M(146, 494), M(54, 494), M(10, 404), M(14, 210)], 12)], z, [0, 0, -1], (o2, q, n) => {
      people(o2, q, n);
      const f = 0.2; for (let c = 0; c < 3; c++) o2[c] += cLamp[c] * f + cC[c] * warm;
    });
  };
  const nDesk = martaAt(SPOT.nDesk), nBed = martaAt(SPOT.nBed, 0.3);
  const lz = (x, y) => { const dx = (x - VX) / K, dy = (VY - y) / K, z = (EYE - 0.95) / -dy; return [dx * z, 0.95, z]; };
  const lyingShape = softPoly([[-4, 0], [-4, -84], [292, -80], [528, -124], [590, -248], [682, -240], [660, -112], [600, 0]].map(([x, y]) => lieP(x, y)), 6);
  const lying = sil([lyingShape], lz, [0.3, 1, -0.4], (o2, p, n) => { spot(o2, p, n, cam.pos, cam.dir, cam, cC, false); const f = 0.3; o2[0] += cC[0] * f; o2[1] += cC[1] * f; o2[2] += cC[2] * f; });

  /* a canvas: el mapa se suaviza un poco para que las sombras sean blandas */
  const toCanvas = (cls, arr, ch, blur, scale = 1) => {
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const ctx = off.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
    for (let q = 0; q < N; q++) {
      const a = q * ch, b = q * 4;
      d[b] = Math.min(255, arr[a] * 255 * scale); d[b + 1] = Math.min(255, arr[a + 1] * 255 * scale); d[b + 2] = Math.min(255, arr[a + 2] * 255 * scale);
      d[b + 3] = ch === 4 ? Math.min(255, arr[a + 3] * 255) : 255;
    }
    ctx.putImageData(img, 0, 0);
    const c = document.createElement('canvas');
    c.width = W; c.height = H; c.className = cls;
    const cx = c.getContext('2d');
    if (blur) cx.filter = `blur(${blur}px)`;
    cx.drawImage(off, 0, 0);
    return c;
  };
  const bloom = new Float32Array(N * 3);
  for (let q = 0; q < N; q++) for (let c = 0; c < 3; c++) bloom[q * 3 + c] = Math.max(0, (deskL[q * 4 + 3] ? rawDesk[q * 3 + c] : base[q * 3 + c]) - 1.05) * 0.22;
  const light = $('light'), glow = $('glow');
  light.innerHTML = '';
  light.append(
    toCanvas('lm-base', base, 3, 1.2),
    toCanvas('lm-desk', deskL, 4, 1.2),
    toCanvas('lm-tube lm-add', tube, 3, 1.5),
    toCanvas('lm-door lm-add', door, 3, 1.5),
    toCanvas('lm-cam lm-add', camm, 3, 1.5),
    toCanvas('lm-cam lm-add', lying, 4, 1),
    toCanvas('lm-pat', pat, 4, 1.5),
    toCanvas('lm-jefe', jefe, 4, 1.5),
    toCanvas('lm-ndesk', nDesk, 4, 1.5),
    toCanvas('lm-nbed', nBed, 4, 1.5),
  );
  light.insertAdjacentHTML('beforeend', `<svg class="lm-shadow" viewBox="0 0 1440 900"><defs><linearGradient id="dsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".9"/><stop offset="1" stop-color="${v('ink')}" stop-opacity="0"/></linearGradient><filter id="dshb"><feGaussianBlur stdDeviation="6"/></filter></defs><polygon points="896,558 928,558 1010,720 846,720" fill="url(#dsh)" filter="url(#dshb)"/></svg>`);
  glow.innerHTML = '';
  glow.append(toCanvas('g-bloom', bloom, 3, 10));
  glow.insertAdjacentHTML('beforeend', glowSVG());
}
