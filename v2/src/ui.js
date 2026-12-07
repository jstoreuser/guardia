/* ================= interfaz: escena, papeles, preguntas ================= */
const CASO = JSON.parse(document.getElementById('caso').textContent);
const G = createEngine(CASO);
const $ = (id) => document.getElementById(id);
const stage = $('stage'), wrap = $('wrap'), ruben = $('ruben'), ibarra = $('ibarra'), marta = $('marta');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAC = CASO.paciente;
const PAC_NAME = PAC.nombre.split(' ')[0];
const ZOOM = { s: 2.5, tx: 0, ty: -695 }; // igual que .stage[data-pos="camilla"] .world
const CAM_FLAG = (CASO.camilla || {}).flag || 'en_camilla';
const CAM_NODE = (CASO.camilla || {}).accion || 'a_camilla';
const SEC_LABEL = { anamnesis: 'Interrogatorio', examen: 'Examen físico', estudios: 'Estudios', indicaciones: 'Indicaciones' };
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lowerFirst = (x) => (/^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
const ICON = {
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
};

let ui, timers = [], doorAnim = null, doorDeg = 0;
const closes = createCloses({ stage, reduce, play: (name) => { if (!quiet) SND.play(name); } });
let orgOpen = false;
function freshUI() {
  return { pos: 'fuera', busy: false, jefe: null, last: null, newest: -1, lifted: null,
    deflect: 0, pres: null, stampSel: null, arriving: null, papersSig: '', thud: false, nurseSay: null, held: new Set(), mate: false, mates: 0, sel: [], quejas: 0,
    paso: 'hablar', tema: null, follow: [], log: [], viaje: null, pensando: false, trasModal: null, pintado: {} };
}

/* ---------- figuras ---------- */
const FIG = {
  puerta: { x: 911, foot: 557, h: 211 },
  entra: { x: 857, foot: 685, h: 394 },
  sienta: { x: 620, top: 252, u: 1.9 },
  parado: { x: 560, top: 150, u: 1.9 },
  biombo: { x: 205, foot: 612, h: 300 },
  ibJefe: { x: 930, foot: 650, h: 330 },
  ibFuera: { x: 905, foot: 560, h: 220 },
};
function placeFig(el, p, instant) {
  let u, x, y;
  if (p.u) { u = p.u; x = p.x - 120 * u; y = p.top; } else { u = p.h / 482; x = p.x - 120 * u; y = p.foot - 496 * u; }
  if (instant) el.style.transition = 'none';
  el.style.transform = `translate(${x}px, ${y}px) scale(${u})`;
  if (instant) { el.offsetWidth; el.style.transition = ''; }
}
function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
/* ---------- la puerta: primero gira el picaporte, después la hoja se abre con peso y se asienta ---------- */
let doorHandle = 0;
function drawDoor(ghost) {
  $('doorLeaf').innerHTML = doorLeaf(doorDeg, ghost, doorHandle);
  document.querySelectorAll('.fig').forEach((f) => { if (f._p && f._p.z > ZB - 0.03) doorClip(f, f._p); });
  stage.style.setProperty('--door', Math.pow(Math.max(0, doorDeg) / 80, 0.75).toFixed(3));
}
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function setDoor(target, ms = 800, ghost = false) {
  cancelAnimationFrame(doorAnim);
  const from = doorDeg, opening = target > from;
  if (reduce || ms === 0) { doorDeg = target; doorHandle = 0; drawDoor(ghost); return; }
  const hMs = opening && from < 2 ? 230 : 0, t0 = performance.now();
  if (hMs) SND.play('latch');
  if (opening) SND.play('creak', hMs + 60);
  else SND.play('doorClose', ms * 0.85);
  const step = (now) => {
    const t = now - t0;
    doorHandle = hMs ? (t < hMs ? t / hMs : Math.max(0, 1 - (t - hMs) / 280)) : 0;
    const k = Math.max(0, Math.min(1, (t - hMs) / ms));
    let e;
    if (opening) e = k < 0.72 ? 1.045 * easeInOutCubic(k / 0.72) : 1 + 0.045 * Math.exp(-((k - 0.72) / 0.28) * 3) * Math.cos(((k - 0.72) / 0.28) * Math.PI * 1.5);
    else e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 - 0.035 * Math.sin(((k - 0.85) / 0.15) * Math.PI);
    doorDeg = from + (target - from) * e;
    drawDoor(ghost && doorDeg < 4);
    if (k < 1 || t < hMs + 280) doorAnim = requestAnimationFrame(step);
    else { doorDeg = target; doorHandle = 0; drawDoor(ghost); }
  };
  doorAnim = requestAnimationFrame(step);
}

/* ---------- caminar sobre el piso: posición y escala salen de la perspectiva, y los pies se apoyan ---------- */
const HEIGHT = { ruben: 1.72, ibarra: 1.65, marta: 1.52 };
/* corr: al fondo del pasillo, detrás de la puerta. nAside: Marta sostiene la puerta, a un costado, mientras pasa el paciente */
const SPOT = { door: [1.53, 5.42], chair: [-0.15, 2.08], nBed: [-1.86, 4.66], nOff: [-0.1, 4.25], biombo: [-2.5, 3.6], ibDoor: [1.5, 5.45], ibIn: [1.05, 3.44], nDoor: [1.5, 5.45], nDesk: [1.0, 3.15], nCall: [1.5, 5.3], nAside: [1.98, 4.85], corr: [1.6, 7.6] };
const PATHS = {
  entra: [SPOT.door, [1.28, 4.45], [0.55, 3.05], SPOT.chair],
  biombo: [SPOT.chair, [-0.95, 2.55], [-1.95, 3.2], SPOT.biombo],
  ibIn: [SPOT.corr, SPOT.ibDoor, [1.32, 4.45], SPOT.ibIn],
  nIn: [SPOT.corr, SPOT.nDoor, [1.32, 4.4], SPOT.nDesk],
  nBedDesk: [SPOT.nBed, [-0.6, 3.9], SPOT.nDesk],
  nOut: [SPOT.nDesk, [1.32, 4.4], SPOT.nDoor, SPOT.corr],
};
const whoOf = (fig) => (fig === ibarra ? 'ibarra' : fig === marta ? 'marta' : 'ruben');
const figAt = (who, X, z) => { const f = P(X, 0, z); return { x: f[0], foot: f[1], h: HEIGHT[who] * K / z, z }; };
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
/* el que sale cierra la puerta detrás suyo apenas cruza el umbral */
function closeBehind(fig, ms = 850) {
  let done = false;
  const go = () => { if (done) return; done = true; setDoor(0, ms); };
  const tick = () => { if (done) return; if (fig._p && fig._p.z > ZB + 0.45) { go(); return; } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  return go;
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
function walkPath(fig, pts, ms, done) {
  stopWalk(fig);
  const who = whoOf(fig), end = figAt(who, ...pts[pts.length - 1]);
  if (reduce || ms <= 0) { placeRaw(fig, end); if (done) done(); return; }
  const seg = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  const stepLen = who === 'ibarra' ? 0.66 : who === 'marta' ? 0.46 : 0.54, A = 0.55, t0 = performance.now();
  const q = (sel) => [...fig.querySelectorAll(sel)];
  const legA = q('.leg-a'), legB = q('.leg-b'), armA = q('.arm-l, .p-rest'), armB = q('.arm-r'), bobs = q('.bob'), ups = q('.r-up, .i-up, .n-up');
  fig.classList.add('jswalk');
  fig.style.transition = 'none';
  let plants = 0;
  const w = { raf: 0 };
  walking.set(fig, w);
  const frame = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    let d = L * (0.5 - 0.5 * Math.cos(Math.PI * k));
    // el cuerpo avanza entre apoyos y casi se detiene cuando el pie toca el piso
    d = Math.max(0, Math.min(L, d - (A * stepLen / (2 * Math.PI)) * Math.sin((2 * Math.PI * d) / stepLen)));
    let r = d, i = 0;
    while (i < seg.length - 1 && r > seg[i]) { r -= seg[i]; i++; }
    const f = seg[i] ? Math.min(1, r / seg[i]) : 1;
    const X = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    const at = figAt(who, X, z);
    fig.style.transform = figTransform(at);
    doorClip(fig, at);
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
/* arrimar la silla y sentarse; pararse */
function sitDown(ms = 800) {
  SND.play('chair');
  pulseClass($('chair'), 'pulled', 900);
  settle(ruben, FIG.sienta, ms);
}
function standUp(ms = 700) {
  SND.play('chair');
  settle(ruben, figAt('ruben', ...SPOT.chair), ms, 'cubic-bezier(.3,0,.2,1)');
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
/* pos: fuera, silla, moving y camilla (la cámara junto a él) */
const acostado = () => ui.pos === 'camilla';
function setPos(pos) { ui.pos = pos; stage.dataset.pos = pos; wrap.dataset.pos = pos; stage.dataset.bed = acostado() ? '1' : ''; }

/* ---------- hoja de guardia ---------- */
const inicial = (id) => (CASO.papeles_iniciales || []).find((p) => p.id === id) || { campos: {} };
function lineHTML(e, i) {
  const frase = e.frase ? ` frase" data-frase="${e.frase}` : '';
  return `<li class="${i === ui.newest ? 'new' : ''}">${e.q ? `<span class="hq">${esc(e.q)}</span>` : ''}<span class="pen${frase}">${esc(e.text)}</span></li>`;
}
function destinoHTML() {
  const E = G.s.end;
  if (E) {
    const lab = CASO.sellos[E.sello].label;
    return `<div class="imprint ${E.sello}${ui.thud ? ' thud' : ''}">${esc(lab)}</div>${E.det.label ? `<small>${esc(E.det.label)}</small>` : ''}`;
  }
  if (ui.lifted) return `<div class="imprint ghost ${ui.lifted}">${esc(CASO.sellos[ui.lifted].label)}</div>`;
  return '';
}
/* la sospecha del médico, escrita en la hoja y repetida donde se elige qué preguntar o indicar */
function sospHTML() {
  if (!G.s.opened || ui.pos === 'fuera') return '';
  const q = G.sospecha();
  return `<button type="button" class="sosp" data-act="sosp" aria-haspopup="dialog" ${G.s.end ? 'disabled' : ''}><span class="k">Sospecho</span><span class="${q ? 'pen mktxt' : 'sosp__no'}">${q ? esc(q.label) : 'sin anotar'}</span></button>`;
}
function openSosp(from) {
  ui.sospFrom = from;
  const cur = G.s.sospecha;
  openModal(`<div class="paper sospm"><h3 class="ptitle" id="modalTitle">¿Qué sospechás?</h3><p class="psub">${esc(PAC.nombre)} · ${fmtT(G.s.t)}</p>
    <div class="chips" role="radiogroup" aria-labelledby="modalTitle">${CASO.sospechas.map((q) => `<button type="button" class="chip" role="radio" aria-checked="${q.id === cur}" data-sosp="${esc(q.id)}">${esc(q.label)}</button>`).join('')}
    <button type="button" class="chip" role="radio" aria-checked="${!cur}" data-sosp="">Todavía no sé</button></div></div><div class="modal__acts">${closeBtn('Cancelar')}</div>`);
}
function setSosp(id) {
  G.sospechar(id || null);
  closeModal(true);
  if (ui.sospFrom === 'indic') openIndic(ui.indic ? ui.indic.q : '');
  if (!quiet) SND.play('pen', 60);
  render();
}
function hojaHTML(mode) {
  const H = inicial('hoja').campos, big = mode === 'big';
  const tri = String(CASO.triage.color || '').toLowerCase();
  const seated = ui.pos !== 'fuera';
  const vit = Object.entries(CASO.vitales).map(([k, x]) => `${k} ${x}`).join(' · ');
  const motivo = esc(H.motivo || CASO.triage.motivo);
  const triage = `<span class="triage" style="--tri: var(--g-triage-${esc(tri)})">Triage ${esc(tri)}</span>`;
  const all = G.s.hoja;
  if (!big) {
    const n = mode === 'held' ? 6 : 4;
    const from = Math.max(0, all.length - n);
    return `
    <div class="hoja__head"><b>Hoja de guardia</b><span>${seated ? `${esc(PAC.nombre)} · ${PAC.edad}` : `n.º 0417 · ${esc(PAC.hora)}`}</span></div>
    <div class="hoja__top sm"><div>
      <div class="row">${triage}<span class="pen one">${motivo}</span></div>
      <div class="row"><span class="pen one vit">${esc(vit)}</span></div>
    </div><div class="destino sm"><span>Destino</span>${destinoHTML()}</div></div>
    ${sospHTML()}
    ${all.length > n ? `<div class="hoja__more">${all.length} anotaciones · levantá la hoja para verlas todas</div>` : ''}
    <ul class="lines">${all.slice(from).map((e, j) => lineHTML(e, from + j)).join('')}</ul>`;
  }
  const body = Object.entries(SEC_LABEL).map(([sec, label]) => {
    const list = all.map((e, i) => [e, i]).filter(([e]) => e.sec === sec);
    return list.length ? `<div class="sec">${label}</div><ul class="lines">${list.map(([e, i]) => lineHTML(e, i)).join('')}</ul>` : '';
  }).join('') || `<div class="sec">Interrogatorio</div><p class="empty">Todavía no anotaste nada.</p>`;
  return `
    <div class="hoja__head"><b id="modalTitle">Hoja de guardia</b><span>n.º 0417 · ${esc(PAC.hora)}</span></div>
    <div class="hoja__top"><div>
      ${triage}
      <div class="row"><span class="k">Paciente</span>${seated ? `<span class="pen">${esc(PAC.nombre)} · ${PAC.edad} años</span>` : '<span class="blank" style="min-width:120px"></span>'}</div>
      <div class="row"><span class="k">Motivo</span><span class="pen">${motivo}</span></div>
      <div class="row"><span class="k">Enfermería</span><span class="pen">${esc(H.enfermeria || '')}</span></div>
    </div><div class="destino"><span>Destino</span>${destinoHTML()}</div></div>
    <div class="row"><span class="k">Signos</span><span class="pen">${esc(vit)}</span></div>
    ${sospHTML()}
    ${body}`;
}
/* la billetera de Rubén, gastada, apoyada sobre la esquina de su receta */
function walletSVG() {
  return `<svg class="wallet" viewBox="0 0 84 60" aria-hidden="true" focusable="false">
    <path d="M6 14 C6 9 9 7 14 7 L72 5 C77 5 80 8 80 13 L80 46 C80 51 77 54 72 54 L14 55 C9 55 6 52 6 47Z" fill="${C.dogDark}" stroke="${C.ink}" stroke-width="1.6"/>
    <path d="M6 30 C30 34 56 34 80 28 L80 46 C80 51 77 54 72 54 L14 55 C9 55 6 52 6 47Z" fill="${C.shoe}" opacity=".45"/>
    <path d="M11 12 L75 10 L75 49 L11 50Z" fill="none" stroke="${C.manila}" stroke-width="1" stroke-dasharray="2.6 2.2" opacity=".55"/>
    <path d="M43 6 L43 55" stroke="${C.ink}" stroke-width="1.4" opacity=".55"/>
    <path d="M46 8 C48 22 47 40 46 53" stroke="${C.dogDark}" stroke-width="1.2" opacity=".5" fill="none"/>
    <path d="M58 13 L74 12 L74 22 L58 23Z" fill="${C.card}" opacity=".75" stroke="${C.ink}" stroke-width=".8"/>
    <path d="M10 16 C20 13 30 12 40 12" stroke="${C.card}" stroke-width="1.6" opacity=".22" fill="none" stroke-linecap="round"/>
    <path d="M18 40 c6 3 12 3 18 0 M54 44 c5 2 10 2 15 -1" stroke="${C.ink}" stroke-width="1" opacity=".35" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function recetaHTML(big) {
  const R = inicial('receta');
  const meds = Object.entries(R.campos).filter(([k]) => k !== 'fecha').map(([, x]) => esc(x)).join('<br>');
  return `<h4${big ? ' id="modalTitle"' : ''}>${esc(R.titulo)}</h4><small>Paciente: ${esc(PAC.nombre)}</small><small>Fecha: ${esc(R.campos.fecha || '')}</small>
    <div class="rp">Rp/<br>${meds}</div><div class="firma">Firma y sello</div>`;
}

/* ---------- papeles de resultados ---------- */
const PAPER_POS = [{ x: 30, y: 14, w: 202, h: 114, r: -1.5 }, { x: 36, y: 46, w: 196, h: 114, r: 1.5 }, { x: 26, y: 78, w: 204, h: 108, r: -1 }, { x: 34, y: 102, w: 198, h: 104, r: 1 }];
const paperSpec = (id) => (CASO.papeles || {})[id] || {};
const resultados = () => G.s.papers.map((p, i) => [p, i]).filter(([p]) => !p.inicial && !ui.held.has(p));
function paperBtn(p, i, style) {
  const spec = paperSpec(p.id), n = G.byId.get(p.node), ecg = spec.tipo === 'ecg';
  const mini = ecg ? ecgSVG(spec, { mm: 0.74, mini: true }) : `<ul class="lines">${p.text.split(/\.\s+/).slice(0, 3).map((x) => `<li style="font-size:9.5px">${esc(x)}</li>`).join('')}</ul>`;
  return `<button type="button" class="paper res${ecg ? ' ecgp' : ''}${p.read ? '' : ' unread'}${ui.arriving === p ? ' in' : ''}" data-paper="${i}" data-papel="${esc(p.id)}" style="${style}"
      aria-label="${esc(n.q)}, resultado de las ${fmtT(p.t)}${p.read ? '' : ', sin leer'}" data-tip="${esc(n.q)} · ${p.read ? 'leer' : 'sin leer'}"><b>${esc(n.q)}</b><small>${fmtT(p.t)}</small>${mini}</button>`;
}
function papersHTML() {
  return resultados().map(([p, i], k) => {
    const pos = PAPER_POS[k % PAPER_POS.length];
    return paperBtn(p, i, `left:${pos.x}px;top:${pos.y}px;width:${pos.w}px;height:${pos.h}px;transform:rotate(${pos.r}deg)`);
  }).join('');
}
/* junto a la camilla, los resultados quedan en la mano: los dos últimos, el más nuevo arriba */
/* Lo que nadie abrió late con el mismo borde de luz que marca lo que se puede tocar. Va en la capa de los bordes,
   por encima de la luz de la sala: dibujado en el papel, la penumbra lo apagaba. */
function renderPrims() {
  const list = resultados();
  const tray = list.map(([p, i], k) => {
    if (p.read) return '';
    const a = PAPER_POS[k % PAPER_POS.length], next = list[k + 1] && PAPER_POS[(k + 1) % PAPER_POS.length];
    const h = next && next.y > a.y ? next.y - a.y : a.h;
    return `<i class="prim${h < a.h ? ' open' : ''}" data-prim="${esc(p.id)}" style="left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${h}px;transform:rotate(${a.r}deg)"></i>`;
  }).join('');
  const rx = G.s.papers.find((p) => p.id === 'receta');
  const html = `<div class="tray">${tray}</div>${rx && !rx.read && ui.pos !== 'fuera' ? '<i class="prim prim--rx" data-prim="receta"></i>' : ''}`;
  if (html === ui.primHTML) return;
  ui.primHTML = html;
  $('prims').innerHTML = html;
}
function renderPapers() {
  renderPrims();
  const sig = G.s.papers.map((p) => `${p.id}${p.read ? 1 : 0}`).join('|') + (ui.arriving ? '*' : '');
  if (sig === ui.papersSig) return;
  ui.papersSig = sig;
  $('papers').innerHTML = papersHTML();
  if (ui.arriving) {
    ui.arriving = null;
    if (!quiet) SND.play('paper', 80);
    requestAnimationFrame(() => requestAnimationFrame(() => { document.querySelectorAll('.res.in').forEach((el) => el.classList.remove('in')); ui.papersSig = ''; }));
  }
}

/* ---------- zonas clicables ---------- */
const examNodes = () => CASO.nodos.filter((n) => G.tipo(n) === 'examen' && G.s.visible.has(n.id));
/* Sin recuadros: el botón tiene la forma del objeto (clip-path) y al pasar o enfocar se enciende un borde
   de luz que sigue su contorno, con una etiqueta de papel junto al cursor. */
const ptsCss = (pts, x0, y0) => pts.map(([x, y]) => `${(x - x0).toFixed(1)}px ${(y - y0).toFixed(1)}px`).join(',');
function hotsHTML() {
  const b = (id, x, y, w, h, label, on, extra = '', cur = 'look') => (on
    ? `<button type="button" class="hot ${extra}" data-hot="${id}" data-cur="${cur}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" aria-label="${esc(label)}"></button>` : '');
  const free = libre();
  if (ui.pos === 'camilla') {
    if (!free) return '';
    const Z = bodyZones(), ex = examNodes();
    let s = '';
    for (const [zid, z] of Object.entries(Z)) {
      const list = ex.filter((n) => (n.zona || 'torax') === zid);
      if (!list.length) continue;
      const done = list.every((n) => G.s.doneSet.has(n.id));
      const label = (CASO.zonas || {})[zid] || zid;
      s += b('z:' + zid, z.x - z.r, z.y - z.r, z.r * 2, z.r * 2, `${label} · examinar`, true, `body${done ? ' done' : ''}`);
    }
    for (const [tid, t] of Object.entries(CART_TOOLS)) {
      if (!ex.some((n) => n.herramienta === tid)) continue;
      s += b('t:' + tid, t.x - 13, t.y - 9, 26, 18, `${(CASO.herramientas || {})[tid] || tid} · usar`, true, 'body tool', 'hand');
    }
    return s;
  }
  const S = HOT_SHAPES();
  const sh = (id, label, on, cur) => {
    if (!on) return '';
    const pts = S[id], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    return `<button type="button" class="hot" data-hot="${id}" data-cur="${cur}" style="left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;clip-path:polygon(${ptsCss(pts, x0, y0)})" aria-label="${esc(label)}"></button>`;
  };
  const seated = ui.pos === 'silla', canStamp = seated && free;
  return sh('phone', 'Teléfono · presentarle el caso al jefe', seated && free, 'talk')
    + sh('exam', 'Tensiómetro · examinar al paciente', seated && free, 'look')
    + sh('biombo', 'Camilla · examinar detrás del biombo', seated && free, 'look')
    + sh('orden', 'Hoja de indicaciones · estudios y medicación', seated && free, 'hand')
    + sh('alta', 'Sello · Alta', canStamp, 'stamp')
    + sh('observacion', 'Sello · Observación', canStamp, 'stamp')
    + sh('pase', 'Sello · Pase a sala', canStamp, 'stamp')
    + sh('mate', 'Tomar un mate', !ui.mate && !G.s.end, 'hand');
}
const HL_SRC = { mate: '#mateG', phone: '#phone', exam: '#tensioG', biombo: '#bioClosed', orden: '#padG', alta: '#st-alta', observacion: '#st-observacion', pase: '#st-pase' };
const hlFilter = (id, r, cls, op, lift) => `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
  <feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/><feComposite in="d" in2="SourceAlpha" operator="out" result="ring"/>
  <feGaussianBlur in="ring" stdDeviation=".4" result="rb"/><feFlood class="${cls}" flood-opacity="${op}" result="c"/><feComposite in="c" in2="rb" operator="in" result="r"/>
  <feFlood class="hl-l" flood-opacity="${lift}" result="l"/><feComposite in="l" in2="SourceAlpha" operator="in" result="lift"/>
  <feMerge><feMergeNode in="lift"/><feMergeNode in="r"/></feMerge></filter>`;
function rimsSVG() {
  return `<svg viewBox="0 0 1440 900" aria-hidden="true"><defs>${hlFilter('hlRim', 1.2, 'hl-c', 0.5, 0.06)}${hlFilter('hlFocus', 1.5, 'hl-f', 0.85, 0.05)}</defs>${
    Object.entries(HL_SRC).map(([id, src]) => `<g class="rim-g" data-rim="${id}"><use class="rim-use" href="${src}"/></g>`).join('')}</svg>`;
}
/* resaltado y etiqueta */
let hlId = null;
function setHL(id, focus) {
  document.querySelectorAll('.rim-g.on').forEach((g) => g.classList.remove('on', 'focus'));
  hlId = id || null;
  const g = id && document.querySelector(`.rim-g[data-rim="${id}"]`);
  if (g) { g.classList.add('on'); g.classList.toggle('focus', !!focus); }
}
function toStageXY(cx, cy) { const r = $('frame').getBoundingClientRect(), k = r.width / 1440; return [(cx - r.left) / k, (cy - r.top) / k]; }
function showTip(text, x, y) {
  const t = $('tip');
  if (!text) { t.hidden = true; return; }
  if (t.textContent !== text) t.textContent = text;
  t.hidden = false;
  const w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = `${Math.max(8, Math.min(1440 - w - 8, x)).toFixed(0)}px`;
  t.style.top = `${Math.max(8, Math.min(900 - h - 8, y)).toFixed(0)}px`;
}
const tipTarget = (el) => el && el.closest && el.closest('#stage [data-hot], #stage [data-tip], [data-frase]');
const tipText = (el) => (el.matches('[data-frase]') ? 'Arrastrá la frase hasta un papel para cotejar' : el.dataset.tip || el.getAttribute('aria-label') || '');
const focusedHot = () => { const a = document.activeElement; return a && a.dataset && a.dataset.hot; };
document.addEventListener('pointermove', (e) => {
  if (stage.classList.contains('dragging') || !$('modal').hidden) { showTip(''); return; }
  const el = tipTarget(e.target);
  if (!el) { if (hlId && focusedHot() !== hlId) setHL(null); showTip(''); return; }
  if ((el.dataset.hot || null) !== hlId) setHL(el.dataset.hot);
  const [x, y] = toStageXY(e.clientX, e.clientY);
  showTip(tipText(el), x + 18, y + 22);
});
document.addEventListener('focusin', (e) => {
  const el = tipTarget(e.target);
  if (!el || !el.matches(':focus-visible')) return;
  setHL(el.dataset.hot, true);
  const r = el.getBoundingClientRect(), [x, y] = toStageXY(r.left + r.width / 2, r.bottom);
  showTip(tipText(el), x - 40, y + 8);
});
document.addEventListener('focusout', (e) => { if (tipTarget(e.target)) { setHL(null); showTip(''); } });
document.documentElement.addEventListener('pointerleave', () => showTip(''));
/* cursores dibujados con los colores del juego */
const hexStr = (name) => '#' + hexOf(name).map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
function makeCursors() {
  const ink = hexStr('text'), paper = hexStr('paper');
  const svg = (inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g fill="${paper}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`)}")`;
  const set = (name, inner, hx, hy, fb) => document.documentElement.style.setProperty('--cur-' + name, `${svg(inner)} ${hx} ${hy}, ${fb}`);
  set('hand', '<path d="M11 15V5.5a2 2 0 0 1 4 0V13l.5-1.6a2 2 0 0 1 3.8.6l.2 1.4.4-.8a2 2 0 0 1 3.6 1.2l.2 1 .3-.3a2 2 0 0 1 3.3 1.7c-.2 4-1 7.6-3.3 10.3H13.5c-2-2-4.2-5-6-8.2a2 2 0 0 1 3-2.4Z"/><path d="M15 13v4.5M19.5 13.5v4M23.5 15v3" fill="none"/>', 13, 4, 'pointer');
  set('look', `<circle cx="12.5" cy="12.5" r="8"/><circle cx="12.5" cy="12.5" r="5" fill="none" stroke-opacity=".35"/><path d="M18.5 18.5 27 27" stroke-width="4.2"/><path d="M18.5 18.5 27 27" stroke="${paper}" stroke-width="1.6"/>`, 12, 12, 'zoom-in');
  set('talk', `<path d="M5 6.5h22a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14l-6 5v-5H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z"/><circle cx="10.5" cy="14" r="1.4" fill="${ink}" stroke="none"/><circle cx="16" cy="14" r="1.4" fill="${ink}" stroke="none"/><circle cx="21.5" cy="14" r="1.4" fill="${ink}" stroke="none"/>`, 4, 7, 'pointer');
  set('stamp', '<circle cx="16" cy="6.5" r="4.5"/><path d="M14 11h4v6h-4Z"/><path d="M7 17h18v6H7Z"/><path d="M6 27h20" stroke-width="2.4"/>', 16, 28, 'pointer');
}
/* ---------- burbujas ---------- */
function setBubble(el, who, html, opts = {}) {
  const inner = html ? `${who ? `<b>${esc(who)}</b>` : ''}${html}` : '';
  el.className = `bubble ${el.id === 'bPac' ? 'bubble--pac' : el.id === 'bNurse' ? 'bubble--nurse' : 'bubble--jefe'}${opts.cls ? ' ' + opts.cls : ''}${el.classList.contains('on') && inner ? ' on' : ''}`;
  if (opts.frase) el.dataset.frase = opts.frase; else delete el.dataset.frase;
  if (el.innerHTML === inner || el.dataset.src === inner) { if (inner) el.classList.add('on'); return; }
  stopTyping(el);
  el.classList.remove('on');
  el.innerHTML = inner;
  el.dataset.src = inner;
  if (inner) { requestAnimationFrame(() => el.classList.add('on')); typeBubble(el, opts.voice); }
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
function renderBubbles() {
  const o = ui.last || {};
  const N = ui.nurseSay;
  setBubble($('bNurse'), N ? NURSE.nombre : '', N && N.say ? esc(N.say) : '', { voice: 'nurse' });
  if (ui.jefe) {
    setBubble($('bPac'), '', '');
    setBubble($('bJefe'), 'Dr. Ibarra', ui.jefe.say ? esc(ui.jefe.say) : '', { voice: 'ibarra' });
    return;
  }
  setBubble($('bJefe'), '', '');
  const body = o.say ? esc(o.say) + (o.gesto ? `<em class="gesto">${esc(o.gesto)}</em>` : '') + (o.extra || []).map((x) => `<em class="gesto">${esc(x)}</em>`).join('') : '';
  const voice = o.who === PAC_NAME ? 'ruben' : o.who === 'Enfermería' ? 'nurse' : '';
  setBubble($('bPac'), o.who || '', body, { cls: o.cls, frase: o.frase, voice });
}
/* Una voz por vez. Lo que Marta o Rubén dicen por su cuenta espera a que termine la respuesta que se está leyendo
   y nunca frena al médico: si pregunta otra cosa, esperan a esa respuesta. */
const voces = { cola: [], libre: 0, t: 0 };
const dura = (text) => 700 + (text || '').length * 42;
function hablar(text, run, who) {
  if (quiet) return;
  voces.cola.push({ text, run, who });
  clearTimeout(voces.t);
  voces.t = setTimeout(turno, 0);
}
function turno() {
  clearTimeout(voces.t);
  if (!voces.cola.length || G.s.end) return;
  const falta = voces.libre - performance.now();
  if (falta > 0 || (ui.busy && !ui.viaje) || ui.pensando || ui.jefe || !$('modal').hidden) { voces.t = setTimeout(turno, Math.max(falta, 200)); return; }
  const v = voces.cola.shift();
  v.run();
  voces.libre = performance.now() + dura(v.text);
  voces.t = setTimeout(turno, 60);
}
/* escribir: lo que nadie llegó a decir queda igual en la charla, y lo que Marta traía, en el escritorio */
function callar(escribir) {
  clearTimeout(voces.t);
  if (escribir) { for (const x of voces.cola) registrar({ who: x.who, t: x.text }); ui.held.clear(); ui.papersSig = ''; }
  voces.cola = []; voces.libre = 0;
}
/* Rubén habla sin que le pregunten: cómo se siente lo dice él */
function espontaneo(text) { hablar(text, () => { say({ who: PAC_NAME, say: text }); renderLog(); }, PAC_NAME); }
function say(o) {
  ui.last = o;
  if (o.doc) registrar({ yo: true, html: o.doc, t: o.doc.replace(/<[^>]+>/g, '') });
  if (o.say) registrar({ who: o.who, t: o.say, gesto: o.gesto });
  voces.libre = performance.now() + (o.say ? dura(o.say) : 0);
  renderBubbles();
  if (o.who === 'Examen' && !quiet) SND.play('pen', 300);
  if (o.close === 'puno') life.pose('chest', 7000);
  if (o.close) closes.show(o.close, quiet);
}

/* ---------- reloj ---------- */
let shownT = null;
function renderClock() {
  const t = G.s.t;
  $('hudTime').textContent = fmtT(t);
  const h = (Math.floor(t / 60) % 12) + (t % 60) / 60, m = t % 60;
  const hand = (id, a, len) => { const el = $(id); if (!el) return; el.setAttribute('x2', (Math.sin(a) * len).toFixed(1)); el.setAttribute('y2', (-Math.cos(a) * len).toFixed(1)); };
  hand('clkH', h * Math.PI / 6, 11);
  hand('clkM', m * Math.PI / 30, 17);
  if (shownT !== null && t > shownT) {
    const p = $('hudPlus');
    p.textContent = `+${t - shownT} min`;
    p.classList.remove('on'); p.offsetWidth; p.classList.add('on');
  }
  shownT = t;
}

/* ---------- render ---------- */
function render() {
  stage.dataset.busy = ui.busy ? '1' : '0';
  stage.dataset.jefe = ui.jefe ? '1' : '0';
  $('hojaSmall').innerHTML = hojaHTML('small');
  $('receta').classList.toggle('away', ui.pos === 'fuera');
  $('hots').innerHTML = hotsHTML();
  $('chair').style.display = ui.pos === 'silla' ? 'none' : '';
  for (const k of ['alta', 'observacion', 'pase']) $('st-' + k).classList.toggle('up', ui.lifted === k && !G.s.end);
  renderPapers();
  nurse.sync();
  renderClock();
  renderBubbles();
  renderPanel();
  renderNav();
  if (orgOpen) $('org').innerHTML = orgHTML();
  showTip('');
  if (!document.activeElement || !document.activeElement.dataset || !document.activeElement.dataset.hot) setHL(null);
  const puesto = (x) => { const o = G.anotado(x); return o && o.estado !== 'espera' ? '1' : ''; };
  Object.assign($('lying').dataset, { ecg: puesto('ecg'), via: puesto('via_colocar') });
  const sweat = G.has('diaforesis') ? '2' : '1';
  ruben.dataset.sweat = sweat; $('lying').dataset.sweat = sweat;
  if (ui.newest >= 0 && !quiet) SND.play('pen', 250);
  ui.newest = -1;
  ui.thud = false;
}

/* ---------- llegada ---------- */
/* corridor: la puerta ya está abierta (Marta lo llamó) y él viene por el pasillo; past: avisa cuando ya pasó la puerta */
function callNext(opts = {}) {
  if (ui.pos !== 'fuera' || ui.busy) return;
  ui.busy = true;
  render();
  ruben.dataset.pose = 'chest';
  ruben.dataset.light = 'back';
  if (opts.corridor) {
    placeRaw(ruben, figAt('ruben', ...SPOT.corr));
    later(() => { ruben.classList.remove('hidden'); walkPath(ruben, [SPOT.corr, SPOT.door], 1500); }, 300);
  } else {
    stage.dataset.tube = 'off';
    placeRaw(ruben, figAt('ruben', ...SPOT.door));
    later(() => setDoor(80, 1000, true), 350);
    later(() => { ruben.classList.remove('hidden'); stage.dataset.arrive = '1'; }, 980);
  }
  later(() => { stage.dataset.tube = 'on'; stage.dataset.arrive = ''; ruben.dataset.light = 'half'; walkPath(ruben, PATHS.entra, 2500); }, 1900);
  later(() => { ruben.dataset.light = 'lit'; }, 3300);
  if (opts.past) later(opts.past, 3200);
  else later(() => setDoor(0, 950), 3350);
  later(() => sitDown(), 4420);
  later(() => { ruben.dataset.pose = 'rest'; seated(); $('ask').focus({ preventScroll: true }); }, 5250);
}
function seated() {
  ui.busy = false;
  setPos('silla');
  dropReceta();
  say({ who: PAC_NAME, say: PAC.saludo || 'Buenas noches, doctor.', gesto: inicial('receta').llega });
  render();
}
/* la receta sale de la mano de Rubén con la billetera encima y cae sobre el escritorio */
function dropReceta() {
  const el = $('receta');
  if (reduce) return;
  pulseClass(el, 'drop', 1500);
  if (!quiet) SND.play('paper', 1000);
}
function seatInstant() {
  setDoor(0, 0);
  stage.dataset.tube = 'on';
  ruben.classList.remove('hidden');
  stopWalk(ruben);
  ruben.dataset.light = 'lit';
  placeFig(ruben, FIG.sienta, true);
  setPos('silla');
}

/* ---------- menú chico sobre la escena ---------- */
function toStage(x, y) { return ui.pos === 'camilla' ? [x * ZOOM.s + ZOOM.tx, y * ZOOM.s + ZOOM.ty] : [x, y]; }
function openPop(wx, wy, html) {
  const pop = $('pop');
  pop.innerHTML = html;
  pop.hidden = false;
  const [x, y] = toStage(wx, wy);
  const w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = `${Math.max(12, Math.min(1440 - w - 12, x + 30))}px`;
  pop.style.top = `${Math.max(12, Math.min(900 - h - 12, y - h / 2))}px`;
  const f = pop.querySelector('button:not([disabled])');
  if (f) f.focus();
}
function closePop() { $('pop').hidden = true; }
function onHot(id) {
  if (id === 'mate') return drinkMate();
  if (id === 'phone') return irPaso('decidir', openPresent);
  if (id === 'orden') return irPaso('indicar', () => openIndic());
  if (['alta', 'observacion', 'pase'].includes(id)) return irPaso('decidir', () => openStamp(id));
  if (['exam', 'biombo'].includes(id)) return irPaso('examinar');
  const [kind, key] = id.split(':');
  const ex = examNodes().filter((n) => (kind === 'z' ? (n.zona || 'torax') === key : n.herramienta === key));
  if (ex.length === 1) return ask(ex[0].id);
  const where = kind === 'z' ? bodyZones()[key] : CART_TOOLS[key];
  const title = kind === 'z' ? (CASO.zonas || {})[key] : (CASO.herramientas || {})[key];
  openPop(where.x, where.y, `<h5>${esc(title || key)}</h5>${ex.map((n) => optHTML(n)).join('')}`);
}

/* ---------- papeles levantados ---------- */
let lastFocus = null;
function openModal(html, wide) {
  if ($('modal').hidden) { lastFocus = document.activeElement; if (!quiet) SND.play('rustle'); }
  closePop();
  $('modalCard').className = `modal__card${wide ? ' wide' : ''}${$('modal').hidden ? '' : ' still'}`;
  $('modalCard').innerHTML = html;
  $('modal').hidden = false;
  const f = $('modalCard').querySelector('[data-autofocus]') || $('modalCard').querySelector('button:not([disabled])');
  if (f) f.focus();
}
function closeModal(silent) {
  if ($('modal').hidden) return;
  $('modal').hidden = true;
  leido();
  if (stage.dataset.phone === 'up' && !ui.jefe) { stage.dataset.phone = ''; SND.play('handset'); }
  if (ui.lifted && !G.s.end && !ui.jefe) { ui.lifted = null; render(); }
  const tras = ui.trasModal;
  ui.trasModal = null;
  if (tras) { tras(); return; }
  if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
const closeBtn = (label = 'Dejar en el escritorio') => `<button type="button" class="btn" data-act="close">${label}</button>`;
function openHoja() {
  openModal(`<div class="paper">${hojaHTML('big')}</div><div class="modal__acts">${closeBtn()}</div>`);
}
/* leer un resultado alcanza: al dejarlo, lo que dice queda en la hoja aunque nadie haya tocado "Anotar" */
function leido() {
  const p = G.s.papers[ui.reading];
  ui.reading = null;
  if (!p || G.s.noted.has(p.node)) return;
  const e = G.notePaper(p);
  if (e) ui.newest = G.s.hoja.indexOf(e);
  registrar({ yo: true, html: `<i>Anota: ${esc(lowerFirst(p.text))}</i>`, t: `Anota: ${p.text}` });
  render();
}
function openReceta() {
  if (ui.pos === 'fuera') return;
  const rx = G.s.papers.find((p) => p.id === 'receta');
  if (rx) { G.readPaper(rx); renderPrims(); }
  const hablada = G.s.doneSet.has('receta');
  openModal(`<div class="paper rx">${recetaHTML(true)}</div><div class="modal__acts">${closeBtn('Cerrar')}${hablada ? '' : '<button type="button" class="btn btn--solid" data-act="por-receta">Preguntarle por esta receta</button>'}</div>`);
  render();
}
function openPaper(i) {
  const p = G.s.papers[i];
  if (!p) return;
  G.readPaper(p);
  ui.reading = i;
  const spec = paperSpec(p.id), n = G.byId.get(p.node), noted = G.s.noted.has(p.node);
  const content = spec.tipo === 'ecg'
    ? `<div class="ecgwrap">${ecgSVG(spec, { mm: 4 })}</div><p class="psub" style="margin:8px 0 0">25 mm/s · 10 mm/mV · ${esc(PAC.nombre)}, ${PAC.edad} años · ${fmtT(p.t)}</p>`
    : `<div class="informe"><p class="psub">${esc(spec.encabezado || '')} · ${esc(PAC.nombre)} · ${fmtT(p.t)}</p><ul>${p.text.split(/\.\s+/).filter(Boolean).map((x) => `<li>${esc(x.replace(/\.$/, ''))}</li>`).join('')}</ul></div>`;
  const reading = noted ? `<p class="pen">${esc(p.text)}</p>` : '';
  openModal(`<div class="paper"><h3 class="ptitle" id="modalTitle">${esc(n.q)}</h3>${content}<div class="reading" id="reading">${reading}</div></div>
    <div class="modal__acts">${noted ? '' : `<button type="button" class="btn btn--solid" data-act="note:${i}" data-autofocus>Anotar en la hoja</button>`}${closeBtn('Cerrar')}</div>`, spec.tipo === 'ecg');
  render();
}
function notePaper(i) {
  const p = G.s.papers[i];
  const e = G.notePaper(p);
  if (e) ui.newest = G.s.hoja.indexOf(e);
  $('reading').innerHTML = `<p class="pen new">${esc(p.text)}</p>`;
  const b = $('modalCard').querySelector('[data-act^="note:"]');
  if (b) b.remove();
  $('modalCard').querySelector('[data-act="close"]').focus();
  render();
}

/* ---------- cotejar una frase contra un papel ---------- */
function doCross(fraseId, papelId) {
  closeModal(true);
  const ev = G.cross(fraseId, papelId);
  const quote = (G.s.hoja.find((e) => e.frase === fraseId) || {}).text || '';
  if (ev.kind === 'cross-miss') { say({ doc: `<i>Compara ${esc(quote)} con ${esc(titleOf(papelId))}.</i> No, acá no hay nada que no cierre.` }); render(); return; }
  if (ev.kind === 'cross-done') { say({ doc: '<i>Eso ya lo hablaron.</i>' }); render(); return; }
  registrar({ yo: true, t: ev.node.q });
  responder([ev]);
}

/* ---------- hoja de indicaciones: el formulario entero de la guardia ---------- */
/* Dos pestañas (estudios; medicación y procedimientos), búsqueda como en el anotador y grupos que se abren
   de a uno, como en la lista de preguntas. Cada presentación se anota con un clic; la hoja se firma una vez y
   Marta la hace en ese orden. */
const INDIC_TABS = [['estudios', 'Estudios'], ['medicacion', 'Medicación y procedimientos']];
const ESTADO = {
  espera: () => 'en espera', haciendo: (o) => `hasta ${fmtT(o.fin)}`, efecto: (o) => `hace efecto ${fmtT(o.at)}`,
  laboratorio: (o) => `llega ${fmtT(o.at)}`, hecho: () => 'hecho', frenada: () => 'no lo pasó',
};
function indicChip(it, p) {
  const n = G.byId.get(p.node), o = G.s.orden.find((x) => x.pres === p.id), fijo = !!G.anotado(p.id), k = ui.sel.indexOf(p.id);
  const state = k >= 0 ? `${k + 1}.º` : o ? ESTADO[o.estado](o) : '';
  const text = it.seccion === 'estudios' ? `Pedir${n.demora ? ` · resultado en ${n.demora} min` : ''}` : p.dosis;
  return `<button type="button" class="dose${fijo ? ' done' : ''}" data-order="${esc(p.id)}" ${fijo ? 'disabled' : `aria-pressed="${k >= 0}"`}
    aria-label="${esc(p.label)}${state ? ` · ${esc(state)}` : ''}">${esc(text)}${state ? `<small>${esc(state)}</small>` : ''}</button>`;
}
function indicItem(it, withGroup) {
  const mk = G.sirveItem(it.id);
  return `<li class="indic__it${mk ? ' mk' : ''}" data-item="${esc(it.id)}"><span class="indic__n"><span class="opt__t">${esc(it.nombre)}</span>${mk ? '<span class="sr"> · sirve para tu sospecha</span>' : ''}${withGroup ? `<small>${esc(it.grupo)}</small>` : ''}</span>
    <span class="indic__pres">${it.pres.map((p) => indicChip(it, p)).join('')}</span></li>`;
}
function indicListHTML() {
  const I = ui.indic, q = I.q.trim();
  if (q) {
    const hits = G.matchCatalog(q);
    if (!hits.length) return `<p class="empty">Nada con «${esc(q)}» en el formulario.</p>`;
    return `<ul class="indic__items">${hits.map((h) => indicItem(h.item, true)).join('')}</ul>`;
  }
  return G.catalog[I.tab].map((g) => {
    const open = I.grp === g.grupo, gid = 'ig-' + g.grupo.toLowerCase().replace(/[^a-z]+/g, '');
    return `<div class="cat"><button type="button" class="cat__head" data-igrp="${esc(g.grupo)}" aria-expanded="${open}" aria-controls="${gid}">${ICON.chev}${esc(g.grupo)}${mkCount(g.items.filter((it) => G.sirveItem(it.id)).length)}<small>${g.items.length}</small></button>
      <ul class="cat__list indic__items" id="${gid}" ${open ? '' : 'hidden'}>${open ? g.items.map((it) => indicItem(it, false)).join('') : ''}</ul></div>`;
  }).join('');
}
function renderIndic() {
  const I = ui.indic, list = $('indicList');
  if (!I || !list) return;
  list.innerHTML = indicListHTML();
  for (const b of $('modalCard').querySelectorAll('[data-itab]')) {
    const on = b.dataset.itab === I.tab && !I.q.trim();
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on || I.q.trim() ? 0 : -1;
  }
}
function firmaHTML() {
  const list = ui.sel.map((id, i) => { const p = G.presById.get(id); return `<li><button type="button" class="firma__it" data-order="${esc(id)}" aria-label="Sacar ${esc(p.label)}">${i + 1}. ${esc(p.label)}${ICON.no}</button></li>`; }).join('');
  return `${list ? `<ol class="firma__l" aria-label="Para firmar">${list}</ol>` : `<p class="firma__no">Anotá todo lo que haga falta y firmá una vez. ${esc(NURSE.nombre)} lo hace en ese orden.</p>`}
    <button type="button" class="btn btn--solid" data-act="firmar" ${list ? '' : 'disabled'}>Firmar y dársela a ${esc(NURSE.nombre)}</button>`;
}
function openIndic(q = '', tab) {
  ui.indic = { tab: tab || (ui.indic && ui.indic.tab) || 'estudios', grp: null, q };
  openModal(`<div class="paper indic"><h3 class="ptitle" id="modalTitle">Hoja de indicaciones</h3>
    <p class="psub">${esc(PAC.nombre)} · ${fmtT(G.s.t)}</p>
    ${sospHTML()}
    <div class="indic__tabs" role="tablist" aria-label="Secciones del formulario">${INDIC_TABS.map(([id, label]) => `<button type="button" role="tab" class="indic__tab" data-itab="${id}" aria-selected="false">${label}</button>`).join('')}</div>
    <div class="indic__search">${ICON.search}<label class="sr" for="indicQ">Buscar en el formulario</label><input id="indicQ" type="search" autocomplete="off" spellcheck="false" placeholder="Buscar por nombre…" value="${esc(q)}"></div>
    <div class="indic__list" id="indicList" role="tabpanel" aria-label="Formulario"></div>
    <div class="firma" id="firma"></div></div>
    <div class="modal__acts">${closeBtn('Cerrar')}</div>`, true);
  renderIndic();
  $('firma').innerHTML = firmaHTML();
  requestAnimationFrame(() => { const i = $('indicQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } });
}
function toggleOrder(presId) {
  const k = ui.sel.indexOf(presId), enLista = document.activeElement && document.activeElement.closest('#indicList');
  if (k >= 0) ui.sel.splice(k, 1); else { ui.sel.push(presId); SND.play('pen'); }
  renderIndic();
  $('firma').innerHTML = firmaHTML();
  const b = (enLista && $('indicList').querySelector(`[data-order="${CSS.escape(presId)}"]`)) || $('firma').querySelector('button:not([disabled])') || $('indicQ');
  if (b) b.focus({ preventScroll: true });
}
/* ---------- presentarle el caso al jefe ---------- */
function openPresent() {
  if (!ui.pres) ui.pres = { tiene: new Set(), hip: G.s.sospecha, plan: null };
  if (stage.dataset.phone !== 'up' && !quiet) { stage.dataset.phone = 'up'; SND.play('handset'); }
  renderPresent();
  renderNav();
}
function renderPresent() {
  const P0 = ui.pres, J = CASO.jefe, facts = G.facts();
  const [l1, l2, l3] = J.presentar || ['Lo que tiene', 'Lo que pienso', 'Lo que quiero hacer'];
  const chip = (attr, id, label, on, role = 'aria-pressed') => `<button type="button" class="chip" ${attr}="${esc(id)}" ${role}="${on}">${esc(label)}</button>`;
  const ok = P0.hip && P0.plan;
  openModal(`<div class="paper"><h3 class="ptitle" id="modalTitle">Presentarle el caso al jefe</h3><p class="psub">Dr. Ibarra · office · ${J.min || 0} min</p>
    <div class="field"><h6><b>${esc(l1)}</b> · elegí hasta tres cosas de tu hoja</h6>${facts.length
      ? `<div class="chips">${facts.map((f) => chip('data-tiene', f.id, f.label, P0.tiene.has(f.id))).join('')}</div>` : '<p class="empty">Todavía no anotaste nada.</p>'}</div>
    <div class="field"><h6><b>${esc(l2)}</b></h6><div class="chips" role="radiogroup" aria-label="${esc(l2)}">${(J.hipotesis || []).map((h) => chip('data-hip', h.id, h.label, P0.hip === h.id, 'role="radio" aria-checked')).join('')}</div></div>
    <div class="field"><h6><b>${esc(l3)}</b></h6><div class="chips" role="radiogroup" aria-label="${esc(l3)}">${(J.planes || []).map((h) => chip('data-plan', h.id, h.label, P0.plan === h.id, 'role="radio" aria-checked')).join('')}</div></div>
  </div><div class="modal__acts">${closeBtn('Todavía no')}<button type="button" class="btn btn--solid" data-act="present" ${ok ? '' : 'disabled'}>Llamar al office</button></div>`);
}
function presentLine(sel) {
  const J = CASO.jefe, facts = G.facts();
  const tiene = [...sel.tiene].map((id) => facts.find((f) => f.id === id)?.label).filter(Boolean).map(lowerFirst);
  const hip = (J.hipotesis || []).find((h) => h.id === sel.hip)?.label || '';
  const plan = (J.planes || []).find((p) => p.id === sel.plan)?.label || '';
  return `${esc(PAC.nombre)}, ${PAC.edad}${tiene.length ? `: ${esc(tiene.join(', '))}` : ''}. Pienso en ${esc(lowerFirst(hip))}. Quiero: ${esc(lowerFirst(plan))}.`;
}
function present() {
  const sel = ui.pres;
  closeModal(true);
  const r = G.present({ hip: sel.hip, plan: sel.plan, tiene: [...sel.tiene] });
  ui.pres = null;
  llegan(G.tick());
  stage.dataset.phone = 'up';
  SND.play('dial'); SND.play('ring', 750); SND.play('pickup', 1500);
  setTimeout(() => { stage.dataset.phone = ''; SND.play('handset'); }, 1900);
  ibarraIn(() => {
    registrar({ yo: true, html: presentLine(sel), t: presentLine(sel) });
    ui.jefe = { say: CASO.jefe.entra || '' };
    render();
    later(() => { registrar({ who: 'Dr. Ibarra', t: r.t }); ui.jefe = { say: r.t, acts: `<button type="button" class="btn btn--solid" data-act="thanks">${r.kind === 'aprueba' ? 'Gracias, jefe' : 'Gracias'}</button>` }; render(); focusAhora(); }, 1500);
  });
}
/* los botones de lo que dice alguien están siempre en la franja "ahora" */
function focusAhora() { requestAnimationFrame(() => { const b = $('ahora').querySelector('button'); if (b) b.focus({ preventScroll: true }); }); }
function ibarraIn(then) {
  nurse.away();
  ui.busy = true;
  ui.jefe = { say: '' };
  closePop();
  render();
  setDoor(80, 650);
  ibarra.dataset.light = 'back';
  placeRaw(ibarra, figAt('ibarra', ...SPOT.corr));
  later(() => ibarra.classList.remove('hidden'), 380);
  later(() => walkPath(ibarra, PATHS.ibIn, 1700), 420);
  later(() => { ibarra.dataset.light = 'half'; }, 1100);
  later(() => { ibarra.dataset.light = 'lit'; }, 1500);
  later(() => { stage.dataset.ib = 'in'; }, 2100);
  later(() => then(), reduce ? 0 : 2200);
}
function ibarraOut() {
  ui.jefe = null;
  stage.dataset.ib = '';
  ibarra.dataset.light = 'half';
  const shut = closeBehind(ibarra);
  walkPath(ibarra, PATHS.ibIn.slice().reverse(), 1900, shut);
  later(() => { ibarra.dataset.light = 'back'; }, 1000);
  later(() => { ui.busy = false; render(); }, 1500);
  later(() => ibarra.classList.add('hidden'), 1900);
  render();
}


/* ================= Marta, la enfermera ================= */
/* Al empezar trae la hoja de triage, llama al paciente y se va. Vuelve a la camilla para hacer lo firmado, deja los
   resultados en el escritorio al salir, y trae lo que manda el laboratorio. Un clic en cualquier lado o Esc saltan la caminata. */
const NURSE = { nombre: 'Marta', ...(CASO.enfermera || {}) };
const nurse = (() => {
  let state = 'out', walkEnd = null, hold = 0, startT = 0, pendingStart = null;
  function speak(text, espera) { ui.nurseSay = text ? { say: text, espera } : null; renderBubbles(); }
  function walk(pts, ms, done) {
    walkEnd = { pts, done };
    walkPath(marta, pts, ms, () => { if (!walkEnd) return; walkEnd = null; done(); });
  }
  function skip() {
    let did = false;
    if (pendingStart) { const f = pendingStart; pendingStart = null; clearTimeout(startT); f(); did = true; }
    if (!walkEnd) return did;
    const { pts, done } = walkEnd;
    walkEnd = null;
    stopWalk(marta);
    placeRaw(marta, figAt('marta', ...pts[pts.length - 1]));
    done();
    return true;
  }
  function deliver(v) {
    if (!v.paper) return;
    ui.held.delete(v.paper);
    ui.arriving = v.paper;
    ui.papersSig = '';
    renderPapers();
  }
  function tell(v) {
    registrar({ who: NURSE.nombre, t: v.say });
    speak(v.say);
    renderLog();
    clearTimeout(hold);
    hold = setTimeout(() => speak(''), 1900 + v.say.length * 50);
  }
  function intro() {
    stage.dataset.hoja = 'away';
    startT = setTimeout(() => {
      state = 'entering';
      marta.dataset.face = 'front';
      marta.dataset.carry = '1';
      setDoor(80, 600);
      marta.dataset.light = 'back';
      placeRaw(marta, figAt('marta', ...SPOT.corr));
      pendingStart = () => {
        marta.classList.remove('hidden');
        later(() => { marta.dataset.light = 'half'; }, 750);
        walk(PATHS.nIn, 1800, () => {
          marta.dataset.light = 'lit'; state = 'in'; stage.dataset.nurse = 'desk'; marta.dataset.carry = '';
          stage.dataset.hoja = ''; SND.play('paper', 120);
          registrar({ who: NURSE.nombre, t: NURSE.presenta || '' });
          speak(NURSE.presenta || `Doctor, tiene uno: ${PAC.nombre}, ${PAC.edad}.`, true);
          renderPanel();
          focusAhora();
        });
      };
      startT = setTimeout(() => { const f = pendingStart; pendingStart = null; if (f) f(); }, reduce ? 0 : 420);
    }, reduce ? 0 : 700);
  }
  /* sale por la puerta y se aleja por el pasillo; recién entonces se cierra la puerta */
  function exitBy(pts, ms) {
    stage.dataset.nurse = '';
    later(() => { if (state === 'leaving') marta.dataset.light = 'back'; }, ms * 0.55);
    const shut = closeBehind(marta);
    walk(pts, ms, () => {
      shut();
      marta.classList.add('hidden');
      marta.dataset.face = 'front';
      state = 'out';
    });
  }
  /* la cámara ya está en la camilla: ella entra en cuadro y se queda */
  function toBed(instant) {
    if (state === 'bed') return;
    stopAll();
    marta.classList.remove('hidden');
    const there = () => { state = 'bed'; marta.dataset.light = 'lit'; stage.dataset.nurse = 'bed'; sync(); };
    if (instant || reduce) { placeRaw(marta, figAt('marta', ...SPOT.nBed)); there(); return; }
    state = 'walking';
    marta.dataset.light = 'half';
    placeRaw(marta, figAt('marta', ...SPOT.nOff));
    walk([SPOT.nOff, SPOT.nBed], 1250, there);
  }
  /* terminó la hoja: pasa por el escritorio, deja los papeles y se va */
  function leave(text, dejar) {
    stopWalk(marta);
    clearTimeout(hold);
    speak('');
    state = 'errand';
    sync();
    stage.dataset.nurse = '';
    marta.dataset.carry = text ? '1' : '';
    later(() => walk(PATHS.nBedDesk, 1500, () => {
      marta.dataset.carry = '';
      stage.dataset.nurse = 'desk';
      dejar();
      if (text) tell({ say: text });
      clearTimeout(hold);
      hold = setTimeout(salir, text ? 900 + text.length * 40 : 200);
    }), 700);
  }
  function salir() {
    speak('');
    state = 'leaving';
    marta.dataset.face = 'back';
    marta.dataset.light = 'half';
    setDoor(80, 600);
    exitBy(PATHS.nOut, 2000);
  }
  /* trae al escritorio lo que mandó el laboratorio */
  function errand(v) {
    state = 'errand';
    marta.dataset.face = 'front';
    marta.dataset.carry = '1';
    marta.dataset.light = 'back';
    setDoor(80, 600);
    placeRaw(marta, figAt('marta', ...SPOT.corr));
    marta.classList.remove('hidden');
    later(() => { if (state === 'errand') marta.dataset.light = 'half'; }, 750);
    walk(PATHS.nIn, 1700, () => {
      marta.dataset.light = 'lit';
      marta.dataset.carry = '';
      stage.dataset.nurse = 'desk';
      deliver(v);
      tell(v);
      render();
      clearTimeout(hold);
      hold = setTimeout(salir, 1200 + v.say.length * 45);
    });
  }
  /* trabaja con las manos mientras tenga algo empezado */
  function sync() { marta.classList.toggle('work', state === 'bed' && !G.s.end && G.s.orden.some((o) => o.estado === 'haciendo')); }
  function stopAll() {
    clearTimeout(hold); clearTimeout(startT); pendingStart = null;
    stage.dataset.nurse = '';
    if (walkEnd) { walkEnd = null; stopWalk(marta); }
    state = 'out';
    marta.classList.remove('work');
    marta.classList.add('hidden');
    marta.dataset.face = 'front';
    marta.dataset.carry = '';
  }
  return {
    /* algo que Marta trae o dice; en un salto de escena el papel va directo, sin ella */
    visit(v) {
      if (quiet) { deliver(v); return; }
      if (v.paper) ui.held.add(v.paper);
      hablar(v.say, () => {
        if (v.paper && ui.pos === 'silla' && state === 'out' && !reduce) { errand(v); return; }
        deliver(v); tell(v);
        if (v.paper) render();
      }, NURSE.nombre);
    },
    intro,
    /* "Hacelo pasar": va hasta la puerta, lo llama por el pasillo y se va; entra Rubén */
    call() {
      if (state !== 'in') return;
      clearTimeout(hold);
      state = 'calling';
      stage.dataset.nurse = '';
      speak('');
      renderPanel();
      marta.dataset.face = 'back';
      marta.dataset.light = 'half';
      walk([SPOT.nDesk, [1.32, 4.4], SPOT.nCall], 1000, () => {
        speak(NURSE.llama || `¡${PAC.nombre}!`);
        hold = setTimeout(() => {
          speak('');
          // se corre a un costado y sostiene la puerta; cuando él ya pasó, ella sale por el pasillo
          marta.dataset.face = 'front';
          walk([SPOT.nCall, SPOT.nAside], 700, () => {});
          callNext({
            corridor: true,
            past: () => { state = 'leaving'; marta.dataset.face = 'back'; marta.dataset.light = 'half'; exitBy([SPOT.nAside, SPOT.nDoor, SPOT.corr], 1700); },
          });
        }, reduce ? 500 : 900);
      });
    },
    toBed, sync, skip, leave,
    walking: () => !!(walkEnd || pendingStart),
    /* entra el jefe: ella se corre */
    away() { skip(); stopAll(); speak(''); },
    reset() { stopAll(); ui.nurseSay = null; },
  };
})();

/* ================= un mate ================= */
/* El mate sube a primer plano, se sorbe por la bombilla, ronca vacío y vuelve. No cuesta minutos. */
let mateT = 0;
function drinkMate() {
  if (ui.mate) return;
  ui.mate = true;
  ui.mates = (ui.mates || 0) + 1;
  const el = $('mateUp');
  if (!el.innerHTML) el.innerHTML = mateBigSVG();
  el.hidden = false;
  stage.dataset.mate = 'up';
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  if (!quiet) { SND.play('sip', 650); SND.play('ronco', 2050); }
  // de vez en cuando Rubén mira
  if (ui.pos === 'silla' && ui.mates % 2 === 1) setTimeout(() => pulseClass(ruben, 'look', 1500), 900);
  render();
  clearTimeout(mateT);
  mateT = setTimeout(endMate, reduce ? 2200 : 3400);
}
function endMate() {
  clearTimeout(mateT);
  const el = $('mateUp');
  el.hidden = true;
  el.classList.remove('go');
  stage.dataset.mate = '';
  if (ui) ui.mate = false;
  render();
}

/* ---------- sellos ---------- */
function openStamp(sello) {
  if (ui.lifted !== sello && !quiet) SND.play('stampLift');
  ui.lifted = sello;
  if (!ui.stampSel || ui.stampSel.sello !== sello) ui.stampSel = { sello, one: null, many: new Set() };
  renderStamp();
  render();
}
function renderStamp() {
  const S = ui.stampSel, cfg = CASO.sellos[S.sello];
  const chip = (attr, id, label, on, role) => `<button type="button" class="chip" ${attr}="${esc(id)}" ${role}="${on}">${esc(label)}</button>`;
  let one = [], oneLabel = '', many = [], manyLabel = '';
  if (S.sello === 'alta') { one = (CASO.jefe.hipotesis || []).map((h) => ({ id: h.id, label: h.label })); oneLabel = 'Diagnóstico'; many = cfg.pautas || []; manyLabel = 'Pautas de alarma: que vuelva si tiene'; }
  if (S.sello === 'observacion') { one = (cfg.camas || []).map((c) => ({ id: c, label: c })); oneLabel = 'Cama'; many = cfg.indicaciones || []; manyLabel = 'Indicaciones'; }
  if (S.sello === 'pase') { one = cfg.servicios || []; oneLabel = 'Servicio'; }
  const big = `<div class="paper">${hojaHTML('big')}
    <div class="field"><h6><b>${oneLabel}</b></h6><div class="chips" role="radiogroup" aria-label="${oneLabel}">${one.map((o) => chip('data-one', o.id, o.label, S.one === o.id, 'role="radio" aria-checked')).join('')}</div></div>
    ${many.length ? `<div class="field"><h6><b>${manyLabel}</b></h6><div class="chips">${many.map((m) => chip('data-many', m, m, S.many.has(m), 'aria-pressed')).join('')}</div></div>` : ''}
  </div><div class="modal__acts">${closeBtn('Todavía no')}<button type="button" class="btn btn--solid" data-act="seal" ${S.one ? '' : 'disabled'}>Sellar: ${esc(cfg.label)}</button></div>`;
  openModal(big);
}
function stampDet(S) {
  const cfg = CASO.sellos[S.sello];
  if (S.sello === 'pase') { const sv = (cfg.servicios || []).find((x) => x.id === S.one); return { servicio: S.one, label: sv ? sv.label : '' }; }
  if (S.sello === 'alta') { const h = (CASO.jefe.hipotesis || []).find((x) => x.id === S.one); return { dx: S.one, label: h ? h.label : '', pautas: [...S.many] }; }
  return { cama: S.one, label: S.one, indicaciones: [...S.many] };
}
function seal(det0) {
  const S = ui.stampSel;
  const det = det0 || stampDet(S);
  closeModal(true);
  const r = G.stamp(S.sello, det);
  if (r.kind === 'intercepta') {
    ui.lifted = S.sello;
    ibarraIn(() => {
      registrar({ who: 'Dr. Ibarra', t: r.t });
      ui.jefe = { say: r.t, acts: `<button type="button" class="btn btn--solid" data-act="icp-ok">Tenés razón</button><button type="button" class="btn" data-act="icp-force">Firmar igual</button>` };
      ui.icp = det;
      render(); focusAhora();
    });
    return;
  }
  const lab = CASO.sellos[S.sello].label;
  const doc = `<i>Sella: ${esc(lab)}${det.label ? ` · ${esc(det.label)}` : ''}</i>`;
  if (r.kind === 'rechazado') {
    ui.lifted = null;
    say({ doc, who: '', say: r.d.t, cls: 'narr' });
    render();
    return;
  }
  ui.lifted = null;
  ui.thud = true;
  ui.stampSel = null;
  if (!quiet) { SND.play('stamp'); if (!reduce) pulseClass(stage, 'shake', 450); }
  say({ doc, who: '', say: '' });
  render();
  later(openFinal, 1500);
}

/* ---------- pase de guardia ---------- */
function openFinal() {
  const E = G.s.end;
  if (!E) return;
  const ver = E.d.veredicto || '';
  const cls = ver === 'bien' ? 'bien' : ver === 'con faltas' ? 'faltas' : 'mal';
  const icon = cls === 'bien' ? ICON.ok : cls === 'faltas' ? ICON.warn : ICON.no;
  const ms = G.medidas().map((m) => {
    if (m.id.startsWith('puerta_')) {
      const ok = m.min != null && (m.meta == null || m.min <= m.meta);
      return `<li><span>${esc(m.label)}</span><b class="${ok ? 'ok' : 'no'}">${m.min == null ? 'Sin ECG' : `${m.min} min`}</b>${m.meta != null ? `<small>Meta: ${m.meta} minutos o menos.</small>` : ''}</li>`;
    }
    if (m.de) return `<li><span>${esc(m.label)}</span><b class="${m.n === m.total ? 'ok' : ''}">${m.n} de ${m.total}</b>${m.falta.length ? `<small>Faltó: ${esc(m.falta.join(', ').toLowerCase())}.</small>` : ''}</li>`;
    if (m.id === 'pistas') return `<li><span>${esc(m.label)}</span><b>${m.n}</b>${G.s.intercepts ? `<small>Además, el jefe te frenó ${G.s.intercepts === 1 ? 'una vez' : G.s.intercepts + ' veces'} en la puerta.</small>` : ''}</li>`;
    return '';
  }).join('');
  const lab = CASO.sellos[E.sello].label;
  openModal(`<div class="paper final"><h3 class="ptitle" id="modalTitle">Pase de guardia</h3>
    <p class="psub">${esc(PAC.nombre)} · ${PAC.edad} años · Consultorio 3 · ${PAC.hora} a ${fmtT(E.at)}</p>
    <div class="verdict ${cls}">${icon}${esc(lab)}${E.det.label ? ` · ${esc(E.det.label)}` : ''} · ${esc(ver)}</div>
    <p class="final__t">${esc(E.d.t)}</p>
    <ul class="meas">${ms}<li><span>Lo que fuiste sospechando</span><b>${G.s.sospechas.length}</b><small>${G.s.sospechas.length ? G.s.sospechas.map((x) => `${fmtT(x.t)} ${esc(x.label)}`).join(' · ') : 'No anotaste ninguna sospecha.'}</small></li><li><span>Minutos esperando sin hacer nada</span><b>${G.s.esperado}</b><small>Mientras tarda el laboratorio se puede seguir preguntando y examinando.</small></li>${G.s.frenadas.length ? `<li><span>Marta te frenó</span><b class="no">${G.s.frenadas.length}</b>${G.s.frenadas.map((x) => `<small><strong>${esc(x.label)}.</strong> ${esc(x.porque)}</small>`).join('')}</li>` : ''}</ul>
    ${CASO.repasar ? `<a class="repasar" href="#repasar" data-act="repasar">${ICON.book}Repasar: ${esc(lowerFirst(CASO.repasar))}</a>` : ''}
  </div><div class="modal__acts"><button type="button" class="btn btn--solid" data-act="restart" data-autofocus>Atender de nuevo</button></div>`);
  render();
}

/* ---------- arrastrar una frase hasta un papel ---------- */
function dropMarks(on) {
  document.querySelectorAll('.dropmark').forEach((el) => el.remove());
  if (!on) return;
  const fr = $('frame').getBoundingClientRect();
  document.querySelectorAll('#deskzone [data-papel]').forEach((el) => {
    if (el.classList.contains('away')) return;
    const r = el.getBoundingClientRect();
    const top = Math.max(r.top, fr.top), bottom = Math.min(r.bottom, fr.bottom);
    const d = document.createElement('div');
    d.className = 'dropmark';
    d.dataset.for = el.dataset.papel;
    Object.assign(d.style, { left: `${r.left}px`, top: `${top}px`, width: `${r.width}px`, height: `${Math.max(0, bottom - top)}px` });
    document.body.appendChild(d);
  });
}
let drag = null, justDragged = false;
document.addEventListener('pointerdown', (e) => {
  const f = e.target.closest('[data-frase]');
  if (!f || e.button !== 0 || ui.busy || G.s.end) return;
  e.preventDefault();
  drag = { id: f.dataset.frase, x: e.clientX, y: e.clientY, on: false, text: (G.s.hoja.find((h) => h.frase === f.dataset.frase) || {}).text || f.textContent };
});
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
  if (!drag.on) { drag.on = true; stage.classList.add('dragging'); $('ghost').textContent = drag.text; $('ghost').hidden = false; dropMarks(true); }
  e.preventDefault();
  $('ghost').style.left = `${e.clientX}px`; $('ghost').style.top = `${e.clientY}px`;
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-papel]');
  document.querySelectorAll('.dropmark').forEach((el) => el.classList.toggle('over', !!t && el.dataset.for === t.dataset.papel));
});
document.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.on) return;
  justDragged = true;
  setTimeout(() => { justDragged = false; }, 0);
  stage.classList.remove('dragging');
  $('ghost').hidden = true;
  dropMarks(false);
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-papel]');
  if (t) doCross(d.id, t.dataset.papel);
});

/* ================= escenas para el dueño ================= */
const SCENES = [
  { id: 'llegada', t: 'Chegada', n: 'Consultório vazio, 01:50. A Marta traz a hoja de guardia com o triage verde. "Hacelo pasar": ela chama o Rubén no corredor, segura a porta para ele e sai.' },
  { id: 'consulta', t: 'Consulta', n: 'Tudo o que dá para fazer está no painel da direita, em quatro passos. Aqui, escreva qualquer pergunta com as suas palavras. Se faltar ideia, os temas mostram sugestões. A faixa clara no topo diz o que convém fazer agora.' },
  { id: 'contradiccion', t: 'Contradição', n: 'Ele disse que não toma nada. A receita na mesa diz metformina e enalapril. Abra "Su receta" e pergunte por ela, escreva a pergunta, ou arraste a frase da hoja até a receita.' },
  { id: 'camilla', t: 'Maca', n: 'No passo Examinar o Rubén vai para a maca. Os exames estão na lista e também nos pontos do corpo. Ao trocar de passo, ele volta para a cadeira.' },
  { id: 'estudios', t: 'Indicações', n: 'Você assina a folha com tudo o que quer. O Rubén deita, a Marta faz tudo em sequência, ele volta para a cadeira e os resultados ficam na mesa. "Saltar" vai direto para o fim. O que é do laboratório chega depois.' },
  { id: 'jefe', t: 'Chefe', n: 'O telefone para o office: três linhas, escolhidas do que o jogador já achou. Ibarra entra pela porta e responde com a primeira pista que falta, sempre uma pergunta. Aqui falta ver a sudorese.' },
  { id: 'sello', t: 'Carimbo', n: 'Os carimbos levantam a hoja com a confirmação: Alta pede diagnóstico e pautas de alarma; Observação, cama e indicações; Pase, o serviço. Alta ou Observação sem ECG: o chefe entra sozinho.' },
  { id: 'final', t: 'Final', n: 'Pase de guardia do paciente: porta-ECG, bandeiras vermelhas e fatores de risco encontrados, pistas pedidas e o veredito do destino.' },
];
const SCRIPT = {
  consulta: ['inicio', 'cuando', 'donde', 'calma'],
  contradiccion: ['inicio', 'como', 'medicacion'],
  camilla: ['inicio', 'como', 'como_aprieta', 'paso:examinar', CAM_NODE],
  estudios: ['inicio', 'como', 'como_aprieta', CAM_NODE, 'f:ecg,via_colocar,troponina', 'mesa', 'paso:indicar'],
  jefe: ['inicio', 'como', 'como_aprieta', 'medicacion', 'x:medicacion:receta', CAM_NODE, 'ecg', 'read:ecg', 'mesa', 'paso:decidir'],
  sello: ['inicio', 'como', 'como_aprieta', 'que_hacia', 'medicacion', 'x:medicacion:receta', CAM_NODE, 'ecg', 'read:ecg', 'sudor', 'aas', 'via', 'v4r', 'mesa', 'paso:decidir'],
  final: ['inicio', 'cuando', 'que_hacia', 'donde', 'irradia', 'como', 'como_aprieta', 'calma', 'antes', 'sudor', 'medicacion', 'x:medicacion:receta', CAM_NODE, 'ecg', 'read:ecg', 'aas', 'via', 'v4r', 'fuma', 'fuma_ni_uno', 'familia', 'mesa', 'paso:decidir'],
};
function sceneOf() {
  if (G.s.end) return 'final';
  if (ui.jefe || (ui.pres && !$('modal').hidden)) return 'jefe';
  if (ui.lifted) return 'sello';
  if (G.s.orden.length) return 'estudios';
  if (ui.pos === 'camilla') return 'camilla';
  if (G.s.doneSet.has('medicacion')) return 'contradiccion';
  if (ui.pos !== 'fuera') return 'consulta';
  return 'llegada';
}
function renderNav() {
  const cur = sceneOf();
  $('navScenes').innerHTML = SCENES.map((sc) => `<button type="button" class="nav__scene" data-scene="${sc.id}" aria-current="${sc.id === cur}">${sc.t}</button>`).join('');
  $('notesText').textContent = (SCENES.find((x) => x.id === cur) || SCENES[0]).n;
}
let quiet = false;
function goScene(id) {
  clearTimers();
  quiet = true;
  for (const el of [$('bPac'), $('bJefe'), $('bNurse')]) stopTyping(el);
  Object.assign(stage.dataset, { phone: '', ib: '', arrive: '', talk: '', mo: '' });
  ruben.dataset.pose = 'rest';
  stopWalk(ibarra); stopWalk(ruben);
  $('modal').hidden = true;
  closePop();
  G.reset();
  closes.reset();
  callar();
  nurse.reset();
  ui = freshUI();
  endMate();
  stage.dataset.hoja = '';
  shownT = null;
  ibarra.classList.add('hidden');
  ruben.classList.add('hidden');
  setWalk(ruben, false);
  stage.dataset.tube = 'on';
  setPos('fuera');
  $('ask').value = '';
  setDoor(0, 0, true);
  if (id !== 'llegada' && SCENES.some((x) => x.id === id)) {
    seatInstant();
    for (const step of SCRIPT[id] || []) {
      const [k, a, b] = step.split(':');
      if (k === 'x') { const ev = G.cross(a, b); registrar({ yo: true, t: ev.node.q }); responder([ev]); }
      else if (k === 'read') { const i = G.s.papers.findIndex((p) => p.id === a); G.readPaper(G.s.papers[i]); G.notePaper(G.s.papers[i]); }
      else if (k === 'f') { G.firmar(a.split(',')); while (G.trabajar().length); }
      else if (k === 'mesa') aSilla(null, true);
      else if (k === 'paso') ui.paso = a;
      else if (G.isOrder(G.byId.get(step))) G.hacer(step);
      else ask(step, { script: true });
    }
    ui.arriving = null;
    if (id === 'jefe') { ui.pres = { tiene: new Set(G.facts().slice(0, 3).map((f) => f.id)), hip: 'sca', plan: 'coronaria' }; render(); renderPresent(); }
    if (id === 'sello') { openStamp('pase'); ui.stampSel.one = 'coronaria'; renderStamp(); }
    if (id === 'final') { ui.stampSel = { sello: 'pase', one: 'coronaria', many: new Set() }; seal(); clearTimers(); openFinal(); }
  }
  render();
  quiet = false;
  if (!(id !== 'llegada' && SCENES.some((x) => x.id === id))) nurse.intro();
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
}

/* ---------- organograma ---------- */
function orgHTML() {
  const nodes = CASO.nodos, byId = G.byId;
  const parent = {};
  for (const n of nodes) for (const c of n.abre || []) if (!(c in parent)) parent[c] = n.id;
  for (const n of nodes) if (n.requiere_cruce) parent[n.id] = n.requiere_cruce.frase;
  const steps = {};
  G.s.done.forEach((d, i) => { (steps[d.id] = steps[d.id] || []).push(i + 1); });
  const kids = (id, cat) => nodes.filter((n) => parent[n.id] === id && n.cat === cat);
  const row = (n, depth) => {
    const st = G.s.doneSet.has(n.id) ? 'done' : G.s.visible.has(n.id) ? 'vis' : 'hid';
    const p = parent[n.id] && byId.get(parent[n.id]);
    const via = n.requiere_cruce ? `cruzar «${n.requiere_cruce.frase}» com ${n.requiere_cruce.papel}` : p && p.cat !== n.cat ? `aberta por ${p.id}` : '';
    const extra = [steps[n.id] ? `<span class="step">#${steps[n.id].join(', #')}</span>` : '', G.s.fresh.has(n.id) ? '<span class="fresh">nova</span>' : '', via ? `<span class="via">${esc(via)}</span>` : '', n.requiere ? `<span class="via">exige ${n.requiere.join(', ')}</span>` : ''].join(' ');
    return `<li class="${st}" style="padding-left:${depth * 16}px"><span class="dot"></span><span>${esc(n.q)} ${extra}</span></li>` + kids(n.id, n.cat).map((c) => row(c, depth + 1)).join('');
  };
  const cats = CASO.categorias.map((c) => {
    const roots = nodes.filter((n) => n.cat === c.id && (!parent[n.id] || byId.get(parent[n.id]).cat !== c.id));
    return `<h4>${esc(c.label)}</h4><ul>${roots.map((n) => row(n, 0)).join('')}</ul>`;
  }).join('');
  const flags = Object.entries(CASO.flags).map(([id, f]) => `<span class="flag${G.has(id) ? ' on' : ''}${f.roja ? ' roja' : ''}${f.factor ? ' factor' : ''}">${esc(f.label)}</span>`).join('');
  const end = G.s.end ? `${G.s.end.key} (${G.s.end.d.veredicto})` : '—';
  return `<h3>Organograma do caso</h3>
    <div class="org__legend"><span><span class="dot" style="background:var(--g-org-visit);border:0;width:9px;height:9px;border-radius:50%;display:inline-block"></span>visitada (#ordem)</span><span><span class="dot" style="border:1.5px solid var(--g-org-visible);width:9px;height:9px;border-radius:50%;display:inline-block"></span>visível</span><span><span class="dot" style="border:1.5px dashed var(--g-org-hidden);width:9px;height:9px;border-radius:50%;display:inline-block"></span>oculta</span></div>
    ${cats}<h4>Flags (vermelho: bandeira vermelha; âmbar: fator de risco)</h4><div class="flags">${flags}</div>
    <div class="org__stats">Relógio ${fmtT(G.s.t)} · ${G.s.done.length} passos · pistas ${G.s.hints} · interceptações ${G.s.intercepts}<br>Destino: ${esc(end)}${G.s.rejected.length ? ` · recusados: ${G.s.rejected.map((r) => r.key).join(', ')}` : ''}</div>`;
}
function toggleOrg() {
  orgOpen = !orgOpen;
  $('org').hidden = !orgOpen;
  $('orgBtn').setAttribute('aria-pressed', String(orgOpen));
  if (orgOpen) $('org').innerHTML = orgHTML();
}

/* ================= eventos ================= */
function onAct(act, el) {
  const [k, arg] = act.split(':');
  if (k === 'pasar') { nurse.call(); return; }
  if (k === 'saltar') { saltar(); return; }
  if (k === 'hoja') { openHoja(); return; }
  if (k === 'receta') { openReceta(); return; }
  if (k === 'por-receta') { closeModal(true); irPaso('hablar', () => ask('receta')); return; }
  if (k === 'sosp') { openSosp(el.closest('.indic') ? 'indic' : 'hoja'); return; }
  if (k === 'firmar') { firmarHoja(); return; }
  if (k === 'close') closeModal();
  else if (k === 'note') notePaper(+arg);
  else if (k === 'wait') waitNext();
  else if (k === 'present') present();
  else if (k === 'thanks') ibarraOut();
  else if (k === 'seal') seal();
  else if (k === 'icp-ok') { ui.lifted = null; ui.icp = null; ibarraOut(); }
  else if (k === 'icp-force') { const det = { ...ui.icp, forzar: true }; ui.icp = null; ibarraOut(); later(() => seal(det), 200); }
  else if (k === 'restart') goScene('llegada');
  else if (k === 'repasar') { el.textContent = 'Repasar: enlace de prueba, todavía no lleva a ningún lado'; }
}
document.addEventListener('click', (e) => {
  if (justDragged) return;
  const t = e.target;
  const sc = t.closest('[data-scene]');
  if (sc) { location.hash = sc.dataset.scene; if (location.hash.slice(1) === sc.dataset.scene) goScene(sc.dataset.scene); return; }
  const th = t.closest('[data-close]');
  if (th) { closes.reopen(th.dataset.close); return; }
  if (t.closest('#close')) { closes.dismiss(); return; }
  const sq = t.closest('[data-sosp]');
  if (sq) { setSosp(sq.dataset.sosp); return; }
  const ord = t.closest('[data-order]');
  if (ord) { if (!ord.disabled) toggleOrder(ord.dataset.order); return; }
  const itab = t.closest('[data-itab]');
  if (itab && ui.indic) { Object.assign(ui.indic, { tab: itab.dataset.itab, grp: null, q: '' }); $('indicQ').value = ''; renderIndic(); itab.focus(); return; }
  const igrp = t.closest('[data-igrp]');
  if (igrp && ui.indic) { const g = igrp.dataset.igrp; ui.indic.grp = ui.indic.grp === g ? null : g; renderIndic(); $('indicList').querySelector(`[data-igrp="${CSS.escape(g)}"]`)?.focus(); return; }
  const act = t.closest('[data-act]');
  if (act) { e.preventDefault(); onAct(act.dataset.act, act); return; }
  const bub = t.closest('.bubble');
  if (bub && stopTyping(bub)) return;
  const q = t.closest('[data-ask]');
  if (q && !q.disabled) { closeModal(true); ask(q.dataset.ask); return; }
  const ps = t.closest('[data-paso]');
  if (ps) { if (!ps.disabled && ps.dataset.paso !== ui.paso) irPaso(ps.dataset.paso); return; }
  const tm = t.closest('[data-tema]');
  if (tm) { const id = tm.dataset.tema; ui.tema = ui.tema === id ? null : id; renderPanel(); $('temas').querySelector(`[data-tema="${id}"]`)?.focus({ preventScroll: true }); return; }
  const ind = t.closest('[data-indic]');
  if (ind) { if (libre()) openIndic('', ind.dataset.indic); return; }
  const chip = t.closest('[data-tiene],[data-hip],[data-plan]');
  if (chip && ui.pres) {
    const P0 = ui.pres;
    if (chip.dataset.tiene) { const id = chip.dataset.tiene; if (P0.tiene.has(id)) P0.tiene.delete(id); else if (P0.tiene.size < 3) P0.tiene.add(id); }
    if (chip.dataset.hip) P0.hip = chip.dataset.hip;
    if (chip.dataset.plan) P0.plan = chip.dataset.plan;
    const sel = chip.dataset.tiene ? `[data-tiene="${chip.dataset.tiene}"]` : chip.dataset.hip ? `[data-hip="${chip.dataset.hip}"]` : `[data-plan="${chip.dataset.plan}"]`;
    renderPresent(); $('modalCard').querySelector(sel)?.focus();
    return;
  }
  const sch = t.closest('[data-one],[data-many]');
  if (sch && ui.stampSel) {
    const S = ui.stampSel;
    if (sch.dataset.one) S.one = sch.dataset.one;
    if (sch.dataset.many) { const m = sch.dataset.many; if (S.many.has(m)) S.many.delete(m); else S.many.add(m); }
    const sel = sch.dataset.one ? `[data-one="${sch.dataset.one}"]` : `[data-many="${sch.dataset.many}"]`;
    renderStamp(); $('modalCard').querySelector(sel)?.focus();
    return;
  }
  const hot = t.closest('[data-hot]');
  if (hot) { onHot(hot.dataset.hot); return; }
  const pp = t.closest('[data-paper]');
  if (pp) { openPaper(+pp.dataset.paper); return; }
  if (t.closest('#receta')) { openReceta(); return; }
  if (t.closest('#liftHoja') || t.closest('#hojaSmall')) { openHoja(); return; }
  if (t === $('modal')) { if (!G.s.end) closeModal(); return; }
  if (!t.closest('#pop')) closePop();
});
$('pregunta').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = $('ask').value.trim();
  if (!t || !libre()) return;
  $('ask').value = '';
  preguntarLibre(t);
});
document.addEventListener('input', (e) => { if (e.target.id === 'indicQ' && ui.indic) { ui.indic.q = e.target.value; renderIndic(); } });
document.addEventListener('pointerdown', () => { if (nurse.walking()) nurse.skip(); }, { capture: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nurse.walking()) { nurse.skip(); return; }
  if (!$('modal').hidden) {
    if (e.key === 'Escape' && !G.s.end) { closeModal(); return; }
    if (e.key === 'Tab') {
      const f = [...$('modalCard').querySelectorAll('button:not([disabled]), a[href], input')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (e.key === 'Escape' && closes.dismiss()) return;
  if (e.key === 'Escape') { closePop(); if (!$('voices').hidden) { toggleVoices(false); $('voiceBtn').focus(); } }
});
$('notesBtn').addEventListener('click', () => { const n = $('notes'); n.hidden = !n.hidden; $('notesBtn').setAttribute('aria-expanded', String(!n.hidden)); requestAnimationFrame(fit); });
$('orgBtn').addEventListener('click', toggleOrg);
$('resetBtn').addEventListener('click', () => goScene('llegada'));
function fit() {
  const w = $('frame').clientWidth;
  stage.style.setProperty('--s', (w / 1440).toFixed(5));
}
window.addEventListener('resize', fit);
window.addEventListener('hashchange', () => goScene(location.hash.slice(1) || 'llegada'));

/* ================= vida: parpadeos, orejas, posturas, el tubo que titila ================= */
const life = (() => {
  let poseT = 0;
  function pose(p, ms) {
    if (reduce) return;
    ruben.dataset.pose = p;
    clearTimeout(poseT);
    poseT = setTimeout(() => { if (ui.pos === 'silla') ruben.dataset.pose = 'rest'; }, ms);
  }
  return { pose };
})();
function startLife() {
  if (reduce) return;
  const blink = (fig) => { pulseClass(fig, 'blink', 150); if (Math.random() < 0.2) setTimeout(() => pulseClass(fig, 'blink', 140), 260); };
  const loop = (fn, min, max) => { const go = () => { fn(); setTimeout(go, min + Math.random() * (max - min)); }; setTimeout(go, min + Math.random() * (max - min)); };
  loop(() => { if (!ruben.classList.contains('hidden')) blink(ruben); if (acostado()) blink($('lying')); }, 2200, 5600);
  loop(() => { if (!ibarra.classList.contains('hidden')) blink(ibarra); }, 2600, 6000);
  loop(() => {
    if (ibarra.classList.contains('hidden')) return;
    const k = Math.random();
    if (k < 0.4) pulseClass(ibarra, Math.random() < 0.5 ? 'tw-l' : 'tw-r', 550);
    else if (k < 0.6) pulseClass(ibarra, 'glint-on', 950);
    else if (k < 0.8 && stage.dataset.talk === 'ibarra') pulseClass(ibarra, 'gesture', 1600);
  }, 2500, 5500);
  loop(() => {
    if (ui.pos !== 'silla' || ui.busy || stage.dataset.talk === 'ruben') return;
    const k = Math.random(), sweaty = ruben.dataset.sweat === '2';
    if (k < 0.18) pulseClass(ruben, Math.random() < 0.5 ? 'tw-l' : 'tw-r', 550);
    else if (k < 0.3) { pulseClass(ruben, 'shift', 1900); SND.play('chair'); }
    else if (k < 0.5) life.pose('rub', 3600);
    else if (k < 0.64) life.pose('chest', 4200);
    else if (k < 0.76 && sweaty) life.pose('brow', 2600);
    else if (k < 0.88) pulseClass(ruben, 'look', 2400);
    else { pulseClass(ruben, 'wince', 1300); SND.play('sigh', 200); }
  }, 4200, 8500);
  loop(() => {
    if (stage.dataset.tube === 'off') return;
    SND.play('flicker');
    const seq = [[0, '1'], [70, ''], [150, '1'], [260, ''], [300, '1'], [340, '']];
    if (Math.random() < 0.5) seq.splice(2);
    for (const [t, val] of seq) setTimeout(() => { stage.dataset.flk = val; }, t);
  }, 6500, 15000);
}
let camPlateT = 0;
function buildCamPlateSoon() { clearTimeout(camPlateT); camPlateT = setTimeout(buildCamPlate, 60); }
/* sonido: arranca con el primer gesto; el botón de la barra lo silencia */
const unlockAudio = () => SND.unlock();
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('keydown', unlockAudio, { capture: true });
function renderMute() { const b = $('muteBtn'); b.setAttribute('aria-pressed', String(SND.muted)); b.textContent = SND.muted ? 'Som: desligado' : 'Som: ligado'; }
$('muteBtn').addEventListener('click', () => { SND.setMuted(!SND.muted); renderMute(); });
renderMute();

/* ================= vozes (painel do dono) ================= */
const VOICE_INFO = {
  suave: ['Formantes suaves', 'A voz anterior, limpa e macia: uma sílaba por vogal, sem aspereza.'],
  chirp: ['Pio por letra', 'Estilo Animal Crossing: um pio curto e rápido para cada letra.'],
  blip: ['Bipe por caractere', 'Estilo Undertale: um tom só por caractere, na altura de cada personagem.'],
  wah: ['Trombone abafado', 'Como os adultos do Charlie Brown: um uá-uá abafado por sílaba.'],
  sims: ['Algaravia', 'Estilo The Sims: consoantes chiadas e entonação mais solta, num volume mais baixo.'],
  tick: ['Só máquina de escrever', 'Sem voz: um tique suave por letra, com um tom diferente para cada personagem.'],
};
const VOICE_SAMPLES = [['ruben', 'Una acidez acá arriba, doctor. ¿Será algo que comí?'], ['ibarra', 'Ya sabés lo que tiene. ¿Qué le diste mientras tanto?']];
let samplePlaying = null;
function renderVoices() {
  $('voiceList').innerHTML = SND.STYLE_IDS.map((id) => {
    const [name, desc] = VOICE_INFO[id] || [id, ''], cur = SND.style === id;
    return `<li class="${cur ? 'cur' : ''}"><div><b>${esc(name)}</b><small>${esc(desc)}</small></div>
      <button type="button" class="nav__btn" data-vplay="${id}" aria-pressed="${samplePlaying === id}">${samplePlaying === id ? 'Tocando' : 'Ouvir'}</button>
      <button type="button" class="nav__btn" data-vuse="${id}" aria-pressed="${cur}">${cur ? 'Em uso' : 'Usar no jogo'}</button></li>`;
  }).join('');
}
function playVoiceSample(id) {
  SND.unlock();
  clearTimeout(sampleT);
  samplePlaying = id;
  renderVoices();
  const [r, i] = VOICE_SAMPLES;
  const end = () => { if (samplePlaying === id) { samplePlaying = null; renderVoices(); } };
  speakSample(r[0], r[1], id, () => { sampleT = setTimeout(() => speakSample(i[0], i[1], id, end), 450); });
}
function toggleVoices(force) {
  const p = $('voices'), open = force ?? p.hidden;
  p.hidden = !open;
  $('voiceBtn').setAttribute('aria-expanded', String(open));
  if (open) renderVoices();
  else { clearTimeout(sampleT); samplePlaying = null; }
}
$('voiceBtn').addEventListener('click', () => toggleVoices());
$('voices').addEventListener('click', (e) => {
  const pl = e.target.closest('[data-vplay]'), us = e.target.closest('[data-vuse]');
  if (pl) { playVoiceSample(pl.dataset.vplay); $('voiceList').querySelector(`[data-vplay="${pl.dataset.vplay}"]`)?.focus(); }
  if (us) { SND.setStyle(us.dataset.vuse); renderVoices(); $('voiceList').querySelector(`[data-vuse="${us.dataset.vuse}"]`)?.focus(); }
});

/* ================= como no site: sem a barra do dono, o palco ocupa a tela ================= */
function setSite(on) {
  document.body.classList.toggle('site', on);
  if (on) { toggleVoices(false); if (orgOpen) toggleOrg(); $('notes').hidden = true; $('notesBtn').setAttribute('aria-expanded', 'false'); }
  history.replaceState(null, '', location.pathname + (on ? '?site' : '') + location.hash);
  requestAnimationFrame(fit);
  (on ? $('menuBtn') : $('siteBtn')).focus({ preventScroll: true });
}
$('siteBtn').addEventListener('click', () => setSite(true));
$('menuBtn').addEventListener('click', () => setSite(false));
if (new URLSearchParams(location.search).has('site')) document.body.classList.add('site');

/* montar */
$('room').innerHTML = '<canvas id="plate"></canvas><canvas id="plateCam"></canvas>' + roomSVG();
$('doorway').innerHTML = '<svg viewBox="0 0 1440 900" aria-hidden="true"><g id="doorLeaf"></g></svg>';
$('biombo').innerHTML = biomboSVG();
$('lying').innerHTML = lyingSVG();
$('desk').innerHTML = '<canvas id="deskPlate"></canvas>' + deskSVG();
$('receta').innerHTML = recetaHTML(false) + walletSVG();
ruben.innerHTML = `<div class="bob"><div class="lit">${rubenBody()}</div><div class="shade" style="position:absolute;inset:0">${rubenBody()}</div></div>`;
ibarra.innerHTML = `<div class="bob"><div class="lit">${ibarraBody()}</div><div class="shade" style="position:absolute;inset:0">${ibarraBody()}</div></div>`;
marta.innerHTML = `<div class="bob"><div class="lit">${martaBody()}</div><div class="shade" style="position:absolute;inset:0">${martaBody()}</div></div>`;
$('trayBg').innerHTML = trayArt();
$('trayLip').insertAdjacentHTML('afterbegin', trayFront());
buildPlates();
buildLight();
$('rims').innerHTML = rimsSVG() + '<div class="prims" id="prims"></div>';
makeCursors();
setTimeout(() => buildCamPlate(), 2500);
ruben.dataset.pose = 'rest';
ui = freshUI();
fit();
goScene(location.hash.slice(1) || 'llegada');
window.__guardia = { G, get ui() { return ui; }, goScene };
IA.iniciar();
startLife();
