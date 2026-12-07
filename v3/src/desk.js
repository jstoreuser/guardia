/* ================= el escritorio: papeles que se arrastran =================
   Dos zonas: el mostrador (a la izquierda, debajo de la ventanilla), donde los papeles se ven chicos, y el
   escritorio, donde se abren a tamaño natural. Es un solo elemento por papel: al cruzar el borde cambia de tamaño
   debajo de la mano. Un clic sobre un papel chico lo lleva solo al escritorio. */
const LEFT = 640, WIN_H = 512, MOSTR_Y = 554, LINEA_Y = 742, GH = 900;
let GW = 1600, KS = 1, LETRA = 22;
const game = document.getElementById('game');
function fit() {
  const vw = innerWidth, vh = innerHeight;
  KS = vh / GH;
  GW = vw / KS;
  if (GW < 1500) { GW = 1500; KS = vw / GW; }
  GW = Math.min(GW, 1960);
  game.style.setProperty('--w', `${GW.toFixed(1)}px`);
  game.style.transform = `translate(${Math.round(Math.max(0, (vw - GW * KS) / 2))}px, ${Math.round(Math.max(0, (vh - GH * KS) / 2))}px) scale(${KS.toFixed(5)})`;
  for (const p of PAP.all()) if (p.big) PAP.place(p, p.x, p.y, true);
  PX.setScale(KS);
  /* the letters are bitmaps: 18.67 and 26.67 screen pixels is where each of their squares fills whole pixels */
  const ks = KS * (window.devicePixelRatio || 1), n = Math.min(22 * ks / 18.667, Math.max(1, Math.floor(22 * ks / 18.667 * 2) / 2));
  LETRA = 18.667 * n / ks;
  game.style.setProperty('--px', `${PX.u.toFixed(4)}px`);
  game.style.setProperty('--t', `${LETRA.toFixed(3)}px`);
  game.style.setProperty('--tt', `${(26.667 * n / ks).toFixed(3)}px`);
  game.style.setProperty('--tm', `${Math.min(25, 25 * n / ks * 0.8).toFixed(3)}px`);
  MESA.fit();
}
const toGame = (e) => { const r = game.getBoundingClientRect(); return [(e.clientX - r.left) / KS, (e.clientY - r.top) / KS]; };

