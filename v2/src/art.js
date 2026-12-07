/* ================= arte: la sala vista desde la silla del médico ================= */
/* Una sola perspectiva: ojo a 1,2 m, punto de fuga en (720, 410). X a la derecha, h hacia arriba, z hacia el fondo, en metros. */
const K = 687.5, VX = 720, VY = 410, EYE = 1.2;
const ZB = 5.5, XW = 3.12, HC = 4.0, HD = 0.76; // pared del fondo, paredes laterales, techo, tablero del escritorio
const P = (X, h, z) => [VX + X * K / z, VY + (EYE - h) * K / z];
const n1 = (x) => x.toFixed(1);
const pt = (p) => `${n1(p[0])},${n1(p[1])}`;
const poly = (pts, attrs) => `<polygon points="${pts.map(pt).join(' ')}" ${attrs}/>`;
const v = (name) => `var(--g-${name})`;
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const line = (a, b, attrs) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" ${attrs}/>`;
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const BW = (X, h) => P(X, h, ZB);
const bwRect = (X0, h0, X1, h1, attrs) => { const a = BW(X0, h1), b = BW(X1, h0); return `<rect x="${n1(a[0])}" y="${n1(a[1])}" width="${n1(b[0] - a[0])}" height="${n1(b[1] - a[1])}" ${attrs}/>`; };
const SW = (sign, z, h) => P(sign * XW, h, z);
const swQuad = (sign, z0, z1, h0, h1, attrs) => poly([SW(sign, z0, h1), SW(sign, z1, h1), SW(sign, z1, h0), SW(sign, z0, h0)], attrs);
/* círculo en 3D (centro, normal, radio), proyectado */
function circ3(c, n, r, seg = 32) {
  const nn = norm3(n), ax = Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross(nn, ax)), w = cross(nn, u), out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, cu = Math.cos(a) * r, sv = Math.sin(a) * r;
    out.push(P(c[0] + u[0] * cu + w[0] * sv, c[1] + u[1] * cu + w[1] * sv, c[2] + u[2] * cu + w[2] * sv));
  }
  return out;
}
/* disco horizontal y cilindro vertical vistos desde arriba */
function hdisc(X, h, z, r) { const c = P(X, h, z); return { cx: c[0], cy: c[1], rx: r * K / z, ry: Math.max(0.6, r * K * Math.abs(EYE - h) / (z * z)) }; }
const ell = (e, attrs) => `<ellipse cx="${n1(e.cx)}" cy="${n1(e.cy)}" rx="${n1(e.rx)}" ry="${n1(e.ry)}" ${attrs}/>`;
function cylPath(X, z, r, h0, h1) {
  const b = hdisc(X, h0, z, r), t = hdisc(X, h1, z, r);
  return `M${n1(t.cx - t.rx)} ${n1(t.cy)} L${n1(b.cx - b.rx)} ${n1(b.cy)} A${n1(b.rx)} ${n1(b.ry)} 0 0 0 ${n1(b.cx + b.rx)} ${n1(b.cy)} L${n1(t.cx + t.rx)} ${n1(t.cy)} A${n1(t.rx)} ${n1(t.ry)} 0 0 1 ${n1(t.cx - t.rx)} ${n1(t.cy)}Z`;
}
function cyl(X, z, r, h0, h1, body, top, shade = 'cylS') {
  const d = cylPath(X, z, r, h0, h1);
  return `<path d="${d}" fill="${body}"/>${shade ? `<path d="${d}" fill="url(#${shade})"/>` : ''}${top ? ell(hdisc(X, h1, z, r), `fill="${top}"`) : ''}`;
}
/* caja alineada a los ejes: caras visibles desde el ojo */
function box(X0, X1, h0, h1, z0, z1, fill, o = {}) {
  let s = '';
  const dk = (a) => `<polygon points="${a}" fill="${v('ink')}" opacity="`;
  if (X0 > 0) { const q = [P(X0, h1, z1), P(X0, h1, z0), P(X0, h0, z0), P(X0, h0, z1)]; s += poly(q, `fill="${fill}"`) + poly(q, `fill="${v('ink')}" opacity="${o.side ?? 0.32}"`); }
  if (X1 < 0) { const q = [P(X1, h1, z0), P(X1, h1, z1), P(X1, h0, z1), P(X1, h0, z0)]; s += poly(q, `fill="${fill}"`) + poly(q, `fill="${v('ink')}" opacity="${o.side ?? 0.32}"`); }
  const f = [P(X0, h1, z0), P(X1, h1, z0), P(X1, h0, z0), P(X0, h0, z0)];
  s += poly(f, `fill="${fill}"`) + (o.front ? poly(f, `fill="${v('ink')}" opacity="${o.front}"`) : '');
  if (h1 < EYE) s += poly([P(X0, h1, z1), P(X1, h1, z1), P(X1, h1, z0), P(X0, h1, z0)], `fill="${o.top || fill}"`);
  void dk;
  return s;
}
const blob = (cx, cy, rx, ry, seed, n = 12, jag = 0.35) => {
  const r = rng(seed), pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 1 - jag / 2 + r() * jag; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  let d = '';
  for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[(i + 1) % n], m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; d += (i ? ' Q' : `M${n1((pts[n - 1][0] + p0[0]) / 2)} ${n1((pts[n - 1][1] + p0[1]) / 2)} Q`) + `${n1(p0[0])} ${n1(p0[1])} ${n1(m[0])} ${n1(m[1])}`; }
  return d + 'Z';
};
/* grieta: polilínea quebrada */
function crack(x, y, len, ang, seed, w = 0.8) {
  const r = rng(seed); let d = `M${n1(x)} ${n1(y)}`, a = ang;
  for (let i = 0; i < 7; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * len / 7; y += Math.sin(a) * len / 7; d += ` L${n1(x)} ${n1(y)}`; }
  return `<path d="${d}" stroke="${v('ink')}" stroke-width="${w}" fill="none" opacity=".45" stroke-linejoin="round"/>`;
}

/* posición del reloj de pared, para mover las agujas */
const CLOCK_AT = P(-0.9, 2.95, 5.5);
/* puerta: hueco en la pared del fondo */
const DOOR = { X0: 1.0, X1: 2.12, H: 2.2 };
/* ventana en la pared derecha, negatoscopio en la del fondo */
const WIN = { z0: 3.65, z1: 5.0, h0: 2.2, h1: 3.3 };
const NEGATO = { X0: -2.62, X1: -1.52, h0: 1.48, h1: 2.28 };
/* lámpara de escritorio, en 3D: la luz principal sale de acá */
const LAMP = (() => {
  const base = [-0.62, HD, 1.47], sh = [-0.62, HD + 0.07, 1.46], el = [-0.76, 1.42, 1.62], hj = [-0.5, 1.17, 1.12];
  const dir = norm3([0.42, -0.8, -0.25]);
  return { base, sh, el, hj, dir, mouth: add3(hj, dir, 0.17), bulb: add3(hj, dir, 0.1), rTop: 0.035, rMouth: 0.1 };
})();
/* lámpara de pie al lado de la camilla */
const CAMLAMP = { base: [-2.0, 0, 5.4], top: [-2.0, 1.5, 5.4], head: [-2.38, 1.62, 4.95], dir: norm3([-0.22, -0.62, -0.12]) };
/* objetos sobre el escritorio (dibujo y sombras) */
const DESK = {
  phone: { X0: -0.9, X1: -0.68, z0: 1.24, z1: 1.43, h: 0.1 },
  tensio: { X: -0.5, z: 0.88, r: 0.065, h: 0.06 },
  termo: { X: -0.84, z: 1.06, r: 0.046, h: 0.34 },
  mate: { X: -0.745, z: 0.92, r: 0.042, h: 0.1 },
  rack: { X0: 0.47, X1: 0.88, z0: 1.28, z1: 1.37, h: 0.05 },
  stamps: [0.55, 0.67, 0.79],
  pad: { X0: 0.08, X1: 0.3, z0: 1.2, z1: 1.46 },
};

