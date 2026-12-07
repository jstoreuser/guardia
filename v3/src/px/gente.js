/* ================= people =================
   Who is who: the face of each one (rostros.js), the clothes he wears (cuerpo.js) and how he moves (huesos.js and the packed clips).
   st of a face: mo, blink, wince, look, baja, sweat, pale */
const { R: pxR, E: pxE, PG: pxPG, LN: pxLN } = PX;
/* Rubén: 58, colectivero. The same man with the head and the clothes that are in use */
let RBV = 'chofer';
/* ---------- what each one wears. P: pieces; est: how each cloth is drawn; piel: the skin of neck and hands ---------- */
const { NUM: TEL, DIBUJO: DIB } = CUERPO;
const FIJAS = ['cuello', 'zapatos', 'cabeza'], ECHADO = ['cabeza', 'pantalon'];
/* g: the weave of each cloth */
const CAMPERA = (r, c, d = DIB.campera, o = {}) => ({ P: ['campera', 'camisa', 'cuelloCamisa'], est: { abrigo: { r: TEL[r], d, g: 'jean', ...o }, cuelloA: { r: TEL[r], v: 0.2, g: o.g || 'jean' }, camisa: { r: TEL[c], d: DIB.camisa, f: 0.7, g: 'lisa' }, cuelloC: { r: TEL[c], v: 0.35, g: 'lisa' } } });
const ROPA = {
  chofer: { piel: 'humano', ...CAMPERA('azul', 'celeste', DIB.campera, { cierre: 's4', parche: 1 }) },
  boina: { piel: 'humano', ...CAMPERA('negro', 'gris', DIB.abrigo, { g: 'pano' }), pant: 'oscuro' },
  ovejero: { piel: 'miel', ...CAMPERA('azul', 'celeste', DIB.campera, { cierre: 's4', parche: 1 }) },
  barbudo: { piel: 'gris2', ...CAMPERA('bordo', 'crema', DIB.cardigan, { g: 'lana', f: 0.8 }) },
  mastin: { piel: 'miel', P: ['camisaSola', 'cuelloCamisa', 'corbataSola'], est: { abrigo: { r: TEL.celeste, d: DIB.uniforme, g: 'lisa' }, cuelloC: { r: TEL.celeste, v: 0.35, g: 'lisa' }, corbata: { r: TEL.marino, d: DIB.corbata } } },
  canoso: { piel: 'humano', P: ['chomba', 'cuelloCamisa'], pant: 'jean', tumba: ['desnudo', 'chombaSubida'], est: { abrigo: { r: TEL.blanco, d: DIB.rayado, f: 0.8, g: 'lisa', piel: 'humano' }, cuelloC: { r: TEL.blanco, v: 0.5, g: 'lisa' } } },
  ibarra: { piel: 'zorro', P: ['bata', 'camisaFina', 'cuelloCamisa', 'corbata', 'esteto'], est: { abrigo: { r: TEL.blanco, d: DIB.bata, f: 0.72, g: 'lisa' }, cuelloA: { r: TEL.blanco, v: 0.2, g: 'lisa' }, camisa: { r: TEL.celeste, d: DIB.camisa, f: 0.5, g: 'lisa' }, cuelloC: { r: TEL.celeste, v: 0.35 }, corbata: { r: TEL.rojo, d: DIB.corbata }, esteto: { r: TEL.oscuro } } },
  marta: { piel: 'carpincho', P: ['saco', 'tunica', 'cuelloCamisa', 'pantalonFino'], pant: 'blanco', zap: 'gris', est: { abrigo: { r: TEL.marino, d: DIB.saco, f: 0.8, g: 'lana' }, camisa: { r: TEL.blanco, d: DIB.tunica, f: 0.8, g: 'lisa' }, cuelloC: { r: TEL.blanco, v: 0.35 } } },
};
/* ---------- how they move ---------- */
const ANIM = Object.fromEntries(Object.entries(ANIM_PACK).map(([k, c]) => [k, HUESOS.abre(c)]));
/* what the hands do on top of any clip. a: wrist, on the trunk at rest; codo: where the elbow goes; dedos, palma: how the hand lies.
   Written for the right side (x < 0) */