const PAP = (() => {
  const map = new Map();
  let z = 20, drag = null, tapado = false;
  const hooks = { abre() {}, da: () => null, dar() {}, mueve() {}, lleva() {}, deja: () => false };
  const SLOTS = [[68, 648], [170, 648], [272, 648], [374, 648], [476, 648], [578, 648], [119, 664], [221, 664], [323, 664], [425, 664], [527, 664]];
  const all = () => [...map.values()];
  const get = (id) => map.get(id);
  const top = (p) => { p.z = ++z; p.el.style.zIndex = p.z; };
  function paint(p) {
    const k = p.big ? 1 : p.sk;
    const en = (v) => (Math.round(v * KS * devicePixelRatio) / (KS * devicePixelRatio)).toFixed(3);
    p.el.style.translate = `${en(p.x - p.w / 2)}px ${en(p.y - p.h / 2)}px`;
    p.el.style.scale = k.toFixed(4);
    
    p.el.classList.toggle('chico', !p.big);
    if (!p.big) PXMOUNT.scan(p.el); // what only shows when small is drawn now that it has its size
    p.el.setAttribute('aria-expanded', String(p.big));
  }
  /* siempre queda a la vista lo suficiente para volver a agarrarlo */
  function clamp(p, x, y) {
    const m = 150;
    return [Math.min(GW + p.w / 2 - m, Math.max(LEFT + m - p.w / 2, x)), Math.min(GH + p.h / 2 - m, Math.max(-p.h / 2 + m, y))];
  }
  function place(p, x, y, quieto) {
    p.big = true;
    [p.x, p.y] = clamp(p, x, y);
    p.el.classList.toggle('anima', !quieto);
    paint(p);
  }
  function slot(p) {
    const used = all().filter((q) => q !== p && !q.big).map((q) => q.slot);
    const i = SLOTS.findIndex((_, k) => !used.includes(k));
    return i < 0 ? (z % SLOTS.length) : i;
  }
  function guardar(p) {
    p.slot = slot(p);
    p.big = false;
    [p.x, p.y] = SLOTS[p.slot];
    p.el.classList.add('anima');
    p.z = p.slot + 1; p.el.style.zIndex = p.z;
    paint(p);
  }
  function abrir(p, callado) {
    const era = p.big;
    top(p);
    if (!era) { const [x, y] = p.home(); place(p, p.ux ?? x, p.uy ?? y); if (!callado) SND.play('paper'); }
    p.el.classList.remove('nuevo');
    if (!era || !p.abierto) { p.abierto = true; hooks.abre(p); }
  }
  /* o: { w, h, html, home(), rot, t (lo que dice cuando está chico), cls, desde: [x, y], big } */
  function add(id, o) {
    const el = document.createElement('section');
    el.className = `hojap ${o.cls || ''}`;
    el.dataset.id = id;
    el.tabIndex = 0;
    el.setAttribute('aria-label', o.t);
    el.style.width = `${o.w}px`;
    el.style.height = `${o.h}px`;
    el.innerHTML = `<div class="hojap__in">${o.html}</div><div class="hojap__mini" aria-hidden="true"><b>${o.t}</b>${o.mini || ''}</div><div class="hojap__marcas"></div>`;
    document.getElementById('papeles').appendChild(el);
    const p = { ...o, id, el, sk: Math.min((o.mw || 100) / o.w, (o.mh || 150) / o.h), big: false, marcas: [] };
    el.style.setProperty('--sk', p.sk.toFixed(4));
    map.set(id, p);
    PAPEL.viste(el, PAPEL.clase(o.cls || ''), id, o.w, o.h, p.sk);
    top(p);
    const [dx, dy] = o.desde || [320, 440];
    p.x = dx; p.y = dy;
    if (o.big && !o.desde) { const [x, y] = p.home(); place(p, x, y, true); p.abierto = true; hooks.abre(p); return p; }
    paint(p);
    el.style.scale = (p.k0 || p.sk * 0.6).toFixed(3);
    el.getBoundingClientRect();
    if (o.big) abrir(p, true); else { guardar(p); el.classList.add('nuevo'); }
    return p;
  }
  /* k: a qué tamaño llega; sin eso se achica hasta desaparecer */
  function quitar(id, hacia, k) {
    const p = map.get(id);
    if (!p) return;
    map.delete(id);
    if (!hacia || reduce) { p.el.remove(); return; }
    p.el.classList.remove('chico');
    p.el.classList.add('anima', k ? 'vuelve' : 'sale');
    p.el.style.translate = `${hacia[0] - p.w / 2}px ${hacia[1] - p.h / 2}px`;
    p.el.style.scale = k ? k.toFixed(4) : '.08';
    setTimeout(() => p.el.remove(), 420);
  }
  const vaciar = (queda = () => false) => { for (const p of all()) if (!queda(p)) { p.el.remove(); map.delete(p.id); } drag = null; };

  /* el papel de más arriba que está debajo de un punto del escritorio, y el punto visto desde el papel */
  function debajo(x, y) {
    for (const p of all().filter((q) => q.big).sort((a, b) => b.z - a.z)) {
      const lx = x - p.x + p.w / 2, ly = y - p.y + p.h / 2;
      if (lx >= (p.el.classList.contains('cerrada') ? p.w / 2 : 0) && ly >= 0 && lx <= p.w && ly <= p.h) return { p, x: lx, y: ly };
    }
    return null;
  }

  document.getElementById('papeles').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.hojap');
    if (!el || e.button || e.target.closest('.in__cv, input, [data-gira]')) return;
    const p = map.get(el.dataset.id);
    if (!p) return;
    const [gx, gy] = toGame(e), k = p.big ? 1 : p.sk;
    drag = { p, id: e.pointerId, sx: gx, sy: gy, ox: (gx - p.x) / k, oy: (gy - p.y) / k, on: false, era: { big: p.big, x: p.x, y: p.y } };
    if (p.big) top(p);
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [gx, gy] = toGame(e), { p } = drag;
    if (!drag.on) {
      if (Math.hypot(gx - drag.sx, gy - drag.sy) < 6) return;
      drag.on = true;
      tapado = true;
      top(p);
      p.el.classList.remove('anima', 'nuevo');
      p.el.classList.add('agarrado');
      game.dataset.arrastra = p.id;
      SND.play('rustle');
    }
    const big = gx > LEFT;
    if (big !== p.big) { p.big = big; SND.play(big ? 'paper' : 'rustle'); }
    const k = big ? 1 : p.sk;
    p.x = gx - drag.ox * k; p.y = gy - drag.oy * k;
    paint(p);
    hooks.lleva(p, gx, gy);
    const d = gx < LEFT && gy < MOSTR_Y ? hooks.da(p) : null;
    game.dataset.da = d ? '1' : '';
    document.getElementById('daT').textContent = d || '';
  });
  function soltar(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { p, on, era } = drag, [gx, gy] = toGame(e);
    drag = null;
    game.dataset.arrastra = ''; game.dataset.da = '';
    p.el.classList.remove('agarrado');
    if (!on) { if (!p.big) abrir(p); return; }
    setTimeout(() => { tapado = false; }, 0);
    if (hooks.deja(p, gx, gy)) return;
    if (gx < LEFT && gy < MOSTR_Y) {
      if (hooks.da(p)) { hooks.dar(p); if (!map.has(p.id)) return; }
      // lo que no se dio vuelve a donde estaba
      if (era.big) { top(p); place(p, era.x, era.y); } else guardar(p);
      return;
    }
    if (gx < LEFT) { guardar(p); SND.play('rustle'); return; }
    place(p, p.x, p.y);
    p.ux = p.x; p.uy = p.y;
    if (!era.big || !p.abierto) { p.abierto = true; hooks.abre(p); }
    hooks.mueve(p);
  }
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  /* el clic que termina un arrastre no aprieta nada */
  addEventListener('click', (e) => { if (tapado) { e.stopPropagation(); e.preventDefault(); tapado = false; } }, { capture: true });
  document.getElementById('papeles').addEventListener('keydown', (e) => {
    const el = e.target;
    if (!el.classList || !el.classList.contains('hojap') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const p = map.get(el.dataset.id);
    if (p.big) guardar(p); else abrir(p);
  });
  return { hooks, all, get, add, abrir, guardar, place, quitar, vaciar, debajo, top, get drag() { return drag && drag.on ? drag.p : null; } };
})();