function roomSVG() {
  const r = rng(7);
  let s = `<svg viewBox="0 0 1440 900" aria-hidden="true"><defs>
    <filter id="b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
    <filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <linearGradient id="cylS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".55"/><stop offset=".22" stop-color="${v('ink')}" stop-opacity=".08"/><stop offset=".34" stop-color="${v('pool')}" stop-opacity=".22"/><stop offset=".46" stop-color="${v('ink')}" stop-opacity="0"/><stop offset=".85" stop-color="${v('ink')}" stop-opacity=".35"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".6"/></linearGradient>
    <linearGradient id="corrWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('corridor')}"/><stop offset="1" stop-color="${v('corridor-deep')}"/></linearGradient>
    <linearGradient id="corrFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v('corridor-deep')}"/><stop offset="1" stop-color="${v('corridor-floor')}"/></linearGradient>
    <linearGradient id="nightG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v('night')}"/><stop offset=".7" stop-color="${v('night-2')}"/><stop offset="1" stop-color="${v('sodium')}" stop-opacity=".55"/></linearGradient>
    <linearGradient id="frost" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v('corridor')}"/><stop offset=".6" stop-color="${v('glass')}"/><stop offset="1" stop-color="${v('corridor-deep')}"/></linearGradient>
    <linearGradient id="chromeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('metal-dark')}"/><stop offset=".35" stop-color="${v('chrome')}"/><stop offset=".6" stop-color="${v('metal')}"/><stop offset="1" stop-color="${v('metal-dark')}"/></linearGradient>
    <radialGradient id="aoG"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".75"/><stop offset="1" stop-color="${v('ink')}" stop-opacity="0"/></radialGradient>
    <clipPath id="doorClip"><rect x="845" y="285" width="140" height="275"/></clipPath>
    <clipPath id="winClip">${poly([SW(1, WIN.z1, WIN.h1), SW(1, WIN.z0, WIN.h1), SW(1, WIN.z0, WIN.h0), SW(1, WIN.z1, WIN.h0)], '')}</clipPath>
  </defs>`;

  // cornisa del techo
  s += `<rect x="330" y="60" width="780" height="9" fill="${v('ceiling')}"/><rect x="330" y="69" width="780" height="3" fill="${v('paint-dark')}"/><rect x="330" y="72" width="780" height="6" fill="${v('ink')}" opacity=".16"/>`;
  for (const sg of [-1, 1]) {
    s += swQuad(sg, ZB, 2.9, 3.93, 4.0, `fill="${v('ceiling')}"`) + swQuad(sg, ZB, 2.9, 3.905, 3.93, `fill="${v('paint-dark')}"`) + swQuad(sg, ZB, 2.9, 3.86, 3.905, `fill="${v('ink')}" opacity=".14"`);
  }
  s += line([330, 60], [330, 560], `stroke="${v('ink')}" stroke-width="3" opacity=".25"`) + line([1110, 60], [1110, 560], `stroke="${v('ink')}" stroke-width="3" opacity=".25"`);

  // grietas en la pintura y los azulejos
  s += crack(355, 120, 90, 1.2, 3) + crack(980, 92, 70, 1.9, 5) + crack(470, 210, 60, 0.5, 9, 0.6) + crack(1060, 395, 55, 2.0, 13, 0.7) + crack(560, 470, 50, 1.4, 17, 0.6);

  // cablecanal, llave de luz y tomacorriente
  s += bwRect(-3.12, 2.43, 0.82, 2.49, `fill="${v('paint')}"`) + bwRect(-3.12, 2.43, 0.82, 2.445, `fill="${v('ink')}" opacity=".25"`) + bwRect(-3.12, 2.475, 0.82, 2.49, `fill="${v('plaster-light')}" opacity=".6"`);
  s += bwRect(0.77, 1.45, 0.83, 2.49, `fill="${v('paint')}"`) + bwRect(0.81, 1.45, 0.83, 2.43, `fill="${v('ink')}" opacity=".22"`);
  s += bwRect(0.73, 1.28, 0.87, 1.46, `fill="${v('cloth')}" stroke="${v('ink')}" stroke-opacity=".35" stroke-width="1"`) + bwRect(0.785, 1.33, 0.815, 1.41, `fill="${v('paint-dark')}"`) + bwRect(0.79, 1.37, 0.81, 1.405, `fill="${v('plaster-light')}"`);
  s += bwRect(-0.62, 0.3, -0.5, 0.42, `fill="${v('cloth')}" stroke="${v('ink')}" stroke-opacity=".35"`) + `<circle cx="${n1(BW(-0.585, 0.36)[0])}" cy="${n1(BW(-0.585, 0.36)[1])}" r="1.6" fill="${v('ink')}"/><circle cx="${n1(BW(-0.535, 0.36)[0])}" cy="${n1(BW(-0.535, 0.36)[1])}" r="1.6" fill="${v('ink')}"/>`;

  // tubo fluorescente colgado de cadenas
  const chain = (X) => { let o = ''; for (let h = 3.98; h > 3.5; h -= 0.035) { const p = P(X, h, 4.92); o += `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="1.3" ry="2.1" fill="none" stroke="${v('metal-dark')}" stroke-width=".9"/>`; } return o; };
  s += chain(-0.6) + chain(0.6);
  s += poly([P(-0.78, 3.52, 5.0), P(0.78, 3.52, 5.0), P(0.74, 3.44, 4.84), P(-0.74, 3.44, 4.84)], `fill="${v('metal-light')}"`);
  s += poly([P(-0.74, 3.44, 4.84), P(0.74, 3.44, 4.84), P(0.74, 3.415, 4.84), P(-0.74, 3.415, 4.84)], `fill="${v('metal')}"`);
  const tube = [P(-0.66, 3.405, 4.9), P(0.66, 3.405, 4.9), P(0.66, 3.385, 4.9), P(-0.66, 3.385, 4.9)];
  s += poly(tube, `fill="${v('tube-off')}"`) + `<g class="tube-on">${poly(tube, `fill="${v('tube')}"`)}</g>`;
  s += poly([P(-0.7, 3.41, 4.9), P(-0.66, 3.41, 4.9), P(-0.66, 3.38, 4.9), P(-0.7, 3.38, 4.9)], `fill="${v('metal-dark')}"`) + poly([P(0.66, 3.41, 4.9), P(0.7, 3.41, 4.9), P(0.7, 3.38, 4.9), P(0.66, 3.38, 4.9)], `fill="${v('metal-dark')}"`);

  // reloj de pared; las agujas se mueven con la hora del juego
  const [cx, cy] = CLOCK_AT;
  s += `<ellipse cx="${n1(cx + 3)}" cy="${n1(cy + 5)}" rx="29" ry="29" fill="${v('ink')}" opacity=".3" filter="url(#b3)"/>
    <g transform="translate(${n1(cx)} ${n1(cy)})"><circle r="28.5" fill="url(#chromeG)"/><circle r="25" fill="${v('metal-dark')}"/><circle r="23.5" fill="${v('paper')}"/>
    <circle r="23.5" fill="${v('stain-tint')}" opacity=".25"/>${
    Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, l = i % 5 ? 21.5 : 18.5; return `<line x1="${n1(Math.sin(a) * l)}" y1="${n1(-Math.cos(a) * l)}" x2="${n1(Math.sin(a) * 22.5)}" y2="${n1(-Math.cos(a) * 22.5)}" stroke="${v('text')}" stroke-width="${i % 5 ? 0.5 : 1.5}"/>`; }).join('')}
    ${[[12, 0, -12.5], [3, 13, 1.8], [6, 0, 16], [9, -13, 1.8]].map(([t, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fraunces, serif" font-size="6.5" fill="${v('text')}">${t}</text>`).join('')}
    <text x="0" y="8" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="2.8" fill="${v('text-soft')}">ELECTRO</text>
    <line id="clkH" x1="0" y1="0" x2="0" y2="-11" stroke="${v('text')}" stroke-width="2.6" stroke-linecap="round"/>
    <line id="clkM" x1="0" y1="0" x2="0" y2="-17" stroke="${v('text')}" stroke-width="1.8" stroke-linecap="round"/>
    <g class="clk-sec" style="transform-box:fill-box;transform-origin:50% 82.6%"><line x1="0" y1="4" x2="0" y2="-19" stroke="${v('red')}" stroke-width=".8"/></g>
    <circle r="1.8" fill="${v('red')}"/>
    <path d="M-17 -12 A21 21 0 0 1 8 -20" stroke="${v('chrome')}" stroke-width="2.5" fill="none" opacity=".55" stroke-linecap="round"/></g>`;

  // negatoscopio encendido con una placa de tórax
  {
    const a = BW(NEGATO.X0, NEGATO.h1), b = BW(NEGATO.X1, NEGATO.h0), w = b[0] - a[0], h = b[1] - a[1];
    s += `<rect x="${n1(a[0] + 3)}" y="${n1(a[1] + 6)}" width="${n1(w)}" height="${n1(h + 10)}" fill="${v('ink')}" opacity=".35" filter="url(#b3)"/>
    <g transform="translate(${n1(a[0])} ${n1(a[1])})"><rect x="-5" y="-5" width="${n1(w + 10)}" height="${n1(h + 16)}" rx="3" fill="${v('metal-light')}"/>
      <rect x="-5" y="${n1(h + 4)}" width="${n1(w + 10)}" height="7" fill="${v('metal')}"/><circle cx="${n1(w - 4)}" cy="${n1(h + 7.5)}" r="2.2" fill="${v('red')}"/><rect x="6" y="${n1(h + 5.5)}" width="22" height="3.5" rx="1" fill="${v('metal-dark')}"/>
      <rect width="${n1(w)}" height="${n1(h)}" fill="${v('negato')}"/>
      <g transform="translate(${n1(w * 0.18)} 3)">${xraySVG(w * 0.64, h - 6)}</g>
      <rect x="${n1(w * 0.18 + 6)}" y="-3" width="9" height="7" rx="1" fill="${v('metal-dark')}"/><rect x="${n1(w * 0.82 - 15)}" y="-3" width="9" height="7" rx="1" fill="${v('metal-dark')}"/>
      <path d="M${n1(w + 4)} ${n1(h + 8)} C${n1(w + 12)} ${n1(h + 40)} ${n1(w - 10)} ${n1(h + 70)} ${n1(w + 6)} ${n1(h + 112)}" stroke="${v('metal-dark')}" stroke-width="1.6" fill="none"/></g>`;
  }

  // descartador de cortopunzantes en su soporte
  {
    const a = BW(-3.03, 1.43), b = BW(-2.8, 1.22);
    s += `<rect x="${n1(a[0] - 2)}" y="${n1(a[1] - 3)}" width="${n1(b[0] - a[0] + 4)}" height="4" fill="${v('metal-dark')}"/>
      <rect x="${n1(a[0])}" y="${n1(a[1])}" width="${n1(b[0] - a[0])}" height="${n1(b[1] - a[1])}" rx="1.5" fill="${v('sharps')}"/>
      <rect x="${n1(a[0])}" y="${n1(a[1])}" width="${n1(b[0] - a[0])}" height="6" fill="${v('redbag')}"/>
      <rect x="${n1(a[0] + 4)}" y="${n1(a[1] + 10)}" width="${n1(b[0] - a[0] - 8)}" height="9" fill="${v('paper')}" opacity=".85"/>
      <rect x="${n1(b[0] - 5)}" y="${n1(a[1])}" width="5" height="${n1(b[1] - a[1])}" fill="${v('ink')}" opacity=".18"/>`;
  }
  // tacho a pedal con bolsa roja
  s += `<ellipse cx="${n1(P(-2.9, 0, 5.3)[0])}" cy="${n1(P(-2.9, 0, 5.3)[1])}" rx="26" ry="5" fill="url(#aoG)"/>`;
  s += cyl(-2.9, 5.3, 0.15, 0.0, 0.42, v('metal-light'), v('metal-dark')) + ell(hdisc(-2.9, 0.43, 5.3, 0.155), `fill="${v('redbag')}"`) + ell(hdisc(-2.9, 0.44, 5.3, 0.13), `fill="${v('ink')}" opacity=".6"`);

  // cartel escrito a mano y cartel de prohibido fumar
  {
    const a = BW(0.05, 2.02), b = BW(0.68, 1.6), w = b[0] - a[0], h = b[1] - a[1];
    s += `<g transform="translate(${n1(a[0])} ${n1(a[1])}) rotate(-2.2)"><rect x="2" y="3" width="${n1(w)}" height="${n1(h)}" fill="${v('ink')}" opacity=".25" filter="url(#b1)"/>
      <rect width="${n1(w)}" height="${n1(h)}" fill="${v('paper')}"/><rect width="${n1(w)}" height="${n1(h)}" fill="${v('stain-tint')}" opacity=".22"/>
      <text font-family="Caveat, cursive" font-size="11" fill="${v('pen')}"><tspan x="5" y="13">No golpear la puerta.</tspan><tspan x="5" y="26">Se atiende por</tspan><tspan x="5" y="38">orden de llegada</tspan></text>
      <rect x="-5" y="-3" width="15" height="6" fill="${v('stain-tint')}" opacity=".75" transform="rotate(-30)"/><rect x="${n1(w - 9)}" y="-5" width="15" height="6" fill="${v('stain-tint')}" opacity=".75" transform="rotate(25 ${n1(w)} 0)"/></g>`;
    const f = BW(0.2, 2.62);
    s += `<g transform="translate(${n1(f[0])} ${n1(f[1])})"><rect x="1.5" y="2" width="50" height="40" fill="${v('ink')}" opacity=".25" filter="url(#b1)"/><rect width="50" height="40" rx="2" fill="${v('paper')}"/>
      <circle cx="25" cy="15" r="10" fill="none" stroke="${v('red')}" stroke-width="2.6"/><rect x="16" y="13" width="15" height="3.5" fill="${v('text')}"/><rect x="31" y="13" width="3" height="3.5" fill="${v('amber-soft')}"/>
      <line x1="18" y1="8" x2="32" y2="22" stroke="${v('red')}" stroke-width="2.6"/><text x="25" y="35" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="5.6" fill="${v('text')}">Prohibido fumar</text></g>`;
  }

  // calendario de farmacia, viejo
  {
    const a = BW(2.35, 2.32), b = BW(2.85, 1.72), cw = b[0] - a[0], chh = b[1] - a[1];
    s += `<line x1="${n1(a[0] + cw / 2)}" y1="${n1(a[1] - 6)}" x2="${n1(a[0] + cw / 2 - 1)}" y2="${n1(a[1] + 1)}" stroke="${v('metal-dark')}" stroke-width="1.5"/>
    <g transform="translate(${n1(a[0])} ${n1(a[1])}) rotate(1.5)"><rect x="2" y="3" width="${n1(cw)}" height="${n1(chh)}" fill="${v('ink')}" opacity=".28" filter="url(#b1)"/>
    <rect width="${n1(cw)}" height="${n1(chh)}" fill="${v('paper')}"/>
    <rect x="3" y="3" width="${n1(cw - 6)}" height="${n1(chh * 0.4)}" fill="${v('corridor-deep')}"/>
    <path d="M3 ${n1(3 + chh * 0.4)} L${n1(cw * 0.3)} ${n1(chh * 0.22)} L${n1(cw * 0.5)} ${n1(chh * 0.3)} L${n1(cw * 0.75)} ${n1(chh * 0.14)} L${n1(cw - 3)} ${n1(chh * 0.26)} V${n1(3 + chh * 0.4)}Z" fill="${v('tile-trim')}"/>
    <circle cx="${n1(cw * 0.74)}" cy="${n1(chh * 0.12)}" r="4" fill="${v('pool-soft')}" opacity=".8"/>
    <text x="${n1(cw / 2)}" y="${n1(chh * 0.53)}" text-anchor="middle" font-family="Fraunces, serif" font-size="7" fill="${v('text')}">Julio 2011</text>
    ${Array.from({ length: 28 }, (_, i) => `<rect x="${n1(4 + (i % 7) * ((cw - 8) / 7))}" y="${n1(chh * 0.59 + Math.floor(i / 7) * 5.2)}" width="${n1((cw - 8) / 7 - 1.4)}" height="3.4" fill="${v('paper-line')}"/>`).join('')}
    <path d="M7 ${n1(chh * 0.6)} l5 4 M12 ${n1(chh * 0.6)} l-5 4 M15 ${n1(chh * 0.6)} l5 4 M20 ${n1(chh * 0.6)} l-5 4" stroke="${v('pen')}" stroke-width=".8"/>
    <text x="${n1(cw / 2)}" y="${n1(chh - 3)}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="4.2" fill="${v('text-soft')}">Farmacia Callao</text>
    <path d="M${n1(cw - 10)} ${n1(chh)} Q${n1(cw - 2)} ${n1(chh - 3)} ${n1(cw)} ${n1(chh - 11)} L${n1(cw)} ${n1(chh)}Z" fill="${v('paper-shade')}"/></g>`;
  }

  s += corridorSVG() + windowSVG() + radiatorSVG();

  // lámpara de pie para examinar, al lado de la camilla
  {
    const lb = P(...[CAMLAMP.base[0], CAMLAMP.base[1], CAMLAMP.base[2]]), lt = P(CAMLAMP.top[0], CAMLAMP.top[1], CAMLAMP.top[2]);
    const hd = CAMLAMP.head, lh = P(hd[0], hd[1], hd[2]);
    s += `<ellipse cx="${n1(lb[0])}" cy="${n1(lb[1] + 1)}" rx="20" ry="4" fill="url(#aoG)"/>`;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s += line(lb, [lb[0] + Math.cos(a) * 15, lb[1] + Math.sin(a) * 3], `stroke="${v('metal-dark')}" stroke-width="2.2" stroke-linecap="round"`); }
    s += line(lb, lt, `stroke="${v('metal-light')}" stroke-width="3.2"`) + line(lb, lt, `stroke="${v('metal-dark')}" stroke-width="1" opacity=".5"`);
    s += `<path d="M${pt(lt)} C${n1(lt[0] - 2)},${n1(lt[1] - 24)} ${n1(lh[0] + 16)},${n1(lh[1] - 20)} ${n1(lh[0] + 4)},${n1(lh[1] - 4)}" stroke="${v('metal-dark')}" stroke-width="2.6" fill="none"/>`;
    const rim = circ3(add3(hd, CAMLAMP.dir, 0.07), CAMLAMP.dir, 0.06, 20), back = circ3(add3(hd, CAMLAMP.dir, -0.01), CAMLAMP.dir, 0.03, 16);
    s += poly([...back.slice(0, 9), ...rim.slice(10, 20), ...rim.slice(0, 1)], `fill="${v('metal-light')}"`) + poly(rim, `fill="${v('pool')}"`);
  }

  // camilla: chapa cromada, colchoneta de cuerina, sábana de papel en rollo
  {
    const cam = { x0: -3.0, x1: -2.3, z0: 3.4, z1: 5.25 };
    s += poly([P(cam.x0, 0, cam.z1), P(cam.x1, 0, cam.z1), P(cam.x1, 0, cam.z0), P(cam.x0, 0, cam.z0)], `fill="${v('ink')}" opacity=".35" filter="url(#b3)"`);
    const leg = (X, z) => line(P(X, 0.64, z), P(X, 0, z), `stroke="${v('metal-light')}" stroke-width="${n1(K / z * 0.035)}"`);
    s += leg(cam.x1, cam.z1) + leg(cam.x0, cam.z1) + leg(cam.x1, cam.z0 + 0.15) + leg(cam.x0, cam.z0 + 0.15);
    s += line(P(cam.x1, 0.2, cam.z1), P(cam.x1, 0.2, cam.z0 + 0.15), `stroke="${v('metal')}" stroke-width="3"`);
    s += poly([P(cam.x0, 0.82, cam.z1), P(cam.x1, 0.82, cam.z1), P(cam.x1, 0.82, cam.z0), P(cam.x0, 0.82, cam.z0)], `fill="${v('vinyl-cam')}"`);
    s += poly([P(cam.x1, 0.82, cam.z1), P(cam.x1, 0.82, cam.z0), P(cam.x1, 0.66, cam.z0), P(cam.x1, 0.66, cam.z1)], `fill="${v('vinyl-cam')}"`) + poly([P(cam.x1, 0.82, cam.z1), P(cam.x1, 0.82, cam.z0), P(cam.x1, 0.66, cam.z0), P(cam.x1, 0.66, cam.z1)], `fill="${v('ink')}" opacity=".45"`);
    s += poly([P(cam.x0, 0.82, cam.z0), P(cam.x1, 0.82, cam.z0), P(cam.x1, 0.66, cam.z0), P(cam.x0, 0.66, cam.z0)], `fill="${v('vinyl-cam')}"`) + poly([P(cam.x0, 0.82, cam.z0), P(cam.x1, 0.82, cam.z0), P(cam.x1, 0.66, cam.z0), P(cam.x0, 0.66, cam.z0)], `fill="${v('ink')}" opacity=".25"`);
    s += poly([P(cam.x0 + 0.1, 0.83, cam.z1 - 0.05), P(cam.x1 - 0.08, 0.83, cam.z1 - 0.05), P(cam.x1 - 0.08, 0.83, cam.z0), P(cam.x0 + 0.1, 0.83, cam.z0)], `fill="${v('paper')}"`);
    s += poly([P(cam.x1 - 0.08, 0.83, cam.z0), P(cam.x0 + 0.1, 0.83, cam.z0), P(cam.x0 + 0.1, 0.77, cam.z0 - 0.02), P(cam.x1 - 0.08, 0.77, cam.z0 - 0.02)], `fill="${v('paper-shade')}"`);
    s += poly([P(cam.x0, 1.06, cam.z1), P(cam.x1, 1.06, cam.z1), P(cam.x1, 0.82, cam.z1 - 0.32), P(cam.x0, 0.82, cam.z1 - 0.32)], `fill="${v('vinyl-cam')}"`);
    s += line(P(cam.x0 + 0.06, 1.09, cam.z1 + 0.03), P(cam.x1 - 0.06, 1.09, cam.z1 + 0.03), `stroke="${v('paper')}" stroke-width="9" stroke-linecap="round"`);
    // escalerita
    s += box(-2.28, -2.0, 0, 0.2, 3.55, 3.8, v('metal-light'), { top: v('vinyl'), front: 0.2 });
  }

  // silla vacía del paciente: caño cromado y respaldo de cuerina
  s += `<g id="chair">`;
  // silla de consultorio: caño cromado y respaldo de cuerina verde con ribete
  {
    const chZ = 2.0, X0 = -0.45, X1 = -0.11, tb = 0.96, bb = 0.8;
    const post = (X) => line(P(X, tb - 0.02, chZ + 0.02), P(X, 0.45, chZ), `stroke="${v('metal-light')}" stroke-width="4" stroke-linecap="round"`) + line(P(X + 0.006, tb - 0.03, chZ + 0.02), P(X + 0.006, 0.46, chZ), `stroke="${v('ink')}" stroke-width="1.4" opacity=".45"`);
    s += post(X0) + post(X1);
    const tl = P(X0 - 0.01, tb, chZ + 0.03), tr = P(X1 + 0.01, tb, chZ + 0.03), br = P(X1 + 0.01, bb, chZ + 0.03), bl = P(X0 - 0.01, bb, chZ + 0.03), sag = 7, r = 9;
    const back = `M${n1(tl[0] + r)} ${n1(tl[1])} Q${n1((tl[0] + tr[0]) / 2)} ${n1(tl[1] - sag)} ${n1(tr[0] - r)} ${n1(tr[1])} Q${n1(tr[0])} ${n1(tr[1])} ${n1(tr[0])} ${n1(tr[1] + r)} L${n1(br[0])} ${n1(br[1] - r)} Q${n1(br[0])} ${n1(br[1])} ${n1(br[0] - r)} ${n1(br[1])} Q${n1((bl[0] + br[0]) / 2)} ${n1(br[1] - sag * 0.7)} ${n1(bl[0] + r)} ${n1(bl[1])} Q${n1(bl[0])} ${n1(bl[1])} ${n1(bl[0])} ${n1(bl[1] - r)} L${n1(tl[0])} ${n1(tl[1] + r)} Q${n1(tl[0])} ${n1(tl[1])} ${n1(tl[0] + r)} ${n1(tl[1])}Z`;
    s += `<path d="${back}" fill="${v('tile-trim')}"/><path d="${back}" fill="${v('ink')}" opacity=".5"/>
      <path d="${back}" fill="none" stroke="${v('ink')}" stroke-opacity=".55" stroke-width="2"/>
      <path d="M${n1(tl[0] + 12)} ${n1(tl[1] + 6)} Q${n1((tl[0] + tr[0]) / 2)} ${n1(tl[1] - sag + 5)} ${n1(tr[0] - 12)} ${n1(tr[1] + 6)}" stroke="${v('tile-hi')}" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
      <path d="M${n1(bl[0] + 6)} ${n1(bl[1] - 5)} Q${n1((bl[0] + br[0]) / 2)} ${n1(br[1] - sag * 0.7 - 5)} ${n1(br[0] - 6)} ${n1(br[1] - 5)}" stroke="${v('ink')}" stroke-width="1.5" fill="none" opacity=".35"/>`;
    for (const f of [0.3, 0.7]) { const c = P(X0 + (X1 - X0) * f, (tb + bb) / 2, chZ + 0.03); s += `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="1.8" fill="${v('ink')}" opacity=".5"/>`; }
  }
  s += `</g></svg>`;
  void r;
  return s;
}

/* placa de tórax */
function xraySVG(w, h) {
  const c = w / 2;
  let s = `<rect width="${n1(w)}" height="${n1(h)}" fill="${v('xray')}"/>`;
  s += `<path d="M${n1(c - 4)} ${n1(h * 0.12)} C${n1(c - w * 0.42)} ${n1(h * 0.1)} ${n1(c - w * 0.46)} ${n1(h * 0.75)} ${n1(c - w * 0.36)} ${n1(h * 0.86)} C${n1(c - w * 0.2)} ${n1(h * 0.8)} ${n1(c - 6)} ${n1(h * 0.84)} ${n1(c - 5)} ${n1(h * 0.7)}Z" fill="${v('xray-bone')}" opacity=".12"/>`;
  s += `<path d="M${n1(c + 4)} ${n1(h * 0.12)} C${n1(c + w * 0.42)} ${n1(h * 0.1)} ${n1(c + w * 0.46)} ${n1(h * 0.78)} ${n1(c + w * 0.38)} ${n1(h * 0.88)} C${n1(c + w * 0.2)} ${n1(h * 0.82)} ${n1(c + 6)} ${n1(h * 0.86)} ${n1(c + 5)} ${n1(h * 0.7)}Z" fill="${v('xray-bone')}" opacity=".12"/>`;
  s += `<g stroke="${v('xray-bone')}" fill="none" opacity=".55">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const y = h * 0.16 + i * h * 0.095, a = w * (0.26 + i * 0.02); return `<path d="M${n1(c - 3)} ${n1(y)} q${n1(-a * 0.7)} ${n1(-h * 0.03)} ${n1(-a)} ${n1(h * 0.08 + i)}" stroke-width="1.3"/><path d="M${n1(c + 3)} ${n1(y)} q${n1(a * 0.7)} ${n1(-h * 0.03)} ${n1(a)} ${n1(h * 0.08 + i)}" stroke-width="1.3"/>`; }).join('')}
    <path d="M${n1(c - w * 0.4)} ${n1(h * 0.12)} Q${n1(c - w * 0.2)} ${n1(h * 0.06)} ${n1(c - 4)} ${n1(h * 0.13)} M${n1(c + w * 0.4)} ${n1(h * 0.12)} Q${n1(c + w * 0.2)} ${n1(h * 0.06)} ${n1(c + 4)} ${n1(h * 0.13)}" stroke-width="2"/></g>`;
  s += `<rect x="${n1(c - 3)}" y="${n1(h * 0.04)}" width="6" height="${n1(h * 0.9)}" fill="${v('xray-bone')}" opacity=".5"/>`;
  s += `<path d="M${n1(c - 6)} ${n1(h * 0.42)} C${n1(c + 2)} ${n1(h * 0.4)} ${n1(c + w * 0.3)} ${n1(h * 0.55)} ${n1(c + w * 0.28)} ${n1(h * 0.78)} C${n1(c + w * 0.1)} ${n1(h * 0.84)} ${n1(c - 8)} ${n1(h * 0.8)} ${n1(c - 9)} ${n1(h * 0.66)}Z" fill="${v('xray-bone')}" opacity=".42"/>`;
  s += `<path d="M0 ${n1(h * 0.86)} Q${n1(c * 0.5)} ${n1(h * 0.74)} ${n1(c - 4)} ${n1(h * 0.84)} M${n1(c + 4)} ${n1(h * 0.86)} Q${n1(c * 1.5)} ${n1(h * 0.76)} ${n1(w)} ${n1(h * 0.88)}" stroke="${v('xray-bone')}" stroke-width="2" fill="none" opacity=".45"/>`;
  s += `<rect y="${n1(h * 0.88)}" width="${n1(w)}" height="${n1(h * 0.12)}" fill="${v('xray-bone')}" opacity=".2"/>`;
  s += `<text x="4" y="10" font-family="Space Grotesk, sans-serif" font-size="7" font-weight="600" fill="${v('xray-bone')}" opacity=".8">R</text>`;
  return s;
}

/* pasillo que se ve por la puerta, iluminado con tubos verdosos */
function corridorSVG() {
  const zf = 7.4, F = (X, h) => P(X, h, zf);
  let s = `<g clip-path="url(#doorClip)"><rect x="845" y="285" width="140" height="275" fill="${v('corridor-deep')}"/>`;
  const w0 = F(0.9, 2.8), w1 = F(3.2, 0);
  s += `<rect x="${n1(w0[0])}" y="${n1(w0[1])}" width="${n1(w1[0] - w0[0])}" height="${n1(w1[1] - w0[1])}" fill="url(#corrWall)"/>`;
  const t0 = F(0.9, 1.5);
  s += `<rect x="${n1(w0[0])}" y="${n1(t0[1])}" width="${n1(w1[0] - w0[0])}" height="${n1(w1[1] - t0[1])}" fill="${v('corridor-tile')}"/>`;
  for (let h = 0.15; h < 1.5; h += 0.15) s += line(F(0.9, h), F(3.2, h), `stroke="${v('corridor-deep')}" stroke-width=".6"`);
  for (let X = 0.95; X < 3.2; X += 0.15) s += line(F(X, 0), F(X, 1.5), `stroke="${v('corridor-deep')}" stroke-width=".6"`);
  s += `<rect x="${n1(w0[0])}" y="${n1(F(0, 1.55)[1])}" width="${n1(w1[0] - w0[0])}" height="${n1(F(0, 1.5)[1] - F(0, 1.55)[1])}" fill="${v('tile-trim')}" opacity=".7"/>`;
  // piso del pasillo
  s += poly([F(0.9, 0), F(3.2, 0), P(3.2, 0, 5.5), P(0.9, 0, 5.5)], `fill="url(#corrFloor)"`);
  s += poly([F(1.6, 0), F(2.0, 0), P(1.9, 0, 5.6), P(1.4, 0, 5.6)], `fill="${v('corridor')}" opacity=".45"`);
  // banco de madera y matafuego
  const bs = [F(1.4, 0.46), F(2.6, 0.46)], bb = [F(1.4, 0.88), F(2.6, 0.88)];
  s += `<rect x="${n1(bs[0][0])}" y="${n1(bs[0][1])}" width="${n1(bs[1][0] - bs[0][0])}" height="4" fill="${v('wood-light')}"/>`;
  for (const hb of [0.62, 0.78]) { const q = F(1.4, hb); s += `<rect x="${n1(q[0])}" y="${n1(q[1])}" width="${n1(bs[1][0] - bs[0][0])}" height="3.5" fill="${v('wood')}"/>`; }
  for (const X of [1.5, 2.5]) s += line(F(X, 0.46), F(X, 0), `stroke="${v('metal-dark')}" stroke-width="2"`) + line(F(X, 0.88), F(X, 0.46), `stroke="${v('metal-dark')}" stroke-width="1.6"`);
  void bb;
  const ex = F(1.12, 1.35), ex2 = F(1.22, 0.9);
  s += `<rect x="${n1(ex[0])}" y="${n1(ex[1])}" width="${n1(ex2[0] - ex[0])}" height="${n1(ex2[1] - ex[1])}" rx="4" fill="${v('redbag')}"/><rect x="${n1(ex[0] + 2)}" y="${n1(ex[1] - 4)}" width="5" height="5" fill="${v('ink')}"/>`;
  const po = F(2.25, 2.15), po2 = F(2.75, 1.62);
  s += `<rect x="${n1(po[0])}" y="${n1(po[1])}" width="${n1(po2[0] - po[0])}" height="${n1(po2[1] - po[1])}" fill="${v('paper')}"/><rect x="${n1(po[0] + 4)}" y="${n1(po[1] + 4)}" width="${n1(po2[0] - po[0] - 8)}" height="16" fill="${v('triage-azul')}" opacity=".7"/>`;
  for (let i = 0; i < 4; i++) s += `<rect x="${n1(po[0] + 4)}" y="${n1(po[1] + 25 + i * 5)}" width="${n1(po2[0] - po[0] - 8 - (i % 2) * 10)}" height="2" fill="${v('text-soft')}" opacity=".6"/>`;
  // luz del tubo del pasillo, arriba a la izquierda
  s += `<ellipse cx="880" cy="300" rx="90" ry="60" fill="${v('tube')}" opacity=".35" filter="url(#b8)"/>`;
  // jamba derecha y dintel (espesor de la pared)
  s += poly([P(2.12, 2.2, 5.5), P(2.12, 2.2, 5.78), P(2.12, 0, 5.78), P(2.12, 0, 5.5)], `fill="${v('corridor-deep')}"`);
  s += poly([P(1.0, 2.2, 5.5), P(2.12, 2.2, 5.5), P(2.12, 2.2, 5.78), P(1.0, 2.2, 5.78)], `fill="${v('door-dark')}"`);
  s += poly([P(1.0, 0.01, 5.5), P(2.12, 0.01, 5.5), P(2.12, 0.01, 5.78), P(1.0, 0.01, 5.78)], `fill="${v('floor-light')}"`);
  s += `</g>`;
  // marco de la puerta, banderola y chapa del consultorio
  const fx0 = BW(0.9, 0)[0], fx1 = BW(2.22, 0)[0], top = BW(0, 2.95)[1], bot = BW(0, 0)[1];
  const tr = [BW(DOOR.X0, 2.84), BW(DOOR.X1, 2.32)];
  s += `<rect x="${n1(fx0 + 3)}" y="${n1(top + 4)}" width="${n1(fx1 - fx0)}" height="${n1(bot - top)}" fill="${v('ink')}" opacity=".3" filter="url(#b3)"/>`;
  s += `<path d="M${n1(fx0)} ${n1(bot)} V${n1(top)} H${n1(fx1)} V${n1(bot)} H${n1(BW(DOOR.X1, 0)[0])} V${n1(BW(0, DOOR.H)[1])} H${n1(BW(DOOR.X0, 0)[0])} V${n1(bot)}Z" fill="${v('door-frame')}"/>`;
  s += `<path d="M${n1(fx0 + 3)} ${n1(bot)} V${n1(top + 3)} H${n1(fx1 - 3)} V${n1(bot)}" stroke="${v('ink')}" stroke-opacity=".25" stroke-width="1.4" fill="none"/>`;
  s += `<rect x="${n1(tr[0][0])}" y="${n1(tr[0][1])}" width="${n1(tr[1][0] - tr[0][0])}" height="${n1(tr[1][1] - tr[0][1])}" fill="url(#frost)"/>`;
  s += `<rect x="${n1(tr[0][0])}" y="${n1(tr[0][1])}" width="${n1(tr[1][0] - tr[0][0])}" height="${n1(tr[1][1] - tr[0][1])}" fill="none" stroke="${v('door-dark')}" stroke-width="4"/>`;
  s += line([(tr[0][0] + tr[1][0]) / 2, tr[0][1]], [(tr[0][0] + tr[1][0]) / 2, tr[1][1]], `stroke="${v('door-dark')}" stroke-width="3.5"`);
  s += `<rect x="${n1(fx0)}" y="${n1(BW(0, 2.3)[1])}" width="${n1(fx1 - fx0)}" height="${n1(BW(0, 2.2)[1] - BW(0, 2.3)[1])}" fill="${v('door-frame')}"/>`;
  s += `<rect x="${n1(fx0)}" y="${n1(BW(0, 2.24)[1])}" width="${n1(fx1 - fx0)}" height="3" fill="${v('ink')}" opacity=".2"/>`;
  s += bwRect(0.92, 0.0, 2.2, 0.03, `fill="${v('ink')}" opacity=".35"`);
  const pl = BW(1.2, 3.13);
  s += `<g transform="translate(${n1(pl[0])} ${n1(pl[1])})"><rect x="1" y="2" width="90" height="17" rx="2" fill="${v('ink')}" opacity=".3" filter="url(#b1)"/><rect width="90" height="17" rx="2" fill="${v('paper')}" stroke="${v('metal-dark')}" stroke-width="1"/>
    <text x="45" y="12.3" text-anchor="middle" font-family="Fraunces, serif" font-size="10" font-weight="600" fill="${v('text')}">Consultorio 3</text>
    <circle cx="4" cy="8.5" r="1.3" fill="${v('metal-dark')}"/><circle cx="86" cy="8.5" r="1.3" fill="${v('metal-dark')}"/></g>`;
  return s;
}

/* ventana alta en la pared derecha: noche, edificio de enfrente, persiana a medio bajar */
function windowSVG() {
  const Q = (z, h) => SW(1, z, h);
  let s = poly([Q(WIN.z1 + 0.09, WIN.h1 + 0.09), Q(WIN.z0 - 0.09, WIN.h1 + 0.09), Q(WIN.z0 - 0.09, WIN.h0 - 0.11), Q(WIN.z1 + 0.09, WIN.h0 - 0.11)], `fill="${v('paint')}"`);
  s += `<g clip-path="url(#winClip)">`;
  const a = Q(WIN.z1, WIN.h1), b = Q(WIN.z0, WIN.h0);
  s += `<rect x="${n1(a[0])}" y="${n1(Q(WIN.z0, WIN.h1)[1])}" width="${n1(b[0] - a[0])}" height="${n1(b[1] - Q(WIN.z0, WIN.h1)[1])}" fill="url(#nightG)"/>`;
  // edificio de enfrente con ventanas encendidas
  s += `<path d="M1150 170 L1190 160 L1190 120 L1250 104 L1250 60 L1320 40 L1320 300 L1150 300Z" fill="${v('building')}"/>`;
  for (const [x, y, w, h] of [[1162, 196, 9, 12], [1200, 150, 9, 13], [1262, 110, 11, 15], [1280, 168, 11, 14], [1214, 205, 9, 12]]) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${v('window-lit')}" opacity=".85"/>`;
  s += `<circle cx="1300" cy="250" r="40" fill="${v('sodium')}" opacity=".35" filter="url(#b8)"/>`;
  // persiana de madera bajada hasta la mitad
  for (let h = WIN.h1; h > 2.78; h -= 0.042) s += poly([Q(WIN.z1, h), Q(WIN.z0, h), Q(WIN.z0, h - 0.036), Q(WIN.z1, h - 0.036)], `fill="${v('wood-light')}"`) + line(Q(WIN.z1, h - 0.036), Q(WIN.z0, h - 0.036), `stroke="${v('wood-grain')}" stroke-width="1.3" opacity=".7"`);
  s += `</g>`;
  // hojas de la ventana: marcos y vidrios
  const zm = (WIN.z0 + WIN.z1) / 2, hm = 2.62;
  for (const z of [WIN.z1, zm, WIN.z0]) s += line(Q(z, WIN.h1), Q(z, WIN.h0), `stroke="${v('paint')}" stroke-width="${n1(K / z * 0.05)}"`);
  s += line(Q(WIN.z1, hm), Q(WIN.z0, hm), `stroke="${v('paint')}" stroke-width="5"`);
  s += line(Q(WIN.z1, WIN.h1), Q(WIN.z0, WIN.h1), `stroke="${v('paint')}" stroke-width="6"`);
  s += poly([Q(WIN.z1 + 0.03, 2.25), Q(WIN.z0 - 0.06, 2.25), Q(WIN.z0 - 0.06, 2.16), Q(WIN.z1 + 0.03, 2.16)], `fill="${v('plaster-light')}"`);
  s += poly([P(2.95, 2.2, 3.75), P(3.12, 2.2, 3.75), P(3.12, 2.2, 5.05), P(2.95, 2.2, 5.05)], `fill="${v('paint-dark')}"`);
  // reflejo en el vidrio
  s += poly([Q(4.75, 2.55), Q(4.62, 2.55), Q(4.2, 2.24), Q(4.33, 2.24)], `fill="${v('tile-hi')}" opacity=".12"`);
  // cinta de la persiana y frasco olvidado en el alféizar
  s += line(Q(WIN.z1 + 0.05, 3.25), Q(WIN.z1 + 0.05, 1.2), `stroke="${v('cloth-dark')}" stroke-width="2.5"`) + poly([Q(WIN.z1 + 0.06, 1.25), Q(WIN.z1 + 0.03, 1.25), Q(WIN.z1 + 0.03, 1.15), Q(WIN.z1 + 0.06, 1.15)], `fill="${v('metal')}"`);
  const jar = P(2.98, 2.2, 4.5);
  s += `<rect x="${n1(jar[0] - 5)}" y="${n1(jar[1] - 15)}" width="10" height="15" rx="2" fill="${v('glass')}" opacity=".55"/><rect x="${n1(jar[0] - 5.5)}" y="${n1(jar[1] - 17)}" width="11" height="3" fill="${v('redbag')}"/>`;
  return s;
}

