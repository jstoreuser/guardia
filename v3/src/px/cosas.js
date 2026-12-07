/* ================= the stretcher from above, close-ups and loose objects ================= */

/* ---------- the stretcher, looking straight down: head to the left, the patient's right side towards the doctor ----------
   The body is drawn upright in the same box as the figure and laid down at once, so the points of the exam are in body
   coordinates: CAMA.p(x, y) says where they fall in the window. */
const CAMA = { X: 8, Y: 256, S: 1.7, p: (x, y) => [CAMA.X + y * CAMA.S, CAMA.Y - (x - 120) * CAMA.S] };
const acostar = (items) => ({ at: [CAMA.X, CAMA.Y], rot: [-90, 0, 0], sc: [CAMA.S, CAMA.S, 0, 0], items: [{ at: [-120, 0], items }] });

/* floor, trolley frame, mattress, sheet and pillow: what the light falls on */
function camaFondo(q, st = {}) {
  const L = [], T = Math.round(54 / q) * q, s = (n) => Math.round(n / q) * q;
  L.push(['c0', pxR(0, 0, 640, CZ.H)]);
  for (let j = -1; j * T < CZ.H; j++) for (let i = 0; i * T < 640; i++) {
    const x = i * T, y = j * T + s(14), h = (i * 7 + j * 13 + i * j * 5) % 17;
    if ((i + j) & 1) L.push(['k3', pxR(x, y, T, T)], h === 3 ? ['k2', pxR(x + 4 * q, y + 6 * q, 8 * q, q)] : null); else if (h < 3) L.push(['k3', pxR(x + s(8 + h * 9), y + s(12), s(14), q)]);
    L.push(['k3', pxR(x, y, T, q), { a: 0.35 }], ['k3', pxR(x, y, q, T), { a: 0.35 }]);
  }
  const B = [];
  /* shadow of the trolley on the floor, the wheels, the drip stand's foot */
  B.push(['k1', pxR(0, 88, 640, 322), { a: 0.62 }]);
  if (st.via) {
    for (const a of [10, 82, 154, 226, 298]) B.push([null, pxLN([[330, 34], [330 + Math.cos(a * Math.PI / 180) * 34, 34 + Math.sin(a * Math.PI / 180) * 26]]), { s: 's2', w: 3 * q, cap: 'butt' }], ['k1', pxE(330 + Math.cos(a * Math.PI / 180) * 34, 34 + Math.sin(a * Math.PI / 180) * 26, 4)]);
    B.push([null, pxLN([[306, 34], [354, 34]]), { s: 's4', w: 2 * q, cap: 'butt' }], ['s5', pxE(330, 34, 4)]);
    B.push(['s4', 'M346 18 Q346 12 354 12 L376 12 Q384 12 384 18 L384 46 Q384 54 376 54 L354 54 Q346 54 346 46Z'], ['b4', 'M349 20 Q349 15 355 15 L375 15 Q381 15 381 20 L381 44 Q381 50 375 50 L355 50 Q349 50 349 44Z'], ['c5', pxR(354, 22, 20, 16)], ['s3', pxR(357, 26, 14, q)], ['s3', pxR(357, 31, 9, q)]);
  }
  /* side rails, folded down, and the frame */
  for (const y of [70, 378]) B.push(['s1', pxR(0, y + 2 * q, 640, 2 * q)], ['s3', pxR(0, y, 640, 3 * q)], ['s5', pxR(0, y, 640, q)]);
  for (const x of [60, 250, 440, 620]) B.push(['s3', pxR(x, 70, 3 * q, 22)], ['s5', pxR(x, 70, q, 22)], ['s3', pxR(x, 362, 3 * q, 18)], ['s5', pxR(x, 362, q, 18)]);
  /* mattress and sheet */
  B.push(['n1', 'M6 92 Q6 82 16 82 L640 82 L640 370 L16 370 Q6 370 6 360Z'], ['n2', 'M6 92 Q6 82 16 82 L640 82 L640 84.5 L18 84.5 Q10 86 10 94Z'], ['n0', pxR(14, 364, 626, 6)]);
  B.push(['c4', 'M22 92 L640 90 L640 360 L24 358Z'], ['c5', 'M22 92 L640 90 L640 98 L26 102Z'], ['c3', 'M24 350 L640 350 L640 360 L24 358Z']);
  /* creases: they run from the weight of the body */
  for (const d of ['M150 100 L186 118 L176 112Z', 'M236 94 L262 116 L252 100Z', 'M150 350 L192 330 L170 346Z', 'M300 356 L330 338 L318 354Z', 'M420 358 L452 340 L438 356Z', 'M400 92 L436 112 L420 96Z']) B.push(['c3', d]);
  /* pillow */
  B.push(['c2', 'M30 124 C50 112 150 112 172 126 C184 160 184 296 172 330 C150 342 50 342 30 330 C18 300 18 156 30 124Z'], ['c5', 'M28 120 C48 108 148 108 168 122 C180 156 180 290 168 322 C148 336 48 336 28 324 C16 294 16 152 28 120Z']);
  B.push(['c4', 'M60 148 C90 136 140 138 162 152 C172 190 172 260 162 300 C140 314 90 316 60 304 C46 270 46 180 60 148Z'], ['c3', 'M28 324 C48 336 148 336 168 322 L164 314 C146 324 52 324 34 314Z'], ['c3', 'M40 128 L58 146 L48 130Z'], ['c3', 'M158 130 L146 146 L154 130Z'], ['c3', 'M40 316 L58 300 L50 316Z']);
  return [L, { at: [0, CAMA.Y - 226], items: B }];
}
/* whoever is lying on it: the body of cuerpo.js on its back, and over it what the ward adds. Upright body coordinates */
const camaSombra = () => [['c3', 'M70 98 C52 112 37 170 36 292 L204 292 C203 190 196 130 178 100Z'], ['c3', 'M78 22 C92 4 152 4 168 26 C174 48 170 78 158 92 L88 92 C74 72 70 40 78 22Z']];
function camaEncima(st) {
  const E = [[112, 160], [128, 160], [136, 168], [146, 177], [157, 179], [167, 179]], pad = ([x, y]) => [['c5', pxE(x, y, 4)], ['s2', pxE(x, y, 1.7)]];
  return [
      st.ecg ? [E.map(([x, y], i) => [null, `M${x} ${y} C${x + 10} ${y + 14} ${172 + i * 2} ${206 + i * 3} 214 ${216 + i * 4}`, { s: i % 2 ? 'k1' : 's1', w: 1.5, cap: 'butt' }]), E.map(pad)] : null,
    st.ecg ? [[null, 'M44 248 C60 268 150 268 214 246', { s: 'k1', w: 1.5, cap: 'butt' }], [null, 'M196 240 C204 244 210 244 216 242', { s: 'k1', w: 1.5, cap: 'butt' }], ['r2', 'M36 244 L55 246 L55 252 L36 250Z'], ['a2', 'M185 246 L204 244 L204 250 L185 252Z']] : null,
    st.via ? [['c5', 'M186 222 L204 221 L204 229 L187 230Z'], [null, 'M196 226 C214 216 214 204 226 202', { s: 's6', w: 1.5, cap: 'butt' }]] : null,
    /* blanket, with the sheet turned over it */
    ['b0', 'M30 300 L210 300 L212 400 L28 400Z'], ['n2', 'M152 300 L210 300 L212 400 L158 400 C161 360 159 330 152 300Z'], ['b1', 'M62 300 C54 330 54 370 60 400 L76 400 C72 370 74 330 84 300Z'], ['n2', 'M118 304 C114 340 116 372 120 400 L126 400 C122 372 122 340 124 304Z'],
    ['n1', 'M203 300 L210 300 L212 400 L205 400Z'], ['c2', 'M28 303 C70 309 170 309 212 303 L212 308 C170 313 70 313 28 308Z'],
    ['c5', 'M29 288 C64 293 176 293 211 288 L211 304 C176 308 64 308 29 304Z'], ['c3', 'M29 300 C64 304 176 304 211 300 L211 304 C176 308 64 308 29 304Z'], ['c4', 'M150 291.6 C178 291 200 289.6 211 288 L211 301 C196 303 169 304 150 304Z'],
  ];
}
function camaCuerpo(g, q, st = {}) {
  const sc = 1 / q;
  PX.paint(g, [acostar(camaSombra())], sc);
  g.save(); g.translate(CAMA.X, CAMA.Y); g.scale(CAMA.S, CAMA.S); echado(g, st); g.restore();
  PX.paint(g, [
    acostar(camaEncima(st)),
    /* the line of the drip goes up to the stand */
    st.via ? { at: [0, CAMA.Y - 226], items: [[null, 'M392 46 C398 60 362 62 364 50', { s: 's6', w: q, cap: 'butt' }]] } : null,
    /* the electrocardiograph on its trolley, at the other side of the bed */
    st.ecg ? [['k1', pxR(404, 0, 148, 62), { a: 0.6 }], ['s3', pxR(398, 0, 148, 56)], ['s5', pxR(398, 0, q, 56)], ['s1', pxR(398, 54, 148, 2 * q)], ['s1', pxR(546 - q, 0, q, 56)], ['s4', pxR(408, 0, 92, 46)], ['c5', pxR(414, 0, 80, 40)], ['r3', pxR(414, 10, 80, q), { a: 0.6 }], ['r3', pxR(414, 22, 80, q), { a: 0.6 }], ['r3', pxR(414, 34, 80, q), { a: 0.6 }],
      [null, 'M416 18 L428 18 L430 8 L433 26 L436 14 L446 14 L450 18 L462 18 L464 8 L467 26 L470 14 L480 14 L484 18 L492 18', { s: 'k1', w: q, cap: 'butt', join: 'miter' }], ['g3', pxR(510, 12, 12, 8)], ['r2', pxR(528, 12, 8, 8)], ['s1', pxR(510, 28, 26, 4)], ['s1', pxR(510, 36, 26, 4)]] : null,
  ], sc);
}
/* the examination lamp: a pool over the chest, dusk at the feet and on the floor */
const camaLuz = (x, y) => { const r = Math.hypot((x - 230) * 0.8, y - 256); return 2.6 * tramo(r, 130, 420); };
function camaEstado(now) {
  const l = $('lying');
  return { ...ESTADO.cara(now), ecg: l.dataset.ecg === '1' ? 1 : 0, via: l.dataset.via === '1' ? 1 : 0, v: RBV,
    blink: l.classList.contains('blink') ? 1 : 0, wince: l.classList.contains('wince') ? 1 : 0, look: l.classList.contains('look') ? 1 : 0,
    mo: stage.dataset.mo === 'ruben' ? 1 : 0, breath: Math.round((Math.sin(now / 1100 * ESTADO.hoy.respira) * 0.5 + 0.5) * 2) / 2 };
}

