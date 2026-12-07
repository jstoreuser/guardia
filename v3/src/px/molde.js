/* ================= body moulds =================
   One body is drawn and dressed (cuerpo.js); every other body is that one bent into another shape. A mould takes each point of
   the drawn body, and of every garment on it, to where it goes on this person: along each bone a length, across it a girth, on
   the trunk a width and a depth for each height. Body and clothes go through the same map, so whatever fits the drawn body fits
   all of them, and a pocket stays where it was sewn.
   The proportions come from the Microsoft Rocketbox skeletons (115 models measured, 05/12/2026): one skeleton for every man and
   one for every woman, scaled to the height. Against the man, the woman has upper arm 0.93, forearm 0.94,
   leg 1.07, trunk 0.90 and neck 1.07. The drawn body is the median Rocketbox man (medidas.js); her widths and depths, height
   by height, and the girth of her arms, thighs and calves are the median Rocketbox woman against him.
   c: { sexo 'm'|'f', peso -1..1, musculo 0..1, barriga 0..1, busto 0..1, edad years, piernas, hombros, cuello: small changes (-1..1) }
   Units: the 482 of the figure box, the same height for everybody (the page scales each one to his height). */
const MOLDE = (() => {
  const H = HUESOS, { add, sub, esc, dot, uni, len } = H;
  const cla = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { x = cla((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const bulto = (t, c, a) => Math.exp(-((t - c) * (t - c)) / (a * a));
  /* a profile over the height of the trunk: [[y, value]...], smooth between the marks */
  /* a dense measured table: straight between its marks (a smooth step at every mark would make ridges every few units) */
  const tabla = (T) => (y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 0; i < T.length - 1; i++) if (y <= T[i + 1][0]) return T[i][1] + ((T[i + 1][1] - T[i][1]) * (y - T[i][0])) / (T[i + 1][0] - T[i][0]); return T[T.length - 1][1]; };
  const perfil = (T) => (y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 0; i < T.length - 1; i++) if (y <= T[i + 1][0]) return T[i][1] + (T[i + 1][1] - T[i][1]) * ss(T[i][0], T[i + 1][0], y); return T[T.length - 1][1]; };
  /* where the middle of the trunk is, front to back, at each height of the drawn body */
  const T = MEDIDAS.tronco, CZ = tabla([...T.cz.map((c, i) => [T.y0 + i * T.dy, c]), [420, -3]]);
  const SEXO = {
    m: { hombro: 1, cintura: 1, pecho: 1, cadera: 1, cuello: 1, brazo: 1, anteb: 1, mano: 1, pierna: 1, cuelloL: 1, cabeza: 1, gBrazo: 1, gPierna: 1, gMuslo: 1 },
    /* her widths and depths, height by height, are the measured ones (medidas.js, mujer); here only what goes along the bones */
    f: { hombro: 1, cintura: 1, pecho: 1, cadera: 1, cuello: 1, brazo: 0.934, anteb: 0.936, mano: 0.92, pierna: 1.07, cuelloL: 1.07, cabeza: 0.98, gBrazo: MEDIDAS.mujer.brazo, gPierna: MEDIDAS.mujer.pierna, gMuslo: MEDIDAS.mujer.muslo },
  };
  let serie = 0;
  function crea(c, J0) {
    const S = SEXO[c.sexo === 'f' ? 'f' : 'm'], p = cla(c.peso || 0, -1, 1), m = cla(c.musculo || 0, 0, 1), b = cla(c.barriga || 0, 0, 1), bu = c.sexo === 'f' ? cla(c.busto == null ? 0.5 : c.busto, 0, 1) : 0.5;
    const viejo = ss(48, 82, c.edad || 40), gordo = p > 0 ? p : p * 0.55;
    /* lengths: the legs, neck and head are chosen; the trunk takes what is left so everyone is 482 tall */
    const legS = S.pierna * (1 + 0.03 * (c.piernas || 0)), neckS = S.cuelloL * (1 + 0.12 * (c.cuello || 0)) * (1 - 0.12 * viejo), headS = S.cabeza;
    const trunkS = (482 - 232 * legS - 22 * neckS - 72 * headS) / 156;
    const Y = (y) => (y <= 232 ? y * legS : y <= 388 ? 232 * legS + (y - 232) * trunkS : y <= 410 ? 232 * legS + 156 * trunkS + (y - 388) * neckS : 232 * legS + 156 * trunkS + 22 * neckS + (y - 410) * headS);
    /* across: how wide the trunk is at each height */
    const hb = 1 + 0.08 * (c.hombros || 0);
    const MU = c.sexo === 'f' ? MEDIDAS.mujer : null, WF = MU ? tabla(MU.W) : () => 1, DFF = MU ? tabla(MU.DF) : () => 1, DBF = MU ? tabla(MU.DB) : () => 1;
    const W0 = perfil([
      [200, S.cadera * (1 + 0.16 * gordo)], [222, S.cadera * (1 + 0.15 * gordo)], [296, S.cintura * (1 + 0.22 * gordo + 0.12 * b - 0.03 * m)],
      [336, S.pecho * (1 + 0.1 * gordo + 0.12 * m)], [370, S.hombro * hb * (1 + 0.04 * gordo + 0.15 * m - 0.04 * viejo)], [392, S.cuello * (1 + 0.12 * gordo + 0.16 * m)], [410, 1],
    ]), W = (y) => W0(y) * WF(y);
    /* front to back: the belly in front, the back behind */
    const DF0 = perfil([[200, 1 + 0.12 * gordo], [236, 1 + 0.2 * gordo + 0.2 * b], [280, 1 + 0.32 * gordo + 0.5 * b], [302, 1 + 0.24 * gordo + 0.32 * b], [338, 1 + 0.12 * gordo + 0.3 * m], [372, 1 + 0.05 * gordo], [392, 1 + 0.12 * gordo + 0.1 * m], [410, 1]]);
    const DF = (y) => DF0(y) * DFF(y), DB0 = perfil([[200, 1 + 0.15 * gordo], [250, 1 + 0.16 * gordo], [320, 1 + 0.12 * gordo + 0.08 * m + 0.25 * viejo], [372, 1 + 0.06 * gordo + 0.2 * viejo], [400, 1 + 0.12 * gordo], [410, 1]]);
    const DB = (y) => DB0(y) * DBF(y);
    /* age bends the upper back: the shoulders and the neck come forward */
    const giba = (y) => viejo * (7 * ss(318, 392, y) + 6 * ss(392, 420, y));
    /* the bust: the measured depth gives her chest its size; this gives it its shape: two wide soft mounds, fuller below than above, more or less with busto */
    const pechoF = (x, y) => (c.sexo === 'f' ? 0.24 + (bu - 0.5) * 0.6 : 0) * Math.exp(-((Math.abs(x) - 19) ** 2) / 360 - ((y - 338) ** 2) / (y < 338 ? 520 : 260));
    const tronco = (q) => {
      const [x, y, z] = q, cz = CZ(y), d = z - cz, f = d > 0 ? DF(y) * (1 + pechoF(x, y)) : DB(y);
      return [x * W(y), Y(y), cz + d * f + giba(y)];
    };
    /* the bones of this body: those on the trunk go where the trunk takes them; arms and legs grow from there */
    const J = {};
    for (const n of ['cadera', 'lumbar', 'pecho', 'cuello', 'cabeza', 'claviI', 'claviD', 'brazoI', 'brazoD']) J[n] = tronco(J0[n]);
    const lado = (s) => {
      J['anteb' + s] = add(J['brazo' + s], esc(sub(J0['anteb' + s], J0['brazo' + s]), S.brazo));
      J['mano' + s] = add(J['anteb' + s], esc(sub(J0['mano' + s], J0['anteb' + s]), S.anteb));
      const h = J0['muslo' + s];
      J['muslo' + s] = [h[0] * W(h[1]), h[1] * legS, h[2]];
      for (const [n, a] of [['pierna', 'muslo'], ['pie', 'pierna'], ['dedos', 'pie']]) J[n + s] = add(J[a + s], esc(sub(J0[n + s], J0[a + s]), legS));
    };
    lado('I'); lado('D');
    /* along a bone the length changes, across it the girth: g(t) gives the girth at t units from the joint */
    const hueso = (n, hijo, L, g) => {
      const o = J0[n], u = uni(sub(J0[hijo], o)), l0 = len(sub(J0[hijo], o)), o2 = J[n];
      return (q) => { const d = sub(q, o), t = dot(d, u), r = sub(d, esc(u, t)); return add(o2, add(esc(u, t * L), esc(r, g(t / l0)))); };
    };
    const gB = S.gBrazo * (1 + 0.2 * gordo - 0.06 * viejo), gP = S.gPierna * (1 + 0.2 * gordo - 0.05 * viejo), gM = S.gMuslo * (1 + 0.24 * gordo);
    const F = {};
    for (const s of ['I', 'D']) {
      /* the deltoid at the top, the biceps in the middle; the forearm thick by the elbow; the thigh and the calf */
      F['brazo' + s] = hueso('brazo' + s, 'anteb' + s, S.brazo, (t) => gB * (1 + m * (0.32 * bulto(t, 0.08, 0.18) + 0.34 * bulto(t, 0.5, 0.22))));
      F['anteb' + s] = hueso('anteb' + s, 'mano' + s, S.anteb, (t) => gB * (1 + m * 0.3 * bulto(t, 0.2, 0.26)) * (1 - 0.06 * ss(0.4, 1, t)));
      /* at the top the thigh is as wide as the hip around it (the trunk's map), so a skirt or the groin bends without a step */
      F['muslo' + s] = hueso('muslo' + s, 'pierna' + s, legS, (t) => (W(232) + (gM - W(232)) * ss(0, 0.4, t)) * (1 + m * 0.1 * bulto(t, 0.3, 0.3)));
      F['pierna' + s] = hueso('pierna' + s, 'pie' + s, legS, (t) => gP * (1 + m * 0.18 * bulto(t, 0.28, 0.2)));
      const ma = J0['mano' + s], pe = J0['pie' + s], de = J0['dedos' + s];
      F['mano' + s] = (q) => add(J['mano' + s], esc(sub(q, ma), S.mano));
      F['pie' + s] = (q) => add(J['pie' + s], esc(sub(q, pe), legS));
      F['dedos' + s] = (q) => add(J['dedos' + s], esc(sub(q, de), legS));
      F['clavi' + s] = tronco;
    }
    for (const n of ['cadera', 'lumbar', 'pecho', 'cuello', 'cabeza']) F[n] = tronco;
    const FX = H.NOM.map((n) => F[n]);
    /* the two points the portrait hangs from (chin and crown), here */
    const cab = [tronco([0, 404, 4]), tronco([0, 470, 4])];
    return { id: `m${++serie}`, c, J, FX, cab, tronco, lleva: (q, bs, ws) => { let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = ws[j]; if (!w) break; const r = FX[bs[j]](q); x += w * r[0]; y += w * r[1]; z += w * r[2]; } return [x, y, z]; } };
  }
  return { crea, SEXO };
})();