/* radiador de hierro fundido bajo la ventana, con la cañería */
function radiatorSVG() {
  let s = '';
  s += poly([P(2.86, 0.0, 4.95), P(3.12, 0.0, 4.95), P(3.12, 0.0, 3.62), P(2.86, 0.0, 3.62)], `fill="${v('ink')}" opacity=".45" filter="url(#b3)"`);
  s += line(P(3.04, 0.07, 5.45), P(3.04, 0.07, 3.68), `stroke="${v('radiator')}" stroke-width="5"`) + line(P(3.04, 0.07, 5.45), P(3.04, 0.07, 3.68), `stroke="${v('ink')}" stroke-width="2" opacity=".35" transform="translate(0 2)"`);
  for (let z = 4.85; z > 3.7; z -= 0.064) {
    const w = 0.045;
    const front = [P(2.92, 0.78, z), P(3.08, 0.78, z), P(3.08, 0.13, z), P(2.92, 0.13, z)];
    const side = [P(2.92, 0.78, z + w), P(2.92, 0.78, z), P(2.92, 0.13, z), P(2.92, 0.13, z + w)];
    s += poly(side, `fill="${v('radiator')}"`) + poly(side, `fill="${v('ink')}" opacity=".22"`);
    s += poly(front, `fill="${v('radiator')}"`) + poly(front, `fill="${v('ink')}" opacity=".5"`);
    const tp = P(2.92, 0.78, z + w / 2);
    s += `<ellipse cx="${n1(tp[0])}" cy="${n1(tp[1])}" rx="${n1(K / z * 0.024)}" ry="${n1(K / z * 0.012)}" fill="${v('radiator')}"/>`;
    s += line(P(2.92, 0.74, z + w * 0.4), P(2.92, 0.17, z + w * 0.4), `stroke="${v('pool')}" stroke-width="${n1(K / z * 0.008)}" opacity=".35"`);
  }
  const rs = rng(41);
  for (let i = 0; i < 9; i++) { const z = 3.75 + rs() * 1.05, h = 0.15 + rs() * 0.55, p = P(2.92, h, z); s += `<path d="${blob(p[0], p[1], 2 + rs() * 4, 3 + rs() * 6, 50 + i)}" fill="${v('rust')}" opacity=".55"/>`; }
  // llave de paso y caño al piso
  s += line(P(2.98, 0.4, 3.66), P(2.98, 0.0, 3.66), `stroke="${v('radiator')}" stroke-width="7"`);
  const k = P(2.96, 0.48, 3.64);
  s += `<circle cx="${n1(k[0])}" cy="${n1(k[1])}" r="7" fill="${v('metal-dark')}"/><circle cx="${n1(k[0])}" cy="${n1(k[1])}" r="3" fill="${v('brass')}"/>`;
  return s;
}

/* biombo de tres hojas: abierto delante de la camilla, o plegado contra la pared */
function biomboSVG() {
  const panel = (bio) => {
    let s = '';
    for (let i = 0; i < 3; i++) {
      const [Xa, za] = bio[i], [Xb, zb] = bio[i + 1];
      const Q = (t, h) => P(Xa + (Xb - Xa) * t, h, za + (zb - za) * t);
      s += poly([Q(0, 1.78), Q(1, 1.78), Q(1, 0.2), Q(0, 0.2)], `fill="${v('cloth')}"`);
      for (let k = 0; k < 9; k++) {
        const t0 = k / 9, t1 = t0 + 1 / 18;
        s += poly([Q(t0, 1.76), Q(t1, 1.76), Q(t1, 0.22), Q(t0, 0.22)], `fill="${v('ink')}" opacity=".09"`);
        s += line(Q(t1 + 0.012, 1.74), Q(t1 + 0.012, 0.24), `stroke="${v('pool')}" stroke-width="1.2" opacity=".25"`);
      }
      s += poly([Q(0, 0.52), Q(1, 0.52), Q(1, 0.2), Q(0, 0.2)], `fill="${v('stain')}" opacity=".13"`);
      s += poly([Q(0, 1.78), Q(1, 1.78), Q(1, 0.2), Q(0, 0.2)], `fill="${v('ink')}" opacity="${[0.08, 0.3, 0.14][i]}"`);
    }
    for (const [X, z] of bio) {
      const w = (K / z) * 0.028;
      s += line(P(X, 1.84, z), P(X, 0.05, z), `stroke="${v('metal-light')}" stroke-width="${n1(w)}" stroke-linecap="round"`);
      s += line(P(X, 1.82, z), P(X, 0.07, z), `stroke="${v('ink')}" stroke-width="${n1(w * 0.35)}" opacity=".35" transform="translate(${n1(w * 0.3)} 0)"`);
      const c = P(X, 0.03, z);
      s += `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(w * 0.9)}" fill="${v('vinyl')}"/>`;
    }
    for (let i = 0; i < 3; i++) {
      const [Xa, za] = bio[i], [Xb, zb] = bio[i + 1];
      for (const h of [1.8, 0.19]) s += line(P(Xa, h, za), P(Xb, h, zb), `stroke="${v('metal-light')}" stroke-width="4"`);
    }
    return s;
  };
  return `<svg viewBox="0 0 1440 900" aria-hidden="true">
    <g id="bioClosed">${panel([[-3.1, 2.95], [-2.78, 3.22], [-2.46, 3.0], [-2.14, 3.24]])}</g>
    <g id="bioFolded">${panel([[-3.1, 2.3], [-2.98, 2.5], [-3.1, 2.7], [-2.98, 2.9]])}</g></svg>`;
}

