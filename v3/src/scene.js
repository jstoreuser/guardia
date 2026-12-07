/* ================= la ventanilla: figuras, puerta, caminar, voces (viene de v2/src/ui.js) ================= */
/* ---------- figuras ---------- */
const FIG = {
  puerta: { x: 911, foot: 557, h: 211 },
  entra: { x: 857, foot: 685, h: 394 },
  sienta: { x: 698, top: 190, u: 1.83, z: 1.3, sienta: 1 },
  parado: { x: 560, top: 150, u: 1.9 },
  biombo: { x: 205, foot: 612, h: 300 },
  ibJefe: { x: 930, foot: 650, h: 330 },
};
function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
/* ---------- la puerta es de vaivén: quien pasa la empuja y sigue de largo; ella vuelve sola, se pasa, y va y viene hasta quedarse quieta ----------
   doorDeg: hacia el consultorio, positivo; hacia el pasillo, negativo. empujes: cuántas veces la empujó alguien */
let empujes = 0, doorQuieta = true;
function drawDoor() {
  document.querySelectorAll('.fig').forEach((f) => { if (f._p && f._p.z > ZB - 0.03) doorClip(f, f._p); });
  stage.style.setProperty('--door', Math.pow(Math.min(1, Math.abs(doorDeg) / 80), 0.75).toFixed(3));
}
function animaPuerta(f) {
  cancelAnimationFrame(doorAnim);
  const t0 = performance.now();
  const paso = (now) => { if (f((now - t0) / 1000)) doorAnim = requestAnimationFrame(paso); drawDoor(); };
  doorQuieta = false;
  doorAnim = requestAnimationFrame(paso);
}
/* target 0: se la suelta */
function setDoor(target, ms = 430) {
  cancelAnimationFrame(doorAnim);
  if (reduce || ms === 0) { doorDeg = target; doorQuieta = !target; drawDoor(); return; }
  const de = doorDeg;
  if (target) {
    empujes++;
    SND.play('empuje');
    animaPuerta((t) => { const k = Math.min(1, t * 1000 / ms); doorDeg = de + (target - de) * (1 - Math.pow(1 - k, 2.6)); return k < 1; });
    return;
  }
  if (!de) return;
  SND.play('creak', 40);
  let antes = Math.sign(de);
  animaPuerta((t) => {
    const a = de * Math.exp(-1.3 * t), x = a * Math.cos(t * 4.75), s = Math.sign(x);
    if (s !== antes) { antes = s; SND.play('vaiven', 0, Math.abs(a) / 80); }
    if (Math.abs(a) > 1.4) { doorDeg = x; return true; }
    doorDeg = 0; doorQuieta = true;
    SND.play('doorClose');
    return false;
  });
}
/* la empuja con la mano y la hoja va donde va la mano: el ángulo sale de dónde está el cuerpo. La mano avanza derecho (a 'X' metros),
   así que resbala por la hoja hasta el borde; después el borde manda. Cuando ya pasó, la suelta */
const PUERTA = {
  X: 1.49, brazo: 0.4, tope: 73, W: DOOR.X1 - DOOR.X0,
  /* cuánto abre alguien que está a z metros */
  angulo(z, sale) {
    const hondo = sale ? z + this.brazo - ZB : ZB - z + this.brazo, plano = DOOR.X1 - this.X;
    if (hondo <= 0) return 0;
    const th = Math.hypot(hondo, plano) <= this.W ? Math.atan2(hondo, plano) : Math.asin(Math.min(1, Math.max(hondo / this.W, Math.sqrt(1 - (plano / this.W) ** 2))));
    return Math.min(this.tope, th * 180 / Math.PI);
  },
  /* el punto de la hoja donde apoya la mano, en metros */
  mano(m, who) {
    const th = Math.abs(doorDeg) * Math.PI / 180, r = Math.min(PUERTA.W - 0.01, (DOOR.X1 - PUERTA.X) / Math.max(0.05, Math.cos(th))), s = doorDeg < 0 || (!doorDeg && m.pose.includes('sale')) ? -1 : 1;
    return [DOOR.X1 - r * Math.cos(th) + 0.025, 0.66 * HEIGHT[who], ZB - s * r * Math.sin(th) + s * 0.05];
  },
};
const conPose = (fig, p, on) => { const l = (fig.dataset.anda || '').split(' ').filter((x) => x && x !== p); if (on) l.push(p); fig.dataset.anda = l.join(' '); };
/* queda: se asoma y no la suelta */
function cruza(fig, sale, queda) {
  if (reduce) return;
  const yo = fig._cz = (fig._cz || 0) + 1, gesto = sale ? 'sale' : 'puerta';
  let abre = false;
  const mira = () => {
    if (fig._cz !== yo) return;
    if (fig.classList.contains('hidden')) { conPose(fig, gesto, false); if (abre) setDoor(0); return; }
    const z = fig._p ? fig._p.z : 0, a = PUERTA.angulo(z, sale), lejos = sale ? z < 4.75 : z > 6.3;
    if (!lejos && !abre) conPose(fig, gesto, true);
    if (a > 0 && (sale ? z < 6.3 : z > 4.25)) {
      if (!abre) { abre = true; empujes++; cancelAnimationFrame(doorAnim); doorQuieta = false; SND.play('empuje'); }
      doorDeg = sale ? -a : a; drawDoor();
    } else if (abre) { conPose(fig, gesto, false); setDoor(0); return; }
    requestAnimationFrame(mira);
  };
  requestAnimationFrame(mira);
}

