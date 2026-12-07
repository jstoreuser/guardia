/* ================= faces =================
   Everybody's head is drawn flat, with the same handful of tones: a base, its light on the left, its shadow on the right and
   no more detail than the others have. Boxes of 240x520: centre x 120, chin near y 86, top near y 10, always from the front.
   st of a head: mo, blink, wince, look, baja, sweat, gota, pale */
const MIR = (items) => ({ sc: [-1, 1, 120, 0], items });
/* the same list of shapes with some colours changed: a pale face, a grey one */
const tinte = (list, M) => list && list.map((it) => {
  if (!it) return it;
  if (Array.isArray(it)) { if (typeof it[1] !== 'string') return tinte(it, M); return [M[it[0]] || it[0], it[1], it[2] && it[2].s && M[it[2].s] ? { ...it[2], s: M[it[2].s] } : it[2]]; }
  return { ...it, items: tinte(it.items, M) };
});

/* ---------- patients: same states for all (eyes, mouth, sweat, pain, pallor). Each one brings its head and the back of it ---------- */
const RB_PALIDO = { w0: 'p0', w1: 'p1', w2: 'p2', w3: 'p3', w4: 'c3', h0: 'p0', h1: 'p1', h2: 'p2', h3: 'p3', h4: 'c3', h5: 'c4', a4: 'c4', s1: 's2', s2: 's3', s3: 's4' };
/* the colour leaves the face before the face turns grey */
const RB_DESCOLOR = { h2: 'd2', h3: 'd3', h4: 'd4', h5: 'c4' };
/* sweat: a sheen first, then drops. pts: [x, y, length] */
const sudor = (st, brillo, gotas) => [
  st.sweat >= 1 ? brillo.map(([x, y, w]) => ['c5', pxR(x, y, w, 1.8)]) : null,
  st.sweat >= 2 ? gotas.map(([x, y0, h], i) => { const y = y0 + ((st.gota || 0) + i * 5) % 12 * 0.7; return [['b3', pxR(x, y, 2, h)], ['s6', pxR(x, y, 1.2, h * 0.5)], ['b4', pxE(x + 1, y + h, 1.9, 2)]]; }) : null,
];
/* ---------- what an illness shows on a face: the case's "aspecto" (casos/LEIAME.md) ----------
   st.ict, st.cian, st.rub: 0..1; st.les: the lesions [{ tipo: corte|hematoma|raspon, lugar, grado 0..1, tamano 0.5..1.6 }];
   st.pale 0-2 and st.sweat as before. Each sign has two looks, slight (from 0.3) and marked (from 0.7), and each skin its own:
   on black skin the yellow is seen in the whites of the eyes and the pallor turns the face ashen, not white. The faces are drawn
   in the h tones and taken to their skin afterwards, so these maps go first. der/izq are the patient's own: his right is on
   the left of the picture. */