/* hoja de la puerta según el ángulo (0 = cerrada, 80 = abierta hacia adentro) */
const LEAF_CHIPS = (() => { const r = rng(77); return Array.from({ length: 9 }, () => [0.05 + r() * 0.9, 0.02 + r() * 0.3 + (r() < 0.3 ? 0.8 : 0), 2 + r() * 4]); })();
function doorLeaf(deg, ghost, handle = 0) {
  const th = deg * Math.PI / 180, W = DOOR.X1 - DOOR.X0, hx = DOOR.X1;
  const fx = hx - W * Math.cos(th), fz = ZB - W * Math.sin(th);
  const L = (t, h) => P(hx + (fx - hx) * t, h, ZB + (fz - ZB) * t);
  const shut = deg < 4;
  let s = '';
  if (!shut) {
    const nx = Math.sin(th) * 0.045, nz = -Math.cos(th) * 0.045;
    const E = (h) => P(fx - nx, h, fz - nz);
    s += poly([L(1, 2.2), E(2.2), E(0), L(1, 0)], `fill="${v('door-dark')}"`);
  }
  const face = [L(0, 2.2), L(1, 2.2), L(1, 0), L(0, 0)];
  s += poly(face, `fill="${v('door')}"`);
  s += poly([L(0.15, 2.04), L(0.85, 2.04), L(0.85, 1.18), L(0.15, 1.18)], `fill="${shut ? 'url(#frost)' : v('glass')}" opacity="${shut ? 1 : 0.55}"`);
  if (shut) {
    for (let i = 1; i < 7; i++) s += line(L(0.15, 1.18 + i * 0.123), L(0.85, 1.18 + i * 0.123), `stroke="${v('corridor')}" stroke-width="1" opacity=".4"`);
    if (ghost) {
      const c = L(0.45, 1.6);
      s += `<ellipse cx="${n1(c[0])}" cy="${n1(c[1] - 8)}" rx="15" ry="17" fill="${v('shadow')}" opacity=".55" filter="url(#b8)"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1] + 38)}" rx="30" ry="34" fill="${v('shadow')}" opacity=".45" filter="url(#b8)"/>`;
    }
    const t = L(0.5, 1.62);
    s += `<text x="${n1(t[0])}" y="${n1(t[1] + 4)}" text-anchor="middle" font-family="Fraunces, serif" font-size="13" font-style="italic" fill="${v('door-dark')}" opacity=".85">Guardia</text>`;
  }
  s += poly([L(0.15, 2.04), L(0.85, 2.04), L(0.85, 1.18), L(0.15, 1.18)], `fill="none" stroke="${v('door-dark')}" stroke-width="3.5"`);
  for (const [h0, h1] of [[0.62, 1.06], [0.2, 0.55]]) {
    s += poly([L(0.14, h1), L(0.86, h1), L(0.86, h0), L(0.14, h0)], `fill="none" stroke="${v('door-dark')}" stroke-width="2.2"`);
    s += poly([L(0.17, h1 - 0.03), L(0.83, h1 - 0.03), L(0.83, h0 + 0.03), L(0.17, h0 + 0.03)], `fill="none" stroke="${v('tile-hi')}" stroke-width="1" opacity=".4"`);
  }
  s += poly([L(0.02, 0.17), L(0.98, 0.17), L(0.98, 0.02), L(0.02, 0.02)], `fill="${v('metal')}" opacity=".7"`);
  for (const [t, h, r] of LEAF_CHIPS) { const p = L(t, h); s += `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r * (shut ? 1 : Math.max(0.3, Math.cos(th))))}" fill="${v('wood')}" opacity=".55"/>`; }
  s += poly([L(0.8, 1.36), L(0.93, 1.36), L(0.93, 1.08), L(0.8, 1.08)], `fill="${v('metal-light')}" opacity=".8"`);
  const k = L(0.9, 1.0), k2 = L(0.785, 1.0 - 0.075 * handle);
  s += `<circle cx="${n1(k[0])}" cy="${n1(k[1])}" r="4" fill="${v('brass')}"/>` + line(k, k2, `stroke="${v('brass')}" stroke-width="3.2" stroke-linecap="round"`);
  s += poly(face, `fill="${v('ink')}" opacity="${n1(0.06 + 0.4 * Math.sin(th))}"`);
  return s;
}

/* ================= escritorio ================= */
const D = (X, z, h = HD) => P(X, h, z);
function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/* transformación afín que lleva un rectángulo w×h a tres esquinas de un cuadrilátero proyectado */
const affine = (p0, p1, p3, w, h) => `matrix(${((p1[0] - p0[0]) / w).toFixed(4)} ${((p1[1] - p0[1]) / w).toFixed(4)} ${((p3[0] - p0[0]) / h).toFixed(4)} ${((p3[1] - p0[1]) / h).toFixed(4)} ${n1(p0[0])} ${n1(p0[1])})`;
function rodPair(a, b, w, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w;
  return line([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], `stroke="${col}" stroke-width="4.2" stroke-linecap="round"`) + line([a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], `stroke="${col}" stroke-width="4.2" stroke-linecap="round"`) + line([a[0] + nx * 1.3, a[1] + ny * 1.3], [b[0] + nx * 1.3, b[1] + ny * 1.3], `stroke="${v('pool')}" stroke-width="1" opacity=".35"`);
}
function spring(a, b, off, n = 16) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  let d = '';
  for (let i = 0; i <= n; i++) { const t = 0.18 + (i / n) * 0.55, side = (i % 2 ? 1 : -1) * 2.4; d += `${i ? 'L' : 'M'}${n1(a[0] + dx * t + nx * (off + side))} ${n1(a[1] + dy * t + ny * (off + side))} `; }
  return `<path d="${d}" stroke="${v('metal-light')}" stroke-width="1.1" fill="none"/>`;
}
function deskSVG() {
  const far = 1.475, near = 0.6;
  let s = `<svg viewBox="0 0 1440 900" aria-hidden="true"><defs>
    <linearGradient id="glassSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v('glass')}" stop-opacity=".1"/><stop offset=".5" stop-color="${v('glass')}" stop-opacity=".03"/><stop offset="1" stop-color="${v('glass')}" stop-opacity=".08"/></linearGradient>
    <linearGradient id="shadeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v('lamp-enamel')}"/><stop offset=".55" stop-color="${v('lamp-enamel')}"/><stop offset="1" stop-color="${v('ink')}"/></linearGradient>
    <radialGradient id="domeG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${v('chrome')}"/><stop offset=".45" stop-color="${v('metal')}"/><stop offset="1" stop-color="${v('metal-dark')}"/></radialGradient>
    <radialGradient id="softSh"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".7"/><stop offset=".6" stop-color="${v('ink')}" stop-opacity=".35"/><stop offset="1" stop-color="${v('ink')}" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>`;
  const top = [D(-0.9, far), D(0.9, far), D(0.9, near), D(-0.9, near)];
  // vidrio sobre el escritorio: brillo y cantos
  s += poly([D(-0.885, far - 0.012, HD + 0.006), D(0.885, far - 0.012, HD + 0.006), D(0.885, near, HD + 0.006), D(-0.885, near, HD + 0.006)], `fill="url(#glassSheen)"`);
  s += line(D(-0.885, far - 0.012, HD + 0.007), D(0.885, far - 0.012, HD + 0.007), `stroke="${v('glass')}" stroke-width="2.4" opacity=".7"`);
  s += line(D(-0.885, far - 0.012, HD + 0.007), D(-0.885, near, HD + 0.007), `stroke="${v('glass')}" stroke-width="2" opacity=".45"`);
  s += line(D(0.885, far - 0.012, HD + 0.007), D(0.885, near, HD + 0.007), `stroke="${v('glass')}" stroke-width="2" opacity=".45"`);
  s += line(top[0], top[1], `stroke="${v('wood-light')}" stroke-width="1.6" opacity=".8"`);

  // talonario de órdenes de estudio
  {
    const { X0, X1, z0, z1 } = DESK.pad;
    s += '<g id="padG">';
    for (let i = 3; i >= 0; i--) { const h = HD + i * 0.003; s += poly([D(X0, z1, h), D(X1, z1, h), D(X1, z0, h), D(X0, z0, h)], `fill="${i ? v('paper-shade') : v('paper')}"`); }
    s += poly([D(X0, z0, HD + 0.009), D(X1, z0, HD + 0.009), D(X1, z0, HD), D(X0, z0, HD)], `fill="${v('paper-shade')}"`);
    s += poly([D(X0, z1, HD + 0.01), D(X1, z1, HD + 0.01), D(X1, z1 - 0.025, HD + 0.01), D(X0, z1 - 0.025, HD + 0.01)], `fill="${v('ink-pase')}" opacity=".8"`);
    const p0 = D(X0 + 0.01, z1 - 0.03, HD + 0.01), p1 = D(X1 - 0.01, z1 - 0.03, HD + 0.01), p3 = D(X0 + 0.01, z0 + 0.02, HD + 0.01);
    s += `<g transform="${affine(p0, p1, p3, 120, 60)}"><text x="60" y="20" text-anchor="middle" font-family="Fraunces, serif" font-size="15" fill="${v('text')}">Indicaciones</text>
      ${[30, 38, 46, 54].map((y) => `<rect x="10" y="${y}" width="${y % 16 ? 80 : 100}" height="1.6" fill="${v('paper-line')}"/>`).join('')}</g>`;
    s += '</g>';
  }

  // teléfono negro de disco, con el tubo en la horqueta
  {
    const { X0, X1, z0, z1 } = DESK.phone, hf = HD + 0.075, hb = HD + 0.115;
    const c = D((X0 + X1) / 2, (z0 + z1) / 2);
    s += `<ellipse cx="${n1(c[0] + 6)}" cy="${n1(c[1] + 6)}" rx="70" ry="16" fill="url(#softSh)"/>`;
    s += `<g id="phone">`;
    s += poly([D(X1, z1, hb), D(X1, z0, hf), D(X1, z0), D(X1, z1)], `fill="${v('bakelite')}"`) + poly([D(X1, z1, hb), D(X1, z0, hf), D(X1, z0), D(X1, z1)], `fill="${v('pool')}" opacity=".06"`);
    s += poly([D(X0, z0, hf), D(X1, z0, hf), D(X1, z0), D(X0, z0)], `fill="${v('bakelite')}"`) + poly([D(X0, z0, hf), D(X1, z0, hf), D(X1, z0), D(X0, z0)], `fill="${v('pool')}" opacity=".1"`);
    s += poly([D(X0, z1, hb), D(X1, z1, hb), D(X1, z0, hf), D(X0, z0, hf)], `fill="${v('bakelite')}"`) + poly([D(X0, z1, hb), D(X1, z1, hb), D(X1, z0, hf), D(X0, z0, hf)], `fill="${v('pool')}" opacity=".16"`);
    s += line(D(X0, z0, hf), D(X1, z0, hf), `stroke="${v('pool')}" stroke-width="1.4" opacity=".55"`) + line(D(X1, z0, hf), D(X1, z1, hb), `stroke="${v('pool')}" stroke-width="1" opacity=".35"`);
    const dn = [0, 0.967, -0.254], dc = [(X0 + X1) / 2, (hf + hb) / 2 + 0.006, (z0 + z1) / 2 - 0.01];
    s += poly(circ3(dc, dn, 0.06, 32), `fill="${v('metal-light')}"`) + poly(circ3(add3(dc, dn, 0.003), dn, 0.052, 32), `fill="${v('metal-dark')}"`);
    const ring = circ3(add3(dc, dn, 0.005), dn, 0.04, 12);
    ring.slice(0, 10).forEach((q) => { s += `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="3.6" fill="${v('bakelite')}"/><circle cx="${n1(q[0] - 0.8)}" cy="${n1(q[1] - 0.8)}" r="1" fill="${v('pool')}" opacity=".4"/>`; });
    s += poly(circ3(add3(dc, dn, 0.006), dn, 0.017, 20), `fill="${v('paper')}"`);
    const cd = D(X0 + 0.02, z0 + 0.06, HD + 0.03);
    let coil = `M${n1(cd[0])} ${n1(cd[1])}`;
    for (let i = 0; i < 14; i++) coil += ` q-5 ${i % 2 ? 7 : -3} -8 ${n1(2 + i * 0.35)}`;
    s += `<path d="${coil}" stroke="${v('bakelite')}" stroke-width="2.6" fill="none"/>`;
    // tubo
    s += `<g id="handset">`;
    const ha = [X0 + 0.015, HD + 0.135, (z0 + z1) / 2 + 0.03], hz = [X1 - 0.015, HD + 0.135, (z0 + z1) / 2 + 0.03];
    const pa = P(...ha), pb = P(...hz), pm = P((ha[0] + hz[0]) / 2, HD + 0.155, ha[2]);
    s += `<path d="M${pt(pa)} Q${pt(pm)} ${pt(pb)}" stroke="${v('bakelite')}" stroke-width="13" stroke-linecap="round" fill="none"/>`;
    s += `<ellipse cx="${n1(pa[0])}" cy="${n1(pa[1] + 6)}" rx="15" ry="10" fill="${v('bakelite')}"/><ellipse cx="${n1(pb[0])}" cy="${n1(pb[1] + 6)}" rx="15" ry="10" fill="${v('bakelite')}"/>`;
    s += `<path d="M${n1(pa[0] + 6)} ${n1(pa[1] - 5)} Q${n1(pm[0])} ${n1(pm[1] - 6)} ${n1(pb[0] - 6)} ${n1(pb[1] - 5)}" stroke="${v('pool')}" stroke-width="1.6" fill="none" opacity=".5"/>`;
    s += `</g>`;
  }
  s += `</g>`;

  // sellos en su bandeja
  {
    const { X0, X1, z0, z1, h } = DESK.rack;
    const c = D((X0 + X1) / 2, (z0 + z1) / 2);
    s += `<ellipse cx="${n1(c[0] + 8)}" cy="${n1(c[1] + 4)}" rx="110" ry="12" fill="url(#softSh)"/>`;
    s += box(X0, X1, HD, HD + h, z0, z1, v('wood'), { front: 0.35, top: v('wood-light') });
    const ids = ['alta', 'observacion', 'pase'], inks = ['ink-alta', 'ink-obs', 'ink-pase'];
    DESK.stamps.forEach((X, i) => {
      const z = (z0 + z1) / 2, hb = HD + h;
      let g = box(X - 0.026, X + 0.026, hb, hb + 0.026, z - 0.016, z + 0.016, v('wood-dark'), { front: 0.2, top: v('wood') });
      g += poly([P(X - 0.026, hb + 0.006, z - 0.016), P(X + 0.026, hb + 0.006, z - 0.016), P(X + 0.026, hb, z - 0.016), P(X - 0.026, hb, z - 0.016)], `fill="${v(inks[i])}"`);
      g += cyl(X, z, 0.008, hb + 0.026, hb + 0.085, v('wood-light'), v('wood'));
      const kn = P(X, hb + 0.1, z), kr = (K / z) * 0.022;
      g += `<ellipse cx="${n1(kn[0])}" cy="${n1(kn[1])}" rx="${n1(kr)}" ry="${n1(kr * 0.92)}" fill="${v('wood-light')}"/><ellipse cx="${n1(kn[0] + kr * 0.15)}" cy="${n1(kn[1] + kr * 0.2)}" rx="${n1(kr)}" ry="${n1(kr * 0.85)}" fill="${v('ink')}" opacity=".3" clip-path="none"/><ellipse cx="${n1(kn[0] - kr * 0.35)}" cy="${n1(kn[1] - kr * 0.4)}" rx="${n1(kr * 0.35)}" ry="${n1(kr * 0.22)}" fill="${v('pool')}" opacity=".55"/>`;
      s += `<g class="stamp" id="st-${ids[i]}">${g}</g>`;
      // cinta rotuladora pegada al frente de la bandeja
      const q0 = P(X - 0.058, HD + h - 0.009, z0), q1 = P(X + 0.058, HD + h - 0.009, z0), q3 = P(X - 0.058, HD + 0.008, z0);
      s += `<g transform="${affine(q0, q1, q3, 116, 30)}"><rect x="2" y="2" width="112" height="26" rx="3" fill="${v('vinyl')}"/><rect x="2" y="2" width="112" height="4" rx="2" fill="${v('pool')}" opacity=".12"/>
        <text x="58" y="21" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="600" font-size="15.5" fill="${v('paper')}">${['Alta', 'Observación', 'Pase a sala'][i]}</text></g>`;
    });
  }

  // termo de vidrio forrado y mate con bombilla
  {
    const T = DESK.termo, b = hdisc(T.X, HD, T.z, T.r);
    s += `<ellipse cx="${n1(b.cx + 22)}" cy="${n1(b.cy + 2)}" rx="62" ry="15" fill="url(#softSh)"/>`;
    s += cyl(T.X, T.z, T.r, HD, HD + 0.3, v('termo'), null);
    s += cyl(T.X, T.z, T.r + 0.001, HD + 0.02, HD + 0.06, v('termo-cream'), null);
    s += cyl(T.X, T.z, T.r * 0.92, HD + 0.3, HD + 0.325, v('termo-cream'), null);
    s += cyl(T.X, T.z, T.r * 0.82, HD + 0.325, HD + 0.375, v('termo-cream'), v('paper-shade'));
    const hb = P(T.X + T.r, HD + 0.26, T.z), hl = P(T.X + T.r, HD + 0.11, T.z);
    s += `<path d="M${n1(hb[0] - 2)} ${n1(hb[1])} C${n1(hb[0] + 34)} ${n1(hb[1] - 4)} ${n1(hl[0] + 34)} ${n1(hl[1] + 6)} ${n1(hl[0] - 2)} ${n1(hl[1])}" stroke="${v('termo-cream')}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${n1(hb[0] - 2)} ${n1(hb[1] + 4)} C${n1(hb[0] + 28)} ${n1(hb[1])} ${n1(hl[0] + 28)} ${n1(hl[1] + 2)} ${n1(hl[0] - 2)} ${n1(hl[1] - 4)}" stroke="${v('ink')}" stroke-width="2" fill="none" opacity=".25"/>`;
    const sp = P(T.X - T.r * 0.6, HD + 0.36, T.z - 0.01);
    s += `<path d="M${n1(sp[0])} ${n1(sp[1])} l-12 -4 l2 8Z" fill="${v('termo-cream')}"/>`;
    const M = DESK.mate, m = hdisc(M.X, HD, M.z, M.r), mt = hdisc(M.X, HD + M.h, M.z, M.r * 0.78);
    s += '<g id="mateG">';
    s += `<ellipse cx="${n1(m.cx + 16)}" cy="${n1(m.cy + 2)}" rx="54" ry="12" fill="url(#softSh)"/>`;
    s += `<path d="M${n1(mt.cx - mt.rx)} ${n1(mt.cy)} C${n1(m.cx - m.rx * 1.25)} ${n1(mt.cy + 30)} ${n1(m.cx - m.rx * 1.1)} ${n1(m.cy + 4)} ${n1(m.cx)} ${n1(m.cy + 6)} C${n1(m.cx + m.rx * 1.1)} ${n1(m.cy + 4)} ${n1(m.cx + m.rx * 1.25)} ${n1(mt.cy + 30)} ${n1(mt.cx + mt.rx)} ${n1(mt.cy)}Z" fill="${v('mate')}"/>`;
    s += `<path d="M${n1(mt.cx - mt.rx)} ${n1(mt.cy)} C${n1(m.cx - m.rx * 1.25)} ${n1(mt.cy + 30)} ${n1(m.cx - m.rx * 1.1)} ${n1(m.cy + 4)} ${n1(m.cx)} ${n1(m.cy + 6)} C${n1(m.cx + m.rx * 1.1)} ${n1(m.cy + 4)} ${n1(m.cx + m.rx * 1.25)} ${n1(mt.cy + 30)} ${n1(mt.cx + mt.rx)} ${n1(mt.cy)}Z" fill="url(#cylS)"/>`;
    s += ell({ cx: mt.cx, cy: mt.cy, rx: mt.rx + 2, ry: mt.ry + 1.5 }, `fill="${v('metal-light')}"`) + ell({ cx: mt.cx, cy: mt.cy + 1, rx: mt.rx - 2, ry: mt.ry - 1.5 }, `fill="${v('yerba')}"`);
    s += `<path d="M${n1(mt.cx + 6)} ${n1(mt.cy + 2)} L${n1(mt.cx + 26)} ${n1(mt.cy - 78)}" stroke="${v('metal-light')}" stroke-width="4.5" stroke-linecap="round"/><path d="M${n1(mt.cx + 22)} ${n1(mt.cy - 70)} l14 -4" stroke="${v('metal-light')}" stroke-width="5" stroke-linecap="round"/>`;
    s += '</g>';
  }

  // tensiómetro con el manguito enrollado
  {
    const Tn = DESK.tensio, c = D(Tn.X, Tn.z);
    s += `<ellipse cx="${n1(c[0] + 10)}" cy="${n1(c[1] + 8)}" rx="88" ry="20" fill="url(#softSh)"/>`;
    s += '<g id="tensioG">';
    s += box(Tn.X - 0.1, Tn.X + 0.1, HD, HD + 0.04, Tn.z - 0.035, Tn.z + 0.05, v('cuff'), { front: 0.3, top: v('cuff') });
    s += line(D(Tn.X - 0.1, Tn.z - 0.035, HD + 0.04), D(Tn.X + 0.1, Tn.z - 0.035, HD + 0.04), `stroke="${v('metal-light')}" stroke-width="1.2" opacity=".5"`);
    const bl = D(Tn.X + 0.2, Tn.z - 0.05, HD + 0.02);
    s += `<path d="M${n1(c[0] + 40)} ${n1(c[1] - 6)} C${n1(c[0] + 80)} ${n1(c[1] + 30)} ${n1(bl[0] - 50)} ${n1(bl[1] + 10)} ${n1(bl[0] - 14)} ${n1(bl[1])}" stroke="${v('vinyl')}" stroke-width="4" fill="none"/>`;
    s += `<ellipse cx="${n1(bl[0])}" cy="${n1(bl[1])}" rx="21" ry="14" fill="${v('vinyl')}"/><ellipse cx="${n1(bl[0] - 6)}" cy="${n1(bl[1] - 5)}" rx="7" ry="3" fill="${v('pool')}" opacity=".25"/>`;
    const gc = [Tn.X - 0.02, HD + 0.07, Tn.z], gn = [0, 0.72, -0.69];
    s += poly(circ3(gc, gn, 0.045, 36), `fill="${v('chrome')}"`) + poly(circ3(add3(gc, gn, 0.003), gn, 0.039, 36), `fill="${v('paper')}"`);
    const tk = circ3(add3(gc, gn, 0.004), gn, 0.034, 24), tc = P(...add3(gc, gn, 0.004));
    tk.forEach((q, i) => { if (i > 2 && i < 22) s += line(q, [tc[0] + (q[0] - tc[0]) * 0.85, tc[1] + (q[1] - tc[1]) * 0.85], `stroke="${v('text')}" stroke-width="1"`); });
    s += line(tc, [tc[0] - 14, tc[1] + 8], `stroke="${v('red')}" stroke-width="2" stroke-linecap="round"`) + `<circle cx="${n1(tc[0])}" cy="${n1(tc[1])}" r="2" fill="${v('text')}"/>`;
    s += '</g>';
  }

  s += `</g>`;

  // lámpara articulada: base, brazos con resortes, pantalla orientada a la mesa
  {
    const L = LAMP, pB = P(...L.base), pS = P(...L.sh), pE = P(...L.el), pH = P(...L.hj);
    // morsa atornillada al borde del escritorio
    const [bx, , bz] = L.base;
    s += `<ellipse cx="${n1(pB[0] + 6)}" cy="${n1(pB[1] + 3)}" rx="30" ry="5" fill="url(#softSh)"/>`;
    s += box(bx - 0.035, bx + 0.035, HD, HD + 0.035, bz - 0.05, bz + 0.01, v('lamp-enamel'), { front: 0.25, top: v('lamp-enamel') });
    s += box(bx - 0.03, bx + 0.03, HD - 0.07, HD - 0.04, bz + 0.012, bz + 0.03, v('metal-dark'), { front: 0.1 });
    s += line(P(bx, HD + 0.035, bz - 0.02), P(bx, HD + 0.06, bz - 0.02), `stroke="${v('metal-light')}" stroke-width="5"`);
    s += `<path d="M${n1(pB[0] - 10)} ${n1(pB[1] - 4)} C${n1(pB[0] - 50)} ${n1(pB[1] - 2)} ${n1(pB[0] - 80)} ${n1(pB[1] - 26)} ${n1(pB[0] - 140)} ${n1(pB[1] - 30)}" stroke="${v('vinyl')}" stroke-width="2.4" fill="none"/>`;
    s += rodPair(pS, pE, 3.2, v('lamp-enamel')) + spring(pS, pE, 8) + rodPair(pE, pH, 3, v('lamp-enamel')) + spring(pE, pH, -7, 12);
    s += line(pS, pE, `stroke="${v('pool')}" stroke-width=".9" opacity=".3" transform="translate(-3 0)"`);
    for (const q of [pS, pE, pH]) s += `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="6" fill="${v('lamp-enamel')}"/><circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="2.6" fill="${v('metal-light')}"/>`;
    const topC = circ3(add3(L.hj, L.dir, 0.01), L.dir, L.rTop, 24), mouthC = circ3(L.mouth, L.dir, L.rMouth, 36);
    s += poly(hull([...topC, ...mouthC]), `fill="url(#shadeG)"`);
    s += poly(hull([...topC, ...mouthC]), `fill="none" stroke="${v('pool')}" stroke-width="1" opacity=".18"`);
    s += poly(mouthC, `fill="${v('pool-soft')}"`) + poly(circ3(add3(L.mouth, L.dir, -0.02), L.dir, L.rMouth * 0.55, 24), `fill="${v('pool')}"`);
    s += poly(mouthC, `fill="none" stroke="${v('lamp-enamel')}" stroke-width="2.4"`);
    const kb = P(...add3(L.hj, [0, 0.03, 0.02]));
    s += `<rect x="${n1(kb[0] - 4)}" y="${n1(kb[1] - 10)}" width="8" height="10" rx="2" fill="${v('metal-dark')}"/>`;
  }
  s += `</svg>`;
  return s;
}