/* ---------- what the doctor notices: the same figure, closer (a 212x159 frame) ---------- */
const closeEn = (bg, x, y, k, o) => (g, sc) => { PX.paint(g, [[bg, pxR(0, 0, 212, 159)]], sc); g.translate(106 - x * k, 80 - y * k); g.scale(k, k); retrato(g, { modo: 'sentado', z: 1.4, ojo: 420, ...o }); };
const CLOSE_PX = {
  puno: (g, sc) => closeEn('y0', 116, 150, 1.9, { pose: 'chest', st: ESTADO.cara() })(g, sc),
  sudor: closeEn('y0', 120, 50, 2.1, { st: { sweat: 2 } }),
  palidez: closeEn('t2', 120, 66, 1.7, { st: { pale: 1, sweat: 2 } }),
};
const closeLuz = (g) => { g.save(); g.globalCompositeOperation = 'multiply'; const l = g.createRadialGradient(96, 50, 10, 106, 80, 190); l.addColorStop(0, '#fff8e0'); l.addColorStop(0.5, '#e6d2a6'); l.addColorStop(1, '#7c6a50'); g.fillStyle = l; g.fillRect(0, 0, 212, 159); g.restore(); };
function closeSVG(kind) { return `<i class="pxi" data-px="close:${kind}" style="aspect-ratio:4/3"></i>`; }