/* ---------- caminar sobre el piso: posición y escala salen de la perspectiva, y los pies se apoyan ---------- */
const HEIGHT = { ruben: 1.72, ibarra: 1.65, marta: 1.52 };
/* the case's patient: a drawn face or one drawn by lot with what the case fixes (sorteo.js); 'ruben' is whoever comes in */
{ const p = SORTEO.delCaso(CASO); RBV = p.id; HEIGHT.ruben = p.altura; }
/* corr: en el pasillo, al costado de la puerta: desde la ventanilla no se lo ve. nAside: Marta sostiene la puerta, a un costado, mientras pasa el paciente */
const SPOT = { door: [1.53, 5.42], chair: [0, 1.54], lado: [-0.02, 1.97], atras: [-0.02, 2.33], nBed: [-1.86, 4.66], nOff: [-0.1, 4.25], biombo: [-2.5, 3.6], ibDoor: [1.5, 5.45], ibIn: [0.88, 2.7], nDoor: [1.5, 5.45], nDesk: [1.0, 3.15], nCall: [1.5, 5.3], nAside: [1.98, 4.85], corr: [0.7, 7.1] };
/* por el vano se pasa siempre por el mismo lugar: entre la jamba y la hoja que se abre */
const VANO = [SPOT.corr, [1.3, 6.05], [1.28, 5.4], [1.22, 4.35]];
const PATHS = {
  entra: [...VANO, [0.62, 3], SPOT.lado],
  rodea: [SPOT.atras, [0.4, 2.26], [0.42, 1.84], SPOT.chair],
  biombo: [SPOT.chair, [-0.95, 2.55], [-1.95, 3.2], SPOT.biombo],
  ibIn: [...VANO, SPOT.ibIn],
  nIn: [...VANO, SPOT.nDesk],
  nBedDesk: [SPOT.nBed, [-0.6, 3.9], SPOT.nDesk],
  nOut: [SPOT.nDesk, [1.32, 4.4], SPOT.nDoor, SPOT.corr],
};
const whoOf = (fig) => (fig === ibarra ? 'ibarra' : fig === marta ? 'marta' : 'ruben');
const figAt = (who, X, z) => { const f = P(X, 0, z); return { x: f[0], foot: f[1], h: HEIGHT[who] * K / z, z, X }; };
function figTransform(p) {
  const u = p.u || p.h / 482, x = p.x - 120 * u, y = p.u ? p.top : p.foot - 496 * u;
  return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${u.toFixed(4)})`;
}
/* del otro lado de la pared del fondo sólo se ve lo que cae dentro del vano de la puerta:
   el que va o viene por el pasillo queda recortado por el marco */
/* la hoja de la puerta, mientras se cierra, también tapa el pasillo: el borde libre recorta el vano */
function doorClip(fig, p) {
  fig._p = p;
  if (!(p.z > ZB - 0.03)) { fig.style.clipPath = ''; return; }
  const u = p.h / 482, tx = p.x - 120 * u, ty = p.foot - 496 * u;
  const th = doorDeg * Math.PI / 180, W = DOOR.X1 - DOOR.X0, fx = DOOR.X1 - W * Math.cos(th), fz = ZB - W * Math.sin(th);
  const jl = P(DOOR.X0 + 0.04, DOOR.H, ZB), jrT = P(DOOR.X1 - 0.06, DOOR.H, ZB), jrB = P(DOOR.X1 - 0.06, 0, ZB);
  const eT = P(fx, DOOR.H, fz), eB = P(fx, 0, fz);
  const rT = Math.max(jl[0], Math.min(jrT[0], eT[0])), rB = Math.max(jl[0], Math.min(jrB[0], eB[0]));
  const lx = (x) => ((x - tx) / u).toFixed(1), ly = (y) => ((y - ty) / u).toFixed(1);
  fig.style.clipPath = `polygon(${lx(jl[0])}px ${ly(jl[1])}px, ${lx(rT)}px ${ly(jl[1])}px, ${lx(rB)}px ${ly(jrB[1])}px, ${lx(rB)}px 4000px, ${lx(jl[0])}px 4000px)`;
}
function placeRaw(fig, p) { fig.style.transition = 'none'; fig.style.transform = figTransform(p); doorClip(fig, p); }
/* moverse sin caminar (pararse, sentarse): una transición corta con su propia curva */
function settle(fig, p, ms, curve = 'cubic-bezier(.45,0,.25,1)') {
  fig.style.transition = reduce ? 'none' : `transform ${ms}ms ${curve}`;
  fig.style.transform = figTransform(p);
  doorClip(fig, p);
}
const walking = new Map();
function stopWalk(fig) {
  const w = walking.get(fig);
  if (w) cancelAnimationFrame(w.raf);
  walking.delete(fig);
  fig.classList.remove('jswalk');
  fig.querySelectorAll('.leg, .arm, .p-rest, .bob, .r-up, .i-up, .n-up').forEach((el) => { el.style.transform = ''; });
  setWalk(fig, false);
}
/* llega: el que viene hacia la mesa afloja el paso al acercarse */
function walkPath(fig, pts, ms, done, llega) {
  stopWalk(fig);
  const who = whoOf(fig), end = figAt(who, ...pts[pts.length - 1]);
  if (reduce || ms <= 0) { placeRaw(fig, end); if (done) done(); return; }
  const seg = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  const stepLen = who === 'ibarra' ? 0.66 : who === 'marta' ? 0.46 : 0.54, A = 0.2, t0 = performance.now();
  const q = (sel) => [...fig.querySelectorAll(sel)];
  const legA = q('.leg-a'), legB = q('.leg-b'), armA = q('.arm-l, .p-rest'), armB = q('.arm-r'), bobs = q('.bob'), ups = q('.r-up, .i-up, .n-up');
  fig.classList.add('jswalk');
  fig.style.transition = 'none';
  let plants = 0;
  const w = { raf: 0 };
  walking.set(fig, w);
  const frame = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    let d = 0.5 - 0.5 * Math.cos(Math.PI * k);
    d = L * (llega ? 1 - Math.pow(1 - d, 1.45) : d);
    // el cuerpo avanza entre apoyos y casi se detiene cuando el pie toca el piso
    d = Math.max(0, Math.min(L, d - (A * stepLen / (2 * Math.PI)) * Math.sin((2 * Math.PI * d) / stepLen)));
    let r = d, i = 0;
    while (i < seg.length - 1 && r > seg[i]) { r -= seg[i]; i++; }
    const f = seg[i] ? Math.min(1, r / seg[i]) : 1;
    const X = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    const at = figAt(who, X, z);
    fig.style.transform = figTransform(at);
    doorClip(fig, at);
    fig._ph = d / stepLen; fig._amp = Math.max(0, Math.min(1, d / 0.25, (L - d) / 0.25));
    const ph = d / stepLen, fr = ph % 1, lift = Math.sin(Math.PI * fr), amp = Math.max(0, Math.min(1, d / 0.25, (L - d) / 0.25));
    const aSwing = Math.floor(ph) % 2 === 0, la = (aSwing ? lift : 0) * amp, lb = (aSwing ? 0 : lift) * amp;
    legA.forEach((el) => { el.style.transform = `translateY(${(-8 * la).toFixed(2)}px) scaleY(${(1 - 0.05 * la).toFixed(3)})`; });
    legB.forEach((el) => { el.style.transform = `translateY(${(-8 * lb).toFixed(2)}px) scaleY(${(1 - 0.05 * lb).toFixed(3)})`; });
    const sw = Math.cos(Math.PI * ph) * 5 * amp;
    armA.forEach((el) => { el.style.transform = `rotate(${sw.toFixed(2)}deg)`; });
    armB.forEach((el) => { el.style.transform = `rotate(${(-sw).toFixed(2)}deg)`; });
    bobs.forEach((el) => { el.style.transform = `translateY(${(-4 * lift * amp).toFixed(2)}px)`; });
    ups.forEach((el) => { el.style.transform = `rotate(${(1.3 * Math.sin(Math.PI * ph) * amp).toFixed(2)}deg)`; });
    if (Math.floor(ph) > plants) { plants = Math.floor(ph); SND.play('step', 0, who); }
    if (k < 1) { w.raf = requestAnimationFrame(frame); return; }
    stopWalk(fig);
    placeRaw(fig, end);
    SND.play('step', 0, who);
    if (done) done();
  };
  w.raf = requestAnimationFrame(frame);
}
/* ---------- la silla del paciente: la corre del respaldo, se sienta y se arrima con ella a la mesa ---------- */
const SILLA = { cerca: 1.62, lejos: 1.98, z: 1.62 };
let sillaAnim = 0;
/* sentado con la silla a d metros de la mesa: la misma figura, más lejos */
const sentadoEn = (d) => { const F = FIG.sienta, k = F.z / (F.z + d); return d ? { ...F, x: RM.VX + (F.x - RM.VX) * k, top: RM.VY + (F.top - RM.VY) * k, u: F.u * k, z: F.z + d } : F; };
/* con: 'sentado', va encima; 'parado', la lleva de la mano */
function mueveSilla(z, ms, con, fin) {
  cancelAnimationFrame(sillaAnim);
  const de = SILLA.z, X = SPOT.lado[0], // la lleva con las dos manos en el respaldo
    z0 = z > de ? SPOT.lado[1] : SPOT.atras[1], z1 = z > de ? SPOT.atras[1] : SPOT.lado[1], tirones = con === 'sentado' ? 2 : 1, t0 = performance.now();
  const pone = (k) => {
    SILLA.z = de + (z - de) * k;
    if (con === 'sentado') placeRaw(ruben, sentadoEn(SILLA.z - SILLA.cerca)); else if (con === 'parado') placeRaw(ruben, figAt('ruben', X, z0 + (z1 - z0) * k));
  };
  if (reduce || !ms) { pone(1); if (fin) fin(); return; }
  let van = 0;
  const paso = (now) => {
    const k = Math.min(1, (now - t0) / ms), n = Math.min(tirones - 1, Math.floor(k * tirones)), f = k * tirones - n;
    if (van <= n) { van++; SND.play('chair'); }
    pone((n + f * f * (3 - 2 * f)) / tirones);
    if (k < 1) { sillaAnim = requestAnimationFrame(paso); return; }
    if (fin) fin();
  };
  sillaAnim = requestAnimationFrame(paso);
}
function sitDown(ms = 800) {
  ruben._sit = { modo: 'sentarse', t0: performance.now(), ms };
  settle(ruben, sentadoEn(SILLA.z - SILLA.cerca), ms);
}
function standUp(ms = 700) {
  ruben._sit = { modo: 'pararse', t0: performance.now(), ms };
  settle(ruben, figAt('ruben', ...SPOT.chair), ms, 'cubic-bezier(.3,0,.2,1)');
}
/* de parado detrás de la silla a sentado frente al médico, y al revés: la corre con las dos manos, la rodea sin soltarla,
   y ya sentado la arrima agarrada del asiento */
function tomaAsiento(fin) {
  const otra = ruben.dataset.anda, pose = ruben.dataset.pose;
  ruben.dataset.anda = 'silla';
  later(() => mueveSilla(SILLA.lejos, 640, 'parado', () => {
    ruben.dataset.anda = 'respaldo';
    later(() => { ruben.dataset.anda = ''; }, 620);
    walkPath(ruben, PATHS.rodea, 1250, () => {
      sitDown(780);
      later(() => { ruben.dataset.pose = 'asiento'; }, 620);
      later(() => mueveSilla(SILLA.cerca, 760, 'sentado', () => { Object.assign(ruben.dataset, { pose, anda: otra }); fin(); }), 980);
    });
  }), 460);
}
function dejaAsiento(fin) {
  ruben.dataset.pose = 'asiento';
  later(() => mueveSilla(SILLA.lejos, 620, 'sentado', () => {
    ruben.dataset.pose = 'rest'; ruben.dataset.anda = '';
    standUp(650);
    later(() => { ruben.dataset.frente = '1'; later(() => { ruben.dataset.anda = 'respaldo'; }, 520); walkPath(ruben, PATHS.rodea.slice().reverse(), 1250, () => { // da esos pasos sin darle la espalda al médico
      ruben.dataset.anda = 'silla';
      later(() => mueveSilla(SILLA.cerca, 560, 'parado', () => { ruben.dataset.anda = ruben.dataset.frente = ''; later(fin, 220); }), 400);
    }); }, 680);
  }), 320);
}
/* caminar: clase de animación y pasos que suenan al ritmo del paso */
const stepTimers = new Map();
function setWalk(fig, on) {
  fig.classList.toggle('walking', on && !reduce);
  clearInterval(stepTimers.get(fig));
  stepTimers.delete(fig);
  if (!on) return;
  const who = fig === ibarra ? 'ibarra' : 'ruben';
  SND.play('step', 0, who);
  stepTimers.set(fig, setInterval(() => SND.play('step', 0, who), who === 'ibarra' ? 480 : 560));
}
function pulseClass(el, cls, ms) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }
/* cursores dibujados con los colores del juego */
const hexStr = (name) => '#' + hexOf(name).map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
function makeCursors() {
  const ink = hexStr('text'), paper = hexStr('paper');
  const svg = (inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g fill="${paper}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`)}")`;
  const set = (name, inner, hx, hy, fb) => document.documentElement.style.setProperty('--cur-' + name, `${svg(inner)} ${hx} ${hy}, ${fb}`);
  set('hand', '<path d="M11 15V5.5a2 2 0 0 1 4 0V13l.5-1.6a2 2 0 0 1 3.8.6l.2 1.4.4-.8a2 2 0 0 1 3.6 1.2l.2 1 .3-.3a2 2 0 0 1 3.3 1.7c-.2 4-1 7.6-3.3 10.3H13.5c-2-2-4.2-5-6-8.2a2 2 0 0 1 3-2.4Z"/><path d="M15 13v4.5M19.5 13.5v4M23.5 15v3" fill="none"/>', 13, 4, 'pointer');
  set('look', `<circle cx="12.5" cy="12.5" r="8"/><circle cx="12.5" cy="12.5" r="5" fill="none" stroke-opacity=".35"/><path d="M18.5 18.5 27 27" stroke-width="4.2"/><path d="M18.5 18.5 27 27" stroke="${paper}" stroke-width="1.6"/>`, 12, 12, 'zoom-in');
  set('talk', `<path d="M5 6.5h22a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14l-6 5v-5H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z"/><circle cx="10.5" cy="14" r="1.4" fill="${ink}" stroke="none"/><circle cx="16" cy="14" r="1.4" fill="${ink}" stroke="none"/><circle cx="21.5" cy="14" r="1.4" fill="${ink}" stroke="none"/>`, 4, 7, 'pointer');
  set('pen', '<path d="M3 29l3-9L21 5l6 6L12 26Z"/><path d="M18 8l6 6M3 29l4-4" fill="none"/>', 3, 29, 'crosshair');
  set('stamp', '<circle cx="16" cy="6.5" r="4.5"/><path d="M14 11h4v6h-4Z"/><path d="M7 17h18v6H7Z"/><path d="M6 27h20" stroke-width="2.4"/>', 16, 28, 'pointer');
}
/* ---------- máquina de escribir: el texto aparece letra a letra y cada sílaba suena ---------- */
/* El texto que falta queda transparente: ocupa su lugar (la burbuja no salta) y sigue en innerText. */
const typing = new Map();
const VOWEL = { a: 'a', á: 'a', e: 'e', é: 'e', i: 'i', í: 'i', o: 'o', ó: 'o', u: 'u', ú: 'u', ü: 'u', y: 'i' };
/* para cada carácter: letra, si empieza sílaba, vocal, consonante de antes y altura según la frase */
function sylPlan(text) {
  const plan = [];
  const sentences = text.match(/[^.?!…]+[.?!…]*/g) || [text];
  for (const sen of sentences) {
    const idx = [];
    for (let i = 0; i < sen.length; i++) { const c = sen[i].toLowerCase(), p = (sen[i - 1] || ' ').toLowerCase(); if (VOWEL[c] && !VOWEL[p]) idx.push(i); }
    const end = sen.trim().slice(-1), n = idx.length, pitchOf = [];
    idx.forEach((i, k) => {
      let pitch = 1.06 - 0.12 * (k / Math.max(1, n - 1));
      if (end === '?' && k >= n - 3) pitch *= 1 + 0.1 * (k - (n - 4));
      else if (end === '!' && k < 2) pitch *= 1.16;
      else if (k === n - 1) pitch *= 0.9;
      if (sen[i - 2] === ',' || sen[i - 1] === ',') pitch *= 1.04;
      pitchOf[k] = pitch;
    });
    let k = -1;
    for (let i = 0; i < sen.length; i++) {
      const syl = idx[k + 1] === i;
      if (syl) k++;
      const prev = sen[i - 1] || '';
      plan.push({ c: sen[i], syl, v: VOWEL[sen[i].toLowerCase()] || null, cons: syl && /\p{L}/u.test(prev) && !VOWEL[prev.toLowerCase()] ? prev : '', pitch: pitchOf[Math.max(0, k)] || 1, stress: syl && k === n - 2 });
    }
  }
  return plan;
}
/* dice un texto sin escribirlo (muestras del panel de voces) */
let sampleT = 0;
function speakSample(voice, text, styleId, done) {
  const plan = sylPlan(text), r = SND.rate(voice, styleId);
  let i = 0;
  const step = () => {
    if (i >= plan.length) { done && done(); return; }
    const p = plan[i++];
    SND.char(voice, p, styleId);
    sampleT = setTimeout(step, ',;:'.includes(p.c) ? r * 5 : '.?!…'.includes(p.c) ? r * 8 : r);
  };
  step();
}
function typeBubble(el, voice) {
  if (reduce) { if (voice && !quiet) 'aeo'.split('').forEach((v, i) => setTimeout(() => SND.char(voice, { c: v, syl: true, v, cons: '', pitch: 1 - i * 0.05, stress: false }), i * 110)); return; }
  const segs = [];
  const walk = (node, spoken) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 3) { if (ch.textContent.trim()) segs.push({ node: ch, spoken }); }
      else if (ch.nodeType === 1 && ch.tagName !== 'B') walk(ch, spoken && ch.tagName !== 'EM');
    }
  };
  walk(el, true);
  if (!segs.length) return;
  for (const sg of segs) {
    const text = sg.node.textContent, on = document.createElement('span'), off = document.createElement('span');
    off.className = 'tw-off'; off.textContent = text;
    sg.node.replaceWith(on, off);
    Object.assign(sg, { text, on, off, i: 0, plan: sg.spoken && voice ? sylPlan(text) : null });
  }
  const rate = SND.VOICES[voice] ? SND.rate(voice) : el.classList.contains('note') ? 16 : 22;
  const fig = voice === 'ruben' ? 'ruben' : voice === 'ibarra' ? 'ibarra' : voice === 'nurse' ? 'marta' : '';
  const st = { segs, k: 0, timer: 0, fig };
  typing.set(el, st);
  el.setAttribute('aria-busy', 'true');
  if (fig) stage.dataset.talk = fig;
  const step = () => {
    const sg = st.segs[st.k];
    if (!sg) { stopTyping(el); return; }
    const c = sg.text[sg.i];
    sg.i++;
    sg.on.textContent = sg.text.slice(0, sg.i);
    sg.off.textContent = sg.text.slice(sg.i);
    let wait = sg.spoken ? rate : 12;
    if (fig === 'ruben' && sg.spoken && TRES.ok) TRES.di(c);
    if (sg.plan && sg.plan[sg.i - 1]) {
      const p = sg.plan[sg.i - 1], dur = quiet ? 0 : SND.char(voice, p);
      if (fig && p.syl) { stage.dataset.mo = fig; clearTimeout(st.mo); st.mo = setTimeout(() => { if (stage.dataset.mo === fig) stage.dataset.mo = ''; }, Math.max(70, (dur || 0.1) * 650)); }
    }
    if (sg.spoken) { if (',;:'.includes(c)) wait = rate * 5; else if ('.?!…'.includes(c)) wait = rate * 8; }
    if (sg.i >= sg.text.length) { st.k++; if (sg.spoken && st.segs[st.k] && !st.segs[st.k].spoken) wait = 260; }
    st.timer = setTimeout(step, wait);
  };
  st.timer = setTimeout(step, 120);
}
function stopTyping(el) {
  const st = typing.get(el);
  if (!st) return false;
  clearTimeout(st.timer); clearTimeout(st.mo);
  for (const sg of st.segs) if (sg.on && sg.on.isConnected) { sg.on.textContent = sg.text; sg.off.textContent = ''; }
  typing.delete(el);
  el.removeAttribute('aria-busy');
  if (el.id === 'bPac') renderLog();
  if (st.fig && ![...typing.values()].some((x) => x.fig === st.fig)) { if (stage.dataset.talk === st.fig) stage.dataset.talk = ''; if (stage.dataset.mo === st.fig) stage.dataset.mo = ''; }
  return true;
}