/* ---------- que todo entre sin barra de desplazamiento: la letra se achica hasta que entra ---------- */
function ajustar(el, min = 14) {
  if (!el) return;
  for (let f = LETRA; f >= min; f -= 0.5) { el.style.fontSize = `${f}px`; if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) return; }
}

/* sobre renglones: si no entra escribiendo normal, escribe más chico y más apretado, y los renglones lo acompañan */
function escribir(el) {
  if (!el) return;
  for (const [k, ren] of [[1, 20], [0.75, 17.2], [0.75, 15]]) {
    el.style.fontSize = `${LETRA * k}px`; el.style.setProperty('--ren', `${ren}px`);
    if (el.scrollHeight <= el.clientHeight + 6) return; // las letras asoman un poco del último renglón
  }
}

/* ================= la firma =================
   Se dibuja con el mouse sobre el renglón. La primera queda guardada: la próxima vez alcanza con un clic y la
   lapicera la repite. */
const FIRMA = (() => {
  let guardada = null;
  try { guardada = JSON.parse(localStorage.getItem('guardia-firma') || 'null'); } catch (e) { console.warn('La firma no se pudo leer:', e.message); }
  const MODELO = [[[0.14, 0.62], [0.17, 0.3], [0.2, 0.16], [0.22, 0.4], [0.2, 0.78], [0.25, 0.5], [0.3, 0.42], [0.31, 0.6], [0.36, 0.44], [0.4, 0.6], [0.44, 0.4], [0.47, 0.62], [0.53, 0.42], [0.56, 0.58], [0.64, 0.44], [0.78, 0.5], [0.9, 0.36]], [[0.12, 0.82], [0.4, 0.74], [0.86, 0.72]]];
  function montar(cv, listo) {
    const w = cv.clientWidth, h = cv.clientHeight, q = PX.u;
    cv.width = Math.round(w / q); cv.height = Math.round(h / q);
    const cx = cv.getContext('2d');
    cx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--g-pen');
    let trazos = [], cur = null, t = 0, hecha = false, largo = 0;
    const seg = (a, b) => { const dx = (b[0] - a[0]) / q, dy = (b[1] - a[1]) / q, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), lento = Math.hypot(dx, dy) < 5; for (let i = 0; i <= n; i++) cx.fillRect(Math.round(a[0] / q + dx * i / n), Math.round(a[1] / q + dy * i / n), lento ? 2 : 1, 1); };
    const at = (e) => { const q = cv.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * w, (e.clientY - q.top) / q.height * h]; };
    const fin = () => { if (hecha) return; hecha = true; cv.classList.add('hecha'); listo(); };
    function repetir(tr) {
      const pts = tr.flatMap((s) => s.slice(1).map((q, i) => [s[i], q])).map(([a, b]) => [[a[0] * w, a[1] * h], [b[0] * w, b[1] * h]]);
      hecha = true;
      if (reduce) { pts.forEach(([a, b]) => seg(a, b)); hecha = false; fin(); return; }
      SND.play('pen');
      const ms = 620, t0 = performance.now();
      let i = 0;
      const go = (n) => { const k = Math.min(1, (n - t0) / ms); while (i < pts.length * k) seg(...pts[i++]); if (k < 1) requestAnimationFrame(go); else { hecha = false; fin(); } };
      requestAnimationFrame(go);
    }
    cv.addEventListener('pointerdown', (e) => {
      if (hecha || e.button) return;
      clearTimeout(t);
      cv.setPointerCapture(e.pointerId);
      cur = [at(e)];
      SND.play('pen');
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur) return;
      const b = at(e), a = cur[cur.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d < 1) return;
      cur.push(b); largo += d; seg(a, b);
      if (Math.random() < 0.05) SND.play('pen');
    });
    const up = () => {
      if (!cur) return;
      if (cur.length > 1) trazos.push(cur);
      cur = null;
      if (largo < 60) { if (guardada) repetir(guardada); else cv.parentElement.classList.add('pide'); return; }
      t = setTimeout(() => {
        guardada = trazos.map((s) => s.map(([x, y]) => [+(x / w).toFixed(3), +(y / h).toFixed(3)]));
        try { localStorage.setItem('guardia-firma', JSON.stringify(guardada)); } catch (e) { console.warn('La firma dura esta sesión:', e.message); }
        fin();
      }, 700);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { if (!hecha && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); repetir(guardada || MODELO); } });
    return { firmar: () => { if (!hecha) repetir(guardada || MODELO); } };
  }
  return { montar, get hay() { return !!guardada; } };
})();