/* ---------- the mate, on the sill and lifted to the mouth ---------- */
function pxMate(x, y, q) {
  return [
    ['w0', `M${x - 15} ${y - 14} C${x - 22} ${y - 2} ${x - 17} ${y + 14} ${x} ${y + 15} C${x + 17} ${y + 14} ${x + 22} ${y - 2} ${x + 15} ${y - 14}Z`],
    ['w1', `M${x - 15} ${y - 14} C${x - 22} ${y - 2} ${x - 17} ${y + 12} ${x - 8} ${y + 14} C${x - 15} ${y + 6} ${x - 15} ${y - 6} ${x - 10} ${y - 14}Z`], ['k3', `M${x + 9} ${y - 14} C${x + 15} ${y - 4} ${x + 13} ${y + 8} ${x + 4} ${y + 15} C${x + 16} ${y + 12} ${x + 21} ${y - 2} ${x + 15} ${y - 14}Z`],
    { lod: 2, items: [['w2', `M${x - 13} ${y - 8} C${x - 16} ${y - 2} ${x - 15} ${y + 4} ${x - 12} ${y + 8} C${x - 13} ${y + 2} ${x - 13} ${y - 3} ${x - 11} ${y - 8}Z`], ['k3', pxR(x - 6, y - 4, 12, 0.5)], ['k3', pxR(x - 5, y + 2, 9, 0.5)]] },
    ['s4', pxR(x - 16, y - 19, 32, 6)], ['s6', pxR(x - 16, y - 19, 32, q)], ['s2', pxR(x - 16, y - 14, 32, q)], ['t2', pxR(x - 13, y - 21, 26, 3)], ['t3', pxR(x - 9, y - 22, 12, 2)],
    [null, `M${x + 4} ${y - 20} L${x + 19} ${y - 46}`, { s: 's4', w: 2.6, cap: 'butt' }], [null, `M${x + 17} ${y - 43} L${x + 22} ${y - 50}`, { s: 's6', w: 3.4, cap: 'butt' }],
  ];
}
function mateBigSVG() { return '<i class="pxi" data-px="mate"></i>'; }
/* the wallet he carries the prescription in (138 x 98) */
const pxBilletera = (q) => [
  ['k1', 'M8 14 L130 10 L134 92 L12 96Z', { a: 0.5 }], ['w0', 'M4 12 Q4 8 10 8 L126 4 Q132 4 132 10 L132 84 Q132 88 126 88 L12 92 Q6 92 6 86Z'], ['w1', 'M4 12 Q4 8 10 8 L126 4 Q132 4 132 10 L132 20 L4 26Z'], ['w2', 'M6 10 L130 5 L130 5 L130 7 L6 12Z'],
  ['k3', 'M6 46 C40 54 100 52 132 42 L132 84 Q132 88 126 88 L12 92 Q6 92 6 86Z'], ['w1', 'M6 46 C40 54 100 52 132 42 L132 44 C100 54 40 56 6 48Z'], ['k2', pxR(68, 6, q, 84)],
  ['c4', 'M86 18 L122 16 L122 42 L86 46Z'], ['b1', 'M90 22 L102 21 L102 34 L90 35Z'], ['c1', pxR(106, 22, 12, q)], ['c1', pxR(106, 28, 9, q)],
];
const PXI = {
  billetera: (g, sc, w) => { g.scale(w / 138, w / 138); PX.paint(g, pxBilletera(138 / (w * sc)), sc * w / 138); },
  /* a version of the patient, for choosing */
  cara: (g, sc, w, h, arg) => { const era = RBV, k = w / 132; RBV = arg; PX.paint(g, [['y0', pxR(0, 0, w, h)]], sc); g.translate(w / 2 - 120 * k, 8 - 6 * k); g.scale(k, k); retrato(g, { modo: 'sentado', z: 1.4, ojo: 420 }); RBV = era; },
  mate: (g, sc, w, h) => { g.translate(w / 2 - 20, h - 150); g.scale(8, 8); PX.paint(g, pxMate(0, 0, 0.32), sc * 8); },
  sello: (g, sc, w, h, arg) => PX.paint(g, pxSello(arg, 1 / sc), sc),
  llave: (g, sc, w, h, st) => PX.paint(g, pxLlave(1 / sc, w, h, +st), sc),
  cajon: (g, sc, w, h) => PX.paint(g, pxCajon(1 / sc, w, h), sc),
  cajonFrente: (g, sc, w, h) => PX.paint(g, pxCajonFrente(1 / sc, w, h), sc),
  bandeja: (g, sc, w, h) => PX.paint(g, pxBandeja(1 / sc, w, h, SELLOS, BAR.x0, BAR.step), sc),
};