/* ================= contornos de lo que se puede tocar (hover, foco y zona de clic) ================= */
function hotShapes() {
  const grow = (pts, d) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * d, p[1] + dy / l * d]; }); };
  const ellPts = (cx, cy, rx, ry, n = 16) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 6.283) * rx, cy + Math.sin(i / n * 6.283) * ry]);
  const T = DESK, out = {};
  { const M = T.mate, b = hdisc(M.X, HD, M.z, M.r * 1.15), top = hdisc(M.X, HD + M.h, M.z, M.r), tip = P(M.X + 0.03, HD + M.h + 0.1, M.z); out.mate = grow(hull([...ellPts(b.cx, b.cy, b.rx, b.ry), ...ellPts(top.cx, top.cy, top.rx, top.ry), [tip[0] - 4, tip[1]], [tip[0] + 6, tip[1]]]), 6); }
  { const p = T.phone, zm = (p.z0 + p.z1) / 2; out.phone = grow(hull([D(p.X0, p.z0), D(p.X1, p.z0), D(p.X1, p.z1), D(p.X0, p.z1), D(p.X0, p.z1, HD + 0.12), D(p.X1, p.z1, HD + 0.12), D(p.X0, zm + 0.03, HD + 0.17), D(p.X1, zm + 0.03, HD + 0.17), D(p.X0 - 0.01, zm + 0.03, HD + 0.13), D(p.X1 + 0.01, zm + 0.03, HD + 0.13)]), 5); }
  { const t = T.tensio, gc = [t.X - 0.02, HD + 0.07, t.z]; out.exam = grow(hull([D(t.X - 0.1, t.z - 0.035), D(t.X + 0.1, t.z - 0.035), D(t.X - 0.1, t.z + 0.05, HD + 0.04), D(t.X + 0.1, t.z + 0.05, HD + 0.04), ...circ3(gc, [0, 0.72, -0.69], 0.046, 16)]), 5); }
  { const p = T.pad; out.orden = grow([D(p.X0, p.z1), D(p.X1, p.z1), D(p.X1, p.z0), D(p.X0, p.z0)], 6); }
  ['alta', 'observacion', 'pase'].forEach((id, i) => {
    const X = T.stamps[i], z = (T.rack.z0 + T.rack.z1) / 2, hb = HD + T.rack.h, kn = P(X, hb + 0.1, z), kr = (K / z) * 0.022;
    out[id] = grow(hull([P(X - 0.03, hb, z - 0.02), P(X + 0.03, hb, z - 0.02), P(X - 0.03, hb + 0.03, z + 0.02), P(X + 0.03, hb + 0.03, z + 0.02), ...ellPts(kn[0], kn[1], kr, kr * 0.92, 12)]), 5);
  });
  { const bio = [[-3.1, 2.95], [-2.78, 3.22], [-2.46, 3.0], [-2.14, 3.24]]; out.biombo = [...bio.map(([X, z]) => P(X, 1.86, z)), ...bio.slice().reverse().map(([X, z]) => P(X, 0.02, z))].map(([x, y]) => [Math.max(2, x), y]); }
  out.cama = grow(hull([...[[-40, 10], [-20, -90], [290, -100], [560, -270], [680, -250]].map(([x, y]) => lieP(x, y)), [113, 487], [115, 514], [255, 521], [419, 483], [419, 455]]), 3);
  return out;
}
const HOT_SHAPES = (() => { let c = null; return () => (c = c || hotShapes()); })();

