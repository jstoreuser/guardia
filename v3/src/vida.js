/* ================= la guardia sigue del otro lado de la puerta =================
   Cada tanto alguien pasa por el pasillo y se lo ve por el vidrio: un camillero con una camilla, un paciente que no duerme,
   la que limpia. Es la misma gente del juego, con otra ropa y otro paso. Nunca mientras se usa la puerta. */
const VIDA = (() => {
  const Z = 7.05, DE = 0.7, A = 3.35;
  /* paso: metros por segundo */
  const GENTE = [
    { who: 'boina', paso: 0.7 }, { who: 'marta', paso: 1.15 }, { who: 'barbudo', paso: 0.62, lleva: 'suero' }, { who: 'mastin', paso: 0.95, lleva: 'camilla' },
    { who: 'ovejero', paso: 0.8 }, { who: 'marta', paso: 1.0, lleva: 'carro' }, { who: 'mastin', paso: 1.1 }, { who: 'boina', paso: 0.55, lleva: 'silla' },
  ];
  let p = null, sigue = performance.now() + 5000, i = Math.floor(Math.random() * GENTE.length), polilla = null, vuelve = performance.now() + 14000;
  function pasa(now) {
    if (reduce) return null;
    if (!p) {
      if (now < sigue || document.hidden || !doorQuieta || walking.size || ui.pos === 'camilla') return null;
      p = { ...GENTE[i++ % GENTE.length], t0: now, s: Math.random() < 0.5 ? 1 : -1 };
    }
    const d = (now - p.t0) / 1000 * p.paso, X = p.s > 0 ? DE + d : A - d;
    if (d > A - DE) { p = null; sigue = now + 7000 + Math.random() * 15000; return null; }
    return { who: p.who, X, s: p.s, lleva: p.lleva, d };
  }
  /* la figura que la cámara dibuja del otro lado */
  function figura(now) {
    const v = pasa(now);
    if (!v) return null;
    const q = figAt('ruben', v.X, Z), u = q.h / 482;
    return { who: v.who, actor: 'pasillo', u, x: q.x - 120 * u, y: q.foot - 496 * u, z: Z, giro: v.s * 78, osc: 0, modo: 'camina', k: null, silla: 0, pose: 'rest', ph: +(v.d / 0.62).toFixed(2), amp: 0.9, t: Math.floor(now / 80), st: {}, r: 1, v: '', lleva: v.lleva, s: v.s, X: +v.X.toFixed(3) };
  }
  /* lo que empuja o lleva, a su escala, con los pies en el piso (mundo) */
  function cosa(f, q) {
    if (!f.lleva) return [];
    const M = (a, h) => RP(f.X + f.s * a, h, Z - 0.05), R = (a0, h0, a1, h1) => { const [x, y] = M(a0, h1), [x2, y2] = M(a1, h0); return pxR(Math.min(x, x2), y, Math.abs(x2 - x), y2 - y); }, L = [], rueda = (a, r) => { const [x, y] = M(a, r); L.push(['k2', pxE(x, y, r * 97)], ['s4', pxE(x, y, r * 50)]); };
    if (f.lleva === 'camilla') {
      L.push(['s4', R(0.4, 0.6, 2.35, 0.66)], ['s2', R(0.6, 0.12, 0.66, 0.6)], ['s2', R(2.1, 0.12, 2.16, 0.6)], ['s3', R(0.5, 0.2, 2.2, 0.24)], ['n2', R(0.42, 0.66, 2.33, 0.76)], ['c5', R(0.42, 0.74, 2.33, 0.8)], ['b2', R(0.75, 0.78, 1.95, 1.0)], ['b3', R(0.85, 0.96, 1.7, 1.04)], ['c5', R(1.9, 0.78, 2.3, 0.88)]);
      const [x, y] = M(2.08, 0.99); L.push(['h3', pxE(x, y, 10)], ['s3', pxE(x + f.s * 5, y - 4, 8)], ['s5', R(0.5, 0.66, 0.53, 1.75)], ['b4', R(0.44, 1.5, 0.6, 1.74)]);
      rueda(0.63, 0.08); rueda(2.13, 0.08);
    } else if (f.lleva === 'suero') { L.push(['s5', R(0.42, 0.06, 0.45, 1.85)], ['b4', R(0.34, 1.58, 0.5, 1.84)], ['s2', R(0.24, 0.04, 0.64, 0.08)]); }
    else if (f.lleva === 'carro') { L.push(['s3', R(0.4, 0.15, 1.05, 0.95)], ['c5', R(0.4, 0.95, 1.05, 1.0)], ['r2', R(0.44, 0.66, 1.0, 0.86)], ['c4', R(0.44, 0.4, 1.0, 0.6)], ['b2', R(0.5, 1.0, 0.64, 1.2)], ['c5', R(0.72, 1.0, 0.86, 1.14)]); rueda(0.48, 0.07); rueda(0.98, 0.07); }
    else if (f.lleva === 'silla') { L.push(['s2', R(0.42, 0.5, 0.48, 1.0)], ['n2', R(0.42, 0.46, 0.95, 0.54)], ['r1', R(0.5, 0.54, 0.8, 1.1)], ['k3', R(0.8, 0.5, 1.05, 0.62)], ['k3', R(1.0, 0.16, 1.1, 0.6)]); const [x, y] = M(0.66, 1.24); L.push(['h3', pxE(x, y, 10)], ['s5', pxE(x - f.s * 3, y - 4, 9)]); rueda(0.56, 0.3); rueda(1.05, 0.09); }
    return L;
  }
  /* una polilla alrededor del tubo: [x, y] en píxeles del dibujo, o nada */
  function bicho(now, L) {
    if (reduce || now < vuelve || stage.dataset.tube === 'off') return null;
    if (!polilla) polilla = { t0: now, d: 7000 + Math.random() * 6000, f: Math.random() * 9 };
    const t = (now - polilla.t0) / 1000, k = (now - polilla.t0) / polilla.d, lejos = 60 * (Math.max(0, 1 - k * 7) + Math.max(0, k * 7 - 6));
    if (k > 1) { polilla = null; vuelve = now + 25000 + Math.random() * 40000; return null; }
    const cx = L.x0 + (L.x1 - L.x0) * (0.5 + 0.36 * Math.sin(t * 0.5 + polilla.f)), a = t * 4.3;
    return [Math.round(cx + Math.cos(a) * (11 + 5 * Math.sin(t * 1.9)) + lejos), Math.round(L.y + 6 + Math.sin(a * 1.13) * 9 + lejos * 0.4), Math.floor(now / 80) & 1];
  }
  return { figura, cosa, bicho, /* para las pruebas */ ya(n = 0) { i = n; p = null; sigue = 0; }, yaBicho() { vuelve = 0; }, get hay() { return !!p; } };
})();