const SENAL = (() => {
  const nivel = (v) => (v >= 0.7 ? 2 : v >= 0.3 ? 1 : 0);
  const M = (t) => Object.fromEntries(t.split(' ').map((x) => x.split(':')));
  const PALIDA = {
    /* the drawn faces: their grey hair and their fur go pale with them */
    /* the stubble (qb) goes pale with the skin, or it stays a dark mask on a grey face */
    dibujo: [null, { ...RB_DESCOLOR, qb3: 'd2' }, { ...RB_PALIDO, qb3: 'p2', qb4: 'p1' }],
    medio: [null, { ...RB_DESCOLOR, qb3: 'd2' }, M('h0:p0 h1:p1 h2:p2 h3:p3 h4:c3 h5:c4 qb3:p2 qb4:p1')],
    claro: [null, M('h2:qp2 h3:qp3 h4:qp4 h5:qp5'), M('h1:p1 h2:p2 h3:p3 h4:c4 h5:c5 qb1:p2 qb2:p1')],
    moreno: [null, M('h2:qm2 h3:qm3 h4:qm4 h5:qm5'), M('h0:k3 h1:p0 h2:p1 h3:p2 h4:p3 h5:c3 qb5:p1 qb6:p0')],
    ebano: [null, M('h2:qe2 h3:qe3 h4:qe4 h5:qe5'), M('h2:qf2 h3:qf3 h4:qf4 h5:qf5')],
  };
  const AMARILLA = {
    medio: [null, M('h2:qj2 h3:qj3 h4:qj4 h5:qj5'), M('h1:qi1 h2:qi2 h3:qi3 h4:qi4 h5:qi5')],
    dibujo: [null, M('h2:qj2 h3:qj3 h4:qj4 h5:qj5'), M('h1:qi1 h2:qi2 h3:qi3 h4:qi4 h5:qi5')],
    claro: [null, M('h3:ql3 h4:ql4 h5:ql5'), M('h2:qk2 h3:qk3 h4:qk4 h5:qk5')],
    moreno: [null, null, M('h3:qn3 h4:qn4 h5:qn5')],
    ebano: [null, null, null],
  };
  /* blue: the lips first; marked, the whole face goes dusky where it can be seen */
  const MORADA = { medio: M('h2:qd2 h3:qd3 h4:qd4 h5:qd5'), claro: M('h2:qd2 h3:qd3 h4:qd4 h5:qd5'), dibujo: M('h2:qd2 h3:qd3 h4:qd4 h5:qd5') };
  /* on dark skin blue lips are pale and grey, not darker */
  const LABIO = { medio: ['qc1', 'qc2'], claro: ['qc1', 'qc2'], dibujo: ['qc1', 'qc2'], moreno: ['qc1', 'qc2'], ebano: ['qc2', 'qc1'] };
  const RUBOR = { claro: ['v6', 'v7'], medio: ['v7', 'v8'], dibujo: ['v7', 'v8'], moreno: ['qr1', 'v8'], ebano: ['qr2', 'r1'] };
  const tezDe = (t) => (PALIDA[t] ? t : 'dibujo');
  /* the tones of the skin: one map for the whole face, the strongest sign last */
  function mapa(st, tez) {
    const t = tezDe(tez), p = PALIDA[t][Math.min(2, st.pale || 0)], a = AMARILLA[t][nivel(st.ict || 0)], c = nivel(st.cian || 0) > 1 ? MORADA[t] : null;
    return p || a || c ? { ...p, ...a, ...c } : null;
  }
  const blanco = (st, b) => (st.ict >= 0.7 ? 'qy2' : st.ict >= 0.2 ? 'qy1' : b);
  const labio = (st, tez, h) => { const n = nivel(st.cian || 0); return n ? LABIO[tezDe(tez)][n - 1] : h; };
  /* where each place is on a face. G: { xI, xD (the eyes), ey, o (half an eye), my, ba (the mouth), T (top of the head), C (chin) } */
  const G0 = { xI: 108.8, xD: 131.2, ey: 42.4, o: 4.5, my: 67.6, ba: 9.6, T: 11, C: 86.5 };
  const LUGAR = { corte: 'ceja_izq', hematoma: 'ojo_der', raspon: 'pomulo_der' };
  const donde = (G, l) => ({ frente: [114, G.ey - 12.5], ceja_der: [G.xI, G.ey - 7], ceja_izq: [G.xD, G.ey - 7], ojo_der: [G.xI, G.ey + 0.6], ojo_izq: [G.xD, G.ey + 0.6], pomulo_der: [G.xI - 1.4, G.ey + 9], pomulo_izq: [G.xD + 1.4, G.ey + 9], mejilla_der: [G.xI - 0.6, G.my - 7.4], mejilla_izq: [G.xD + 0.6, G.my - 7.4], menton: [120, G.C - 5] })[l];
  const poli = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}Z`;
  /* a slit at an angle: from (x - l, y - d) to (x + l, y + d), w thick */
  const tajo = (x, y, l, d, w) => { const n = Math.hypot(2 * l, 2 * d), px = (-2 * d / n) * w / 2, py = (2 * l / n) * w / 2; return poli([[x - l + px, y - d + py], [x + l + px, y + d + py], [x + l - px, y + d - py], [x - l - px, y - d - py]]); };
  /* an uneven outline round (x, y): n points, each out by up to j of the radius; the same lesion keeps the same outline */
  const azar = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const mancha = (x, y, rx, ry, sem, n = 10, j = 0.24) => poli(Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, k = 1 + j * (azar(sem + i * 1.7) * 2 - 1); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }));
  /* a spindle along the angle a: pointed at both ends, open h in the middle */
  const huso = (x, y, l, h, a) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return poli([P(-l, 0), P(-l * 0.5, -h * 0.8), P(0, -h), P(l * 0.5, -h * 0.75), P(l, 0), P(l * 0.5, h * 0.75), P(0, h), P(-l * 0.5, h * 0.8)]); };
  const TONO = { claro: 0, medio: 0, dibujo: 0, moreno: 1, ebano: 2 };
  /* what goes on top of the skin. bajo: under the eyes and the brows (flush, a bruise, the blue round the mouth); sobre: over
     everything but the hair (cuts, grazes). hinchado: the eye a bruise has closed half way (der, izq). tapa: the faces that put
     this over a drawn eye (rostros.js) get the swollen eye drawn again as a slit */
  function encima(st, G, tez, tapa = false) {
    const t = tezDe(tez), bajo = [], sobre = [], hinchado = {}, r = nivel(st.rub || 0), tn = TONO[t];
    if (r) {
      const [a, b] = RUBOR[t];
      for (const [x, s] of [[G.xI - 1.6, -1], [G.xD + 1.6, 1]]) {
        bajo.push([a, pxE(x + s * (r > 1 ? 0.8 : 0), G.ey + 10, G.o + (r > 1 ? 3.4 : 1.6), r > 1 ? 4 : 2.6)]);
        if (r > 1) bajo.push([b, pxE(x + s * 0.8, G.ey + 10.4, G.o, 2.2)]);
      }
      if (r > 1) bajo.push([a, pxE(120, G.ey + 8, 3, 1.6)]);
    }
    if (nivel(st.cian || 0) > 1 && MORADA[t]) bajo.push(['qd3', pxE(120, G.my + 1.2, G.ba + 3.4, 5.6)]);
    /* a wound is the skin itself changed, not a colour laid on it: the bruise and the redness are multiplied into the skin, so its
       tone and its light and shade still show through; only what is not skin (blood, the gap of a cut, a scab) is painted */
    const mul = (c, d, a = 1) => [c, d, { op: 'multiply', a }], brilla = (d, a) => ['#ffffff', d, { op: 'screen', a }];
    const pinta = (c, d, a) => (a == null ? [c, d] : [c, d, { a }]);
    const les = [];
    (st.les || []).slice(0, 4).forEach((l0, n) => {
      const l = { grado: 1, tamano: 1, ...l0, lugar: l0.lugar || LUGAR[l0.tipo] }, p = donde(G, l.lugar);
      if (!p) return;
      let [x, y] = p, s = Math.min(1.6, Math.max(0.5, l.tamano)), g = Math.min(1, Math.max(0, l.grado)), fuerte = g >= 0.6, sem = n * 31 + l.lugar.length * 7 + (l.tipo === 'corte' ? 3 : 0);
      if (l.tipo === 'hematoma') {
        /* fresh (grado high): red-purple, darkest in the middle, the skin round it swollen; old: the purple fades to brown and the edge goes yellow-green */
        const [c0, c1, c2] = fuerte ? ['#e6c4c6', '#c492ac', '#93688e'] : ['#efeccc', '#e2d8b4', '#d4bcb8'];
        if (/^ojo/.test(l.lugar)) {
          /* a black eye: the blood pools under it in a crescent, the lids swell and close it half way, the swollen lid shines;
             it goes under the eye, so the eye itself stays clean */
          const o = G.o, luna = (y0, y1, y2, ex) => `M${(x - o - ex).toFixed(1)} ${y0.toFixed(1)} C${(x - 2).toFixed(1)} ${y1.toFixed(1)} ${(x + 2).toFixed(1)} ${y1.toFixed(1)} ${(x + o + ex).toFixed(1)} ${y0.toFixed(1)} C${(x + 1.6).toFixed(1)} ${y2.toFixed(1)} ${(x - 1.6).toFixed(1)} ${y2.toFixed(1)} ${(x - o - ex).toFixed(1)} ${y0.toFixed(1)}Z`;
          bajo.push(mul(c0, mancha(x, y + 1.4, o + 4.6 * s, 6.6 * s, sem, 12, 0.18)), mul(c1, mancha(x, y + 1, o + 3 * s, 5 * s, sem + 5, 12, 0.2)));
          bajo.push(mul(c2, luna(y + 1.6, y + 6.8 * s, y + 3.4, 2)), mul(c2, luna(y - 3, y - 5.6, y - 4, 1.4)));
          if (fuerte) bajo.push(mul(c2, luna(y + 2, y + 5.4 * s, y + 3.6, 0.6)));
          if (g >= 0.4) { bajo.push(brilla(pxE(x - 1, y - 4.2, 2.6, 0.9), 0.32)); hinchado[l.lugar.slice(4)] = 1; }
          if (tapa && g >= 0.4) bajo.push(mul(c2, pxR(x - o - 0.6, y - 2.6, 2 * o + 1.2, 2.4)), ['k1', pxR(x - o + 1, y - 0.4, 2 * o - 2, 1.4)]);
          /* a hard blow: blood in the white, at the outer corner */
          if (fuerte && !tapa) sobre.push(pinta('#b8382e', pxE(x + (l.lugar.endsWith('der') ? -1 : 1) * o * 0.55, y + 0.5, 1.1, 0.6)));
        } else {
          les.push(mul(c0, mancha(x, y, 6.4 * s, 5 * s, sem, 12, 0.2)), mul(fuerte ? '#d8aabb' : c1, mancha(x + 0.4, y + 0.3, 4.4 * s, 3.5 * s, sem + 5, 11, 0.26)));
          les.push(mul(fuerte ? '#c49ab4' : c2, mancha(x + 0.6, y + 0.8, 3 * s, 2.2 * s, sem + 9, 9, 0.3)));
                              /* swollen: the light catches the top of it */
          if (fuerte) les.push(brilla(pxE(x - 1.4 * s, y - 2 * s, 2.6, 1), 0.3));
        }
      } else if (l.tipo === 'corte') {
        /* a cut: a thin dark gap, a little open in the middle, the skin round it red and puffy; deep, the blood runs down from
           its lower end and dries dark. Along the brow it follows the brow, falling outwards, so the blood runs beside the eye */
        const fuera = l.lugar.endsWith('izq') ? 1 : -1, a = /^ceja/.test(l.lugar) ? 0.22 * fuera : l.lugar === 'frente' ? -0.3 : 0.5 * fuera, L = 4.4 * s, h = 0.5 + 0.4 * g, c = Math.cos(a), sn = Math.sin(a);
        if (/^ceja/.test(l.lugar)) x += 1.6 * fuera;
        les.push(mul('#ecc0b4', huso(x, y, L + 2, h + 2.2, a)), mul('#dc9c8c', huso(x, y, L + 0.8, h + 0.9, a)));
        les.push(pinta('#c0574c', huso(x, y, L, h + 0.45, a)), pinta('#5c1210', huso(x, y + 0.15, L * 0.88, h * 0.55, a)));
        /* clots along it */
        for (let i = 0; i < 3; i++) { const u = (azar(sem + i * 4.1) - 0.5) * 1.6 * L; les.push(pinta('#3e0a0a', pxR(x + u * c - 0.4, y + u * sn - 0.4, 0.9, 0.9))); }
        if (fuerte) {
          /* from the lower end the blood runs down, thin and wavy, a wiped smear beside it, and gathers in a drop */
          const e = sn > 0 || (sn === 0 && fuera > 0) ? 1 : -1, bx = x + e * L * 0.8 * c, by = y + e * L * 0.8 * sn, k = (l.lugar === 'frente' ? 2.4 + 2.4 * g : 4.6 + 4.6 * g), w = (t) => Math.sin(t * 2.4 + sem) * 0.5;
          les.push(mul('#d8a0a0', `M${(bx - 1.4).toFixed(1)} ${by.toFixed(1)} L${(bx + 1.2).toFixed(1)} ${by.toFixed(1)} L${(bx + 1.6 + w(1)).toFixed(1)} ${(by + k * 0.8).toFixed(1)} L${(bx - 0.6 + w(1)).toFixed(1)} ${(by + k * 0.7).toFixed(1)}Z`, 0.8));
          const pts = Array.from({ length: 6 }, (_, i) => [bx + w(i / 5), by + (k * i) / 5]);
          les.push(['#6e1010', `M${pts.map(([px, py], i) => `${(px - 0.65 - (i === 0 ? 0.3 : 0)).toFixed(1)} ${py.toFixed(1)}`).join(' L')} L${pts.slice().reverse().map(([px, py], i) => `${(px + 0.65 + (i === 5 ? 0.3 : 0)).toFixed(1)} ${py.toFixed(1)}`).join(' L')}Z`]);
          les.push(pinta('#6e1010', pxE(pts[5][0], by + k + 0.5, 1, 1.2)), pinta('#b02a24', pxR(pts[2][0] - 0.3, pts[2][1], 0.6, 1)));
        }
      } else if (l.tipo === 'raspon') {
        /* a graze: the top of the skin rubbed off in a ragged patch, scored the way it slid, dotted with blood, a little dirt in it.
           On fair skin the raw patch is redder than the skin; on dark skin it is paler and pinker, the pigment gone with the top */
        const a = -1.15, c = Math.cos(a), sn = Math.sin(a), crudo = (d) => (tn ? pinta('#a86a5c', d, 0.75 - 0.15 * (tn - 1)) : mul('#dc9888', d));
        les.push(mul('#efcabe', mancha(x, y, 5 * s, 6.6 * s, sem, 14, 0.32)));
        /* the raw skin in patches, skin left between them */
        for (let i = 0; i < 4; i++) les.push(crudo(mancha(x + (azar(sem + i * 9) - 0.5) * 4 * s - (i - 1.5) * 0.9 * s, y + (i - 1.5) * 2.4 * s, (1.6 + azar(sem + i) * 1.2) * s, (1.4 + azar(sem + i * 2) * 1) * s, sem + i * 6, 8, 0.35)));
        for (let i = 0; i < 7; i++) {
          const v = (i - 3) * 0.95 * s, u = (azar(sem + i) - 0.5) * 3, len = (1.4 + azar(sem + i * 3) * 2.4) * s, X = x + u * c - v * sn, Y = y + u * sn + v * c;
          les.push([null, `M${(X - len * c).toFixed(1)} ${(Y - len * sn).toFixed(1)} L${(X + len * c).toFixed(1)} ${(Y + len * sn).toFixed(1)}`, { s: i % 3 ? '#8e2a22' : '#b2443a', w: 0.55, cap: 'butt' }]);
        }
        for (let i = 0; i < (fuerte ? 7 : 4); i++) les.push(pinta('#7a1612', pxR(x + (azar(sem + i * 5) - 0.5) * 6 * s, y + (azar(sem + i * 7) - 0.5) * 8.4 * s, 0.9, 0.9)));
        for (let i = 0; i < 3; i++) les.push(pinta('#4e4034', pxR(x + (azar(sem + i * 11) - 0.5) * 5 * s, y + (azar(sem + i * 13) - 0.5) * 7 * s, 0.8, 0.8)));
        /* the worst of it already crusting: a scab, dark, with a yellow edge */
        if (fuerte) les.push(pinta('#c49a5a', mancha(x + 0.6 * s, y - 1.6 * s, 1.4 * s, 1.5 * s, sem + 11, 7), 0.7), pinta('#5a1a12', mancha(x + 0.6 * s, y - 1.6 * s, 0.9 * s, 1 * s, sem + 11, 7)));
      }
    });
    /* on a face that brings its outline the wounds stay inside it */
    if (les.length) sobre.push(G.cara ? { clip: G.cara, items: les } : les);
    return { bajo, sobre, hinchado };
  }
  /* an aspecto (0..1 each) as the state of a face */
  const st = (a = {}) => ({ sweat: nivel(a.sudor || 0), pale: nivel(a.palidez || 0), ict: a.ictericia || 0, cian: a.cianosis || 0, rub: a.rubor || 0, ...(a.lesiones ? { les: a.lesiones } : {}) });
  return { nivel, mapa, blanco, labio, encima, st, G0, tezDe };
})();
/* human eye: cx, cy, half width, colours (b white, k lash, l lid). st.baja: looking where he steps, the lid half down */
const ojo = (st, cx, cy, w, C0) => { const C = { ...C0, b: SENAL.blanco(st, C0.b) }; return st.baja && !st.wince && !st.blink ? [[C.b, pxR(cx - w + 1, cy, 2 * w - 2, 1.6)], ['k1', pxE(cx, cy + 1, 1.8, 1.2)], [C.l, pxR(cx - w, cy - 3, 2 * w, 3.2)], [C.k, pxR(cx - w, cy, 2 * w, 1.3)]] : (st.wince || st.blink) ? [[C.l, pxR(cx - w, cy - 2.2, 2 * w, 3)], [C.k, st.wince ? `M${cx - w} ${cy + 0.2} L${cx + w} ${cy + 1.4} L${cx + w} ${cy + 3.2} L${cx - w} ${cy + 2}Z` : pxR(cx - w, cy + 0.6, 2 * w, 1.6)]] : [
  [C.b, `M${cx - w} ${cy} C${cx - w * 0.4} ${cy - 2.6} ${cx + w * 0.4} ${cy - 2.6} ${cx + w} ${cy} C${cx + w * 0.4} ${cy + 2.2} ${cx - w * 0.4} ${cy + 2.2} ${cx - w} ${cy}Z`],
  ['k1', pxE(cx + (st.look || 0) * 1.6, cy - 0.2, 1.9, 2.1)],
  [C.k, `M${cx - w - 0.6} ${cy - 0.2} C${cx - w * 0.4} ${cy - 3.6} ${cx + w * 0.4} ${cy - 3.6} ${cx + w + 0.6} ${cy - 0.2} L${cx + w} ${cy + 0.4} C${cx + w * 0.4} ${cy - 1.6} ${cx - w * 0.4} ${cy - 1.6} ${cx - w} ${cy + 0.4}Z`],
]; };
const RB = {
  /* ---------- a man: heavy face, grey moustache, the bags under the eyes of thirty years of night rounds ---------- */
  chofer: {
    t: 'Hombre con bigote', sexo: 'm', hs: 1.06,
    head(st = {}) {
      const mo = st.mo ? 3 : 0, wy = st.wince ? 2 : 0, C = { b: 'c4', k: 'k2', l: 'h2' };
      return [
        { rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 1.6 : 0], items: [
          ['h3', 'M98 40 C92 37 90 46 93 52 C94 57 98 58 100 56Z'], ['h2', 'M98 43 C94 42 94 49 97 53Z'], ['h1', 'M143 40 C149 37 151 46 148 52 C147 57 143 58 141 56Z'],
          ['h3', 'M97 34 C97 19 107 11 121 11 C136 11 145 20 145 35 L145 52 C145 62 143 70 137 77 C132 83 127 87 120 87 C112 87 105 83 101 75 C98 69 97 60 97 50Z'],
          /* light: forehead, cheekbone */
          ['h4', 'M99 34 C100 22 108 14 120 13 L130 16 L129 31 L112 32 L103 36Z'], ['h5', 'M105 22 C108 18 113 16 118 16 L119 22 L109 25 L105 28Z'],
          ['h4', 'M100 49 L112 50 L114 57 L107 62 L101 60Z'],
          /* the side away from the tube */
          ['h2', 'M131 13 C140 16 145 25 145 35 L145 52 C145 62 143 70 137 77 C132 83 127 87 121 87 L128 78 L134 67 L134 58 L130 50 L135 46 L134 32 L137 24Z'],
          ['h1', 'M141 25 L145 35 L145 52 C145 62 143 70 137 77 L134 78 L139 66 L140 54 L137 47 L140 38Z'],
          /* unshaved since yesterday: a shade darker than the skin, not a grey mask, and nothing drawn across it (a crease there read as a second chin) */
          ['qb3', 'M99 62 L107 63 L108 70 L114 75 L127 75 L130 78 C127 83 125 87 120 87 C112 87 105 83 101 75Z'], ['qb4', 'M127 75 L134 64 L139 62 C140 68 139 73 137 77 C132 83 127 87 120 87Z'],
          /* sockets and bags */
          ['h2', 'M102 37 L116 37 L117 44 L114 48 L104 48 L101 43Z'], ['h1', 'M126 37 L139 37 L140 43 L137 48 L128 48 L125 44Z'],
          ['h3', 'M103 46 C106 49 112 49 115 46 L114 48.4 C111 51 106 51 104 49Z'], ['h1', 'M104 49.4 C107 51.6 112 51.6 114.6 49 L114 51 C111 53.4 107 53.4 104.6 51.4Z'],
          ['h0', 'M127 49 C130 51.4 135 51.4 138 49 L137 51 C134 53 130 53 127.6 51Z'],
          ojo(st, 109.4, 42.4, 4.6, C), ojo(st, 132, 42.4, 4.4, C),
          /* brows */
          ['s1', `M101 ${37 + wy} L105 ${33 + wy} L117 ${34 + wy * 1.6} L117 ${37.6 + wy * 1.6} L106 ${36.6 + wy} L102 ${39 + wy}Z`], ['s0', `M125 ${34 + wy * 1.6} L135 ${32.6 + wy} L140 ${36.6 + wy} L139 ${39 + wy} L134 ${36 + wy} L125 ${37.6 + wy * 1.6}Z`],
          st.wince ? ['h1', 'M118.4 27 L120 27 L120.4 35 L118.8 35Z M122.4 28 L124 28 L123.4 35 L122 35Z'] : ['h3', pxR(106, 27.4, 22, 1.5)],
          /* the nose, broad and a little off centre */
          ['h4', 'M118 34 L124 34 L126 49 L117 51Z'], ['h1', 'M124 35 L127 46 L131 53 L130 57 L126 57 L126 48Z'],
          ['h3', 'M113 54 C113 49 118 47 122 47 C127 47 131 50 131 54 C131 58 127 59 122 59 C117 59 113 58 113 54Z'], ['h5', 'M116 51 C118 49 121 49 122 50 L121 53 L117 54Z'], ['h1', 'M126 49 C130 50 131 52 131 54 C131 58 127 59 122 59 L114 57.4 C118 57 124 57 127 54Z'], ['k2', pxR(116, 56.4, 3.4, 1.7)], ['k2', pxR(124.4, 56.4, 3.4, 1.7)],
          ['h2', 'M112 56 L114 57 L108 66 L106 66Z'], ['h1', 'M132 55 L134 57 L137 67 L135 67Z'],
          /* mouth and moustache */
          mo ? ['k1', `M112 67 L131 67 L129 ${69 + mo} C125 ${72 + mo} 118 ${72 + mo} 114 ${69 + mo}Z`] : ['k2', 'M111 68 L132 68 L131 70 L112 70Z'],
          ['h2', `M114 ${70 + mo} L129 ${70 + mo} L126 ${73.4 + mo} L117 ${73.4 + mo}Z`],
          ['s2', 'M106 68 C108 62 115 59.4 121.6 61 C128 59.4 135 62 138 68 C134 69.6 128 68.4 121.6 67 C115 68.4 110 69.8 106 68Z'], ['s4', 'M108 66.4 C110 62.6 115 61 120 62 L119 64.4 C115 64 111 65.4 109 67.6Z'], ['s1', 'M128 61 C133 62 137 65 138 68 C134 69.6 128 68.4 121.6 67 L124 65 C128 66 131 66 133 65Z'],
          /* hair: what is left of it */
          ['s3', 'M97 46 L95.6 34 C95.6 22 102 14 111 10 L109 16 C103 20 101.4 27 101.4 36 L100 46Z'], ['s5', 'M97 34 C97.4 25 102 17 108 13 L107 16 C102 20 100 27 99.6 35Z'],
          ['s1', 'M145 46 L146.6 34 C146.6 22 140 14 131 10 L133 16 C139 20 141 27 141 36 L142 46Z'],
          ['s2', 'M104 17 C108 8.6 134 7.6 139 17 C132 12.4 112 12.6 104 17Z'], ['s4', 'M107 14 C112 9.8 124 9.2 130 11 C122 11 113 12 107 14Z'],
          sudor(st, [[107, 20, 5], [116, 25.6, 4]], [[103, 27, 6], [139, 31, 5], [113, 23, 4], [100, 50, 5]]),
        ] },
      ];
    },
    nuca: () => [['h3', 'M97 42 C91 39 90 50 95 55Z'], ['h1', 'M143 42 C149 39 150 50 145 55Z'], ['s2', 'M97 34 C97 19 107 11 120 11 C134 11 143 19 143 34 L143 58 C142 68 136 74 130 76 L110 76 C103 73 98 67 97 58Z'], ['s3', 'M99 34 C100 22 108 14 118 13 L112 30 L106 60 L99 58Z'], ['h3', 'M108 18 C114 13 126 13 132 18 C130 28 112 28 108 18Z'], ['s1', 'M134 16 C141 20 143 27 143 34 L143 58 C142 68 136 74 130 76 L124 76 C132 66 136 40 134 16Z']],
  },

  /* ---------- a man in a flat cap, all shadow: three tones and ink, the way a cheap newspaper would print him ---------- */
  boina: {
    t: 'Hombre con boina, a tinta', sexo: 'm', hs: 1.06,
    head(st = {}) {
      const mo = st.mo ? 3.4 : 0, wy = st.wince ? 2 : 0, shut = st.wince || st.blink || st.baja, lk = (st.look || 0) * 1.5;
      return [
        { rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 1.6 : 0], items: [
          ['h4', 'M100 40 C95 38 93 46 96 52 C97 56 100 57 102 55Z'], ['k1', 'M100 43 C97 43 97 49 100 52Z'],
          /* the whole head in ink, then the light cut out of it */
          ['k1', 'M99 30 L141 30 L142 54 C142 66 138 77 131 84 C127 88 122 90 118 89 C109 86 103 77 101 66Z'],
          ['h4', 'M100 33 L121 33 L123 48 L127 56 L122 60 L120 62 L121 75 L124 80 L121 88 C110 87 104 77 102 66 L100 50Z'],
          ['h5', 'M101 47 L109 49 L112 55 L108 62 L103 60Z'], ['h5', 'M117 36 L120 36 L121.6 50 L117 52Z'],
          /* hollow cheek and stubble, hatched */
          ['h2', 'M103 63 L109 64 L113 70 L113 78 L108 79 C105 75 103.6 70 103 63Z'], [0, 1, 2, 3].map((i) => ['k2', `M${104 + i * 1.6} ${66 + i * 4} L${111 + i * 1.2} ${64.6 + i * 4} L${111 + i * 1.2} ${66 + i * 4} L${104 + i * 1.6} ${67.4 + i * 4}Z`]),
          /* a thread of light on the far cheek */
          ['h2', 'M139 48 L141 50 C141 62 138 72 133 79 L132 77 C136 70 138 60 139 48Z'], ['h1', 'M127 50 L133 50 L135 54 L129 55Z'],
          ['k1', 'M101 37 L117 37.4 L118 44 L114 47 L104 47 L101 43Z'],
          shut ? ['h2', pxR(104.6, 42.4, 10, 1.8)] : [['c5', 'M104 42.6 C107 40 112 40 115 42.6 C112 45 107 45 104 42.6Z'], ['k0', pxE(110 + lk, 42.4, 1.9, 2.2)]],
          shut ? null : [['c3', pxR(130 + lk, 41.4, 3, 1.8)]],
          ['h2', 'M104 49 C107 51 112 51 115 48.6 L114 50.8 C111 53 107 53 104.6 51Z'],
          ['k0', `M101 ${35 + wy} L117 ${35 + wy * 1.5} L117 ${38.6 + wy * 1.5} L101 ${39 + wy}Z`],
          /* a big hooked nose: lit bridge, black side */
          ['h5', 'M118 40 L122 48 L126 55 C126 58 122 60 118 59 L114 58 C113 55 115 52 117 51Z'], ['k1', 'M122 47 L128 55 C129 59 125 61 120 60 L119 58.4 C123 58 125 56 123.6 53Z'], ['h2', 'M114 58 L119 59 L118 61 L114.6 60Z'],
          ['k1', 'M112 57 L113.6 58 L109 67 L107.4 66.4Z'],
          mo ? ['k0', `M110 68 L126 68 L124 ${70 + mo} C120 ${72.6 + mo} 115 ${72.6 + mo} 112 ${70 + mo}Z`] : ['k0', 'M108.6 69.4 L112 68 L126 68.6 L126 70.4 L111 70.4Z'],
          ['h2', `M113 ${71.4 + mo} L122 ${71.4 + mo} L120 ${74 + mo} L115 ${74 + mo}Z`],
          /* flat cap */
          ['s4', 'M100 36 L101 30 L104 30 L103 44 L100 46Z'],
          ['k1', 'M95 31 C92 18 106 7 126 6 C146 6 154 16 151 27 C147 33 134 33 122 32 C112 31 104 32 98 35Z'], ['s1', 'M97 27 C97 17 108 10 122 9 C116 15 108 20 102 29Z'], ['s3', 'M101 22 C104 16 110 12.6 117 11 C112 14 107 18 104 22Z'],
          ['k0', 'M95 31 C102 27.6 114 27 124 29 L126 33 C114 32 104 33 97 37Z'], ['s2', 'M96 31 C103 27.8 113 27.4 122 29 L122 30.4 C113 29 104 29.6 97 32.6Z'],
          sudor(st, [[103, 38.6, 4], [104, 53, 4]], [[101, 46, 6], [115, 62, 4], [105, 74, 4]]),
        ] },
      ];
    },
    nuca: () => [['s2', 'M99 30 L141 30 L142 54 C141 66 136 72 130 74 L110 74 C103 72 100 64 99 54Z'], ['k1', 'M126 30 L141 30 L142 54 C141 66 136 72 130 74 L122 74Z'], ['k1', 'M94 30 C92 16 106 6 122 6 C140 6 150 16 148 30 C142 36 100 36 94 30Z'], ['s1', 'M97 26 C98 16 108 10 120 9 C114 16 106 20 102 30Z']],
  },

  /* ---------- an old shepherd cross: big ears, dark cap, the muzzle gone grey ---------- */
  ovejero: {
    t: 'Ovejero viejo', especie: 'perro', hs: 1.04,
    head(st = {}) {
      const mo = st.mo ? 3.6 : 0, shut = st.wince || st.blink || st.baja, lk = (st.look || 0) * 1.4, er = st.wince ? 9 : 0, by = st.wince ? 2 : 0;
      const eye = (cx, s) => shut ? ['k1', pxR(cx - 4.6, 41.4, 9.2, 1.9)] : [['k1', pxE(cx, 41.4, 4.6, 3.1)], ['a0', pxE(cx + lk, 41.2, 2.9, 2.6)], ['k0', pxE(cx + lk, 41.2, 1.7, 2.1)], ['c5', pxR(cx + lk - 2, 39.6, 1.6, 1.6)], [s ? 'w1' : 'w0', `M${cx - 4.4} 45.4 C${cx - 2} 47.4 ${cx + 2} 47.4 ${cx + 4.4} 45.4 L${cx + 3.6} 47.2 C${cx + 1.6} 48.8 ${cx - 1.6} 48.8 ${cx - 3.6} 47.2Z`]];
      return [
        { rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 2 : 0], items: [
          /* ears: up, the far one in shadow */
          { rot: [-er, 106, 22], items: [['k3', 'M96 34 L91 -2 L118 18Z'], ['w2', 'M100 29 L95.6 6 L111 19Z'], ['h1', 'M103 27 L99.6 12 L110 20Z'], ['w0', 'M96 34 L91 -2 L94 2 L99 32Z']] },
          { rot: [er, 134, 22], items: [['k2', 'M144 34 L149 -2 L122 18Z'], ['w1', 'M140 29 L144.4 6 L129 19Z'], ['h0', 'M137 27 L140.4 12 L130 20Z']] },
          /* skull and cheeks */
          ['w2', 'M96 34 C97 20 107 14 120 14 C133 14 143 20 144 34 C147 44 150 52 148 60 C144 68 138 74 132 79 C128 84 112 84 108 79 C102 74 96 68 92 60 C90 52 93 44 96 34Z'],
          ['w3', 'M94 48 C96 44 102 46 106 50 C108 56 106 64 102 69 C97 66 94 62 92 58 C91.6 54 92.6 51 94 48Z'], ['w4', 'M94.6 52 C98 50.6 102 52 103.6 55 C103 59 100.6 62 98.6 63.6 C95.6 60.6 94 56 94.6 52Z'],
          ['w1', 'M144 34 C147 44 150 52 148 60 C144 68 138 74 132 79 L128 81 C136 70 139 56 137 44Z'], ['w0', 'M146 42 C148.4 50 149.6 55 148 60 C145 66.6 140 71.6 135.6 76 C141 66 145 54 146 42Z'],
          /* the dark cap, down to the bridge */
          ['k3', 'M96 36 C97 20 107 14 120 14 C133 14 143 20 144 36 C139 32 133 31 129 34 L127 50 L113 50 L111 34 C107 31 101 32 96 36Z'], ['w0', 'M99 30 C101 21 109 16.6 118 16.6 L117 24 C109 24 103 26.6 99 30Z'], ['k2', 'M130 15.6 C139 18.6 143.6 25 144 36 C140.6 33 137 32 134 32.4 C135 26 134 20 130 15.6Z'],
          /* tan spots over the eyes */
          { at: [0, -by], items: [['w4', 'M102 35.4 C104 31.4 110 31.4 112 35 C109 37 105 37.4 102 35.4Z'], ['w2', 'M138 35.4 C136 31.4 130 31.4 128 35 C131 37 135 37.4 138 35.4Z']] },
          eye(107, 1), eye(133, 0),
          /* muzzle, gone grey */
          mo ? ['k0', `M109 72 L131 72 L128 ${75 + mo} C124 ${79 + mo} 116 ${79 + mo} 112 ${75 + mo}Z`] : null, mo ? ['r2', `M115 ${75 + mo * 0.6} L125 ${75 + mo * 0.6} L123 ${77.4 + mo} L117 ${77.4 + mo}Z`] : null,
          { at: [0, mo * 0.9], items: [['c1', 'M109 75 C113 78.6 127 78.6 131 75 C130 82.6 126 86 120 86 C114 86 110 82.6 109 75Z'], ['c0', 'M121 78 C126 78 129 77 131 75 C130 82.6 126 86 120 86Z']] },
          ['c2', 'M112 49 C115 46.6 125 46.6 128 49 C133 54 136 61 135.4 67 C134 74 126 76 120 72 C114 76 106 74 104.6 67 C104 61 107 54 112 49Z'], ['c3', 'M111 52 C112.6 50 115 49.6 117 49.6 L115.6 60 C114 67 110.6 70 106.6 69.6 C104.6 63 107 56 111 52Z'],
          ['c1', 'M127 49 C133 54 136 61 135.4 67 C134 73 128 75.6 122 73 C129 69 130 58 127 49Z'],
          ['w0', 'M114 46 L126 46 L125 54 L115 54Z'],
          [null, 'M120 62 L120 71 M110 73.4 C114 75.6 118 74.4 120 71 C122 74.4 126 75.6 130 73.4', { s: 'k2', w: 1.6 }],
          ['k1', 'M111 56 C111 50.6 129 50.6 129 56 C129 61.6 124.6 64.6 120 64.6 C115.4 64.6 111 61.6 111 56Z'], ['s3', 'M113.6 54.2 C115 52.2 120 51.8 122 52.6 L120 54.6 L114.4 55.6Z'], ['k0', pxR(113.6, 58.4, 3.6, 2.2)], ['k0', pxR(122.8, 58.4, 3.6, 2.2)],
          [['c0', pxR(109, 65, 1.5, 1.5)], ['c0', pxR(112, 68, 1.5, 1.5)], ['c0', pxR(129, 65, 1.5, 1.5)], ['c0', pxR(126.4, 68, 1.5, 1.5)]],
          sudor(st, [[104, 22, 5], [114, 20, 5]], [[97, 40, 6], [141, 44, 5], [108, 23, 4], [100, 60, 5]]),
        ] },
      ];
    },
    nuca: () => [['k3', 'M96 34 L91 -2 L118 18Z'], ['k2', 'M144 34 L149 -2 L122 18Z'], ['w0', 'M96 34 C97 20 107 14 120 14 C133 14 143 20 144 34 C147 46 147 60 138 70 C132 76 108 76 102 70 C93 60 93 46 96 34Z'], ['w1', 'M98 36 C99 24 108 17 118 16.6 L110 40 L104 66 C97 58 95.6 46 98 36Z'], ['k3', 'M137 18.6 C142 23 143.6 28 144 34 C147 46 147 60 138 70 L131 74 C139 60 141 38 137 18.6Z']],
  },

  /* ---------- a wire-haired old dog: brows and beard of a widower who still drives at night ---------- */
  barbudo: {
    t: 'Perro barbudo, de pelo duro', especie: 'perro', hs: 1.04,
    head(st = {}) {
      const mo = st.mo ? 3.4 : 0, shut = st.wince || st.blink || st.baja, lk = (st.look || 0) * 1.4, by = st.wince ? 4 : 0;
      return [
        { rot: [st.wince ? 4 : 0, 120, 84], at: [0, st.wince ? 2 : 0], items: [
          /* ears that stand up and then give up */
          ['s1', 'M102 24 L91 12 L82 24 L84 42 L92 44 L99 36Z'], ['s2', 'M102 24 L91 12 L86 17 L94 26 L96 34 L99 34Z'], ['s0', 'M84 42 L92 44 L96 38 L94 30 L90 38Z'],
          ['s0', 'M138 24 L149 12 L158 24 L156 42 L148 44 L141 36Z'], ['s1', 'M138 24 L149 12 L153 16 L146 26 L143 32Z'],
          ['s2', 'M98 26 C102 13 138 13 142 26 L145 48 L140 66 L100 66 L95 48Z'], ['s3', 'M99 28 C102 17 114 14 122 15 L116 32 L110 50 L98 56 L96 48Z'], ['s4', 'M103 24 C106 18 112 16.6 117 16.6 L113 24 L105 29Z'],
          ['s1', 'M132 16 C138 18 141 21 142 26 L145 48 L140 66 L128 66 L134 46Z'], ['s0', 'M140 24 L142 26 L145 48 L140 66 L136 64 L140 46Z'],
          /* tufts on top, then the bridge */
          ['s2', 'M108 16 L111 8 L115 14 L119 6 L123 14 L129 8 L131 16Z'], ['s4', 'M111 14 L112 10 L115 14Z'],
          ['s4', 'M114 30 L122 30 L124 50 L113 50Z'], ['s2', 'M122 30 L127 30 L129 50 L124 50Z'],
          /* eyes, deep under the brows */
          ['k2', pxE(107.4, 42.6, 6.4, 4.6)], ['k1', pxE(133, 42.6, 6.2, 4.6)],
          shut ? [['s3', pxR(102.6, 43.4, 9.6, 1.8)], ['s2', pxR(128.6, 43.4, 9, 1.8)]] : [['a1', pxE(108 + lk, 43.6, 3.2, 2.8)], ['k0', pxE(108 + lk, 43.6, 1.9, 2.4)], ['c5', pxR(106 + lk, 41.8, 1.6, 1.6)], ['a0', pxE(132.6 + lk, 43.6, 3, 2.7)], ['k0', pxE(132.6 + lk, 43.6, 1.9, 2.4)], ['c4', pxR(130.8 + lk, 41.8, 1.6, 1.6)]],
          /* beard: one mass, then locks */
          { at: [0, mo * 0.8], items: [['c2', 'M98 66 L94 80 L100 78 L103 92 L109 85 L115 99 L121 89 L128 98 L132 85 L138 91 L140 78 L147 79 L142 64Z'], ['c1', 'M122 72 L142 64 L147 79 L140 78 L138 91 L132 85 L128 98 L121 89Z'], ['c3', 'M100 70 L98 77 L103 76 L106 86 L110 79 L115 91 L118 80 L118 70Z']] },
          mo ? ['k0', `M110 67 L131 67 L128 ${70 + mo} C124 ${73 + mo} 117 ${73 + mo} 113 ${70 + mo}Z`] : ['k2', 'M110 69.4 C115 71.6 126 71.6 131 69.4 L130 72 C125 73.4 116 73.4 111 72Z'],
          /* moustache */
          ['c4', 'M119 57 C108 54 97 59 88 72 L95 71 L92 77 L101 73 L101 78 L109 71.6 L112 74 L119.6 66Z'], ['c3', 'M121 57 C132 54 143 59 152 72 L145 71 L148 77 L139 73 L139 78 L131 71.6 L128 74 L121 66Z'], ['c5', 'M116 58.6 C108 57.6 101 61 95 67 L104 65 L112 62Z'], ['c2', 'M104 71 L110 66 L118 63 L119.6 66 L112 74 L109 71.6Z'], ['c1', 'M136 71 L130 66 L122 63 L121 66 L128 74 L131 71.6Z'],
          /* nose */
          ['k1', 'M110 52 C110 46.4 130 46.4 130 52 C130 58 126 62 120 62 C114 62 110 58 110 52Z'], ['s3', 'M113 50 C114 48 120 47.6 122 48.6 L120 50.6 L114 51.6Z'], ['k0', pxR(113, 55, 4, 2.6)], ['k0', pxR(123, 55, 4, 2.6)],
          /* brows */
          { at: [0, by], items: [['c4', 'M96 38 C98 28 110 24.6 117 30 L119 37 L114.6 35.4 L113 42 L109.4 36.6 L106 43.4 L103.4 37.4 L98 45Z'], ['c5', 'M100 33 C104 28.4 111 27.6 115 30.6 L108 33 L102 37Z'], ['c2', 'M144 38 C142 28 130 24.6 123 30 L121 37 L125.4 35.4 L127 42 L130.6 36.6 L134 43.4 L136.6 37.4 L142 45Z'], ['c3', 'M126 31 C130 27.6 136 28.6 139 32 L132 33Z']] },
          sudor(st, [[107, 20, 5], [118, 22, 4]], [[99, 48, 6], [139, 48, 5], [120, 24, 5], [104, 22, 5]]),
        ] },
      ];
    },
    nuca: () => [['s1', 'M102 24 L91 12 L82 24 L84 42 L99 36Z'], ['s0', 'M138 24 L149 12 L158 24 L156 42 L141 36Z'], ['s2', 'M97 30 C100 14 140 14 143 30 L145 50 C143 66 134 72 120 72 C106 72 97 66 95 50Z'], ['s3', 'M99 30 C102 18 112 16 120 16 L110 40 L106 66 C99 62 96 56 96 48Z'], ['s1', 'M134 18 C141 22 143 27 143 30 L145 50 C143 66 134 72 124 72 C134 56 136 36 134 18Z'], ['c2', 'M97 62 L92 76 L101 72Z'], ['c1', 'M143 62 L148 76 L139 72Z']],
  },

  /* ---------- a mastiff cross: big, tired, jowls; the line's light blue shirt and a tie pulled loose ---------- */
  mastin: {
    t: 'Mastín grandote', especie: 'perro', hs: 1.08, dy: 4,
    head(st = {}) {
      const mo = st.mo ? 3.6 : 0, shut = st.wince || st.blink || st.baja, lk = (st.look || 0) * 1.4, wy = st.wince ? 2.4 : 0;
      const eye = (cx, s) => [
        ['w1', pxE(cx, 42, 7, 5)],
        shut ? ['k1', pxR(cx - 5, 42.6, 10, 1.9)] : [['k1', pxE(cx, 42.6, 4.4, 3.2)], ['a0', pxE(cx + lk, 42.4, 2.8, 2.6)], ['k0', pxE(cx + lk, 42.4, 1.7, 2.1)], ['c5', pxR(cx + lk - 2, 40.6, 1.6, 1.6)], ['r3', `M${cx - 4.6} 44.6 C${cx - 2} 47.4 ${cx + 2} 47.4 ${cx + 4.6} 44.6 L${cx + 4} 47 C${cx + 2} 49 ${cx - 2} 49 ${cx - 4} 47Z`]],
        [s ? 'w3' : 'w2', `M${cx - 8} ${37 + wy} C${cx - 4} ${33.4 + wy} ${cx + 4} ${33.4 + wy} ${cx + 8} ${38 + wy} L${cx + 7} ${42 + wy * 0.4} C${cx + 3} ${38.6 + wy} ${cx - 3} ${38 + wy} ${cx - 7} ${41 + wy * 0.4}Z`],
      ];
      return [
        { rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 2 : 0], items: [
          ['w3', 'M91 36 C91 20 104 11 120 11 C136 11 149 20 149 36 C152 48 153 60 149 70 C144 79 132 82 120 82 C108 82 96 79 91 70 C87 60 88 48 91 36Z'],
          ['w4', 'M93 36 C94 23 105 14 119 14 L116 30 L104 34 L96 44Z'], ['a4', 'M100 24 C104 18.6 111 16.4 117 16.4 L115 22 L105 27Z'], ['w2', 'M136 14 C145 18 149 27 149 36 C152 48 153 60 149 70 L143 74 L144 52 L140 34Z'], ['w1', 'M146 28 L149 36 C152 48 153 60 149 70 L146 72 L147 50Z'],
          /* ears, small and folded */
          ['k3', 'M98 18 C88 14 78 22 77 36 C78 44 84 46 89 42 C93 36 95 28 98 22Z'], ['w0', 'M98 18 C90 15 82 20 79 29 C85 24 91 23 96 25Z'], ['k2', 'M142 18 C152 14 162 22 163 36 C162 44 156 46 151 42 C147 36 145 28 142 22Z'],
          /* wrinkles of the brow */
          ['w2', 'M106 27 C111 31 117 29 120 26 C123 29 129 31 134 27 L134 29.6 C129 33.4 123 32 120 29 C117 32 111 33.4 106 29.6Z'], ['w2', 'M110 20.4 C116 23.4 124 23.4 130 20.4 L130 22.6 C124 25.6 116 25.6 110 22.6Z'], ['w1', 'M117 31 L119 31 L118.4 42 L116 42Z'], ['w1', 'M123 31 L121 31 L121.6 42 L124 42Z'],
          eye(104, 1), eye(136, 0),
          /* the black mask and the jowls */
          { at: [0, mo * 0.9], items: [['c1', 'M106 72 C110 78 130 78 134 72 C133 82 128 86.6 120 86.6 C112 86.6 107 82 106 72Z'], ['c0', 'M120 78 C126 78 131 76 134 72 C133 82 128 86.6 120 86.6Z']] },
          mo ? ['k0', `M106 70 L134 70 L131 ${74 + mo} C126 ${77 + mo} 114 ${77 + mo} 109 ${74 + mo}Z`] : null, mo ? ['r2', `M114 ${73 + mo * 0.6} L126 ${73 + mo * 0.6} L124 ${75 + mo} L116 ${75 + mo}Z`] : null,
          ['k3', 'M104 49 C110 43 130 43 136 49 C146 56 151 66 148 76 C145 83 135 82 130 76 C127 73 123 70 120 70 C117 70 113 73 110 76 C105 82 95 83 92 76 C89 66 94 56 104 49Z'],
          ['w0', 'M105 50 C108 47 113 46 117 46 L113 58 C110 66 104 73 95 75 C92 67 96 57 105 50Z'], ['s2', 'M103 54 C99 58 96 64 96 69 L100 68 C101 63 104 58 108 55Z'],
          ['k2', 'M136 51 C146 58 150 67 147.6 76 C145 82 136 81 131 76.6 C138 74 139 62 136 51Z'],
          ['c1', 'M98 74 C101 76 105 75 108 72 L109 75 C105 79 100 79 97 77Z'], ['c0', 'M142 74 C139 76 135 75 132 72 L131 75 C135 79 140 79 143 77Z'],
          ['k1', pxR(119, 60, 2, 11)],
          ['k0', 'M107 51 C107 45 133 45 133 51 C133 58 128 62 120 62 C112 62 107 58 107 51Z'], ['s3', 'M110.6 49 C112 46.8 119 46.4 122 47.2 L120 49.6 L112 50.8Z'], ['s1', 'M111 52 C113 50.6 127 50.6 129 52 L127 54 L113 54Z'],
          sudor(st, [[104, 18.6, 6], [120, 15.6, 5]], [[96, 30, 7], [142, 32, 6], [111, 15, 4], [93, 52, 6]]),
        ] },
      ];
    },
    nuca: () => [['k3', 'M98 18 C88 14 78 22 77 36 C78 44 84 46 89 42Z'], ['k2', 'M142 18 C152 14 162 22 163 36 C162 44 156 46 151 42Z'], ['w3', 'M91 36 C91 20 104 12 120 12 C136 12 149 20 149 36 C152 50 150 64 142 72 C132 78 108 78 98 72 C90 64 88 50 91 36Z'], ['w4', 'M93 38 C94 24 105 15 118 15 L106 40 L102 68 C94 62 92 50 93 38Z'], ['w2', 'M138 16 C146 21 149 28 149 36 C152 50 150 64 142 72 C136 75 130 76 124 76 C140 62 142 38 138 16Z']],
  },

  /* ---------- a long face, grey hair combed to the side, clean-shaven ---------- */
  canoso: {
    t: 'Hombre canoso', sexo: 'm', hs: 1.06,
    head(st = {}) {
      const mo = st.mo ? 3.4 : 0, wy = st.wince ? 2 : 0, C = { b: 'c4', k: 'k2', l: 'h2' };
      return [
        { rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 1.6 : 0], items: [
          ['h3', 'M99 40 C93 37 91 46 94 52 C95 57 99 58 101 56Z'], ['h2', 'M99 43 C95 42 95 49 98 53Z'], ['h1', 'M141 40 C147 37 149 46 146 52 C145 57 141 58 139 56Z'],
          ['h3', 'M98 34 C98 19 108 11 121 11 C134 11 143 20 143 35 L143 52 C143 62 140 70 135 77 C131 84 126 88 120 88 C114 88 108 84 104 77 C99 70 98 60 98 50Z'],
          /* light: forehead, cheekbone, jaw */
          ['h4', 'M100 34 C101 22 109 14 120 13 L129 16 L128 31 L112 32 L103 36Z'], ['h5', 'M107 23 C110 19 114 17.6 119 17.6 L119 23 L110 26Z'],
          ['h4', 'M100 49 L112 50 L114 58 L110 66 L103 64Z'], ['h4', 'M107 73 L114 76 L120 82 L119 86 C113 85.6 109 81 107 73Z'],
          /* the side away from the tube */
          ['h2', 'M130 13 C139 16 143 25 143 35 L143 52 C143 62 140 70 135 77 C131 84 126 88 121 88 L127 79 L132 67 L133 58 L129 50 L134 46 L133 32 L136 24Z'],
          ['h1', 'M140 25 L143 35 L143 52 C143 62 140 70 135 77 L132 79 L137 66 L138.4 54 L135.6 47 L138 38Z'],
          /* sockets and bags */
          ['h2', 'M103 37 L116 37 L117 44 L114 48 L105 48 L102 43Z'], ['h1', 'M125 37 L137 37 L138.6 43 L136 48 L127 48 L124 44Z'],
          ['h3', 'M104 46 C107 49 112 49 115 46 L114 48.4 C111 51 107 51 105 49Z'], ['h1', 'M104.6 49.4 C107 51.4 112 51.4 114.6 49 L114 50.8 C111 53 107 53 105 51.2Z'], ['h0', 'M126.6 49 C129 51.2 134 51.2 136.6 49 L136 50.8 C133 52.6 129.6 52.6 127 51Z'],
          ojo(st, 109.6, 42.4, 4.6, C), ojo(st, 131, 42.4, 4.4, C),
          /* pale brows */
          ['s4', `M102 ${37.4 + wy} L106 ${34 + wy} L117 ${34.4 + wy * 1.6} L117 ${37.4 + wy * 1.6} L107 ${36.8 + wy} L103 ${39 + wy}Z`], ['s2', `M124 ${34.4 + wy * 1.6} L134 ${33.6 + wy} L138 ${37 + wy} L137 ${39 + wy} L133 ${36.4 + wy} L124 ${37.4 + wy * 1.6}Z`],
          st.wince ? ['h1', 'M118.4 27 L120 27 L120.4 35 L118.8 35Z M122.4 28 L124 28 L123.4 35 L122 35Z'] : ['h3', pxR(108, 28, 19, 1.5)],
          /* a long straight nose */
          ['h4', 'M118 35 L123 35 L125 50 L117 52Z'], ['h1', 'M123 36 L126 47 L129.6 55 L129 59 L125 59 L125 49Z'],
          ['h3', 'M114 56 C114 52 118 50 121.6 50 C126 50 129.6 53 129.6 56.4 C129.6 59.6 126 60.6 121.6 60.6 C117 60.6 114 59.4 114 56Z'], ['h5', 'M117 53.6 C118.6 52 120.6 51.6 122 52.4 L121 55 L117.6 56Z'], ['h1', 'M125 51.6 C128.4 53 129.6 54.6 129.6 56.4 C129.6 59.6 126 60.6 121.6 60.6 L116 59.4 C119 59.6 124.6 59.6 125 51.6Z'],
          /* the fold from the nose to the mouth */
          ['h2', 'M112.6 58 L114.4 59 L109.4 69 L107.6 68.4Z'], ['h1', 'M131 57 L132.8 59 L135 68.4 L133.2 68.8Z'],
          /* mouth, straight */
          mo ? ['k1', `M112 69.4 L130 69.4 L128 ${71 + mo} C124 ${74 + mo} 118 ${74 + mo} 114 ${71 + mo}Z`] : ['k2', 'M111.6 70 L130.4 70 L129.4 71.8 L112.6 71.8Z'],
          ['h1', 'M113 67.6 C116 66.4 119 66.6 121 67.4 C123 66.6 126 66.4 129 67.6 L130 69.8 L112 69.8Z'], ['h2', `M114 ${72 + mo} L128 ${72 + mo} L125.4 ${75 + mo} L116.6 ${75 + mo}Z`], ['h2', `M115 ${78 + mo * 0.6} C118 ${79.6 + mo * 0.6} 123 ${79.6 + mo * 0.6} 126 ${78 + mo * 0.6} L124 ${80.4 + mo * 0.6} L117 ${80.4 + mo * 0.6}Z`],
          /* grey hair, parted on the right and combed over */
          ['s4', 'M98 46 L95.4 34 C94 20 101 8 115 5.6 C130 3 144 9 146.6 22 L146 36 L142.4 46 L141 34 C139.6 27 136 22.6 131 19.6 C123 24 112 25.4 104.6 23 C101.6 28 101 33 101 38 L100.4 46Z'],
          ['s5', 'M96.6 34 C95.4 21 102 10 115 7.4 C121 6.2 127 6.6 131 8.4 C121 9 110 13 105 20 C101 25 99.6 31 99.4 40Z'], ['s6', 'M100 22 C103 14.6 109 10.6 117 9 C111 12 106 16 103 22Z M108 19 C113 14 121 11.4 129 11 C122 13.6 115 16.6 111 20.6Z'],
          ['s2', 'M134 8.6 C141 11.4 145.6 15.6 146.6 22 L146 36 L142.4 46 L141 34 C139.6 27 136 22.6 131 19.6 C135 17.6 136.6 13 134 8.6Z'], ['s3', 'M104.6 23 C112 25.4 123 24 131 19.6 L128 18 C121 21.4 112 22.4 105.6 20.6Z'],
          sudor(st, [[109, 26.6, 5], [118, 27, 4]], [[104, 29, 6], [137, 31, 5], [114, 25, 4], [101, 50, 5]]),
        ] },
      ];
    },
    nuca: () => [['h3', 'M98 42 C92 39 91 50 96 55Z'], ['h1', 'M142 42 C148 39 149 50 144 55Z'], ['h2', 'M101 56 L139 56 C138 68 134 75 129 78 L111 78 C105 74 102 66 101 56Z'], ['s4', 'M95.4 34 C94 18 103 6 120 5.4 C137 6 147 18 145.6 34 L143 58 C138 66 130 68 120 68 C110 68 102 66 97 58Z'], ['s5', 'M97 34 C96 20 104 8.6 118 7.6 L110 34 L106 62 C101 60.6 99 59 98.4 57Z'], ['s2', 'M138 13 C144 19 146.4 26 145.6 34 L143 58 C140 63 136 65.6 131 67 C139 50 141 30 138 13Z']],
  },
};

/* ---------- Dr. Ibarra: the fox who runs the night shift. White coat, tie, round glasses ---------- */
function ibarraHead(st = {}) {
  const shut = !!st.blink, mo = st.mo ? 2.6 : 0, look = st.look || 0;
  const ear = [['f1', 'M100 32 L95 3 L115 23Z'], ['k2', 'M95 3 L97.4 14 L102.6 10.4Z'], ['c3', 'M101.4 27 L99.6 13 L110 22.6Z'], ['f0', 'M100 32 L96.4 12 L99.6 13 L101.4 27Z']];
  const eye = (cx) => shut ? [['k1', pxR(cx - 4, 42, 8, 1.7)]] : [['k1', pxE(cx + look * 1.4, 42.2, 2.7, 2.3)], { lod: 1.1, items: [['a1', pxE(cx + look * 1.4, 42.4, 2.5, 2)], ['k0', pxE(cx + look * 1.4, 42.5, 1.4, 1.6)], ['c5', pxR(cx + look * 1.4 - 1.5, 41.2, 1, 1)]] }];
  return [
    ear, MIR(ear),
    ['f1', 'M98 34 C98 23 108 18 120 18 C132 18 142 23 142 34 C144 44 150 52 153 58 C145 61 138 66 132 72 C128 77 124 80.6 120 80.6 C116 80.6 112 77 108 72 C102 66 95 61 87 58 C90 52 96 44 98 34Z'],
    ['f2', 'M101 33 C103 23 137 23 139 33 C133 27.6 107 27.6 101 33Z'],
    ['f0', 'M139 30 C143 40 147 50 153 58 C147 60 142 63 138 66 C141 54 141 42 139 30Z'],
    /* white of the cheeks and the jaw */
    ['c5', 'M87 58 C96 56 104 52 110 47 C114 43.6 126 43.6 130 47 C136 52 144 56 153 58 C145 61 138 66 132 72 C128 77 124 80.6 120 80.6 C116 80.6 112 77 108 72 C102 66 95 61 87 58Z'],
    ['c4', 'M122 46 C128 46 134 52 153 58 C145 61 138 66 132 72 C128 77 124 80.6 121 80.6 C127 72 128 58 122 46Z'],
    { at: [0, mo], items: [['c3', 'M110 71 C114 76 126 76 130 71 C128 77 124 80.6 120 80.6 C116 80.6 112 77 110 71Z']] },
    mo ? ['k0', `M112 70 C116 73 124 73 128 70 L127 ${71 + mo} C124 ${74 + mo} 116 ${74 + mo} 113 ${71 + mo}Z`] : null,
    /* the narrow bridge down to the nose */
    ['f2', 'M114.6 33 L125.4 33 L124 57 L116 57Z'], ['f1', 'M121 33 L125.4 33 L124 57 L121.4 57Z'],
    ['k1', 'M115 58 C115 54.6 125 54.6 125 58 C125 62 122 64.4 120 64.4 C118 64.4 115 62 115 58Z'], ['s3', pxR(117, 55.8, 4.4, 1.4)],
    [null, 'M120 64.4 L120 68.4 M112.6 70.6 C116 71.6 118.4 70.4 120 68.4 C121.6 70.4 124 71.6 127.4 70.6', { s: 'k2', w: 1.5 }],
    eye(108), eye(132),
    /* brows that have read too many bad charts */
    ['f0', 'M101.4 36.6 L113.6 39.6 L113.6 41.6 L101.4 39Z'], MIR([['f0', 'M101.4 36.6 L113.6 39.6 L113.6 41.6 L101.4 39Z']]),
    /* glasses */
    [null, pxE(108, 42.6, 6.6, 6), { s: 's5', w: 1.5 }], [null, pxE(132, 42.6, 6.6, 6), { s: 's5', w: 1.5 }], [null, 'M114.6 42 L125.4 42', { s: 's5', w: 1.5 }],
    { lod: 1.1, items: [['c5', 'M103.4 39.4 L106.4 38.4 L104.4 43.4Z', { a: 0.7 }], ['c5', 'M127.4 39.4 L130.4 38.4 L128.4 43.4Z', { a: 0.7 }]] },
  ];
}
const ibarraNuca = () => [['k2', 'M97 34 L94 2 L117 22Z'], ['k2', 'M143 34 L146 2 L123 22Z'], ['f0', 'M98 34 L95.4 14 L117 22Z'], ['f0', 'M142 34 L144.6 14 L123 22Z'],
      ['f1', 'M98 34 C98 22 108 17 120 17 C132 17 142 22 142 34 C145 46 145 58 138 68 C132 76 108 76 102 68 C95 58 95 46 98 34Z'], ['f2', 'M100 33 C103 22 130 20 136 28 C126 25 110 28 104 38Z'], ['f0', 'M139 28 C145 46 145 58 138 68 C134 74 126 75 120 75 C132 66 138 50 134 30Z']];

/* ---------- the night nurse: a capybara in a white tunic and a navy cardigan. Seen at the door ---------- */
function martaHead(st = {}) {
  const shut = !!st.blink, mo = st.mo ? 2.4 : 0;
  const ear = [['w0', pxE(99, 23, 6, 5.6)], ['k3', pxE(99.6, 23.6, 3, 2.8)]];
  const eye = (cx) => shut ? [['k1', pxR(cx - 3.6, 38.4, 7, 1.6)]] : [['k1', pxE(cx, 38.6, 2.5, 2.3)], { lod: 1.1, items: [['c5', pxR(cx - 1.4, 37.4, 1, 1)]] }];
  return [
    ear, MIR(ear),
    ['w2', 'M96 36 C96 23 106 17 120 17 C134 17 144 23 144 36 L146 62 C146 73 136 81 120 81 C104 81 94 73 94 62Z'],
    ['w3', 'M99 34 C101 23 139 23 141 34 C134 28 106 28 99 34Z'],
    ['w1', 'M141 30 L146 62 C146 73 136 81 124 81 C136 74 140 56 139 34Z'],
    /* the cap */
    ['c5', 'M102 22 C108 14 132 14 138 22 L138 27 C130 21.6 110 21.6 102 27Z'], ['c3', 'M124 16.4 C130 17 135 19 138 22 L138 27 C134 24 129 22.4 124 21.8Z'],
    /* the blunt muzzle */
    ['w3', 'M100 48 C104 44 136 44 140 48 L142 64 C142 74 134 80 120 80 C106 80 98 74 98 64Z'], ['w2', 'M126 45 C134 45 138 46 140 48 L142 64 C142 74 134 80 124 80 C134 74 134 56 126 45Z'],
    ['k2', 'M109 54 C109 50 131 50 131 54 L131 60 C131 64 126 66 120 66 C114 66 109 64 109 60Z'], ['k3', pxR(112, 52, 16, 1.6)], ['k0', pxR(112.6, 57, 4, 2.4)], ['k0', pxR(123.4, 57, 4, 2.4)],
    [null, 'M120 66 L120 70 M112 72.6 C116 74 124 74 128 72.6', { s: 'k2', w: 1.5 }],
    mo ? ['k0', `M114 73 L126 73 L125 ${74 + mo} L115 ${74 + mo}Z`] : null,
    eye(103.6), eye(136.4),
  ];
}
const martaNuca = () => [['w0', pxE(99, 23, 6, 5.6)], ['w0', pxE(141, 23, 6, 5.6)], ['w1', 'M96 36 C96 23 106 17 120 17 C134 17 144 23 144 36 L146 62 C146 73 136 81 120 81 C104 81 94 73 94 62Z'], ['w2', 'M98 36 C98 25 108 20 118 20 L116 60 L98 62Z'], ['c5', 'M100 24 C108 13 132 13 140 24 L140 34 C130 28 110 28 100 34Z'], ['c3', 'M124 15.4 C132 16 137 20 140 24 L140 34 C134 30.4 129 29 124 28.6Z']];

/* who, seen from the front or from behind */
function rostro(K, st, atras) {
  const V = RB[K];
  if (!V) return { at: [0, 10], sc: [0.96, 0.96, 120, 84], items: K === 'ibarra' ? (atras ? ibarraNuca() : ibarraHead(st)) : atras ? martaNuca() : martaHead(st) };
  const l = atras ? V.nuca() : V.head(st);
  /* the signs: the skin first, in the tones it was drawn in; then, on the drawn faces (the generated ones place them themselves), what goes on top */
  const tez = V.tezN || 'dibujo', m = SENAL.mapa(st, tez);
  let items = m ? tinte(l, m) : l;
  if (!atras && !V.senales && (st.rub || st.les)) { const { bajo, sobre } = SENAL.encima(st, SENAL.G0, tez, true); items = [...items, ...bajo, ...sobre]; }
  return { at: [0, V.dy == null ? 6 : V.dy], sc: [V.hs || 1, V.hs || 1, 120, 90], items: V.tez ? tinte(items, V.tez) : items };
}