/* ================= brillo: luces que se suman sobre todo (pantalla) ================= */
function glowSVG() {
  const L = LAMP, r = rng(19);
  const mouthC = circ3(L.mouth, L.dir, L.rMouth * 0.95, 24);
  const pool = mouthC.map((_, i) => {
    const a = (i / 24) * Math.PI * 2, nn = L.dir, ax = [0, 1, 0], u = norm3(cross(nn, ax)), w = cross(nn, u);
    const rim = add3(add3(add3(L.bulb, L.dir, 0.12), u, Math.cos(a) * 0.085), w, Math.sin(a) * 0.085);
    const d = norm3([rim[0] - L.bulb[0], rim[1] - L.bulb[1], rim[2] - L.bulb[2]]);
    const t = (HD - L.bulb[1]) / Math.min(-0.25, d[1]);
    return P(L.bulb[0] + d[0] * t * 0.92, HD + 0.002, L.bulb[2] + d[2] * t * 0.92);
  });
  const cone = hull([...mouthC, ...pool]);
  const m = P(...L.mouth), pc = P(...add3(L.bulb, L.dir, (HD - L.bulb[1]) / L.dir[1]));
  let motes = '';
  for (let i = 0; i < 34; i++) {
    const t = 0.05 + r() * 0.95, q = [m[0] + (pc[0] - m[0]) * t + (r() - 0.5) * 140 * t, m[1] + (pc[1] - m[1]) * t + (r() - 0.5) * 50];
    motes += `<circle class="mote" cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(0.6 + r() * 1.3)}" fill="${v('pool')}" style="--d:${n1(9 + r() * 12)}s;--dl:-${n1(r() * 20)}s;--tx:${n1((r() - 0.3) * 40)}px;--ty:${n1(10 + r() * 40)}px;--o:${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  const ch = CAMLAMP, cm = P(...add3(ch.head, ch.dir, 0.07));
  const tb = [P(-0.66, 3.395, 4.9), P(0.66, 3.395, 4.9)];
  const ng = [BW(NEGATO.X0, NEGATO.h1), BW(NEGATO.X1, NEGATO.h0)];
  const tr = [BW(DOOR.X0, 2.84), BW(DOOR.X1, 2.32)];
  return `<svg viewBox="0 0 1440 900" aria-hidden="true"><defs>
    <linearGradient id="coneG" gradientUnits="userSpaceOnUse" x1="${n1(m[0])}" y1="${n1(m[1])}" x2="${n1(pc[0])}" y2="${n1(pc[1])}"><stop offset="0" stop-color="${v('l-lamp')}" stop-opacity=".34"/><stop offset=".55" stop-color="${v('l-lamp')}" stop-opacity=".1"/><stop offset="1" stop-color="${v('l-lamp')}" stop-opacity=".02"/></linearGradient>
    <radialGradient id="glareG"><stop offset="0" stop-color="${v('pool')}" stop-opacity=".95"/><stop offset=".18" stop-color="${v('l-lamp')}" stop-opacity=".5"/><stop offset="1" stop-color="${v('l-lamp')}" stop-opacity="0"/></radialGradient>
    <radialGradient id="coolG"><stop offset="0" stop-color="${v('l-door')}" stop-opacity=".7"/><stop offset="1" stop-color="${v('l-door')}" stop-opacity="0"/></radialGradient>
    <linearGradient id="floorRefl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v('l-door')}" stop-opacity=".45"/><stop offset="1" stop-color="${v('l-door')}" stop-opacity="0"/></linearGradient>
    <filter id="g4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="g12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <g class="g-lamp">${poly(cone, `fill="url(#coneG)" filter="url(#g4)"`)}
    <circle cx="${n1(m[0] + 4)}" cy="${n1(m[1] + 6)}" r="70" fill="url(#glareG)"/><ellipse cx="${n1(m[0] + 3)}" cy="${n1(m[1] + 4)}" rx="26" ry="10" fill="${v('pool')}" opacity=".7" filter="url(#g4)"/></g>
  <g class="g-tube"><line x1="${n1(tb[0][0])}" y1="${n1(tb[0][1])}" x2="${n1(tb[1][0])}" y2="${n1(tb[1][1])}" stroke="${v('l-fluo')}" stroke-width="7" opacity=".8" filter="url(#g4)"/><ellipse cx="720" cy="${n1(tb[0][1] - 4)}" rx="170" ry="34" fill="${v('l-fluo')}" opacity=".18" filter="url(#g12)"/></g>
  <rect x="${n1(ng[0][0] - 6)}" y="${n1(ng[0][1] - 6)}" width="${n1(ng[1][0] - ng[0][0] + 12)}" height="${n1(ng[1][1] - ng[0][1] + 12)}" fill="${v('l-negato')}" opacity=".16" filter="url(#g12)"/>
  <g class="g-shut"><rect x="${n1(tr[0][0])}" y="${n1(tr[0][1])}" width="${n1(tr[1][0] - tr[0][0])}" height="${n1(tr[1][1] - tr[0][1])}" fill="${v('l-door')}" opacity=".25" filter="url(#g4)"/>
    <rect x="866" y="309" width="98" height="110" fill="${v('l-door')}" opacity=".16" filter="url(#g12)"/>
    <rect x="846" y="557.5" width="138" height="3" fill="${v('l-door')}" opacity=".9" filter="url(#g4)"/><ellipse cx="915" cy="562" rx="80" ry="7" fill="${v('l-door')}" opacity=".3" filter="url(#g4)"/></g>
  <g class="g-door"><rect x="845" y="285" width="140" height="275" fill="url(#coolG)" opacity=".16" filter="url(#g12)"/>
    <polygon points="852,560 978,560 1040,690 790,690" fill="url(#floorRefl)" filter="url(#g12)"/></g>
  <g class="g-cam"><circle cx="${n1(cm[0])}" cy="${n1(cm[1])}" r="40" fill="url(#glareG)"/><circle cx="${n1(cm[0])}" cy="${n1(cm[1])}" r="5" fill="${v('pool')}"/></g>
  </svg><svg class="g-lamp g-motes" viewBox="0 0 1440 900" aria-hidden="true"><defs><clipPath id="coneClip2">${poly(cone, '')}</clipPath></defs><g clip-path="url(#coneClip2)">${motes}</g></svg>`;
}

/* ================= personajes ================= */
const C = {
  ink: v('c-ink'), coat: v('c-coat'), coatShade: v('c-coat-shade'), scrubs: v('c-scrubs'), scrubsDark: v('c-scrubs-dark'),
  fox: v('c-fox'), foxDark: v('c-fox-dark'), foxInner: v('c-fox-inner'), fur: v('c-fur'), foxEye: v('c-fox-eye'),
  dog: v('c-dog'), dogDark: v('c-dog-dark'), dogMuzzle: v('c-dog-muzzle'), dogGrey: v('c-dog-grey'),
  jacket: v('c-jacket'), jacketLight: v('c-jacket-light'), jacketDark: v('c-jacket-dark'), shirt: v('c-shirt'),
  shirtLine: v('c-shirt-line'), nose: v('c-nose'), eyelid: v('c-eyelid'), steth: v('c-steth'), lens: v('c-lens'), card: v('c-card'),
  eye: v('c-eye'), iris: v('c-iris'), mouth: v('c-mouth'), tongue: v('c-tongue'), hanky: v('c-hanky'),
  capy: v('c-capy'), capyDark: v('c-capy-dark'), capyLight: v('c-capy-light'),
  sweat: v('c-sweat'), metal: v('c-metal'), trousers: v('c-trousers'), shoe: v('c-shoe'), manila: v('manila'), rim: v('rim-cool'), pool: v('pool'),
};
const mirrorX = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${n1(200 - +x)} ${y}`);
const drop = (x, y, s = 1, cls = '') => `<path class="${cls}" d="M${x} ${y} c${-2.6 * s} ${4.4 * s} ${-2.8 * s} ${7.6 * s} 0 ${8.6 * s} c${2.8 * s} ${-1} ${2.6 * s} ${-4.2 * s} 0 ${-8.6 * s}Z" fill="${C.sweat}"/><circle cx="${n1(x - 0.6 * s)}" cy="${n1(y + 5.2 * s)}" r="${n1(0.9 * s)}" fill="${C.card}" opacity=".9"/>`;

function rubenHead(rim = false) {
  const earL = 'M73 50 C54 42 36 62 36 96 C36 122 44 142 57 140 C68 138 67 114 69 94 C70 76 73 62 81 55Z';
  return `
  <g class="ear ear-l"><path d="${earL}" fill="${C.dogDark}"/><path d="M58 66 C49 84 47 108 52 130" stroke="${C.ink}" stroke-opacity=".28" stroke-width="2.4" fill="none"/><path d="M44 80 C40 100 42 120 48 132" stroke="${C.dog}" stroke-opacity=".35" stroke-width="1.6" fill="none"/>${rim ? `<path d="M40 76 C36 90 36 110 38 124" stroke="${C.rim}" fill="none" stroke-linecap="round" stroke-width="1.6" opacity=".33"/>` : ''}</g>
  <g class="ear ear-r"><path d="${mirrorX(earL)}" fill="${C.dogDark}"/><path d="M142 66 C151 84 153 108 148 130" stroke="${C.ink}" stroke-opacity=".28" stroke-width="2.4" fill="none"/>${rim ? `<path d="M160 76 C164 90 164 110 162 124" stroke="${C.rim}" fill="none" stroke-linecap="round" stroke-width="1.6" opacity=".33"/>` : ''}</g>
  <path d="M66 80 C63 52 81 36 100 36 C119 36 137 52 134 80 L136 104 C137 127 120 142 100 142 C80 142 63 127 64 104Z" fill="${C.dog}"/>
  <path d="M92 39 C95 52 96 62 100 72 C104 62 105 52 108 39 C104 37 96 37 92 39Z" fill="${C.dogMuzzle}" opacity=".4"/>
  <path d="M84 56 Q100 49 116 56 M88 63 Q100 57 112 63" stroke="${C.dogDark}" stroke-width="1.7" fill="none" opacity=".55" stroke-linecap="round"/>
  <path d="M66 80 C63 52 81 36 100 36 C119 36 137 52 134 80 L136 104 C137 127 120 142 100 142 C80 142 63 127 64 104Z" fill="url(#rbHead)"/>
  <ellipse cx="85" cy="93" rx="10.5" ry="6" fill="${C.dogDark}" opacity=".38"/><ellipse cx="115" cy="93" rx="10.5" ry="6" fill="${C.dogDark}" opacity=".38"/>
  <path d="M77 113 C77 99 88 96 100 96 C112 96 123 99 123 113 C123 129 112 136 100 136 C88 136 77 129 77 113Z" fill="${C.dogMuzzle}"/>
  <path d="M76 114 C72 126 77 138 88 140 M124 114 C128 126 123 138 112 140" stroke="${C.dogDark}" stroke-width="1.8" opacity=".5" fill="none" stroke-linecap="round"/>
  ${[[84, 118], [88, 124], [83, 128], [116, 118], [112, 124], [117, 128], [92, 130], [108, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="${C.dogDark}" opacity=".55"/>`).join('')}
  <path d="M80 110 l3 -2 M118 110 l-3 -2 M86 133 l2 -2 M114 133 l-2 -2" stroke="${C.dogGrey}" stroke-width="1.4" stroke-linecap="round"/>
  <g class="r-eyes">
    <ellipse cx="86" cy="86" rx="6.8" ry="5.4" fill="${C.eye}"/><ellipse cx="114" cy="86" rx="6.8" ry="5.4" fill="${C.eye}"/>
    <circle cx="86.8" cy="87" r="4.1" fill="${C.iris}"/><circle cx="113.2" cy="87" r="4.1" fill="${C.iris}"/>
    <circle cx="86.8" cy="87" r="2.1" fill="${C.nose}"/><circle cx="113.2" cy="87" r="2.1" fill="${C.nose}"/>
    <circle cx="85.2" cy="85.4" r="1.2" fill="${C.card}"/><circle cx="111.6" cy="85.4" r="1.2" fill="${C.card}"/>
  </g>
  <path d="M79 89.5 Q86 94.5 93 89.5 M107 89.5 Q114 94.5 121 89.5" stroke="${C.eyelid}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
  <g class="lid"><path d="M78 78.5 H94 V85.6 Q86 81.6 78 85.6Z" fill="${C.dog}"/><path d="M78 85.6 Q86 81.6 94 85.6" stroke="${C.dogDark}" stroke-width="1.5" fill="none"/></g>
  <g class="lid"><path d="M106 78.5 H122 V85.6 Q114 81.6 106 85.6Z" fill="${C.dog}"/><path d="M106 85.6 Q114 81.6 122 85.6" stroke="${C.dogDark}" stroke-width="1.5" fill="none"/></g>
  <g class="brow"><path d="M75 77 Q83 71 93 69.5 M125 77 Q117 71 107 69.5" stroke="${C.dogDark}" stroke-width="3.6" stroke-linecap="round" fill="none"/></g>
  <path d="M88 100.5 Q100 93 112 100.5 Q111 110.5 100 112.5 Q89 110.5 88 100.5Z" fill="${C.nose}"/>
  <ellipse cx="96" cy="99.5" rx="4.4" ry="1.8" fill="${C.card}" opacity=".35"/>
  <path d="M93 106 q2 1.5 4 0 M103 106 q2 1.5 4 0" stroke="${C.ink}" stroke-width="1.2" fill="none"/>
  <path d="M100 112.5 V119" stroke="${C.nose}" stroke-width="1.8" stroke-linecap="round"/>
  <path class="m-closed" d="M86 127 Q90 121 100 121.5 Q110 121 114 127" stroke="${C.nose}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
  <g class="m-open"><path d="M88 120 Q100 116 112 120 Q110 133 100 134 Q90 133 88 120Z" fill="${C.mouth}"/><path d="M93 129 Q100 125.5 107 129 Q104 133 100 133.4 Q96 133 93 129Z" fill="${C.tongue}"/></g>
  <g class="sw sw1"><path d="M84 48 q8 -4 16 -2 M112 50 q6 1 10 6" stroke="${C.card}" stroke-width="2" stroke-linecap="round" opacity=".38" fill="none"/>${drop(122, 52, 0.9)}${drop(63, 78, 0.8)}</g>
  <g class="sw sw2">${drop(96, 44, 0.85)}${drop(137, 74, 1)}${drop(70, 60, 0.7)}<g class="drip">${drop(130, 84, 0.9)}</g><g class="drip d2">${drop(68, 92, 0.8)}</g>
    <path d="M76 100 q-2 4 0 7 M124 100 q2 4 0 7" stroke="${C.card}" stroke-width="1.6" opacity=".45" fill="none" stroke-linecap="round"/></g>
  ${rim ? `<path d="M70 50 C80 38 92 35 100 35 C110 35 122 39 130 50" stroke="${C.rim}" fill="none" stroke-linecap="round" stroke-width="2.4" opacity=".55"/>` : ''}`;
}

const RB_DEFS = `<defs>
  <radialGradient id="rbHead" cx=".42" cy=".86" r=".78"><stop offset="0" stop-color="${v('pool')}" stop-opacity=".12"/><stop offset=".45" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".55"/></radialGradient>
  <linearGradient id="rbJk" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".25"/><stop offset=".3" stop-color="${v('pool')}" stop-opacity=".06"/><stop offset=".62" stop-color="${v('ink')}" stop-opacity=".05"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".55"/></linearGradient>
  <linearGradient id="rbLeg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".35"/><stop offset=".4" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".45"/></linearGradient>