/* ================= los sellos =================
   Una barra de metal que se saca del borde del escritorio. El papel se arrastra debajo y el sello cae donde está. */
/* the case says which stamps there are (sellos: alta, observacion, pase.servicios); without them, the usual ones */
const SELLOS = (() => {
  const C = CASO.sellos || {}, servicios = (C.pase && C.pase.servicios) || [
    { id: 'coronaria', label: 'Unidad coronaria' }, { id: 'clinica', label: 'Clínica médica' }, { id: 'cirugia', label: 'Cirugía' }, { id: 'terapia', label: 'Terapia intensiva' }];
  return [
    ...(CASO.sellos && !C.alta ? [] : [{ id: 'alta', sello: 'alta', t: (C.alta && C.alta.label) || 'Alta', cls: 'alta' }]),
    ...(CASO.sellos && !C.observacion ? [] : [{ id: 'observacion', sello: 'observacion', t: (C.observacion && C.observacion.label) || 'Observación', cls: 'obs' }]),
    ...(CASO.sellos && !C.pase ? [] : servicios.map((v) => ({ id: v.id, sello: 'pase', t: v.label, pase: true, cls: 'pase' }))),
  ];
})();
const BAR = { y: 500, w: 852, h: 156, step: Math.min(136, Math.floor(680 / Math.max(1, SELLOS.length - 1))), x0: 86, rest: 78, slot: 220 }; // rest, slot: centro del sello en su almohadilla y donde cae, desde arriba de la bandeja
const BARRA = (() => {
  const el = document.getElementById('barra');
  let fuera = false, tab = null, alSellar = () => {};
  function pintar() {
    el.innerHTML = `<button type="button" class="barra__tab" id="barraTab" aria-expanded="false" aria-controls="barraIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Sellos</span><u></u><u></u><u></u></button>
      <div class="barra__in" id="barraIn"><i class="pxi bandeja" data-px="bandeja"></i>${SELLOS.map((S, i) => `<button type="button" class="sello sello--${S.cls}" style="left:${BAR.x0 + i * BAR.step}px" data-sello="${S.id}" aria-label="Sellar: ${S.pase ? 'pase a ' : ''}${esc(S.t)}"><i class="sello__hueco"></i><span class="sello__m"><i class="pxi" data-px="sello:${S.cls}"></i><em>${esc(S.t).replace(' ', '<br>')}</em></span></button>`).join('')}</div>`;
  }
  function mover(on, callado) {
    if (fuera !== on && !callado) SND.play(on ? 'riel' : 'rielVuelve');
    fuera = on;
    if (on) { FICHERO.mover(false); FALTAS.alSello(); }
    el.classList.toggle('afuera', on);
    el.style.transform = '';
    const b = document.getElementById('barraTab');
    b.setAttribute('aria-expanded', String(on));
    for (const s of el.querySelectorAll('.sello')) s.tabIndex = on ? 0 : -1;
  }
  /* sube, cae, aprieta, y al levantarse deja ver la tinta */
  const VUELO = 520, PEGA = 0.4;
  function golpe(btn) {
    if (btn.classList.contains('baja')) return;
    const S = SELLOS.find((x) => x.id === btn.dataset.sello), i = SELLOS.indexOf(S), m = btn.querySelector('.sello__m');
    const gx = GW - BAR.w + BAR.x0 + i * BAR.step, gy = BAR.y + BAR.slot, D = BAR.slot - BAR.rest, q = PX.u, sombra = (a, b) => `drop-shadow(${a * q}px ${b * q}px 0 color-mix(in srgb, var(--g-ink) 55%, transparent))`;
    btn.classList.add('baja', 'cayo');
    btn.addEventListener('pointerleave', () => btn.classList.remove('cayo'), { once: true });
    SND.play('stampLift');
    if (!reduce) m.animate([
      { transform: 'none', filter: sombra(1, 1), easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translateY(${-4 * q}px) scale(1.1)`, filter: sombra(8, 12), offset: 0.24, easing: 'cubic-bezier(.7,0,1,.7)' },
      { transform: `translateY(${D}px) scale(.97)`, filter: sombra(0, 0), offset: PEGA },
      { transform: `translateY(${D}px) scale(.97)`, filter: sombra(0, 0), offset: 0.62, easing: 'cubic-bezier(.3,0,.5,1)' },
      { transform: `translateY(${D * 0.5}px) scale(1.07)`, filter: sombra(6, 9), offset: 0.8 },
      { transform: 'none', filter: sombra(1, 1) },
    ], { duration: VUELO });
    setTimeout(() => {
      SND.play('sellazo');
      if (!reduce) { pulseClass(game, 'golpe', 420); for (const p of PAP.all()) if (p.big) pulseClass(p.el, 'salta', 320); polvo(S, gx, gy); }
      alSellar({ ...S, hora: `${fmtT(G.s.t)} · ${SEDE.corto}` }, gx, gy);
    }, reduce ? 0 : VUELO * PEGA);
    setTimeout(() => btn.classList.remove('baja'), reduce ? 0 : VUELO);
  }
  /* lo que salta de los bordes con el golpe: motas de tinta y de polvo */
  function polvo(S, gx, gy) {
    const q = PX.u;
    for (let k = 0; k < 18; k++) {
      const p = document.createElement('i'), a = (k / 18) * Math.PI * 2 + Math.random() * 0.3, x = Math.cos(a) * SELLO_W / 2, y = Math.sin(a) * SELLO_H / 2, l = 14 + Math.random() * 34, t = (k % 3 ? 2 : 1) * q;
      p.className = 'mota';
      Object.assign(p.style, { left: `${gx + x}px`, top: `${gy + y}px`, width: `${t}px`, height: `${t}px`, background: PXPAL[k % 3 ? 'c3' : TINTAS[S.cls][2]] });
      game.appendChild(p);
      p.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * l}px, ${Math.sin(a) * l}px)`, opacity: 1, offset: 0.7 }, { transform: `translate(${Math.cos(a) * l}px, ${Math.sin(a) * l}px)`, opacity: 0 }], { duration: 260 + Math.random() * 160, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  pintar();
  el.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('#barraTab');
    if (t && !e.button) { tab = { x: toGame(e)[0], de: fuera ? 0 : BAR.w, on: false }; t.setPointerCapture(e.pointerId); }
  });
  el.addEventListener('pointermove', (e) => {
    if (!tab) return;
    const dx = toGame(e)[0] - tab.x;
    if (!tab.on && Math.abs(dx) < 6) return;
    tab.on = true;
    el.classList.add('tirando');
    el.style.transform = `translateX(${Math.max(0, Math.min(BAR.w, tab.de + dx))}px)`;
  });
  el.addEventListener('pointerup', (e) => {
    if (!tab) return;
    const dx = toGame(e)[0] - tab.x, on = tab.on;
    tab = null;
    el.classList.remove('tirando');
    el.getBoundingClientRect();
    mover(on ? (Math.abs(dx) > 60 ? dx < 0 : fuera) : !fuera);
  });
  el.addEventListener('click', (e) => { const b = e.target.closest('.sello'); if (b) golpe(b); else if (e.detail === 0 && e.target.closest('#barraTab')) mover(!fuera); });
  return { mover, get fuera() { return fuera; }, set alSellar(f) { alSellar = f; } };
})();
