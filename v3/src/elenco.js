/* ================= el elenco (pantalla del dueño, en portugués): elegir al paciente y probar animaciones ================= */
const ELENCO = (() => {
  const TIT = { caso: `Do caso: ${CASO.paciente.nombre}`, chofer: 'Homem de bigode', boina: 'Homem de boina', ovejero: 'Pastor velho', barbudo: 'Cão barbudo', mastin: 'Mastim grandão', canoso: 'Homem grisalho' };
  const CLIP = { parado: 'Parado', caminar: 'Andar', caminarFormal: 'Andar, do chefe', hablar: 'Falar em pé', sentado: 'Sentado', sentadoHabla: 'Falar sentado', sentarse: 'Sentar', pararse: 'Levantar', tocar: 'Mexer em algo' };
  /* how he may look (the case's "aspecto"), to try on whoever is chosen; named by what is seen */
  const SIN = {
    '': ['Como no caso', null], suado: ['Suado e pálido', { sudor: 1, palidez: 0.8 }], ictL: ['Icterícia leve', { ictericia: 0.4 }], ictF: ['Icterícia forte', { ictericia: 0.9 }],
    cianL: ['Cianose leve', { cianosis: 0.4 }], cianF: ['Cianose forte', { cianosis: 0.9, palidez: 0.4 }], rubL: ['Rubor', { rubor: 0.45 }], rubF: ['Rubor forte', { rubor: 0.9, sudor: 0.4 }],
    olho: ['Olho roxo', { lesiones: [{ tipo: 'hematoma', lugar: 'ojo_der' }] }], corte: ['Corte na sobrancelha', { lesiones: [{ tipo: 'corte', lugar: 'ceja_izq' }] }],
    moto: ['Caiu de moto', { palidez: 0.4, lesiones: [{ tipo: 'raspon', lugar: 'pomulo_der' }, { tipo: 'corte', lugar: 'frente', tamano: 1.2 }, { tipo: 'hematoma', lugar: 'mejilla_izq', grado: 0.8 }] }],
  };
  const GES = { chest: 'Punho no peito', rub: 'Mão no estômago', brow: 'Lenço na testa', apunta: 'Aponta onde dói', abre: 'Mão aberta' };
  const el = $('elenco'), cv = $('elencoCv'), W = 470, H = 760;
  const v = { estado: CASO.estado, sinal: '', who: 'ruben', clip: 'parado', pose: 'rest', giro: 0, huesos: false, src: null, propios: {}, aviso: '', t0: 0 };
  let timer = 0, hi = null, hg, g, tam = '';
  /* the drawn patients (sorteo.js): 24 at a time, the same ones each time until he asks for others */
  /* only who fits the case sheet: the drawn faces of its sex (and the dogs where the case allows one), and draws of its age and sex */
  const REGLA = SORTEO.regla(CASO), DIBUJADOS = Object.keys(RB).filter((k) => k === RBV || SORTEO.cabe(k, CASO)), ROPA0 = {}, GUARDA = 'guardia-sorteo';
  let base = 1, gente = [];
  try { base = +localStorage.getItem(GUARDA) || 1; } catch (e) { console.warn('O sorteio vale só nesta sessão:', e.message); }
  function sortea() {
    for (const p of gente) { delete RB[p.id]; delete ROPA[p.id]; delete MOLDES[p.id]; }
    gente = Array.from({ length: 24 }, (_, i) => SORTEO.registra(SORTEO.crea(base + i, REGLA)));
    for (const k of Object.keys(ROPA)) ROPA0[k] = ROPA[k];
  }
  sortea();
  const quien = (k) => gente.find((p) => p.id === k);
  /* the case's own patient is the default; what is chosen here holds for this case only */
  const ALTURA0 = HEIGHT.ruben, INICIAL = RBV, CARA = `guardia-cara:${CASO.id}`;
  const altura = (k) => { HEIGHT.ruben = quien(k) ? quien(k).altura : k === 'caso' ? ALTURA0 : 1.72; };
  try { const s = localStorage.getItem(CARA); if (s && (DIBUJADOS.includes(s) || quien(s) || s === INICIAL)) { RBV = s; altura(s); } } catch (e) { console.warn('A escolha do personagem não pôde ser lida:', e.message); }
  function elegir(k) {
    RBV = k;
    altura(k);
    v.who = 'ruben';
    try { localStorage.setItem(CARA, k); } catch (e) { console.warn('A escolha vale só nesta sessão:', e.message); }
    PXMOUNT.scan();
    CAM.frame();
    pinta();
  }
  const bot = (k, t, on, attr) => `<button type="button" ${attr}="${esc(k)}" aria-pressed="${on}">${esc(t)}</button>`;
  function pinta() {
    const cara = (k) => `<button type="button" data-cara="${k}" aria-pressed="${k === RBV}"><i class="pxi" data-px="cara:${k}" data-w="170"></i><span>${esc(TIT[k] || RB[k].t)}</span></button>`;
    const p = quien(RBV);
    $('elencoCaras').innerHTML = `<h3>Desenhados</h3><div>${DIBUJADOS.map(cara).join('')}</div>
      <h3>Sorteados</h3><p class="elenco__quem">${p ? esc(`${p.nombre}, ${p.edad} anos, ${p.altura.toFixed(2).replace('.', ',')} m, ${p.ocupa}`) : ''}</p><div>${gente.map((q) => cara(q.id)).join('')}</div>
      <button type="button" class="tecla" data-sortea>Sortear outros</button>`;
    const propios = v.src ? v.src.clips.map((c, i) => bot(`#${i}`, c.name, v.clip === `#${i}`, 'data-clip')).join('') : '';
    $('elencoQuien').innerHTML = [['ruben', 'Paciente'], ['ibarra', 'Chefe'], ['marta', 'Enfermeira']].map(([k, t]) => bot(k, t, v.who === k, 'data-quien')).join('') + `<button type="button" data-huesos aria-pressed="${v.huesos}">Ver os ossos</button>`;
    $('elencoClips').innerHTML = `<h3>Movimentos do jogo</h3><div>${Object.entries(CLIP).map(([k, t]) => bot(k, t, v.clip === k, 'data-clip')).join('')}</div>
      <h3>Como ele está</h3><div>${Object.entries(ESTADO.TODOS).map(([k, e]) => bot(k, e.t || k, v.estado === k, 'data-estado')).join('')}</div>
      <h3>Sinais</h3><div>${Object.entries(SIN).map(([k, [t]]) => bot(k, t, v.sinal === k, 'data-sinal')).join('')}</div>
      <h3>Roupa</h3><div>${bot('', 'A própria', ROPA[RBV] === ROPA0[RBV], 'data-roupa')}${[...DIBUJADOS.filter((k) => k !== RBV), ...gente.map((q) => q.id).filter((k) => k !== RBV)].map((k) => bot(k, quien(k) ? quien(k).nombre : TIT[k], ROPA[RBV] === ROPA0[k], 'data-roupa')).join('')}</div>
      <h3>Gestos</h3><div>${Object.entries(GES).map(([k, t]) => bot(k, t, v.pose === k, 'data-gesto')).join('')}</div>
      <h3>Seu pacote</h3><label class="elenco__suelta" id="elencoSuelta"><input type="file" accept=".glb,.gltf,.bvh,.fbx"><span>${v.src ? `${esc(v.archivo)}: ${v.src.clips.length} ${v.src.clips.length === 1 ? 'animação' : 'animações'}` : 'Solte um arquivo GLB ou BVH, ou clique para escolher'}</span></label>
      ${v.aviso ? `<p class="elenco__mal" role="alert">${esc(v.aviso)}</p>` : ''}<div class="elenco__propios">${propios}</div>`;
  }
  async function cargar(f) {
    v.aviso = '';
    try {
      const src = HUESOS.leer(await f.arrayBuffer(), f.name);
      HUESOS.mapa(src.joints);
      Object.assign(v, { src, archivo: f.name, propios: {}, clip: '#0', pose: 'rest', t0: performance.now() });
    } catch (e) { v.aviso = `${f.name}: ${e.message}`; }
    pinta();
  }
  function clipDe(k) {
    if (k[0] !== '#') return null;
    if (!v.propios[k]) v.propios[k] = HUESOS.traer(v.src, v.src.clips[+k.slice(1)], { fps: 20 });
    return v.propios[k];
  }
  function cuadro() {
    const u = PX.u, aw = Math.round(W / u), ah = Math.round(H / u), k = `${aw}x${ah}`;
    if (tam !== k) { tam = k; [hi, hg] = PX.mk(aw * 3, ah * 3, true); cv.width = aw; cv.height = ah; cv.style.width = `${aw * u}px`; cv.style.height = `${ah * u}px`; g = cv.getContext('2d', { willReadFrequently: true }); }
    const now = performance.now(), clip = clipDe(v.clip), C = clip || ANIM[v.clip], s = 1.36 * (v.who === 'ruben' ? HEIGHT.ruben / 1.72 : 1), anda = /^caminar/.test(v.clip);
    /* a clip that plays once waits a moment at each end */
    const dur = (C.f - 1) / C.fps * 1000, t = now - v.t0, una = C.lz ? null : Math.max(0, Math.min(1, (t % (dur + 900) - 250) / dur));
    const m = { modo: anda ? 'camina' : clip ? 'propio' : v.clip, clip, k: anda ? null : una, ph: t / 560, amp: 1, pose: v.pose };
    const E = actua('vista', anda && v.clip === 'caminarFormal' ? { ...m, modo: 'libre', clip: ANIM.caminarFormal } : m, now), st = { ...(v.who === 'ruben' ? (SIN[v.sinal][1] ? { ...SENAL.st(SIN[v.sinal][1]), gota: Math.floor(now / 420) % 12 } : ESTADO.cara(now, ESTADO.TODOS[v.estado])) : null), mo: /habla/i.test(v.clip) && Math.sin(now / 70) > 0 ? 1 : 0, blink: now % 3600 < 130 ? 1 : 0 };
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, hi.width, hi.height);
    const q = 3 / u;
    hg.setTransform(q, 0, 0, q, 0, 0);
    PX.paint(hg, [['y1', pxR(0, 0, W, H)], ['y2', pxR(0, 0, W, 300)], ['t2', pxR(0, 470, W, 180)], ['t1', pxR(0, 466, W, 5)], ['k3', pxR(0, 650, W, 110)], ['k2', pxE(W / 2, 706, 120, 18)]], 1 / u);
    hg.translate(W / 2 - 120 * s, 706 - 496 * s); hg.scale(s, s);
    const F = figura(hg, { who: v.who, E, z: 3.4, giro: v.giro, st, resp: Math.sin(now / 530 * (v.who === 'ruben' ? ESTADO.TODOS[v.estado].respira : 1)) });
    g.putImageData(PX.down(hg, cv.width, cv.height), 0, 0);
    if (v.huesos) {
      for (const n of HUESOS.NOM) { const p = HUESOS.PADRE[n], a = F.hues[HUESOS.IX[n]], b = p && F.hues[HUESOS.IX[p]]; if (b) { g.strokeStyle = PXPAL.k0; g.lineWidth = 3; linea(a, b); g.strokeStyle = PXPAL.a3; g.lineWidth = 1; linea(a, b); } }
      for (const p of F.hues) { g.fillStyle = PXPAL.k0; g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 2, 5, 5); g.fillStyle = PXPAL.c5; g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 3); }
    }
  }
  const linea = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  function abrir(si) {
    el.hidden = !si;
    clearInterval(timer);
    if (!si) { $('menu').querySelector('summary').focus({ preventScroll: true }); return; }
    v.t0 = performance.now();
    pinta();
    const paso = () => { try { cuadro(); } catch (e) { clearInterval(timer); v.aviso = e.message; pinta(); console.error(e); } };
    paso();
    timer = setInterval(paso, 50);
    $('elencoX').focus({ preventScroll: true });
  }
  $('menuIn').addEventListener('click', (e) => { if (e.target.dataset.elenco) { $('menu').open = false; abrir(true); } });
  $('elencoX').addEventListener('click', () => abrir(false));
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.cara) elegir(d.cara);
    else if ('sortea' in d) { base += 24; try { localStorage.setItem(GUARDA, String(base)); } catch (er) { console.warn('O sorteio vale só nesta sessão:', er.message); } const era = RBV; sortea(); if (!RB[era]) elegir(INICIAL); else { PXMOUNT.scan(); pinta(); } }
    else if ('roupa' in d) { ROPA[RBV] = d.roupa ? ROPA0[d.roupa] : ROPA0[RBV]; pinta(); }
    else if (d.quien) { v.who = d.quien; pinta(); }
    else if ('sinal' in d) { v.sinal = d.sinal; v.who = 'ruben'; pinta(); }
    else if (d.estado) { v.estado = d.estado; v.who = 'ruben'; pinta(); }
    else if (d.clip) { v.clip = d.clip; v.pose = 'rest'; v.t0 = performance.now(); v.aviso = ''; pinta(); }
    else if (d.gesto) { v.pose = v.pose === d.gesto ? 'rest' : d.gesto; if (!/^(parado|sentado|hablar)/.test(v.clip)) v.clip = 'parado'; pinta(); }
    else if ('huesos' in d) { v.huesos = !v.huesos; pinta(); }
  });
  el.addEventListener('change', (e) => { if (e.target.type === 'file' && e.target.files[0]) cargar(e.target.files[0]); });
  el.addEventListener('dragover', (e) => { e.preventDefault(); const s = $('elencoSuelta'); if (s) s.classList.add('encima'); });
  el.addEventListener('dragleave', () => { const s = $('elencoSuelta'); if (s) s.classList.remove('encima'); });
  el.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) cargar(e.dataTransfer.files[0]); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) { e.stopImmediatePropagation(); abrir(false); } }, { capture: true });
  /* turning him round with the mouse */
  let x0 = null;
  cv.addEventListener('pointerdown', (e) => { x0 = [e.clientX, v.giro]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (x0) v.giro = x0[1] + (e.clientX - x0[0]) * 0.7; });
  cv.addEventListener('pointerup', () => { x0 = null; });
  if (document.documentElement.dataset.abre === 'elenco' || location.hash === '#elenco') abrir(true);
  return { abrir, cargar, v, quien };
})();