</defs>`;

function rubenBody() {
  const torso = 'M16 214 C18 170 50 150 100 147 C150 150 182 170 184 214 L178 346 L22 346Z';
  return `<svg viewBox="-20 0 240 520">${RB_DEFS}
    <g class="leg leg-a"><path d="M62 330 L98 330 L96 486 L64 486Z" fill="${C.trousers}"/><path d="M62 330 L98 330 L96 486 L64 486Z" fill="url(#rbLeg)"/><path d="M80 336 L80 482" stroke="${C.ink}" stroke-width="1.2" opacity=".35"/><path d="M56 484 Q58 470 80 470 Q100 470 102 484 L102 496 L56 496Z" fill="${C.shoe}"/><path d="M64 476 Q80 472 96 476" stroke="${C.card}" stroke-width="1.2" opacity=".2" fill="none"/></g>
    <g class="leg leg-b"><path d="M102 330 L138 330 L136 486 L104 486Z" fill="${C.trousers}"/><path d="M102 330 L138 330 L136 486 L104 486Z" fill="url(#rbLeg)"/><path d="M120 336 L120 482" stroke="${C.ink}" stroke-width="1.2" opacity=".35"/><path d="M98 484 Q100 470 120 470 Q142 470 144 484 L144 496 L98 496Z" fill="${C.shoe}"/></g>
    <g class="r-up">
      <g class="arm arm-r"><path d="M174 200 C190 236 194 286 190 326 L169 330 C169 292 165 252 156 218Z" fill="${C.jacketDark}"/><path d="M182 230 C186 260 186 296 182 322" stroke="${C.ink}" stroke-width="2" opacity=".3" fill="none"/><ellipse cx="180" cy="334" rx="11" ry="13" fill="${C.dog}"/></g>
      <path d="${torso}" fill="${C.jacket}"/>
      <path d="M70 196 C66 230 70 280 66 330 M134 196 C138 230 134 280 138 330" stroke="${C.jacketDark}" stroke-width="2" fill="none" opacity=".55"/>
      <rect x="116" y="232" width="34" height="5" rx="1" fill="${C.jacketDark}"/>
      <path d="M100 172 L100 346" stroke="${C.jacketDark}" stroke-width="3"/><path d="M100 172 L100 346" stroke="${C.metal}" stroke-width="1" stroke-dasharray="1.5 2" opacity=".6"/>
      <path d="${torso}" fill="url(#rbJk)"/>
      <path d="M82 146 L100 174 L118 146 C112 141 88 141 82 146Z" fill="${C.shirt}"/>
      <path d="M82 146 L92 160 L88 168Z M118 146 L108 160 L112 168Z" fill="${C.shirtLine}"/>
      <path d="M68 147 C80 156 92 166 100 174 L95 184 C82 175 66 163 57 154Z" fill="${C.jacketLight}"/><path d="${mirrorX('M68 147 C80 156 92 166 100 174 L95 184 C82 175 66 163 57 154Z')}" fill="${C.jacketLight}"/>
      <path d="M57 154 C66 163 82 175 95 184" stroke="${C.ink}" stroke-width="1.4" opacity=".35" fill="none"/>
      <g class="arm p-rest"><path d="M26 200 C10 236 6 286 10 326 L31 330 C31 292 35 252 44 218Z" fill="${C.jacketDark}"/><path d="M18 230 C14 260 14 296 18 322" stroke="${C.card}" stroke-width="1.4" opacity=".12" fill="none"/><ellipse cx="20" cy="334" rx="11" ry="13" fill="${C.dog}"/></g>
      <g class="p-chest"><path d="M28 202 C10 240 14 282 34 290 C54 296 70 236 84 192 L64 182Z" fill="${C.jacketDark}" stroke="${C.ink}" stroke-opacity=".55" stroke-width="2.5"/><path d="M40 284 C56 270 68 230 80 196" stroke="${C.jacketLight}" stroke-width="2.2" fill="none" opacity=".8"/><path d="M60 196 Q64 180 78 174 L96 184 Q100 194 98 200Z" fill="${C.jacketDark}" stroke="${C.ink}" stroke-opacity=".5" stroke-width="2"/><path d="M66 186 Q72 180 80 178" stroke="${C.jacketLight}" stroke-width="3" fill="none"/>
        <g class="fist"><path d="M74 172 C72 162 80 158 88 160 C96 157 106 160 108 168 C111 178 104 188 92 189 C80 190 74 182 74 172Z" fill="${C.dog}" stroke="${C.dogDark}" stroke-width="1.6"/>
          <path d="M80 161 Q82 168 81 174 M88 160 Q90 167 89 174 M96 160 Q98 167 97 174 M103 163 Q105 169 104 175" stroke="${C.dogDark}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
          <path d="M76 178 C82 176 90 177 96 181" stroke="${C.dogDark}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
          <path d="M82 162 Q90 158 100 161" stroke="${C.pool}" stroke-width="1.4" fill="none" opacity=".45" stroke-linecap="round"/></g></g>
      <g class="p-rub"><path d="M28 202 C10 240 16 282 36 288 C56 292 70 232 80 196 L62 184Z" fill="${C.jacketDark}" stroke="${C.ink}" stroke-opacity=".55" stroke-width="2.5"/><path d="M42 282 C56 268 66 230 76 198" stroke="${C.jacketLight}" stroke-width="2.2" fill="none" opacity=".8"/>
        <g class="rub"><path d="M70 174 C76 162 94 160 108 165 C116 169 114 180 104 184 L78 188 C70 186 66 180 70 174Z" fill="${C.dog}"/><path d="M86 165 L84 176 M95 164 L94 176 M104 166 L102 177" stroke="${C.dogDark}" stroke-width="1.5" opacity=".7"/></g></g>
      <g class="r-head"><g class="r-tilt"><g class="r-talk">${rubenHead(true)}</g></g></g>
      <g class="rim" opacity=".55"><path d="M22 196 C26 168 54 152 84 148 M178 196 C174 168 146 152 116 148" stroke="${C.rim}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
      <g class="p-brow"><path d="M30 206 C6 184 6 140 26 118 C42 100 62 80 82 62" stroke="${C.jacketDark}" stroke-width="26" stroke-linecap="round" fill="none"/>
        <path d="M74 44 C88 36 112 38 120 48 C116 60 96 66 80 62 C72 58 70 50 74 44Z" fill="${C.hanky}"/><path d="M82 46 Q98 42 114 48" stroke="${C.ink}" stroke-width="1" opacity=".2" fill="none"/><ellipse cx="80" cy="60" rx="13" ry="10" fill="${C.dog}"/></g>
    </g>
  </svg>`;
}

function ibarraBody() {
  const head = 'M58 80 C58 52 78 40 100 40 C122 40 142 52 142 80 C142 102 124 120 100 136 C76 120 58 102 58 80Z';
  const earL = 'M66 70 L46 12 L94 46Z';
  return `<svg viewBox="-20 0 240 520"><defs>
    <linearGradient id="ibCoat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".12"/><stop offset=".45" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".42"/></linearGradient>
    <radialGradient id="ibHead" cx=".4" cy=".75" r=".8"><stop offset=".4" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".45"/></radialGradient></defs>
    <g class="tail"><path d="M128 386 C162 398 194 428 198 466 C200 490 184 500 168 492 C160 470 150 442 122 418Z" fill="${C.fox}"/><path d="M198 466 C200 490 184 500 168 492 C175 482 186 473 198 466Z" fill="${C.fur}"/><path d="M140 400 C164 416 180 440 184 470" stroke="${C.foxDark}" stroke-width="2" fill="none" opacity=".6"/></g>
    <g class="leg leg-a"><path d="M70 400 L98 400 L97 488 L70 488Z" fill="${C.scrubs}"/><path d="M60 484 Q62 472 84 472 Q100 472 100 486 L100 498 L58 498Z" fill="${C.coat}"/></g>
    <g class="leg leg-b"><path d="M102 400 L130 400 L130 488 L103 488Z" fill="${C.scrubs}"/><path d="M102 400 L130 400 L130 488 L103 488Z" fill="${C.ink}" opacity=".22"/><path d="M100 486 Q100 472 116 472 Q138 472 140 484 L142 498 L100 498Z" fill="${C.coatShade}"/></g>
    <g class="i-up">
      <path d="M24 196 L176 196 L186 422 L14 422Z" fill="${C.coat}"/>
      <path d="M84 196 L100 232 L116 196 L116 422 L84 422Z" fill="${C.scrubs}"/><path d="M84 196 L100 232 L116 196" fill="${C.scrubsDark}" opacity=".5"/>
      <path d="M84 196 L84 422 M116 196 L116 422" stroke="${C.coatShade}" stroke-width="3"/>
      <path d="M40 260 C44 320 40 380 36 420 M160 260 C156 320 162 380 166 420" stroke="${C.coatShade}" stroke-width="2" fill="none" opacity=".7"/>
      <rect x="36" y="300" width="34" height="30" rx="3" fill="${C.coatShade}"/><rect x="130" y="300" width="34" height="30" rx="3" fill="${C.coatShade}"/>
      <path d="M24 196 L176 196 L186 422 L14 422Z" fill="url(#ibCoat)"/>
      <g class="arm arm-l"><path d="M24 200 C12 250 14 320 22 360 L44 360 C42 320 44 260 50 210Z" fill="${C.coat}" stroke="${C.coatShade}" stroke-width="2"/>
        <rect x="10" y="328" width="46" height="60" rx="3" fill="${C.manila}" transform="rotate(-6 34 359)"/><rect x="14" y="334" width="38" height="5" fill="${C.ink}" opacity=".15" transform="rotate(-6 34 359)"/>
        <ellipse cx="34" cy="364" rx="11" ry="12" fill="${C.fox}"/></g>
      <g class="arm arm-r"><path d="M176 200 C190 250 188 300 178 330 L158 326 C164 296 162 250 152 214Z" fill="${C.coat}" stroke="${C.coatShade}" stroke-width="2"/><path d="M158 318 L180 322" stroke="${C.coatShade}" stroke-width="3"/></g>
      <path d="M24 200 C26 160 58 140 100 140 C142 140 174 160 176 200Z" fill="${C.coat}"/>
      <path d="M82 141 L100 174 L118 141Z" fill="${C.scrubs}"/>
      <path d="M78 140 L100 176 L90 204 M122 140 L100 176 L110 204" stroke="${C.coatShade}" stroke-width="2.6" fill="none"/>
      <rect x="128" y="166" width="26" height="20" rx="2" fill="${C.coatShade}"/>
      <path d="M134 166 L134 154 M140 166 L141 152 M146 166 L146 156" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/><circle cx="141" cy="152" r="1.8" fill="${C.ink}"/>
      <rect x="44" y="166" width="30" height="13" rx="2" fill="${C.card}" stroke="${C.coatShade}"/><path d="M49 172 L69 172" stroke="${C.scrubs}" stroke-width="2"/>
      <path d="M84 128 L100 152 L116 128Z" fill="${C.fur}"/>
      <path d="M82 144 C76 168 86 180 98 182 M118 144 C126 164 122 176 110 184" stroke="${C.steth}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="104" cy="186" r="6.5" fill="${C.metal}" stroke="${C.steth}" stroke-width="2"/><circle cx="102" cy="184" r="2" fill="${C.card}" opacity=".7"/>
      <g class="i-head"><g class="i-tilt"><g class="i-talk">
        <g class="ear ear-l"><path d="${earL}" fill="${C.fox}"/><path d="M67 62 L54 26 L85 50Z" fill="${C.foxInner}"/><path d="M46 12 L52 30 L60 24Z" fill="${C.ink}"/></g>
        <g class="ear ear-r"><path d="${mirrorX(earL)}" fill="${C.fox}"/><path d="${mirrorX('M67 62 L54 26 L85 50Z')}" fill="${C.foxInner}"/><path d="${mirrorX('M46 12 L52 30 L60 24Z')}" fill="${C.ink}"/><path d="M150 18 L134 70" stroke="${C.rim}" stroke-width="2" stroke-linecap="round" opacity=".85"/></g>
        <path d="${head}" fill="${C.fox}"/>
        <path d="M58 86 C70 99 86 102 100 102 C114 102 130 99 142 86 C140 108 120 124 100 136 C80 124 60 108 58 86Z" fill="${C.fur}"/>
        <path d="M58 86 l-6 4 l7 2 l-4 5 l8 -1 M142 86 l6 4 l-7 2 l4 5 l-8 -1" fill="${C.fur}"/>
        <path d="M88 44 Q100 54 112 44" stroke="${C.foxDark}" stroke-width="2.2" fill="none" opacity=".7"/>
        <path d="${head}" fill="url(#ibHead)"/>
        <path d="M74 69 L92 73" stroke="${C.foxDark}" stroke-width="3.4" stroke-linecap="round"/><path d="M126 66 L108 72" stroke="${C.foxDark}" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="85" cy="81" rx="6.4" ry="4.4" fill="${C.foxEye}"/><ellipse cx="115" cy="81" rx="6.4" ry="4.4" fill="${C.foxEye}"/>
        <ellipse cx="85.5" cy="81" rx="1.6" ry="3.8" fill="${C.ink}"/><ellipse cx="114.5" cy="81" rx="1.6" ry="3.8" fill="${C.ink}"/>
        <circle cx="83.6" cy="79.4" r="1" fill="${C.card}"/><circle cx="112.6" cy="79.4" r="1" fill="${C.card}"/>
        <g class="lid"><path d="M77 75 H93 V79.4 Q85 77 77 79.4Z" fill="${C.fox}"/><path d="M77 79.4 Q85 77 93 79.4" stroke="${C.ink}" stroke-width="1.3" fill="none"/></g>
        <g class="lid"><path d="M107 75 H123 V79.4 Q115 77 107 79.4Z" fill="${C.fox}"/><path d="M107 79.4 Q115 77 123 79.4" stroke="${C.ink}" stroke-width="1.3" fill="none"/></g>
        <path d="M73 86 L96 86 Q91 97 84 97 Q76 97 73 86Z M104 86 L127 86 Q124 97 116 97 Q109 97 104 86Z" fill="${C.lens}" fill-opacity=".22" stroke="${C.steth}" stroke-width="2"/>
        <path d="M96 87 Q100 84 104 87 M73 86 L62 82 M127 86 L138 82" stroke="${C.steth}" stroke-width="2" fill="none"/>
        <path class="glint" d="M108 95 L120 87" stroke="${C.card}" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="100" cy="114" rx="7.5" ry="5.5" fill="${C.ink}"/><ellipse cx="98" cy="112.4" rx="2.6" ry="1.2" fill="${C.card}" opacity=".45"/>
        <path d="M100 119 L100 123" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>
        <path class="m-closed" d="M93 125.5 Q100 127.5 107 125" stroke="${C.ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path class="m-open" d="M93 124 Q100 122 107 124 Q105 131 100 131.5 Q95 131 93 124Z" fill="${C.mouth}"/>
        <path d="M142 78 C142 100 124 120 100 136" stroke="${C.rim}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/>
      </g></g></g>
      <g class="rim" opacity=".85"><path d="M176 200 L186 420" stroke="${C.rim}" stroke-width="2.6" stroke-linecap="round"/><path d="M174 160 C176 176 176 186 176 198" stroke="${C.rim}" stroke-width="2" fill="none"/></g>
    </g>
  </svg>`;
}

/* ================= Rubén acostado en la camilla ================= */
/* Perfil dibujado en coordenadas propias (pies en x=0, hombros en x=545, colchón en y=0)
   y apoyado sobre el eje de la camilla con una sola transformación. */
const LIE = (() => {
  const near = P(-2.65, 0.83, 3.45), flat = P(-2.65, 0.83, 4.95);
  const ang = Math.atan2(flat[1] - near[1], flat[0] - near[0]);
  const sc = Math.hypot(flat[0] - near[0], flat[1] - near[1]) / 545;
  return { near, ang, sc };
})();
const lieP = (x, y) => {
  const c = Math.cos(LIE.ang), s = Math.sin(LIE.ang);
  return [LIE.near[0] + LIE.sc * (x * c - y * s), LIE.near[1] + LIE.sc * (x * s + y * c)];
};

/* instrumental del carrito, en coordenadas de la sala */
const CART_TOOLS = (() => {
  const a = P(-1.9, 0.8, 3.48), b = P(-1.77, 0.8, 3.36);
  return { estetoscopio: { x: +a[0].toFixed(1), y: +(a[1] - 2).toFixed(1) }, tensiometro: { x: +b[0].toFixed(1), y: +(b[1] - 3).toFixed(1) } };
})();

/* el electrocardiógrafo, apoyado a los pies de la camilla, con los cables hasta el pecho: aparece cuando Marta empieza el electro */
function electroSVG() {
  const pts = [[404, -108], [424, -110], [444, -110], [464, -108], [484, -106], [372, -96]];
  const col = [v('redbag'), v('paper'), v('vinyl'), v('paper'), v('redbag'), v('vinyl')];
  return `<g class="ly-ecg">
    ${pts.map(([x, y], i) => `<path d="M${x} ${y} C${x - 60} ${y - 34 + i * 5} ${220 - i * 8} ${-128 + i * 9} ${60 - i * 3} ${-98 + i * 5} S-60 ${-76 + i * 4} -74 ${-58 + i * 2}" stroke="${col[i]}" stroke-width="2.6" fill="none" opacity=".9"/>`).join('')}
    ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${v('paper')}" stroke="${C.ink}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="2.4" fill="${v('metal-dark')}"/>`).join('')}
    <path d="M-150 6 L-146 -46 L-56 -54 L-48 2Z" fill="${v('metal-light')}" stroke="${C.ink}" stroke-opacity=".5" stroke-width="3"/>
    <path d="M-146 -46 L-132 -64 L-64 -70 L-56 -54Z" fill="${v('paper')}" stroke="${C.ink}" stroke-opacity=".4" stroke-width="2"/>
    <path d="M-138 -30 L-100 -33 L-100 -12 L-138 -9Z" fill="${v('ink')}"/><path d="M-134 -18 h8 l3 -8 l3 13 l3 -5 h10" stroke="${v('pool')}" stroke-width="2" fill="none"/>
    <circle cx="-84" cy="-24" r="4" fill="${v('redbag')}"/><circle cx="-70" cy="-25" r="4" fill="${v('metal-dark')}"/>
    <path d="M-122 -60 C-126 -84 -150 -86 -158 -66 L-168 -20 L-146 -16 L-140 -56Z" fill="${v('ecg-paper')}" stroke="${C.ink}" stroke-opacity=".35" stroke-width="2"/>
  </g>`;
}
/* el pie de suero detrás de la cabecera, con la guía hasta el brazo izquierdo: aparece cuando Marta coloca la vía */
function sueroSVG() {
  const X = -2.62, z = 5.2, top = P(X, 1.86, z), bag = P(X - 0.08, 1.8, z), arm = lieP(474, -56);
  const w = (K / z) * 0.1, h = (K / z) * 0.2;
  return `<g class="ly-via">${line(P(X, 0.05, z), top, `stroke="${v('metal-light')}" stroke-width="2"`)}${line(P(X - 0.1, 1.85, z), P(X + 0.1, 1.85, z), `stroke="${v('metal-light')}" stroke-width="1.6"`)}
    <rect x="${n1(bag[0] - w / 2)}" y="${n1(bag[1])}" width="${n1(w)}" height="${n1(h)}" rx="2.5" fill="${v('paper')}" opacity=".82" stroke="${v('metal-dark')}" stroke-width=".6"/>
    <rect x="${n1(bag[0] - w / 2 + 1.5)}" y="${n1(bag[1] + h * 0.42)}" width="${n1(w - 3)}" height="${n1(h * 0.5)}" rx="1.6" fill="${v('metal-light')}" opacity=".7"/>
    <path d="M${n1(bag[0])} ${n1(bag[1] + h)} C${n1(bag[0] + 2)} ${n1(bag[1] + h + 46)} ${n1(arm[0] + 34)} ${n1(arm[1] - 6)} ${n1(arm[0])} ${n1(arm[1])}" stroke="${v('paper')}" stroke-width="1" fill="none" opacity=".85"/></g>`;
}
function lyingSVG() {
  const tr = `translate(${LIE.near[0].toFixed(1)} ${LIE.near[1].toFixed(1)}) rotate(${(LIE.ang * 180 / Math.PI).toFixed(2)}) scale(${LIE.sc.toFixed(4)})`;
  const o = `stroke="${C.ink}" stroke-opacity=".35" stroke-width="3"`;
  let s = `<svg viewBox="0 0 1440 900" aria-hidden="true">${RB_DEFS}${sueroSVG()}<g id="lyingG" transform="${tr}">`;
  s += `<ellipse cx="300" cy="6" rx="300" ry="14" fill="${C.ink}" opacity=".28"/>`;
  // pierna de atrás, pierna de adelante
  s += `<path d="M24 -6 L24 -60 Q90 -66 140 -74 Q210 -68 292 -86 L292 -6Z" fill="${C.trousers}" opacity=".75" ${o}/>`;
  s += `<path d="M14 0 L14 -50 Q80 -56 132 -66 Q200 -58 296 -76 L296 0Z" fill="${C.trousers}" ${o}/>`;
  s += `<path d="M132 -64 Q140 -40 136 -6" stroke="${C.ink}" stroke-opacity=".3" stroke-width="3" fill="none"/>`;
  // zapatos con la suela hacia nosotros
  s += `<rect x="6" y="-92" width="32" height="70" rx="15" fill="${C.shoe}" opacity=".8"/>`;
  s += `<rect x="-6" y="-82" width="34" height="78" rx="16" fill="${C.shoe}"/>`;
  s += `<path d="M2 -70 Q11 -76 20 -70" stroke="${C.dogDark}" stroke-width="3" fill="none" opacity=".6"/>`;
  // torso con la camisa, la espalda sube por el respaldo
  s += `<path d="M284 0 L284 -82 Q360 -116 444 -112 Q512 -108 560 -150 L606 -116 L548 0Z" fill="${C.shirt}" ${o}/>`;
  s += `<path d="M290 -84 L292 0" stroke="${C.ink}" stroke-width="6" opacity=".5"/>`;
  s += [330, 390, 450].map((x) => `<circle cx="${x}" cy="${(-104 - (x - 330) * 0.02).toFixed(1)}" r="5" fill="${C.shirtLine}"/>`).join('');
  s += `<path d="M548 -146 L566 -122 L584 -150" stroke="${C.shirtLine}" stroke-width="4" fill="none"/>`;
  // almohada y cabeza
  s += `<ellipse cx="628" cy="-176" rx="54" ry="30" fill="${v('paper')}" ${o}/>`;
  s += `<g transform="translate(600 -214) rotate(-12) scale(1.02) translate(-100 -92)"><g class="r-head"><g class="r-tilt"><g class="r-talk">${rubenHead()}</g></g></g></g>`;
  // brazo de adelante, el puño sobre el pecho
  s += `<path d="M556 -128 L470 -48 L498 -120" stroke="${C.shirt}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  s += `<path d="M556 -128 L470 -48 L498 -120" stroke="${C.shirtLine}" stroke-width="2.5" fill="none" opacity=".7"/>`;
  s += `<ellipse cx="500" cy="-128" rx="19" ry="15" fill="${C.dog}"/>`;
  s += `<path d="M486 -136 Q492 -141 498 -136 M498 -137 Q504 -142 510 -137" stroke="${C.dogDark}" stroke-width="2.4" fill="none"/>`;
  s += electroSVG();
  s += `</g>`;
  // carrito con el instrumental
  const cart = { X0: -1.98, X1: -1.7, z0: 3.3, z1: 3.56 };
  const cl = (X, z) => line(P(X, 0.8, z), P(X, 0.05, z), `stroke="${v('metal')}" stroke-width="3"`);
  s += cl(cart.X0, cart.z1) + cl(cart.X1, cart.z1);
  s += poly([P(cart.X0, 0.3, cart.z1), P(cart.X1, 0.3, cart.z1), P(cart.X1, 0.3, cart.z0), P(cart.X0, 0.3, cart.z0)], `fill="${v('metal')}"`);
  s += poly([P(cart.X0, 0.8, cart.z1), P(cart.X1, 0.8, cart.z1), P(cart.X1, 0.8, cart.z0), P(cart.X0, 0.8, cart.z0)], `fill="${v('metal-light')}"`);
  s += poly([P(cart.X0, 0.8, cart.z0), P(cart.X1, 0.8, cart.z0), P(cart.X1, 0.76, cart.z0), P(cart.X0, 0.76, cart.z0)], `fill="${v('metal-dark')}"`);
  s += cl(cart.X0, cart.z0) + cl(cart.X1, cart.z0);
  const st = CART_TOOLS.estetoscopio, tn = CART_TOOLS.tensiometro;
  s += `<g transform="translate(${st.x} ${st.y}) scale(.2)"><path d="M-44 30 C-74 -18 -4 -48 42 -26 C82 -6 56 42 12 38 C-24 34 -18 2 16 4" stroke="${v('vinyl')}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="20" cy="4" r="15" fill="${v('metal-light')}"/><circle cx="20" cy="4" r="10" fill="${v('metal')}"/></g>`;
  s += `<g transform="translate(${tn.x} ${tn.y}) scale(.2)"><path d="M-60 20 Q-20 -20 60 -2 Q90 10 84 30 Q10 50 -50 40Z" fill="${v('metal-dark')}"/><circle cx="-8" cy="-14" r="28" fill="${v('metal-light')}"/><circle cx="-8" cy="-14" r="23" fill="${v('paper')}"/><line x1="-8" y1="-14" x2="6" y2="-24" stroke="${v('red')}" stroke-width="3"/></g>`;
  s += `</svg>`;
  return s;
}

/* zonas del cuerpo, en coordenadas de la sala */
function bodyZones() {
  const at = (x, y, r) => { const p = lieP(x, y); return { x: +p[0].toFixed(1), y: +p[1].toFixed(1), r }; };
  return {
    cara: at(600, -214, 15),
    cuello: at(566, -150, 6),
    torax: at(450, -96, 9),
    abdomen: at(340, -86, 9),
    brazo: at(474, -50, 6),
  };
}