/* a point of the room, as the person who stands at m.X, m.z and faces m.giro has it: units from the floor under him */
const desdeEl = (who, m, [X, h, z]) => { const e = 482 / HEIGHT[who], g = m.giro * Math.PI / 180, a = X - m.X, b = m.z - z; return [(a * Math.cos(g) - b * Math.sin(g)) * e, h * e, (a * Math.sin(g) + b * Math.cos(g)) * e]; };
const GESTO = {
  chest: { s: 'D', m: 'puno', a: [-25, 336, 50], codo: [-0.8, -0.62, 0.15], dedos: [0.94, 0.28, -0.2], palma: [-0.1, 0, -1] },
  rub: { s: 'I', m: 'plana', a: [-27, 312, 47], codo: [-0.86, -0.5, 0.1], dedos: [0.96, 0.16, -0.22], palma: [-0.2, 0, -1], vuelta: 7 },
  brow: { s: 'D', m: 'panuelo', a: [-36, 432, 34], codo: [-0.94, -0.3, 0.2], dedos: [0.62, 0.66, -0.3], palma: [0.2, -0.1, -1], vuelta: 3 },
  /* pointing at where it hurts, and the open hand of someone explaining */
  apunta: { s: 'D', m: 'apunta', a: [-14, 322, 60], codo: [-0.85, -0.5, 0.1], dedos: [0.5, 0.12, -0.86], palma: [-0.2, -0.95, 0.2] },
  abre: { s: 'I', m: 'abierta', a: [-38, 300, 74], codo: [-0.92, -0.38, -0.1], dedos: [0.25, 0.05, 0.97], palma: [0.05, 1, 0] },
  /* things of the room. en: the point in metres [X, height, z], or null when it is out of reach of what he is doing */
  sillaI: { s: 'I', m: 'puno', con: 'silla', en: () => [0.115, SILLA_H + 0.035, SILLA.z + 0.085], codo: [-0.75, -0.5, -0.45], dedos: [0.12, -0.5, 0.86], palma: [0, -0.86, -0.5] },
  sillaD: { s: 'D', m: 'puno', con: 'silla', en: () => [-0.155, SILLA_H + 0.035, SILLA.z + 0.085], codo: [-0.75, -0.5, -0.45], dedos: [0.12, -0.5, 0.86], palma: [0, -0.86, -0.5] },
  /* going round the chair with a hand on it */
  respaldo: { s: 'D', m: 'plana', en: (m) => [Math.min(0.17, m.X - 0.16), SILLA_H + 0.03, SILLA.z + 0.02], codo: [-0.7, -0.5, -0.5], dedos: [0.5, -0.2, 0.6], palma: [0, -1, -0.1] },
  /* holding the seat to draw it up with himself on it */
  asientoI: { s: 'I', m: 'puno', con: 'asiento', a: [-64, 232, 2], codo: [-0.72, 0.1, -0.7], dedos: [0.1, -0.95, 0.2], palma: [1, 0, 0] },
  asientoD: { s: 'D', m: 'puno', con: 'asiento', a: [-64, 232, 2], codo: [-0.72, 0.1, -0.7], dedos: [0.1, -0.95, 0.2], palma: [1, 0, 0] },
  /* the door: the palm on the leaf, and the edge of it once it is open */
  puertaI: { s: 'I', m: 'plana', con: 'puerta', en: (m, who) => PUERTA.mano(m, who), codo: [-0.6, -0.75, -0.2], dedos: [0.12, 0.92, 0.3], palma: [0, -0.3, 1],
    borde: { m: 'puno', dedos: [-0.15, 0.3, 0.94], palma: [-1, 0, -0.1] } },
  puertaD: { s: 'D', m: 'plana', con: 'sale', en: (m, who) => PUERTA.mano(m, who), codo: [-0.6, -0.75, -0.2], dedos: [0.12, 0.92, 0.3], palma: [0, -0.3, 1] },
};
const ACTOR = {};
/* the body of each one who is not the drawn body (molde.js): a generated patient registers his here */
const MOLDES = {};
/* the drawn patients have a build of their own, like the drawn lots: the clothes are cut for an average man */
for (const [k, c] of Object.entries({ chofer: { edad: 58, peso: 0.3, barriga: 0.35 }, boina: { edad: 70, peso: 0.1, barriga: 0.2 }, ovejero: { edad: 45, peso: 0.2, barriga: 0.25, musculo: 0.3 }, barbudo: { edad: 66, peso: 0.25, barriga: 0.4 }, mastin: { edad: 50, peso: 0.4, barriga: 0.45 }, canoso: { edad: 72, peso: 0, barriga: 0.25 } })) MOLDES[k] = CUERPO.molde({ sexo: 'm', ...c });
const PIERNAS = ['cadera', 'musloI', 'piernaI', 'pieI', 'dedosI', 'musloD', 'piernaD', 'pieD', 'dedosD'].map((n) => HUESOS.IX[n]);
function derecho(p) {
  const c = HUESOS.rot(p.q[HUESOS.IX.cadera], [0, 0, 1]), y = HUESOS.eje([0, 1, 0], -Math.atan2(c[0], c[2]) * 180 / Math.PI * 0.85), q = p.q.map((x) => HUESOS.mul(y, x));
  for (const i of PIERNAS) q[i] = HUESOS.slerp(q[i], [0, 0, 0, 1], 0.88);
  /* and the arms hang closer to the body than a fighter's */
  for (const [s, g] of [['I', -7], ['D', 7]]) for (const n of ['brazo', 'anteb', 'mano']) { const i = HUESOS.IX[n + s]; q[i] = HUESOS.mul(HUESOS.eje([0, 0, 1], g), q[i]); }
  return { q, p: [0, p.p[1] * 0.12 + 0.88, 0] };
}
/* m: { modo: clip name or 'camina', ph steps, amp, pose, dur of a clip that plays once, k its progress } -> bones */
function actua(who, m, now, Mo = MOLDES[who === 'ruben' ? RBV : who]) {
  const A = ACTOR[who] || (ACTOR[who] = { modo: '', t: now, g: {}, p: null, de: null }), t = Math.floor(now / 80) * 80, dt = Math.min(200, now - A.t);
  A.t = now;
  const andar = who === 'ibarra' ? ANIM.caminarFormal : ANIM.caminar, C = m.clip || ANIM[m.modo] || ANIM.parado, quieto = ANIM.parado;
  let p = m.modo === 'camina' ? HUESOS.mezcla(HUESOS.pose(quieto, t / 1000 * quieto.fps / (quieto.f - 1)), HUESOS.pose(andar, andar.paso + m.ph / 2), m.amp) : HUESOS.pose(C, m.k != null ? m.k : t / 1000 * C.fps / (C.f - 1) * (m.vel || 1));
  if (/^(sent|para(?!do))/.test(m.modo)) p = { q: p.q, p: [0, p.p[1], 0] };
  /* the pack's way of standing is a fighter's: here people stand on both feet and face whoever they talk to */
  if (!m.clip && /^(parado|hablar)$/.test(m.modo)) p = derecho(p);
  /* from one clip to the next without a jump */
  if (A.modo !== m.modo) { A.de = A.p; A.fin = now + 260; A.modo = m.modo; }
  if (A.de && now < A.fin) p = HUESOS.mezcla(A.de, p, 1 - ((A.fin - now) / 260) ** 2); else A.de = null;
  A.p = p;
  const E = CUERPO.arma(p, Mo);
  /* in the chair the head stays where the window frames it, and the rest of the body goes down */
  if (/^(sent|para(?!do))/.test(m.modo)) { const c = E.X[HUESOS.IX.cabeza], d = [-c[0] * 0.85, (E.J.cabeza[1] - c[1]) * 0.94, -c[2] * 0.94]; E.X.forEach((x, i) => { E.X[i] = HUESOS.add(x, d); }); }
  for (const k in GESTO) {
    const G = GESTO[k].borde && doorDeg > 46 ? { ...GESTO[k], ...GESTO[k].borde } : GESTO[k], w = A.g[k] || 0, meta = m.pose && m.pose.split(' ').includes(G.con || k) ? 1 : 0;
    A.g[k] = m.ya ? meta : w + Math.max(-dt / (G.en ? 260 : 420), Math.min(dt / (G.en ? 260 : 420), meta - w));
    if (!A.g[k]) continue;
    const e = A.g[k] * A.g[k] * (3 - 2 * A.g[k]), v = G.vuelta || 0, f = t / 330, a = G.en ? desdeEl(who, m, G.en(m, who)) : G.a;
    CUERPO.alcanza(E, { ...G, raiz: !!G.en, w: e, a: [a[0] + Math.sin(f) * v, a[1] + Math.cos(f) * v * 0.8, a[2]] });
  }
  E.mano = { I: 'suelta', D: 'suelta' };
  for (const k in GESTO) if (A.g[k] > (k === 'brow' ? 0.2 : 0.35)) E.mano[GESTO[k].s] = GESTO[k].borde && doorDeg > 46 ? GESTO[k].borde.m : GESTO[k].m;
  /* the hands that hold something are drawn again over it */
  E.sobre = { silla: A.g.sillaD > 0.5 ? ['I', 'D'] : A.g.respaldo > 0.5 ? ['D'] : null, puerta: A.g.puertaI > 0.5 ? ['I'] : null };
  return E;
}
/* ---------- a person on a canvas painted at three times the art: g is already in figure-box units ---------- */
const FIGCV = {};
const lienzo = (k, w, h) => { let c = FIGCV[k]; if (!c || c[0].width < w || c[0].height < h) c = FIGCV[k] = PX.mk(Math.max(w, c ? c[0].width : 0), Math.max(h, c ? c[0].height : 0), true); else c[1].setTransform(1, 0, 0, 1, 0, 0); return c; };
/* the skin of the neck, the hands and the chest with the signs of the face on it (rostros.js, SENAL): the strongest last */
const PIEL_TEZ = { humano: 'medio', rosado: 'claro', miel: 'moreno', ebano: 'ebano' };
const PIEL_SENAL = {
  medio: { pale: [null, 'descolor', 'palido'], ict: [null, 'icteroL', 'ictero'], cian: 'morado' },
  claro: { pale: [null, 'descolorC', 'palidoC'], ict: [null, 'icteroCL', 'icteroC'], cian: 'morado' },
  moreno: { pale: [null, 'cenizoM', 'cenizoM2'], ict: [null, null, 'icteroM'], cian: null },
  ebano: { pale: [null, 'cenizoE', 'cenizoE2'], ict: [null, null, null], cian: null },
};
function pielCon(base, st) {
  const t = PIEL_TEZ[base];
  if (!t) return st.pale > 1 ? 'palido' : base;
  const S = PIEL_SENAL[t], n = SENAL.nivel;
  return (n(st.cian || 0) > 1 && S.cian) || S.ict[n(st.ict || 0)] || S.pale[Math.min(2, st.pale || 0)] || base;
}
/* o: { who, E bones, z metres to the eye, giro, sube units lifted, osc darkness, st of the face } */
const figura = (g, o) => ponFigura(g, o, calcula(g, o));
function calcula(g, o) {
  const K = o.who === 'ruben' ? RBV : o.who;
  const m = g.getTransform(), k = m.a / 3, w = Math.round(g.canvas.width / 3), h = Math.round(g.canvas.height / 3), st = o.st || {}, R0 = ROPA[o.who === 'ruben' ? RBV : o.who], R = o.tumba ? R0.tumba ? { ...R0, P: R0.tumba } : { ...R0, P: ['desnudo', 'abierta'], est: { abrigo: { r: R0.est.camisa ? R0.est.camisa.r : R0.est.abrigo.r, f: 1, g: 'lisa' } } } : R0;
  const piel = { r: TEL[pielCon(R.piel, st)] }, lleva = o.who === 'ruben' && !o.tumba && CUERPO.BOLSILLO[CASO.paciente.bolsillo], d0 = R.est.abrigo.d, est = { ...R.est, ...(lleva ? { abrigo: { ...R.est.abrigo, d: (x, y, z, e) => lleva(x, y, z) || (d0 ? d0(x, y, z, e) : 0) } } : null), piel, cogote: piel, desnudo: { ...piel, d: DIB.desnudo, vello: 1 }, pantalon: { r: TEL[R.pant || 'jean'], d: DIB.pantalon, g: R.pant ? 'pano' : 'jean' }, zapato: { r: TEL[R.zap || 'zapato'], d: DIB.zapato }, trapo: { r: TEL.blanco, v: 0.4, g: 'lisa' }, ...(R.est.pantalon ? { pantalon: R.est.pantalon } : {}), ...(R.est.desnudo ? { desnudo: R.est.desnudo } : {}) };
  const Mo = MOLDES[K], P = o.manos ? o.manos.flatMap((s) => CUERPO.manoDe(o.E.mano[s], s, Mo)) : [...(o.tumba ? ECHADO : FIJAS), ...R.P, ...(o.tumba || R.P.includes('pantalonFino') || R.P.includes('piernasDesnudas') ? [] : ['pantalon'])].flatMap((n) => CUERPO.pieza(n, Mo)).concat(CUERPO.manoDe(o.E.mano ? o.E.mano.I : 'suelta', 'I', Mo), CUERPO.manoDe(o.E.mano ? o.E.mano.D : 'suelta', 'D', Mo));
  const F = CUERPO.dibuja({ w, h, k, cx: (m.e + (o.tumba ? 496 : 120) * m.a) / 3, py: (m.f + (o.tumba ? 0 : 496) * m.a) / 3, D: (o.z || 2) * 280, ojo: o.ojo || 336, giro: o.giro, E: o.E, P, est, osc: o.osc || 0, resp: o.resp, tumba: o.tumba });
  const b = F.cab, rx = 92 * k + 2, ry = 104 * k + 2;
  /* everything it touches, in pixels: the body and the head */
  F.k = k; F.bb = [Math.min(F.x0, b.x - rx), Math.min(F.y0, b.y - ry), Math.max(F.x0 + F.atras.width, b.x + rx), Math.max(F.y0 + F.atras.height, b.y + ry)];
  return F;
}
/* the face goes between what is behind it and what passes in front of it: a hand, the collar */
function ponRostro(g, o, F) {
  const k = F.k, b = F.cab, e = k * Math.max(0.92, b.e / k), st = o.st || {}, lista = rostro(o.who === 'ruben' ? RBV : o.who, { ...st, look: st.look || (b.mira > 0.3 ? 1 : b.mira < -0.3 ? -1 : 0) }, b.atras);
  const cabeza = (q, dx, dy) => { q.save(); q.translate(b.x * 3 - dx, b.y * 3 - dy); q.rotate(b.rot); q.scale(e * 3, e * 3); q.translate(-120, -92); PX.paint(q, [lista], e); q.restore(); };
  if (!o.osc) { cabeza(g, 0, 0); return; }
  /* in the dark the face goes down its own ramps, like the clothes */
  const r = Math.ceil(100 * k) + 2, x = Math.round(b.x) - r, y = Math.round(b.y) - r, n = r * 2, [, hc] = PX.mk(n * 3, n * 3, true), [nv, nc] = PX.mk(n, n, true);
  cabeza(hc, x * 3, y * 3);
  nc.putImageData(PX.down(hc, n, n), 0, 0);
  PX.luz(nc, n, n, () => o.osc);
  g.drawImage(nv, 0, 0, n, n, x * 3, y * 3, n * 3, n * 3);
}
function ponFigura(g, o, F) {
  const w = F.atras.width, h = F.atras.height, [cv, c] = lienzo('a', w, h), pon = (im) => { c.putImageData(im, 0, 0); g.drawImage(cv, 0, 0, w, h, F.x0 * 3, F.y0 * 3, w * 3, h * 3); };
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  pon(F.atras);
  if (!o.manos) ponRostro(g, o, F);
  pon(F.frente);
  g.restore();
  return F;
}
/* the patient on the stretcher: on his back, arms at his sides. g as CAMA lays the body down, in figure-box units */
const ECHA = (() => { const q = HUESOS.NOM.map(() => [0, 0, 0, 1]), { IX, entre } = HUESOS; for (const [s, x] of [['I', 1], ['D', -1]]) { q[IX['brazo' + s]] = entre([x, 0, 0], [x * 0.17, -0.98, -0.06]); q[IX['anteb' + s]] = entre([x, 0, 0], [x * 0.03, -0.99, 0.1]); q[IX['mano' + s]] = entre([x, 0, 0], [x * 0.02, -1, 0.02]); } return { q, p: [0, 1, 0] }; })();
const echado = (g, st) => { const E = CUERPO.arma(ECHA); E.mano = { I: 'suelta', D: 'suelta' }; if (st.look) E.Q[HUESOS.IX.cabeza] = HUESOS.eje([0, 0, 1], -6); figura(g, { who: 'ruben', E, z: 7, ojo: 330, st, resp: st.breath || 0, tumba: 1 }); };
/* the skins are made once, a piece at a time while nothing is happening, so that nobody's entrance stutters */
function calienta() {
  const faltan = [...new Set([...FIJAS, 'pantalon', ...ROPA[RBV].P, ...(ROPA[RBV].tumba || ['desnudo', 'abierta']), ...ROPA.ibarra.P, ...ROPA.marta.P])].map((n) => () => CUERPO.pieza(n)).concat(['suelta', 'puno', 'plana', 'panuelo', 'abierta', 'apunta'].flatMap((f) => [() => CUERPO.manoDe(f, 'I'), () => CUERPO.manoDe(f, 'D')]));
  const uno = () => { const f = faltan.shift(); if (!f) return; f(); setTimeout(uno, 30); };
  setTimeout(uno, 60);
}
/* a still of someone, for portraits and close-ups: g in figure-box units */
const retrato = (g, o = {}) => { const who = o.who || 'ruben', era = ACTOR.foto; delete ACTOR.foto; const E = actua('foto', { modo: o.modo || 'parado', k: o.k == null ? 0.2 : o.k, pose: o.pose, ya: 1 }, 1000, MOLDES[who === 'ruben' ? RBV : who]); ACTOR.foto = era; figura(g, { who, E, z: o.z || 1.6, ojo: o.ojo, giro: o.giro, st: o.st || {} }); };