/* ---------- pictures that live inside the page's own markup: <i class="pxi" data-px="..."> becomes a canvas ---------- */
const PXMOUNT = (() => {
  const cache = new Map();
  function fill(el) {
    /* a picture inside a shrunk paper (--sk) is drawn for the size it is seen at, so its pixels are the game's pixels; hidden, it waits */
    const hoja = el.closest('.hojap'), sk = (hoja && parseFloat(getComputedStyle(hoja).getPropertyValue('--sk'))) || 1, encolhe = el.closest('.hojap__mini') && sk !== 1;
    if (encolhe && !el.clientWidth) return;
    const id = el.dataset.px, w = el.clientWidth || +el.dataset.w || 212, h = el.clientHeight || Math.round(w * 0.75), u = encolhe ? PX.u / sk : PX.u, key = `${id}|${w}|${h}|${u.toFixed(4)}|${id.startsWith('close') ? RBV : ''}`;
    if (el.dataset.key === key) return;
    let src = cache.get(key);
    if (!src) {
      const [kind, arg] = id.split(':');
      src = document.createElement('canvas');
      if (kind === 'close') PX.render(src, w, h, (g, sc) => { g.scale(w / 212, w / 212); CLOSE_PX[arg](g, sc * w / 212); }, { post: (g) => { g.scale(w / 212, w / 212); closeLuz(g); }, libre: true });
      else PX.render(src, w, h, (g, sc) => PXI[kind](g, sc, w, h, arg), { u, libre: kind === 'tapa' || kind === 'tapita' || kind === 'cara' }); // these bring their own shading
      if (cache.size > 40) cache.clear();
      cache.set(key, src);
    }
    const cv = document.createElement('canvas');
    cv.className = 'px'; cv.width = src.width; cv.height = src.height; cv.style.width = src.style.width; cv.style.height = src.style.height;
    cv.getContext('2d').drawImage(src, 0, 0);
    el.replaceChildren(cv);
    el.dataset.key = key;
  }
  const scan = (root = document) => { for (const el of root.querySelectorAll('.pxi')) fill(el); };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.classList.contains('pxi')) fill(n); else if (n.querySelector('.pxi')) scan(n); } }).observe(document.body, { childList: true, subtree: true });
  PX.onScale(() => scan());
  return { scan };
})();