/* ================= ECG de 12 derivaciones ================= */
const ECG_BASE = {
  I: { p: 0.1, q: -0.05, r: 0.7, s: -0.1, t: 0.22 },
  II: { p: 0.15, q: -0.05, r: 1.05, s: -0.15, t: 0.3 },
  III: { p: 0.07, q: -0.22, r: 0.65, s: -0.1, t: 0.3 },
  aVR: { p: -0.1, q: 0, r: 0.12, s: -0.75, t: -0.22 },
  aVL: { p: 0.05, q: -0.05, r: 0.4, s: -0.25, t: -0.05 },
  aVF: { p: 0.1, q: -0.15, r: 0.85, s: -0.1, t: 0.3 },
  V1: { p: 0.08, q: 0, r: 0.2, s: -0.95, t: -0.08 },
  V2: { p: 0.08, q: 0, r: 0.4, s: -1.25, t: 0.3 },
  V3: { p: 0.08, q: 0, r: 0.75, s: -0.85, t: 0.35 },
  V4: { p: 0.1, q: -0.05, r: 1.35, s: -0.45, t: 0.4 },
  V5: { p: 0.1, q: -0.08, r: 1.3, s: -0.22, t: 0.35 },
  V6: { p: 0.1, q: -0.05, r: 1.0, s: -0.1, t: 0.3 },
};
function ecgVolt(m, st, x) {
  const g = (mu, sd, a) => a * Math.exp(-((x - mu) ** 2) / (2 * sd * sd));
  const sig = (k) => 1 / (1 + Math.exp(-k));
  const stv = st * sig((x - 0.205) / 0.006) * (1 - sig((x - 0.44) / 0.028));
  return g(0.08, 0.022, m.p) + g(0.155, 0.008, m.q) + g(0.176, 0.009, m.r) + g(0.197, 0.009, m.s) + g(0.38, 0.045, m.t) + stv;
}
/* spec: { fc, st: { II: .2, ... } }  opts: { mm: px por mm, rhythm: bool, mini: bool } */
function ecgSVG(spec, opts = {}) {
  const mm = opts.mm ?? 4, mini = !!opts.mini, rhythm = opts.rhythm ?? !mini;
  const rows = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
  const rowH = 25, W = 250, H = rowH * (rows.length + (rhythm ? 1 : 0)) + 4;
  const rr = 60 / (spec.fc || 75), off = 0.12;
  const y0 = (r) => (r + 0.62) * rowH;
  const trace = (lead, t0, t1, x0, yb) => {
    const m = ECG_BASE[lead], st = (spec.st || {})[lead] || 0;
    const pts = [];
    const step = mini ? 0.012 : 0.004;
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      const ph = ((t - off) % rr + rr) % rr;
      pts.push(`${((x0 + (t - t0) * 25) * mm).toFixed(1)},${((yb - ecgVolt(m, st, ph) * 10) * mm).toFixed(1)}`);
    }
    return `<polyline points="${pts.join(' ')}" fill="none" stroke="${v('ecg-ink')}" stroke-width="${mini ? 0.8 : 1.4}" stroke-linejoin="round"/>`;
  };
  let s = `<svg viewBox="0 0 ${W * mm} ${H * mm}" width="${W * mm}" height="${H * mm}" role="img" aria-label="Electrocardiograma de 12 derivaciones">`;
  s += `<rect width="${W * mm}" height="${H * mm}" fill="${v('ecg-paper')}"/>`;
  if (!mini) for (let x = 0; x <= W; x += 1) s += `<line x1="${x * mm}" y1="0" x2="${x * mm}" y2="${H * mm}" stroke="${x % 5 ? v('ecg-grid') : v('ecg-grid-major')}" stroke-width="${x % 5 ? 0.5 : 1.1}"/>`;
  if (!mini) for (let y = 0; y <= H; y += 1) s += `<line x1="0" y1="${y * mm}" x2="${W * mm}" y2="${y * mm}" stroke="${y % 5 ? v('ecg-grid') : v('ecg-grid-major')}" stroke-width="${y % 5 ? 0.5 : 1.1}"/>`;
  if (mini) for (let x = 0; x <= W; x += 5) s += `<line x1="${x * mm}" y1="0" x2="${x * mm}" y2="${H * mm}" stroke="${v('ecg-grid')}" stroke-width=".5"/>`;
  if (mini) for (let y = 0; y <= H; y += 5) s += `<line x1="0" y1="${y * mm}" x2="${W * mm}" y2="${y * mm}" stroke="${v('ecg-grid')}" stroke-width=".5"/>`;
  rows.forEach((leads, r) => {
    const yb = y0(r);
    if (!mini) s += `<path d="M${2 * mm} ${yb * mm} h${1 * mm} v${-10 * mm} h${5 * mm} v${10 * mm} h${1 * mm}" fill="none" stroke="${v('ecg-ink')}" stroke-width="1.4"/>`;
    leads.forEach((lead, c) => {
      const x0 = c * 62.5 + (c === 0 && !mini ? 9 : 0);
      s += trace(lead, c * 2.5 + (c === 0 && !mini ? 0.36 : 0), (c + 1) * 2.5 - 0.02, x0, yb);
      if (c > 0) s += `<line x1="${x0 * mm}" y1="${(yb - 4) * mm}" x2="${x0 * mm}" y2="${(yb + 4) * mm}" stroke="${v('ecg-ink')}" stroke-width="${mini ? 0.6 : 1.2}"/>`;
      if (!mini) s += `<text x="${(x0 + (c === 0 ? 0 : 1.5)) * mm}" y="${(yb - 12.5) * mm + 14}" font-family="Space Grotesk, sans-serif" font-size="15" font-weight="600" fill="${v('ecg-ink')}">${lead === 'I' || lead === 'II' || lead === 'III' ? 'D' + lead : lead}</text>`;
    });
  });
  if (rhythm) {
    const yb = y0(3);
    s += `<path d="M${2 * mm} ${yb * mm} h${1 * mm} v${-10 * mm} h${5 * mm} v${10 * mm} h${1 * mm}" fill="none" stroke="${v('ecg-ink')}" stroke-width="1.4"/>`;
    s += trace('II', 0.36, 9.98, 9, yb);
    s += `<text x="${9 * mm}" y="${(yb - 12.5) * mm + 14}" font-family="Space Grotesk, sans-serif" font-size="15" font-weight="600" fill="${v('ecg-ink')}">DII</text>`;
  }
  s += `</svg>`;
  return s;
}

/* ================= Marta, la enfermera: una carpincho de ambo ================= */
/* Mismo sistema que Ibarra (viewBox -20 0 240 520, piernas leg-a/leg-b, brazos arm-l/arm-r).
   De frente (.n-front) o de espaldas (.n-back, cuando llama al pasillo); con un papel en la mano (.n-carry). */
function martaBody() {
  const head = 'M58 76 C56 46 74 32 100 32 C126 32 144 46 142 76 L144 134 C145 158 126 170 100 170 C74 170 55 158 56 134Z';
  const snout = 'M62 112 C62 98 80 94 100 94 C120 94 138 98 138 112 L138 138 C138 158 122 170 100 170 C78 170 62 158 62 138Z';
  const cap = 'M52 70 C50 42 72 26 100 26 C128 26 150 42 148 70 C132 60 116 57 100 57 C84 57 68 60 52 70Z';
  const torso = 'M20 202 C22 168 56 152 100 152 C144 152 178 168 180 202 L186 402 L14 402Z';
  const sleeveL = 'M22 204 C14 222 12 242 12 258 L44 262 C44 244 46 226 52 214Z';
  const foreL = 'M14 256 C12 290 14 318 20 340 L40 340 C40 318 42 290 42 260Z';
  const earL = 'M56 62 C46 56 42 66 46 74 C49 79 55 79 59 75Z';
  const arms = (cls, side) => {
    const m = (d) => (side === 'r' ? mirrorX(d) : d);
    const hx = side === 'r' ? 169 : 31;
    return `<g class="arm ${cls}"><path d="${m(foreL)}" fill="${C.capy}"/><path d="${m(sleeveL)}" fill="${C.scrubs}"/><path d="${m('M14 254 L44 258')}" stroke="${C.scrubsDark}" stroke-width="3"/><ellipse cx="${hx}" cy="346" rx="11" ry="12" fill="${C.capy}"/></g>`;
  };
  const legs = `<g class="leg leg-a"><path d="M64 394 L98 394 L97 484 L67 484Z" fill="${C.scrubsDark}"/><path d="M56 480 Q58 466 82 466 Q100 466 100 480 L100 496 L54 496Z" fill="${C.coat}"/><path d="M60 488 L98 488" stroke="${C.coatShade}" stroke-width="2"/></g>
    <g class="leg leg-b"><path d="M102 394 L136 394 L133 484 L103 484Z" fill="${C.scrubsDark}"/><path d="M102 394 L136 394 L133 484 L103 484Z" fill="${C.ink}" opacity=".2"/><path d="M100 480 Q100 466 118 466 Q142 466 144 480 L146 496 L100 496Z" fill="${C.coatShade}"/></g>`;
  const front = `<g class="n-front">
      ${arms('arm-l', 'l')}${arms('arm-r', 'r')}
      <path d="${torso}" fill="${C.scrubs}"/>
      <path d="M80 154 L100 190 L120 154Z" fill="${C.capy}"/><path d="M78 153 L100 192 L122 153" stroke="${C.scrubsDark}" stroke-width="4" fill="none" stroke-linejoin="round"/>
      <path d="M40 300 L40 402 M160 300 L160 402" stroke="${C.scrubsDark}" stroke-width="2" opacity=".5"/>
      <rect x="40" y="232" width="40" height="34" rx="3" fill="${C.scrubsDark}" opacity=".55"/>
      <path d="M50 232 L50 212 M58 232 L59 210" stroke="${C.card}" stroke-width="3" stroke-linecap="round"/><path d="M66 232 L66 214" stroke="${v('redbag')}" stroke-width="3" stroke-linecap="round"/>
      <rect x="120" y="214" width="42" height="24" rx="2" fill="${C.card}" stroke="${C.scrubsDark}"/><rect x="124" y="218" width="9" height="16" fill="${C.capyLight}"/>
      <text x="137" y="229" font-family="Space Grotesk, sans-serif" font-size="9" fill="${C.ink}">Marta</text>
      <path d="M118 158 C114 180 116 200 124 214 M136 158 C142 178 142 198 138 214" stroke="${C.scrubsDark}" stroke-width="2" fill="none"/>
      <path d="${torso}" fill="url(#mtBody)"/>
      <g class="n-head"><g class="n-tilt"><g class="n-talk">
        <g class="ear ear-l"><path d="${earL}" fill="${C.capyDark}"/></g><g class="ear ear-r"><path d="${mirrorX(earL)}" fill="${C.capyDark}"/></g>
        <path d="${head}" fill="${C.capy}"/>
        <path d="${snout}" fill="${C.capyLight}" opacity=".55"/>
        <path d="M64 114 l-8 -2 M63 124 l-9 0 M136 114 l8 -2 M137 124 l9 0 M68 142 l-7 2 M132 142 l7 2" stroke="${C.capyDark}" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
        <path d="${head}" fill="url(#mtHead)"/>
        <ellipse cx="76" cy="80" rx="6" ry="5" fill="${C.ink}"/><ellipse cx="124" cy="80" rx="6" ry="5" fill="${C.ink}"/>
        <circle cx="74.4" cy="78.6" r="1.5" fill="${C.card}"/><circle cx="122.4" cy="78.6" r="1.5" fill="${C.card}"/>
        <g class="lid"><path d="M69 73 H83 V78.4 Q76 76 69 78.4Z" fill="${C.capy}"/><path d="M69 78.4 Q76 76 83 78.4" stroke="${C.capyDark}" stroke-width="1.4" fill="none"/></g>
        <g class="lid"><path d="M117 73 H131 V78.4 Q124 76 117 78.4Z" fill="${C.capy}"/><path d="M117 78.4 Q124 76 131 78.4" stroke="${C.capyDark}" stroke-width="1.4" fill="none"/></g>
        <path d="M75 113 C75 102 88 98 100 98 C112 98 125 102 125 113 C125 122 112 127 100 127 C88 127 75 122 75 113Z" fill="${C.nose}"/>
        <path d="M88 108 l6 5 M112 108 l-6 5" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="94" cy="104" rx="8" ry="2" fill="${C.card}" opacity=".3"/>
        <path d="M100 127 L100 141" stroke="${C.nose}" stroke-width="2" stroke-linecap="round"/>
        <path class="m-closed" d="M85 149 Q100 155 115 149" stroke="${C.nose}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path class="m-open" d="M88 147 Q100 145 112 147 Q109 157 100 158 Q91 157 88 147Z" fill="${C.mouth}"/>
        <path d="${cap}" fill="${C.scrubs}"/><path d="M52 70 C68 60 84 57 100 57 C116 57 132 60 148 70" stroke="${C.scrubsDark}" stroke-width="3" fill="none"/>
        ${[[70, 40], [88, 34], [108, 33], [128, 40], [80, 48], [118, 47], [98, 44], [138, 54], [62, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${C.card}" opacity=".55"/>`).join('')}
        <path d="M144 84 C146 116 142 150 122 166" stroke="${C.rim}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
      </g></g></g>
      <g class="n-carry"><path d="M182 204 C192 238 186 262 170 272 L140 266 L144 250 L164 250 C168 236 166 222 160 212Z" fill="${C.scrubs}"/>
        <path d="M138 252 L168 256 L166 272 L136 268Z" fill="${C.capy}"/>
        <g transform="rotate(-9 120 250)"><rect x="92" y="196" width="66" height="88" rx="2" fill="${v('paper')}" stroke="${v('paper-shade')}"/><path d="M100 210 H146 M100 220 H140 M100 230 H144 M100 240 H128" stroke="${v('text')}" stroke-width="1.6" opacity=".45"/></g>
        <ellipse cx="146" cy="260" rx="12" ry="11" fill="${C.capy}"/></g>
    </g>`;
  const back = `<g class="n-back">
      ${arms('arm-l', 'l')}${arms('arm-r', 'r')}
      <path d="${torso}" fill="${C.scrubs}"/><path d="M100 156 L100 402" stroke="${C.scrubsDark}" stroke-width="2" opacity=".5"/>
      <path d="${torso}" fill="url(#mtBody)"/>
      <path d="M78 152 C82 160 118 160 122 152 L118 164 C110 168 90 168 82 164Z" fill="${C.capyDark}"/>
      <g class="ear ear-l"><path d="${earL}" fill="${C.capyDark}"/></g><g class="ear ear-r"><path d="${mirrorX(earL)}" fill="${C.capyDark}"/></g>
      <path d="${head}" fill="${C.capyDark}"/><path d="${head}" fill="url(#mtHead)"/>
      <path d="M70 96 C76 120 90 136 100 140 M130 96 C124 120 110 136 100 140" stroke="${C.capy}" stroke-width="2" fill="none" opacity=".5"/>
      <path d="${cap}" fill="${C.scrubs}"/><path d="M52 70 C68 78 132 78 148 70 L146 82 C132 88 68 88 54 82Z" fill="${C.scrubs}"/>
      <path d="M96 84 L84 104 M104 84 L114 102" stroke="${C.scrubsDark}" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  return `<svg viewBox="-20 0 240 520"><defs>
    <linearGradient id="mtBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('ink')}" stop-opacity=".18"/><stop offset=".45" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".45"/></linearGradient>
    <radialGradient id="mtHead" cx=".42" cy=".55" r=".75"><stop offset=".5" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".42"/></radialGradient></defs>
    ${legs}<g class="n-up">${front}${back}</g></svg>`;
}

/* ================= bandeja de resultados: alambre cromado, vista desde arriba, con su etiqueta ================= */
function trayArt() {
  const W = 262, H = 186;
  let wires = '';
  for (let x = 24; x < W - 16; x += 14) wires += `M${x} 30 L${x} ${H - 22} `;
  for (let y = 44; y < H - 20; y += 14) wires += `M18 ${y} L${W - 18} ${y} `;
  let back = '';
  for (let x = 20; x <= W - 20; x += 12) back += `M${x} 8 L${x + (x - W / 2) * 0.04} 30 `;
  return `<svg class="tray__art" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <rect x="6" y="20" width="${W - 12}" height="${H - 20}" rx="8" fill="${C.ink}" opacity=".35"/>
    <path d="${wires}" stroke="${C.metal}" stroke-width="1.4" opacity=".75"/>
    <path d="${back}" stroke="${C.metal}" stroke-width="1.6" opacity=".8"/>
    <rect x="16" y="6" width="${W - 32}" height="6" rx="3" fill="none" stroke="${v('metal-light')}" stroke-width="3"/>
    <rect x="10" y="28" width="${W - 20}" height="${H - 42}" rx="7" fill="none" stroke="${C.metal}" stroke-width="3"/>
    <path d="M14 30 L18 10 M${W - 14} 30 L${W - 18} 10" stroke="${C.metal}" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
function trayFront() {
  const W = 262;
  return `<svg class="tray__front" viewBox="0 0 ${W} 40" aria-hidden="true" focusable="false">
    <path d="M8 6 L${W - 8} 6 L${W - 12} 30 L12 30Z" fill="none" stroke="${C.metal}" stroke-width="2"/>
    ${Array.from({ length: 19 }, (_, i) => `<path d="M${18 + i * 12.5} 6 L${18 + i * 12.5 + (i - 9) * 0.2} 30" stroke="${C.metal}" stroke-width="1.6"/>`).join('')}
    <rect x="6" y="2" width="${W - 12}" height="7" rx="3.5" fill="${C.metal}"/><rect x="8" y="3" width="${W - 16}" height="2.4" rx="1.2" fill="${C.card}" opacity=".55"/>
    <rect x="10" y="28" width="${W - 20}" height="5" rx="2.5" fill="${C.metal}"/>
  </svg>`;
}

/* ================= el mate en la mano, cerca de la cámara ================= */
function mateBigSVG() {
  return `<svg viewBox="0 0 300 400" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="mbGourd" cx=".32" cy=".42" r=".8"><stop offset="0" stop-color="${v('wood-light')}"/><stop offset=".5" stop-color="${v('mate')}"/><stop offset="1" stop-color="${v('wood-dark')}"/></radialGradient>
    <linearGradient id="mbRim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('metal-dark')}"/><stop offset=".28" stop-color="${v('chrome')}"/><stop offset=".55" stop-color="${v('metal')}"/><stop offset="1" stop-color="${v('metal-dark')}"/></linearGradient>
    <linearGradient id="mbStraw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${v('metal-dark')}"/><stop offset=".45" stop-color="${v('chrome')}"/><stop offset="1" stop-color="${v('metal')}"/></linearGradient></defs>
    <path d="M72 170 C40 214 36 318 92 364 C126 392 176 392 210 364 C266 318 262 214 230 170 C222 158 222 150 226 142 L76 142 C80 150 80 158 72 170Z" fill="url(#mbGourd)" stroke="${v('wood-grain')}" stroke-width="3"/>
    <path d="M60 214 C70 206 230 206 242 214 M54 236 C70 228 232 228 248 236" stroke="${v('wood-grain')}" stroke-width="2" fill="none" opacity=".45"/>
    <path d="M80 200 C64 250 70 314 106 352" stroke="${v('pool')}" stroke-width="9" fill="none" opacity=".3" stroke-linecap="round"/>
    <path d="M150 268 l-10 -14 l10 -14 l10 14Z M110 262 l-6 -8 l6 -8 l6 8Z M190 262 l-6 -8 l6 -8 l6 8Z" fill="${v('wood-grain')}" opacity=".35"/>
    <path d="M70 134 L232 134 L230 150 C190 162 112 162 72 150Z" fill="url(#mbRim)" stroke="${v('metal-dark')}" stroke-width="2"/>
    <ellipse cx="151" cy="134" rx="81" ry="18" fill="url(#mbRim)" stroke="${v('metal-dark')}" stroke-width="2"/>
    <ellipse cx="151" cy="134" rx="71" ry="13" fill="${v('wood-grain')}"/>
    <path d="M84 136 C92 112 128 100 158 116 C146 128 112 140 84 140Z" fill="${v('yerba')}"/>
    ${[[100, 126], [116, 118], [132, 114], [146, 120], [112, 132], [124, 126], [96, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${v('pool-soft')}" opacity=".5"/>`).join('')}
    <path d="M160 130 C180 128 206 130 216 136 C196 142 170 142 156 138Z" fill="${v('yerba')}" opacity=".6"/>
    <path d="M178 134 L262 34 C268 26 270 18 268 8" stroke="url(#mbStraw)" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M182 130 L262 34" stroke="${v('chrome')}" stroke-width="3" opacity=".8" stroke-linecap="round"/>
    <ellipse cx="226" cy="78" rx="9" ry="6" transform="rotate(-50 226 78)" fill="${v('metal')}" stroke="${v('metal-dark')}" stroke-width="1.5"/>
    <ellipse cx="178" cy="136" rx="12" ry="5" fill="${v('metal-dark')}"/>
  </svg>`;
}
