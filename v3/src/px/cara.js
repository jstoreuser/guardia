/* ================= faces by parts =================
   A face made of the same handful of flat tones as the drawn ones (rostros.js): a base, its light on the left where the tube is,
   its shadow on the right, ink for the eyes. The head's outline, the eyes, brows, nose, mouth, ears, hair, beard and the lines of
   age are each a part with a few numbers; any set of numbers makes a face that answers to the same states as the drawn ones
   (mo, blink, wince, look, baja, sweat, gota, pale). It is drawn in the tones of one skin and then taken to another.
   Box: 240x520, centre x 120, chin near y 86, crown near y 11.
   c: { sexo, edad, tez: claro|medio|moreno|ebano, ancho, mandibula, menton, largo, ojo: { y, sep, w }, ceja: { g, arco }, nariz: { l, a },
        boca: { a, labio }, oreja, pelo: { estilo, color }, barba, anteojos } */
const CARA = (() => {
  const { round } = Math, f1 = (v) => Math.round(v * 10) / 10;
  const cla = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { x = cla((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* a band between two edges, row by row: the polygon of everything between xa(y) and xb(y) */
  const banda = (y0, y1, xa, xb, paso = 1) => {
    const L = [], R = [];
    for (let y = y0; y <= y1 + 1e-6; y += paso) { const a = xa(y), b = xb(y); if (b <= a) continue; L.push(`${f1(a)} ${f1(y)}`); R.push(`${f1(b)} ${f1(y)}`); }
    return L.length < 2 ? 'M0 0Z' : `M${L.join(' L')} L${R.reverse().join(' L')}Z`;
  };
  const poli = (pts) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L')}Z`;
  /* skins: the face is drawn in h, then taken to the person's own */
  const TEZ = {
    claro: { h0: 'v0', h1: 'v1', h2: 'v2', h3: 'v3', h4: 'v4', h5: 'v5' },
    medio: null,
    moreno: { h0: 'k3', h1: 'w0', h2: 'w1', h3: 'w2', h4: 'w3', h5: 'w4' },
    ebano: { h0: 'k2', h1: 'e0', h2: 'e1', h3: 'e2', h4: 'e3', h5: 'e4' },
  };
  const PIEL = { claro: 'rosado', medio: 'humano', moreno: 'miel', ebano: 'ebano' };
  /* hair: dark, base, light */
  const PELO = { negro: ['k1', 'k2', 'k3'], castano: ['k2', 'w0', 'w1'], claro: ['w1', 'w2', 'w3'], rubio: ['a0', 'a1', 'a2'], colorado: ['r1', 'f0', 'f1'], entrecano: ['s0', 's1', 's3'], canoso: ['s2', 's3', 's5'], blanco: ['c2', 'c4', 'c5'] };

  function crea(c) {
    const tz = TEZ[c.tez] !== undefined ? c.tez : 'medio';
    const f = c.sexo === 'f', edad = c.edad || 40, vejez = ss(38, 80, edad);
    const T = 11 + (c.largo || 0) * 1.5, C = 86.5 + (c.largo || 0) * 1.5, hw = 22.5 + (c.ancho || 0) * 2.2 - (f ? 1.3 : 0);
    const jw = hw * (f ? 0.66 : 0.76) * (1 + 0.12 * (c.mandibula || 0)), cw = hw * (f ? 0.28 : 0.36) * (1 + 0.25 * (c.menton || 0));
    const O = { y: 42.4, sep: 11.2, w: f ? 4.7 : 4.5, ...(c.ojo || {}) }, ey = O.y;
    const jawY = C - 13;
    /* half width of the head at each height */
    const w = (y) => {
      if (y <= T) return 0;
      if (y < ey - 5) { const t = (ey - 5 - y) / (ey - 5 - T); return hw * Math.sqrt(Math.max(0, 1 - t * t * t * 0.96 - t * 0.04)); }
      if (y < 54) return hw;
      if (y < jawY) return hw + (jw - hw) * ss(54, jawY, y);
      const t = (y - jawY) / (C - jawY);
      return (cw + (jw - cw) * (1 - t * t)) * Math.sqrt(Math.max(0, 1 - t ** 6));
    };
    const L = (y) => 120 - w(y), R = (y) => 120 + w(y);
    const N = { l: 0, a: 0, ...(c.nariz || {}) }, nb = 53 + N.l * 2.5, na = 4.6 + N.a * 1.4 + (f ? -0.6 : 0);
    const B = { a: 0, labio: f ? 1 : 0, ...(c.boca || {}) }, my = 67.6 + (c.largo || 0) * 0.6, ba = 9.6 + B.a * 1.6 - (f ? 0.8 : 0);
    const Ce = { g: f ? 1.3 : 2.1, arco: f ? 0.8 : 0.2, ...(c.ceja || {}) };
    const P = c.pelo || { estilo: 'corto', color: 'castano' }, PC = PELO[P.color] || PELO.castano;
    const xI = 120 - O.sep - 0.6, xD = 120 + O.sep + 0.6;
    /* ---------- hair: where it begins on the forehead, and what it covers ---------- */
    const linea = { calvo: T + 30, entradas: T + 14, corto: T + 8, raya: T + 7, largo: T + 7, recogido: T + 8, rulos: T + 7, rapado: T + 8 }[P.estilo] ?? T + 8;
    const casco = (g, y1, over = 2.2) => { const k = (ey - 5 - T) / (ey - 5 - T + over), wc = (y) => (y < ey - 5 ? w(T + (y - T + over) * k) * (hw + over) / hw : w(y) + over * ss(y1 + 6, ey - 5, y)); return banda(T - over + 0.6, y1, (y) => 120 - wc(y) - 0.3, (y) => 120 + wc(y) + 0.3); };
    /* her short hair is a bob: a mass round the whole head that falls past the ears to the jaw (to the lobe, later in life),
       part of it behind the face, the locks in front of the ears; not a cap with two strands down the cheeks */
    /* long hair is the same mass, longer: it leaves the jaw instead of following it, lies on the shoulders and ends in points;
       what falls behind the neck is drawn with the nape (nuca), not over the neck */
    const largo = f && P.estilo === 'largo', bob = largo || (f && (P.estilo === 'corto' || P.estilo === 'raya'));
    const yb = largo ? ey + 56 : edad > 58 ? ey + 15 : my - 3, o2 = largo ? 4.2 : 3.6;
    const ow = (y) => (y < ey - 5 ? w(T + (y - T + o2) * ((ey - 5 - T) / (ey - 5 - T + o2))) * (hw + o2) / hw : largo ? hw + o2 + 0.6 + 3.4 * ss(jawY - 6, yb - 10, y) - 2.4 * ss(yb - 8, yb, y) : hw + o2 + 0.6 - 2.6 * ss(yb - 9, yb, y));
    const detras = () => (bob ? [[PC[0], banda(T - o2 + 0.6, largo ? C - 8 : yb, (y) => 120 - ow(y), (y) => 120 + ow(y))]] : []);
    function melena() {
      const [d, b, l] = PC, cara = largo ? (y) => 2.8 - 1.2 * ss(ey, jawY, y) : (y) => 2.6 - 1.2 * ss(ey, yb - 6, y) - 3 * ss(yb - 6, yb, y);
      /* the inner edge of a lock: on the face, then straight down past the chin, and towards the outer edge at the tips */
      const den = (y, s) => { const o = 120 + s * ow(y), e = s < 0 ? (largo ? Math.min(L(y) + cara(y), 104.4) : L(y) + cara(y)) : largo ? Math.max(R(y) - cara(y), 135.6) : R(y) - cara(y); return largo ? e + (o - e) * 0.75 * ss(yb - 14, yb, y) : e; };
      const veta = (s, k) => banda(ey + 4, yb - 4, (y) => { const a = den(y, s), o = 120 + s * ow(y); return a + (o - a) * k - 0.5; }, (y) => { const a = den(y, s), o = 120 + s * ow(y); return a + (o - a) * k + 0.5; });
      return [
        [b, banda(T - o2 + 0.6, linea + 8, (y) => 120 - ow(y), (y) => 120 + ow(y))],
        [b, banda(linea, yb, (y) => 120 - ow(y), (y) => den(y, -1))],
        [d, banda(linea, yb, (y) => den(y, 1), (y) => 120 + ow(y))],
        [d, banda(T - o2, ey, (y) => 120 + w(y) * 0.5, (y) => 120 + ow(y))],
        [l, banda(T - o2 * 0.6, ey + 6, (y) => 120 - ow(y) + 1.4, (y) => 120 - ow(y) + 3 - ss(ey - 2, ey + 6, y) * 1.6)],
        [l, banda(T - o2 * 0.5, T + 4, (y) => 108 - (y - T) * 0.5, (y) => 118 - (y - T) * 0.8)],
        ...(largo ? [[d, veta(-1, 0.45)], [l, veta(-1, 0.2)], [PC[1], veta(1, 0.5)]] : []),
        /* the fringe: swept to one side on the short; parted in the middle and drawn back on the long */
        ...(largo ? [
          [b, `M${f1(L(T + 16))} ${T + 18} C${110} ${T + 6} ${116} ${T + 2} ${120} ${T + 1.4} L${120} ${T - 1} L${f1(L(T + 2))} ${T + 1}Z`],
          [d, `M${f1(R(T + 16))} ${T + 18} C${130} ${T + 6} ${124} ${T + 2} ${120} ${T + 1.4} L${120} ${T - 1} L${f1(R(T + 2))} ${T + 1}Z`],
        ] : [
          [b, `M${f1(L(T + 20) - 0.6)} ${T + 21} C${110} ${T + 9} ${122} ${T + 6} ${f1(R(T + 7) + 0.6)} ${T + 7} L${f1(R(T + 2))} ${T + 1} L${f1(L(T + 2))} ${T + 1}Z`],
          [d, `M${f1(R(T + 7) + 0.6)} ${T + 7} C${126} ${T + 7} ${131} ${T + 9} ${f1(R(T + 14))} ${T + 14} L${f1(R(T + 6) + 0.6)} ${T + 4}Z`],
          [l, `M${f1(L(T + 14))} ${T + 13} C${112} ${T + 6} ${118} ${T + 4} ${124} ${T + 3.4} L${118} ${T + 6.4} C${113} ${T + 8} ${110} ${T + 12} ${f1(L(T + 16) + 1)} ${T + 17}Z`],
        ]),
      ];
    }
    function pelo(st, atras) {
      const [d, b, l] = PC, it = [];
      if (bob) return melena();
      if (P.estilo === 'calvo' || P.estilo === 'entradas') {
        /* what is left: a ring over the ears and round the back */
        const lado = (s) => banda(ey - 14, ey + 6, (y) => (s < 0 ? L(y) - 1.6 : R(y) - 3.2 - (y - ey + 14) * 0.08), (y) => (s < 0 ? L(y) + 3.2 + (y - ey + 14) * 0.08 : R(y) + 1.6));
        it.push([b, lado(-1)], [d, lado(1)], [l, banda(ey - 13, ey - 6, (y) => L(y) - 1, (y) => L(y) + 1.4)]);
        if (P.estilo === 'entradas') it.push([b, `M${110} ${T - 0.8} C${114} ${T - 2.2} ${126} ${T - 2.2} ${130} ${T - 0.8} L${127} ${T + 6} C${123} ${T + 3.8} ${117} ${T + 3.8} ${113} ${T + 6}Z`], [l, `M${112} ${T - 0.2} C${115} ${T - 1.6} ${120} ${T - 1.8} ${123} ${T - 1.4} L${118} ${T + 2.8} L${113} ${T + 4}Z`]);
        return it;
      }
      if (P.estilo === 'largo') {
        /* falls behind the face to the shoulders */
        const cae = (s) => banda(ey - 6, ey + 58, (y) => (s < 0 ? L(Math.min(y, 70)) - 4 - ss(ey, ey + 40, y) * 4 : R(Math.min(y, 70)) - 5), (y) => (s < 0 ? L(Math.min(y, 70)) + 5 : R(Math.min(y, 70)) + 4 + ss(ey, ey + 40, y) * 4));
        if (!atras) it.push([d, cae(-1)], [d, cae(1)], [b, banda(ey - 4, ey + 54, (y) => L(Math.min(y, 70)) - 3.6 - ss(ey, ey + 40, y) * 3.6, (y) => L(Math.min(y, 70)) - 0.6)]);
      }
      if (P.estilo === 'recogido') it.push([d, `M${120 - 9} ${T - 6} C${120 - 9} ${T - 14} ${120 + 9} ${T - 14} ${120 + 9} ${T - 6} C${120 + 9} ${T - 1} ${120 - 9} ${T - 1} ${120 - 9} ${T - 6}Z`], [b, `M${120 - 7} ${T - 7} C${120 - 6} ${T - 12} ${120 + 2} ${T - 13} ${120 + 4} ${T - 10} L${120 - 3} ${T - 5}Z`]);
      const gr = P.estilo === 'rulos' ? 4.2 : P.estilo === 'rapado' ? 0.7 : P.estilo === 'largo' ? 2.6 : 2;
      it.push([b, casco(gr, linea + 8, gr)]);
      /* sideburns down to the ear, and the light and the shadow of the mass */
      /* on her the hair goes back over the ear instead: the strand thins out at the top of the ear */
      const sb = f ? ey - 3 : ey + 6, an = (y) => (f ? 2.4 * (1 - ss(linea + 4, sb, y)) : 2.4);
      it.push([b, banda(linea, sb, (y) => L(y) - gr * 0.6, (y) => L(y) + an(y))], [d, banda(linea, sb, (y) => R(y) - an(y), (y) => R(y) + gr * 0.6)]);
      it.push([d, banda(T - gr, linea + 8, (y) => 120 + w(y) * 0.55, (y) => R(y) + gr * ss(linea + 14, T, y) + 0.4)]);
      it.push([l, banda(T - gr * 0.6, T + 6, (y) => L(y) - gr * 0.4 * ss(T + 12, T, y) + 1.4, (y) => 120 - 2 - (y - T) * 0.6)]);
      if (P.estilo === 'rulos') for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + i * 0.112), x = 120 - Math.cos(a) * (hw + 2.6), y = T + 13 - Math.sin(a) * 15; it.push([i < 4 ? l : i > 6 ? d : b, `M${f1(x - 3)} ${f1(y)} C${f1(x - 3)} ${f1(y - 4)} ${f1(x + 3)} ${f1(y - 4)} ${f1(x + 3)} ${f1(y)} C${f1(x + 3)} ${f1(y + 3)} ${f1(x - 3)} ${f1(y + 3)} ${f1(x - 3)} ${f1(y)}Z`]); }
      if (!atras) {
        /* the edge on the forehead */
        if (P.estilo === 'raya') it.push([b, `M${L(linea) - 0.4} ${linea + 3} C${112} ${linea - 3} ${122} ${linea - 4} ${R(linea - 2) + 0.6} ${linea - 2} L${R(linea)} ${linea + 1} C${124} ${linea - 1} ${114} ${linea + 1} ${L(linea + 6)} ${linea + 8}Z`], [l, `M${L(linea)} ${linea + 1} C${110} ${linea - 3} ${116} ${linea - 3.6} ${122} ${linea - 3.4} L${114} ${linea - 0.6}Z`]);
        else if (P.estilo === 'largo') it.push([b, `M${L(linea)} ${linea + 6} C${108} ${linea - 2} ${124} ${linea - 3} ${R(linea)} ${linea + 4} L${R(linea)} ${linea} C${124} ${linea - 5} ${110} ${linea - 5} ${L(linea)} ${linea}Z`]);
        else it.push([b, banda(linea - 2, linea + 1, (y) => L(y) + 1, (y) => R(y) - 1)]);
      }
      return it;
    }
    function barba(st, mo) {
      const t = c.barba, [d, b, l] = PC, it = [];
      if (!t) return it;
      /* where the face turns from the light: left of it the lit tone, right of it the shaded one */
      const giro = (y) => 120 + w(y) * 0.22;
      const dos = (y0, y1, xa, xb, cl, cs) => { it.push([cl, banda(y0, y1, xa, (y) => Math.min(xb(y), giro(y)))], [cs, banda(y0, y1, (y) => Math.max(xa(y), giro(y)), xb)]); };
      /* the lower face below a line from under the ear (yA) to the corners of the mouth: the sides close in until they meet under the lip */
      const yM = my + 3.4, lado = (yA, y) => ss(yA, yM, y) ** 1.2;
      const zona = (yA, yB, ex, cl, cs) => {
        dos(yA, yM, (y) => L(y) - ex(y), (y) => L(y) + (120 - ba - L(y)) * lado(yA, y) + 1.6, cl, cs);
        dos(yA, yM, (y) => R(y) - (R(y) - 120 - ba) * lado(yA, y) - 1.6, (y) => R(y) + ex(y), cl, cs);
        dos(yM, yB, (y) => 120 - Math.min(w(Math.min(y, C)), 99) - ex(y), (y) => 120 + Math.min(w(Math.min(y, C)), 99) + ex(y), cl, cs);
      };
      if (t === 'sombra') {
        /* a day without shaving: the jaw a shade darker than the skin, never a colour of its own; a trace over the lip */
        const [cl, cs] = { claro: ['qb1', 'qb2'], moreno: ['qb5', 'qb6'], ebano: ['qb7', 'qb8'] }[tz] || ['qb3', 'qb4'];
        zona(ey + 13, C - 0.2, () => -0.4, cl, cs);
        it.push([cl, poli([[120 - ba * 0.75, my - 3], [120 + ba * 0.75, my - 3], [120 + ba * 0.6, my - 1.2], [120 - ba * 0.6, my - 1.2]])]);
      }
      if (t === 'barba') {
        /* a full beard: from the sideburns down, a little out from the jaw, rounded under the chin; the moustache joins it */
        const fuera = (y) => 1.4 * ss(ey + 8, ey + 20, y), fondo = C + 3.2;
        const ext = (y) => (y <= C - 4 ? fuera(y) : fuera(y) - Math.min(w(C), 99) * (1 - Math.sqrt(Math.max(0, 1 - ((y - C + 4) / (fondo - C + 4)) ** 2))));
        zona(ey + 7, fondo, ext, b, d);
        it.push([l, banda(ey + 12, C - 1, (y) => L(y) - fuera(y) + 0.6, (y) => L(y) - fuera(y) + 2.2)]);
        it.push([l, banda(yM + 1, C - 2, (y) => 120 - ba * 0.9, (y) => 120 - ba * 0.5)]);
      }
      if (t === 'candado') {
        /* a goatee: round the mouth and down to the chin, rounded at the bottom */
        const gw = (y) => ba * 1.12 * (y > C - 5 ? Math.sqrt(Math.max(0, 1 - ((y - C + 5) / 5.8) ** 2)) : 1);
        dos(my - 1, C + 0.8, (y) => 120 - gw(y), (y) => 120 + gw(y), b, d);
        it.push([l, banda(my, C - 1, (y) => 120 - gw(y) + 0.5, (y) => 120 - gw(y) + 1.8)]);
      }
      if (t === 'bigote' || t === 'barba' || t === 'candado') {
        it.push([b, `M${120 - ba * 1.4} ${my + 1} C${120 - ba} ${my - 5} ${120 - 3} ${my - 7} ${120 + 0.6} ${my - 5.6} C${120 + 4} ${my - 7} ${120 + ba} ${my - 5} ${120 + ba * 1.4} ${my + 1} C${120 + ba * 0.6} ${my + 0.6} ${120 + 3} ${my - 1} ${120 + 0.6} ${my - 1.4} C${120 - 3} ${my - 1} ${120 - ba * 0.6} ${my + 0.6} ${120 - ba * 1.4} ${my + 1}Z`]);
        it.push([l, `M${120 - ba * 1.2} ${my - 0.6} C${120 - ba * 0.8} ${my - 4.6} ${120 - 3} ${my - 5.8} ${120 - 0.6} ${my - 5} L${120 - 1.4} ${my - 3} C${120 - 4} ${my - 3.4} ${120 - ba * 0.7} ${my - 2} ${120 - ba * 1.1} ${my}Z`], [d, `M${120 + 4} ${my - 5.6} C${120 + ba * 0.9} ${my - 4.6} ${120 + ba * 1.3} ${my - 1} ${120 + ba * 1.4} ${my + 1} L${120 + 3} ${my - 1.2}Z`]);
      }
      return it;
    }
    function head(st = {}) {
      const mo = st.mo ? 3 : 0, wy = st.wince ? 2 : 0, K = { b: f ? 'c5' : 'c4', k: 'k1', l: 'h2' }, lb = SENAL.labio(st, tz, 'h2');
      const sen = SENAL.encima(st, { xI, xD, ey, o: O.w, my, ba, T, C, cara: banda(T, C, L, R) }, tz);
      const ar = Ce.arco * 1.6, cg = Ce.g, ceja = PC[0] === 'c2' ? 's2' : PC[0];
      const o = O.w;
      const items = [
        ...detras(),
        /* ears */
        ['h3', `M${L(ey) + 1} ${ey - 3} C${L(ey) - 6} ${ey - 6} ${L(ey) - 8} ${ey + 6} ${L(ey) - 3} ${ey + 13} C${L(ey) - 1} ${ey + 16} ${L(ey) + 2} ${ey + 15} ${L(ey) + 2} ${ey + 12}Z`], ['h2', `M${L(ey)} ${ey} C${L(ey) - 4} ${ey - 1} ${L(ey) - 4} ${ey + 6} ${L(ey) - 1} ${ey + 10}Z`],
        ['h1', `M${R(ey) - 1} ${ey - 3} C${R(ey) + 6} ${ey - 6} ${R(ey) + 8} ${ey + 6} ${R(ey) + 3} ${ey + 13} C${R(ey) + 1} ${ey + 16} ${R(ey) - 2} ${ey + 15} ${R(ey) - 2} ${ey + 12}Z`], ['h0', `M${R(ey)} ${ey} C${R(ey) + 4} ${ey - 1} ${R(ey) + 4} ${ey + 6} ${R(ey) + 1} ${ey + 10}Z`],
        /* the head, its light and its shadow */
        ['h3', banda(T, C, L, R)],
        ['h4', banda(T + 2, 58, (y) => L(y) + 1.2, (y) => (y < ey - 5 ? 121 - (y - T) * 0.15 : 112 - (y - ey + 5) * 0.12))],
        ['h5', banda(T + 4, T + 11, (y) => L(y) + 4, (y) => 116 - (y - T - 4) * 0.4)],
        ['h4', poli([[L(50) + 1.5, 49], [112, 50], [113.5, 56], [107, 61], [L(60) + 1.4, 59]])],
        ['h2', banda(T + 1, C, (y) => 120 + w(y) * (y < ey ? 0.42 : 0.5) + (y > jawY ? -w(y) * 0.2 : 0), R)],
        ['h1', banda(T + 10, C - 2, (y) => 120 + w(y) * 0.8, R)],
        ['h2', banda(C - 4.6, C, (y) => 120 - w(y) * 0.7, (y) => 120 + w(y) * 0.7)],
        ['h4', poli([[117, C - 8], [123, C - 8.4], [122.4, C - 5.4], [117.4, C - 5]])],
        /* sockets: deeper and with bags as the years go */
        ['h2', poli([[xI - o - 2.6, ey - 5], [xI + o + 1.4, ey - 5.2], [xI + o + 2.2, ey + 1.6], [xI + o - 0.4, ey + 5 + vejez * 1.6], [xI - o, ey + 5 + vejez * 1.2], [xI - o - 3, ey + 0.6]])],
        ['h1', poli([[xD - o - 1.4, ey - 5.2], [xD + o + 2.6, ey - 5], [xD + o + 3, ey + 0.6], [xD + o, ey + 5 + vejez * 1.2], [xD - o + 0.4, ey + 5 + vejez * 1.6], [xD - o - 2.2, ey + 1.6]])],
        vejez > 0.25 ? [['h1', `M${xI - o + 0.6} ${ey + 4.4} C${xI - 1} ${ey + 6.6 + vejez * 1.4} ${xI + 2} ${ey + 6.6 + vejez * 1.4} ${xI + o} ${ey + 4}L${xI + o - 0.4} ${ey + 5.6} C${xI + 1} ${ey + 8 + vejez * 1.4} ${xI - 2} ${ey + 8 + vejez * 1.4} ${xI - o + 0.8} ${ey + 5.8}Z`], ['h0', `M${xD - o} ${ey + 4} C${xD - 2} ${ey + 6.6 + vejez * 1.4} ${xD + 1} ${ey + 6.6 + vejez * 1.4} ${xD + o - 0.6} ${ey + 4.4}L${xD + o - 0.8} ${ey + 5.8} C${xD + 2} ${ey + 8 + vejez * 1.4} ${xD - 1} ${ey + 8 + vejez * 1.4} ${xD - o + 0.4} ${ey + 5.6}Z`]] : null,
        ...sen.bajo,
        /* an eye a bruise has swollen stays half shut, under a purple lid */
        ojo(sen.hinchado.der ? { ...st, baja: 1 } : st, xI, ey, o, sen.hinchado.der ? { ...K, l: 'qh1' } : K), ojo(sen.hinchado.izq ? { ...st, baja: 1 } : st, xD, ey, o * 0.96, sen.hinchado.izq ? { ...K, l: 'qh1' } : K),
        f ? [['k1', `M${xI - o - 1} ${ey - 0.4} L${xI - o - 2.4} ${ey - 2} L${xI - o + 0.4} ${ey - 1.4}Z`], ['k1', `M${xD + o + 1} ${ey - 0.4} L${xD + o + 2.4} ${ey - 2} L${xD + o - 0.4} ${ey - 1.4}Z`]] : null,
        /* brows: thick and straight on him, a thin arch on her; pain draws them down and together */
        [ceja, `M${xI - o - 3} ${ey - 5 + wy - ar * 0.3} C${xI - 2} ${ey - 8 - ar + wy} ${xI + 2} ${ey - 8 - ar + wy * 1.4} ${xI + o + 2} ${ey - 6.4 + wy * 1.8} L${xI + o + 2} ${ey - 6.4 + cg + wy * 1.8} C${xI + 2} ${ey - 8 - ar + cg + wy * 1.4} ${xI - 2} ${ey - 8 - ar + cg * 0.9 + wy} ${xI - o - 2.6} ${ey - 5 + cg * 0.6 + wy - ar * 0.3}Z`],
        [PC[0] === 'c2' ? 's1' : 'k2', `M${xD - o - 2} ${ey - 6.4 + wy * 1.8} C${xD - 2} ${ey - 8 - ar + wy * 1.4} ${xD + 2} ${ey - 8 - ar + wy} ${xD + o + 3} ${ey - 5 + wy - ar * 0.3} L${xD + o + 2.6} ${ey - 5 + cg * 0.6 + wy - ar * 0.3} C${xD + 2} ${ey - 8 - ar + cg * 0.9 + wy} ${xD - 2} ${ey - 8 - ar + cg + wy * 1.4} ${xD - o - 2} ${ey - 6.4 + cg + wy * 1.8}Z`],
        st.wince ? ['h1', 'M118.4 27 L120 27 L120.4 35 L118.8 35Z M122.4 28 L124 28 L123.4 35 L122 35Z'] : vejez > 0.4 ? [['h2', `M${108} ${T + 9} L${132} ${T + 9.6} L${132} ${T + 10.8} L${108} ${T + 10.2}Z`], vejez > 0.65 ? ['h2', `M${110} ${T + 13.6} L${130} ${T + 14} L${130} ${T + 15.1} L${110} ${T + 14.8}Z`] : null] : null,
        /* the nose: bridge in the light, the side away from it dark, the tip and the wings */
        ['h4', poli([[118, ey - 7], [122.6, ey - 7], [121.4 + na * 0.2, nb - 3], [116.6 - na * 0.2, nb - 1.6]])],
        ['h1', poli([[123, ey - 6], [124.4, nb - 6], [120 + na + 1.2, nb + 0.4], [120 + na, nb + 4], [124.4, nb + 4], [123.6, nb - 4]])],
        ['h3', `M${120 - na} ${nb + 1.6} C${120 - na} ${nb - 2} ${120 - 1} ${nb - 4} ${120 + 1.6} ${nb - 4} C${120 + na} ${nb - 4} ${120 + na + 1} ${nb - 1} ${120 + na + 1} ${nb + 1.6} C${120 + na + 1} ${nb + 4.6} ${120 + 2} ${nb + 5.6} ${120} ${nb + 5.6} C${120 - na * 0.6} ${nb + 5.6} ${120 - na} ${nb + 4} ${120 - na} ${nb + 1.6}Z`],
        ['h5', poli([[117.4, nb - 2.6], [120.6, nb - 3], [120, nb], [117, nb + 0.6]])],
        ['h1', `M${120 + na * 0.4} ${nb - 1} C${120 + na + 0.6} ${nb} ${120 + na + 1} ${nb + 1.6} ${120 + na + 1} ${nb + 2} C${120 + na + 1} ${nb + 4.6} ${120 + 2} ${nb + 5.6} ${120} ${nb + 5.6} L${120 - na * 0.7} ${nb + 4.4} C${120 - 1} ${nb + 4.6} ${120 + na * 0.6} ${nb + 4} ${120 + na * 0.6} ${nb + 1}Z`],
        ['k2', poli([[120 - na * 0.7, nb + 3.6], [120 - na * 0.2, nb + 3.6], [120 - na * 0.2, nb + 5], [120 - na * 0.7, nb + 5]])], ['k2', poli([[120 + na * 0.3, nb + 3.6], [120 + na * 0.8, nb + 3.6], [120 + na * 0.8, nb + 5], [120 + na * 0.3, nb + 5]])],
        /* the lines from the nose to the mouth come with the years */
        vejez > 0.3 ? [['h2', poli([[120 - na - 0.6, nb + 2], [120 - na - 1.6, nb + 2.4], [120 - ba - 1.8, my + 1 + vejez * 3], [120 - ba - 0.8, my + 1 + vejez * 3]])], ['h1', poli([[120 + na + 1.2, nb + 2], [120 + na + 2.2, nb + 2.4], [120 + ba + 2.2, my + 1 + vejez * 3], [120 + ba + 1.2, my + 1 + vejez * 3]])]] : null,
        vejez > 0.5 ? ['h2', `M${L(jawY) + 2} ${jawY - 2} C${L(jawY) + 3} ${jawY + 4} ${L(jawY) + 5} ${jawY + 7} ${L(jawY) + 8} ${jawY + 8} L${L(jawY) + 7} ${jawY + 9.4} C${L(jawY) + 3.6} ${jawY + 8} ${L(jawY) + 1.6} ${jawY + 5} ${L(jawY) + 0.8} ${jawY - 1}Z`] : null,
        /* the beard, and over it the mouth, which always shows */
        ...barba(st, mo),
        /* the mouth */
        B.labio > 0.5 || f ? [lb, `M${120 - ba} ${my} C${120 - ba * 0.5} ${my - 2.2 - B.labio * 0.6} ${120 - 1} ${my - 2.6 - B.labio * 0.6} ${120} ${my - 1.8 - B.labio * 0.6} C${120 + 1} ${my - 2.6 - B.labio * 0.6} ${120 + ba * 0.5} ${my - 2.2 - B.labio * 0.6} ${120 + ba} ${my}Z`] : null,
        mo ? ['k1', `M${120 - ba} ${my} L${120 + ba} ${my} L${120 + ba * 0.8} ${my + 2 + mo} C${120 + ba * 0.4} ${my + 4 + mo} ${120 - ba * 0.4} ${my + 4 + mo} ${120 - ba * 0.8} ${my + 2 + mo}Z`] : ['k2', `M${120 - ba} ${my + 0.6} C${120 - ba * 0.4} ${my - 0.2} ${120 + ba * 0.4} ${my - 0.2} ${120 + ba} ${my + 0.6} L${120 + ba - 0.6} ${my + 1.8} C${120 + ba * 0.4} ${my + 1.2} ${120 - ba * 0.4} ${my + 1.2} ${120 - ba + 0.6} ${my + 1.8}Z`],
        mo ? ['c4', poli([[120 - ba * 0.6, my + 0.2], [120 + ba * 0.6, my + 0.2], [120 + ba * 0.5, my + 1.4], [120 - ba * 0.5, my + 1.4]])] : null,
        [lb, `M${120 - ba * 0.8} ${my + 1.6 + mo} L${120 + ba * 0.8} ${my + 1.6 + mo} C${120 + ba * 0.5} ${my + 4 + B.labio * 0.8 + mo} ${120 - ba * 0.5} ${my + 4 + B.labio * 0.8 + mo} ${120 - ba * 0.8} ${my + 1.6 + mo}Z`],
        f ? ['h4', poli([[120 - ba * 0.5, my + 2.4 + mo], [120 - 1, my + 2.4 + mo], [120 - 1.4, my + 3.4 + mo], [120 - ba * 0.4, my + 3.2 + mo]])] : null,
        ...sen.sobre,
        ...pelo(st, false),
        c.anteojos ? [['k1', `M${xI - o - 3} ${ey - 4} L${xI + o + 2.4} ${ey - 4} L${xI + o + 2} ${ey + 4} L${xI - o - 2.6} ${ey + 4}Z M${xI - o - 1.8} ${ey - 2.8} L${xI - o - 1.6} ${ey + 2.8} L${xI + o + 1} ${ey + 2.8} L${xI + o + 1.2} ${ey - 2.8}Z`], ['k1', `M${xD - o - 2.4} ${ey - 4} L${xD + o + 3} ${ey - 4} L${xD + o + 2.6} ${ey + 4} L${xD - o - 2} ${ey + 4}Z M${xD - o - 1.2} ${ey - 2.8} L${xD - o - 1} ${ey + 2.8} L${xD + o + 1.6} ${ey + 2.8} L${xD + o + 1.8} ${ey - 2.8}Z`], ['k1', poli([[xI + o + 2, ey - 3], [xD - o - 2, ey - 3], [xD - o - 2, ey - 1.8], [xI + o + 2, ey - 1.8]])], ['c5', poli([[xI - o, ey - 2.4], [xI - o + 1.6, ey - 2.4], [xI - o + 0.4, ey], [xI - o - 1, ey]])]] : null,
        sudor(st, [[108, T + 9, 5], [117, T + 14, 4]], [[104, T + 16, 6], [138, T + 20, 5], [114, T + 12, 4], [L(50) + 2, 50, 5]]),
      ];
      return [{ rot: [st.wince ? 3 : 0, 120, 84], at: [0, st.wince ? 1.6 : 0], items }];
    }
    const nuca = () => [['h3', banda(T, C - 6, L, R)], ['h2', banda(T, C - 6, (y) => 120 + w(y) * 0.3, R)], ...(P.estilo === 'calvo' ? [] : [[PC[1], banda(T - 2.4, P.estilo === 'entradas' ? ey + 8 : bob ? yb : ey + 16, (y) => L(y) - 2, (y) => R(y) + 2)], [PC[0], banda(T - 2, ey + 16, (y) => 120 + w(y) * 0.4, (y) => R(y) + 2)]]), ...(P.estilo === 'largo' ? [[PC[1], banda(ey, ey + 58, (y) => L(Math.min(y, 70)) - 4, (y) => R(Math.min(y, 70)) + 4)], [PC[0], banda(ey, ey + 58, (y) => 122, (y) => R(Math.min(y, 70)) + 4)]] : []), ...(P.estilo === 'recogido' ? [[PC[0], `M${111} ${T + 22} C${111} ${T + 14} ${129} ${T + 14} ${129} ${T + 22} C${129} ${T + 29} ${111} ${T + 29} ${111} ${T + 22}Z`]] : [])];
    return { t: c.t || 'Paciente', hs: f ? 0.95 : 1.02, tez: TEZ[tz], tezN: tz, senales: true, piel: PIEL[tz], head, nuca };
  }
  return { crea, TEZ, PIEL, PELO };
})();
