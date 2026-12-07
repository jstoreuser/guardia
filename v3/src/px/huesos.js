/* ================= bones =================
   One humanoid skeleton and one reader of animation packs. Any clip made for a humanoid (glTF/GLB or BVH) becomes the same
   thing: for every frame, how far each bone turned away from a T pose, facing the viewer. Nothing about the size or the
   bone names of the original survives, so one clip moves every character.
   Axes: x to the character's left, y up, z to where the character looks. Quaternions are [x, y, z, w].
   This file touches neither the page nor the canvas: the packer (anim.mjs) and the tests load it too. */
const HUESOS = (() => {
  /* ---------- maths ---------- */
  const mul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
  const rot = (q, v) => {
    const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  };
  const len = (v) => Math.hypot(...v), uni = (v) => { const l = len(v) || 1; return v.map((x) => x / l); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const eje = (a, g) => { const r = g * Math.PI / 360, s = Math.sin(r), u = uni(a); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(r)]; };
  /* the shortest turn that takes direction a to direction b */
  const entre = (a, b) => {
    a = uni(a); b = uni(b);
    const d = dot(a, b);
    if (d < -0.9999) return eje(Math.abs(a[0]) < 0.9 ? cruz(a, [1, 0, 0]) : cruz(a, [0, 1, 0]), 180);
    return uni([...cruz(a, b), 1 + d]);
  };
  const slerp = (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    const s = d < 0 ? -1 : 1;
    d *= s;
    if (d > 0.9995) return uni(a.map((x, i) => x + (b[i] * s - x) * t));
    const o = Math.acos(d), k = Math.sin(o), p = Math.sin((1 - t) * o) / k, q = Math.sin(t * o) / k * s;
    return a.map((x, i) => x * p + b[i] * q);
  };
  const deMatriz = (m) => { /* column major 4x4, scale removed */
    const c = [0, 4, 8].map((o) => uni([m[o], m[o + 1], m[o + 2]])), [[a, b, d], [e, f, g], [h, i, j]] = c, t = a + f + j;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(g - i) / s, (h - d) / s, (b - e) / s, s / 4]; }
    if (a > f && a > j) { const s = Math.sqrt(1 + a - f - j) * 2; return [s / 4, (e + b) / s, (h + d) / s, (g - i) / s]; }
    if (f > j) { const s = Math.sqrt(1 + f - a - j) * 2; return [(e + b) / s, s / 4, (i + g) / s, (h - d) / s]; }
    const s = Math.sqrt(1 + j - a - f) * 2; return [(h + d) / s, (i + g) / s, s / 4, (b - e) / s];
  };
  const matriz = (t, q, s) => {
    const [x, y, z, w] = q;
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1];
  };
  const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

  /* ---------- the skeleton ---------- */
  const NOM = ['cadera', 'lumbar', 'pecho', 'cuello', 'cabeza', 'claviI', 'brazoI', 'antebI', 'manoI', 'claviD', 'brazoD', 'antebD', 'manoD', 'musloI', 'piernaI', 'pieI', 'dedosI', 'musloD', 'piernaD', 'pieD', 'dedosD'];
  const IX = Object.fromEntries(NOM.map((n, i) => [n, i]));
  const PADRE = { lumbar: 'cadera', pecho: 'lumbar', cuello: 'pecho', cabeza: 'cuello', claviI: 'pecho', brazoI: 'claviI', antebI: 'brazoI', manoI: 'antebI', claviD: 'pecho', brazoD: 'claviD', antebD: 'brazoD', manoD: 'antebD', musloI: 'cadera', piernaI: 'musloI', pieI: 'piernaI', dedosI: 'pieI', musloD: 'cadera', piernaD: 'musloD', pieD: 'piernaD', dedosD: 'pieD' };
  /* limbs: where they point in a T pose, and the joint that says where they point in somebody else's rest pose */
  const TE = { brazoI: ['antebI', [1, 0, 0]], antebI: ['manoI', [1, 0, 0]], brazoD: ['antebD', [-1, 0, 0]], antebD: ['manoD', [-1, 0, 0]], musloI: ['piernaI', [0, -1, 0]], piernaI: ['pieI', [0, -1, 0]], musloD: ['piernaD', [0, -1, 0]], piernaD: ['pieD', [0, -1, 0]] };
  const alinea = (n, dirs) => { const k = n === 'manoI' ? 'antebI' : n === 'manoD' ? 'antebD' : n; return TE[k] ? entre(TE[k][1], dirs[k]) : [0, 0, 0, 1]; };

  /* ---------- somebody else's names ----------
     Mixamo "mixamorig:LeftForeArm", Unreal and Quaternius "lowerarm_l", Rigify "DEF-forearm.L", KayKit "lowerarm.l",
     CMU and most BVH files "LeftForeArm", "lForeArm", "LeftLowLeg", "LHipJoint"... */
  function ranura(nombre) {
    let s = nombre.replace(/^.*[:|]/, '').replace(/^(mixamorig\d*|DEF|ORG|Bip\d*|CC_Base|bip_?\d*|Armature|J_Bip_[CLR])[-_ ]?/i, (m) => (/J_Bip_([LR])/i.test(m) ? m.match(/J_Bip_([LR])/i)[1] + '_' : ''));
    if (/leaf|_end|end$|nub|twist|roll|ik|pole|target|ctrl|index|middle|ring|pinky|little|thumb|finger|eye|jaw|hipjoint|metacarp|palm|slot|weapon/i.test(s) && !/^(left|right)?lowarm$/i.test(s)) return null;
    let lado = '';
    s = s.replace(/^(left|right)/i, (m) => { lado = m[0].toUpperCase(); return ''; });
    if (!lado) s = s.replace(/[._\- ]([lr])(?=$|[._\- \d])/i, (m, c) => { lado = c.toUpperCase(); return ''; }).replace(/^([lr])[_ .-]/i, (m, c) => { if (!lado) lado = c.toUpperCase(); return ''; });
    if (!lado) s = s.replace(/(left|right)$/i, (m) => { lado = m[0].toUpperCase(); return ''; }).replace(/^([lr])(?=[A-Z])/, (m, c) => { lado = c.toUpperCase(); return ''; });
    s = s.replace(/[^a-z0-9]/gi, '').toLowerCase();
    const I = lado === 'L' ? 'I' : lado === 'R' ? 'D' : '';
    if (!I) {
      if (/^(hips?|pelvis|root?hips?)$/.test(s)) return 'cadera';
      if (/^(spine|chest|upperchest|torso|abdomen|lowerback)\d*$/.test(s)) return 'columna';
      if (/^neck\d*$/.test(s)) return 'cuello';
      return s === 'head' ? 'cabeza' : null;
    }
    if (/^(clavicle|collar|shoulder)$/.test(s)) return 'clavi' + I;
    if (/^(upperarm|uparm|arm|shldr)\d*$/.test(s)) return 'brazo' + I;
    if (/^(lowerarm|forearm|lowarm|elbow)\d*$/.test(s)) return 'anteb' + I;
    if (/^(hand|wrist)$/.test(s)) return 'mano' + I;
    if (/^(thigh|upleg|upperleg|upleg|hip)\d*$/.test(s)) return 'muslo' + I;
    if (/^(calf|shin|leg|lowerleg|lowleg|knee)\d*$/.test(s)) return 'pierna' + I;
    if (/^(foot|ankle)$/.test(s)) return 'pie' + I;
    return /^(ball|toe|toebase|toes)\d*$/.test(s) ? 'dedos' + I : null;
  }
  /* which joint of the file plays each bone of ours. joints: [{ name, parent }] with parents before or after, it does not matter */
  function mapa(joints) {
    const M = {}, columna = [], hondo = (i) => { let n = 0; while (joints[i].parent >= 0) { i = joints[i].parent; n++; } return n; };
    joints.forEach((j, i) => { const r = ranura(j.name); if (!r) return; if (r === 'columna') columna.push(i); else if (M[r] == null || hondo(i) < hondo(M[r])) M[r] = i; });
    columna.sort((a, b) => hondo(a) - hondo(b));
    /* a chain of spines of any length: the last one carries the ribs, the middle one the waist */
    if (columna.length) { M.pecho = columna[columna.length - 1]; M.lumbar = columna[Math.floor((columna.length - 1) / 2)]; }
    const falta = ['cadera', 'pecho', 'cabeza', 'brazoI', 'antebI', 'manoI', 'brazoD', 'antebD', 'manoD', 'musloI', 'piernaI', 'pieI', 'musloD', 'piernaD', 'pieD'].filter((n) => M[n] == null);
    if (falta.length) throw new Error(`o esqueleto não parece de uma pessoa: falta ${falta.join(', ')}`);
    return M;
  }

  /* ---------- readers: each one gives { joints, bind(i) -> matrix, clips: [{ name, dur, pose(t) -> matrices }] } ---------- */
  function leerGLB(buf) {
    if (buf.byteLength < 12) throw new Error('não é um arquivo GLB nem glTF');
    const dv = new DataView(buf), u8 = new Uint8Array(buf), txt = new TextDecoder();
    let g, bin = null;
    if (dv.getUint32(0, true) === 0x46546c67) {
      for (let o = 12; o < buf.byteLength;) { const n = dv.getUint32(o, true), t = dv.getUint32(o + 4, true); if (t === 0x4e4f534a) g = JSON.parse(txt.decode(u8.subarray(o + 8, o + 8 + n))); else if (t === 0x004e4942) bin = o + 8; o += 8 + n; }
    } else { try { g = JSON.parse(txt.decode(u8)); } catch (e) { throw new Error('não é um arquivo GLB nem glTF', { cause: e }); } }
    const bufs = g.buffers.map((b, i) => {
      if (!b.uri) { if (i || bin == null) throw new Error('falta o arquivo .bin deste glTF: exporte como GLB'); return [buf, bin]; }
      if (!b.uri.startsWith('data:')) throw new Error('os dados deste glTF estão em outro arquivo: exporte como GLB');
      return [Uint8Array.from(atob(b.uri.split(',')[1]), (c) => c.charCodeAt(0)).buffer, 0];
    });
    const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, T = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] }, cache = new Map();
    const datos = (i) => {
      if (cache.has(i)) return cache.get(i);
      const a = g.accessors[i], n = N[a.type], [get, sz, max] = T[a.componentType], out = new Float32Array(a.count * n);
      if (a.bufferView != null) {
        const v = g.bufferViews[a.bufferView], [b, base] = bufs[v.buffer], d = new DataView(b), st = v.byteStride || n * sz, o = base + (v.byteOffset || 0) + (a.byteOffset || 0);
        for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = d[get](o + k * st + c * sz, true) / (a.normalized ? max : 1);
      }
      cache.set(i, out);
      return out;
    };
    const joints = g.nodes.map((n, i) => ({ name: n.name || `n${i}`, parent: -1 }));
    g.nodes.forEach((n, i) => (n.children || []).forEach((c) => { joints[c].parent = i; }));
    const trs = g.nodes.map((n) => {
      if (n.matrix) { const m = n.matrix; return { t: m.slice(12, 15), r: deMatriz(m), s: [0, 4, 8].map((o) => Math.hypot(m[o], m[o + 1], m[o + 2])) }; }
      return { t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] };
    });
    const global = (loc) => { const M = new Array(joints.length), f = (i) => M[i] || (M[i] = joints[i].parent < 0 ? loc(i) : por(f(joints[i].parent), loc(i))); joints.forEach((_, i) => f(i)); return M; };
    const quieto = global((i) => matriz(trs[i].t, trs[i].r, trs[i].s));
    /* the pose the skin was made in is a safer rest than whatever pose the file was saved in */
    const IB = {};
    (g.skins || []).forEach((s) => { if (s.inverseBindMatrices != null) { const d = datos(s.inverseBindMatrices); s.joints.forEach((j, k) => { if (!IB[j]) IB[j] = d.subarray(k * 16, k * 16 + 16); }); } });
    const bind = (i) => {
      if (!IB[i]) return { r: deMatriz(quieto[i]), p: quieto[i].slice(12, 15), ib: false };
      const m = IB[i], r = inv(deMatriz(m)), e = Math.hypot(m[0], m[1], m[2]) || 1;
      return { r, p: rot(r, [-m[12] / e, -m[13] / e, -m[14] / e]), ib: true };
    };
    const clips = (g.animations || []).map((a, k) => {
      const can = a.channels.filter((c) => c.target.node != null && ['rotation', 'translation', 'scale'].includes(c.target.path)).map((c) => { const s = a.samplers[c.sampler]; return { n: c.target.node, p: c.target.path, t: datos(s.input), v: datos(s.output), i: s.interpolation || 'LINEAR' }; });
      const dur = Math.max(0, ...can.map((c) => c.t[c.t.length - 1]));
      const pose = (t) => {
        const L = {};
        for (const c of can) {
          const T0 = c.t, last = T0.length - 1, d = c.p === 'rotation' ? 4 : 3, cub = c.i === 'CUBICSPLINE', w = cub ? 3 : 1;
          let lo = 0, hi = last;
          while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T0[m] <= t) lo = m; else hi = m; }
          const en = (f) => Array.from(c.v.subarray((f * w + (cub ? 1 : 0)) * d, (f * w + (cub ? 1 : 0)) * d + d));
          const x = last === 0 ? 0 : Math.max(0, Math.min(1, (t - T0[lo]) / (T0[hi] - T0[lo] || 1))), A = en(lo), B = en(hi);
          (L[c.n] = L[c.n] || {})[c.p] = c.i === 'STEP' ? (x < 1 ? A : B) : d === 4 ? slerp(A, B, x) : A.map((q, i) => q + (B[i] - q) * x);
        }
        return global((i) => { const l = L[i], b = trs[i]; return matriz(l && l.translation || b.t, l && l.rotation || b.r, l && l.scale || b.s); });
      };
      return { name: a.name || `clip ${k + 1}`, dur, pose };
    });
    return { joints, bind, clips };
  }
  function leerBVH(texto, nombre = 'clip') {
    const w = texto.split(/\s+/).filter(Boolean), joints = [], pila = [];
    let i = 0;
    for (; i < w.length && w[i].toUpperCase() !== 'MOTION'; i++) {
      const k = w[i].toUpperCase();
      if (k === 'ROOT' || k === 'JOINT') { joints.push({ name: w[i + 1], parent: pila.length ? pila[pila.length - 1] : -1, off: [0, 0, 0], ch: [] }); pila.push(joints.length - 1); i++; }
      else if (k === 'END') pila.push(-9);
      else if (k === 'OFFSET') { const j = pila[pila.length - 1]; if (j >= 0) joints[j].off = [+w[i + 1], +w[i + 2], +w[i + 3]]; i += 3; }
      else if (k === 'CHANNELS') { const n = +w[i + 1]; joints[pila[pila.length - 1]].ch = w.slice(i + 2, i + 2 + n).map((c) => c.toLowerCase()); i += 1 + n; }
      else if (k === '}') pila.pop();
    }
    if (!joints.length) throw new Error('não é um arquivo BVH');
    const n = +w[i + 2], dt = +w[i + 5], num = w.slice(i + 6).map(Number), ancho = joints.reduce((s, j) => s + j.ch.length, 0);
    const en = (f) => {
      let o = f * ancho;
      return joints.reduce((M, j) => {
        let q = [0, 0, 0, 1], t = j.off.slice();
        for (const c of j.ch) { const v = num[o++], e = 'xyz'.indexOf(c[0]); if (c.endsWith('position')) t[e] = v; else q = mul(q, eje([+(e === 0), +(e === 1), +(e === 2)], v)); }
        const l = matriz(t, q, [1, 1, 1]);
        M.push(j.parent < 0 ? l : por(M[j.parent], l));
        return M;
      }, []);
    };
    const fijos = joints.reduce((P, j) => { P.push(j.parent < 0 ? [0, 0, 0] : add(P[j.parent], j.off)); return P; }, []);
    return { joints, bind: (k) => ({ r: [0, 0, 0, 1], p: fijos[k], ib: false }), clips: [{ name: nombre, dur: (n - 1) * dt, pose: (t) => en(Math.max(0, Math.min(n - 1, Math.round(t / dt)))) }] };
  }

  /* ---------- from a file to our skeleton ----------
     clip: { n name, fps, f frames, lz loops, q Int16 (21 bones x 4 per frame), p Int16 (hips x, y, z per frame, 1/4096 of a leg) } */
  function traer(src, clip, o = {}) {
    const M = mapa(src.joints), B = {}, fps = o.fps || 24;
    for (const n of NOM) if (M[n] != null) B[n] = src.bind(M[n]);
    /* where is up, left and forward for whoever made the file */
    const y = uni(Math.abs(sub(B.cabeza.p, B.cadera.p)[1]) >= Math.abs(sub(B.cabeza.p, B.cadera.p)[2]) ? [0, 1, 0] : [0, 0, Math.sign(sub(B.cabeza.p, B.cadera.p)[2])]);
    let x = sub(B.musloI.p, B.musloD.p); x = uni(sub(x, esc(y, dot(x, y))));
    const z = cruz(x, y), W = inv(deMatriz([...x, 0, ...y, 0, ...z, 0, 0, 0, 0, 1])), dirs = {};
    for (const k in TE) dirs[k] = rot(W, sub(B[TE[k][0]].p, B[k].p));
    const C = Object.fromEntries(NOM.map((n) => [n, alinea(n, dirs)]));
    /* the file may hang the skeleton from a turned or scaled parent: the first pose of the T tells how much */
    const pierna = len(sub(B.musloI.p, B.piernaI.p)) + len(sub(B.piernaI.p, B.pieI.p));
    const f = Math.max(2, Math.round(clip.dur * fps) + 1), q = new Int16Array(f * NOM.length * 4), p = new Int16Array(f * 3), prev = {}, tr = [];
    let suelo = 1e9;
    let giro = null, esq = 1;
    for (let k = 0; k < f; k++) {
      const G = clip.pose(Math.min(clip.dur, k * clip.dur / (f - 1)));
      const P = (n) => { const m = G[M[n]]; return [m[12], m[13], m[14]]; };
      if (!giro) {
        /* bind space to scene space: same body, measured on the legs */
        const r = len(sub(P('musloI'), P('piernaI'))) + len(sub(P('piernaI'), P('pieI')));
        esq = pierna / (r || 1);
        const up = o.arriba || [0, 1, 0];
        giro = B.cadera.ib && Math.abs(dot(y, up)) < 0.5 ? entre(up, y) : [0, 0, 0, 1];
      }
      const glob = {};
      for (const n of NOM) {
        let Q;
        if (M[n] == null) Q = n === 'dedosI' ? glob.pieI : n === 'dedosD' ? glob.pieD : glob[PADRE[n]];
        else { const d = mul(mul(giro, deMatriz(G[M[n]])), inv(B[n].r)); Q = mul(mul(mul(W, d), inv(W)), C[n]); }
        Q = uni(Q);
        if (prev[n] && Q[0] * prev[n][0] + Q[1] * prev[n][1] + Q[2] * prev[n][2] + Q[3] * prev[n][3] < 0) Q = Q.map((v) => -v);
        glob[n] = prev[n] = Q;
        Q.forEach((v, c) => { q[(k * NOM.length + IX[n]) * 4 + c] = Math.round(v * 32767); });
      }
      const en = (n) => rot(W, esc(rot(giro, P(n)), esq)), h = en('cadera');
      tr.push([h[0], (en('musloI')[1] + en('musloD')[1]) / 2, h[2]]);
      suelo = Math.min(suelo, en('pieI')[1], en('pieD')[1]);
    }
    /* heights count from where the ankles touch lowest, in legs */
    tr.forEach((h, k) => { p[k * 3] = Math.round((h[0] - tr[0][0]) / pierna * 4096); p[k * 3 + 1] = Math.round((h[1] - suelo) / pierna * 4096); p[k * 3 + 2] = Math.round((h[2] - tr[0][2]) / pierna * 4096); });
    const out = { n: clip.name, fps: (f - 1) / (clip.dur || 1), f, lz: 0, q, p };
    /* a loop ends where it began */
    let dif = 0;
    for (let i = 0; i < NOM.length * 4; i++) dif = Math.max(dif, Math.abs(q[i] - q[(f - 1) * NOM.length * 4 + i]));
    out.lz = dif < 2600 ? 1 : 0;
    /* whoever walks, walks on the spot: the game moves him over the floor */
    if (out.lz && !o.viaja) for (const c of [0, 2]) { const d = p[(f - 1) * 3 + c] - p[c]; for (let k = 0; k < f; k++) p[k * 3 + c] -= Math.round(d * k / (f - 1)); }
    out.paso = compas(out);
    return out;
  }
  /* the moment (0..1 of the clip) in which the left foot lands: the steps of the game are timed to it */
  function compas(c) {
    let best = 0, bz = -9;
    for (let k = 0; k < c.f - 1; k++) { const s = cuadro(c, k), z = rot(s.q[IX.musloI], [0, -1, 0])[2] + rot(s.q[IX.piernaI], [0, -1, 0])[2]; if (z > bz) { bz = z; best = k; } }
    return best / (c.f - 1);
  }
  /* ---------- using a clip ---------- */
  const cuadro = (c, k) => { const N = NOM.length * 4, q = []; for (let i = 0; i < NOM.length; i++) { const o = k * N + i * 4; q.push([c.q[o] / 32767, c.q[o + 1] / 32767, c.q[o + 2] / 32767, c.q[o + 3] / 32767]); } return { q, p: [c.p[k * 3] / 4096, c.p[k * 3 + 1] / 4096, c.p[k * 3 + 2] / 4096] }; };
  const mezcla = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { q: a.q.map((x, i) => slerp(x, b.q[i], t)), p: a.p.map((x, i) => x + (b.p[i] - x) * t) });
  /* the pose of a clip at a moment, 0..1. A loop goes round; anything else stops at its end */
  function pose(c, t) {
    t = c.lz ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
    const x = t * (c.f - 1), k = Math.min(c.f - 2, Math.floor(x));
    return mezcla(cuadro(c, k), cuadro(c, k + 1), x - k);
  }
  const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const de64 = (s) => new Int16Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
  const guarda = (c) => ({ ...c, fps: +c.fps.toFixed(3), paso: +c.paso.toFixed(4), q: b64(c.q), p: b64(c.p) });
  const abre = (c) => ({ ...c, q: de64(c.q), p: de64(c.p) });
  /* one door for every file: a list of clips, or an error that says what to do */
  function leer(buf, nombre) {
    const ext = nombre.toLowerCase().split('.').pop(), corto = nombre.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
    if (ext === 'fbx') throw new Error('FBX não se lê direto: abra no Blender e exporte como GLB');
    if (!['glb', 'gltf', 'bvh'].includes(ext)) throw new Error('precisa ser um arquivo GLB, glTF ou BVH');
    const src = ext === 'bvh' ? leerBVH(new TextDecoder().decode(buf), corto) : leerGLB(buf);
    if (!src.clips.length) throw new Error('o arquivo não tem animações');
    return src;
  }
  return { mul, inv, rot, len, uni, add, sub, esc, dot, cruz, eje, entre, slerp, NOM, IX, PADRE, TE, alinea, ranura, mapa, leer, leerGLB, leerBVH, traer, pose, mezcla, guarda, abre };
})();
