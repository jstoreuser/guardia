/* ================= the window in 3D =================
   The case's patient (CASO.personaje, resolved against the cast by casos/arma.mjs) as on the cast page (cine.js, aspecto.js,
   gestos.js), drawn over the pixel camera. A case without "personaje" keeps the pixel window. The game's logic still
   moves the invisible figures and CAM still draws under it; this only reads them. Where the files are not there (a page
   opened from disk, the tests), nothing changes: the pixel window stays. The stretcher stays in pixels. */
const TRES = (() => {
  const QUIEN = CASO.personaje;
  /* the boxes to point at on his body: only the parts the case asks about ("senalar" en "paciente:...") */
  const PARTES = new Set((CASO.senalar || []).map((x) => String(x.en).split(':')).filter(([a]) => a === 'paciente').map(([, b]) => b));
  const MANO = { chest: 'pecho', rub: 'epigastrio', brow: 'frente' };
  const T = { ok: false, C: null };
  const cv = document.createElement('canvas');
  cv.id = 'tres';
  cv.hidden = true;
  $('cam').after(cv);
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(`no carga ${src}`)); document.head.append(s); });
  const lee = async (id) => { const r = await fetch(`m/${id}.json`); if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.text(); };
  /* how he looks: the case's own look (CASO.aspecto), the state's sweat and pallor, and the look of the answer he is giving; each sign at its highest */
  function aspecto(e, r) {
    const de = [CASO.aspecto || {}, { sudor: e.sweat / 2, palidez: e.pale / 2 }, (r && r.aspecto) || {}];
    const o = Object.fromEntries(ASPECTO.SIGNOS.map((k) => [k, Math.max(...de.map((a) => a[k] || 0))]));
    const lesiones = (r && r.aspecto && r.aspecto.lesiones) || (CASO.aspecto || {}).lesiones;
    return lesiones ? { ...o, lesiones } : o;
  }
  /* what the 2D figure says right now, read every frame: the look, the hand, the pain; while his answer is up, its own reaction (ui.reaccion, juego.js) */
  let antes = '', wince = 0, letra = null, letraHasta = 0;
  function sigue(now) {
    const C = T.C, pos = $('game').dataset.pos, va = C.S.entra || C.S.sale;
    cv.hidden = pos === 'camilla';
    if (!va) { const fuera = ruben.classList.contains('hidden'); if (fuera === C.S.p.g.visible) C.oculta(fuera); }
    const e = ESTADO.cara(now), hoy = ESTADO.hoy;
    if (ruben.classList.contains('wince')) wince = now;
    const duele = Math.min(1, hoy.dolor / 3 + (now - wince < 900 ? 0.35 : 0));
    const r = ui.reaccion && $('bPac').classList.contains('on') ? ui.reaccion : null;
    let g = { dolor: duele * 0.9, cansancio: hoy.dolor ? 0.15 : 0.3 };
    const m = MANO[ruben.dataset.pose];
    if (m) g.mano = m;
    if (r && r.reaccion) g = r.reaccion;
    const k = JSON.stringify([e.sweat, e.pale, g, r && r.aspecto]);
    if (k !== antes) { antes = k; C.aspecto(aspecto(e, r)); C.gesto(g); }
    C.boca(now < letraHasta ? letra : null);
    /* where to point: his forehead and the jacket pocket, wherever he sits */
    for (const [d, hueso, alto, x, w, h] of [['frente', 'Bip01_Head', 0.1, 0, 124, 76], ['bolsillo', 'Bip01_Spine2', 0, -0.15, 74, 98]]) {
      if (!PARTES.has(d)) continue;
      const b = $('cuerpoP').querySelector(`[data-d="${d}"]`), p = C.donde(hueso, alto, x, 0.1);
      if (!b || !p) continue;
      b.style.left = `${Math.round(p.x * 640 - w / 2)}px`; b.style.top = `${Math.round(p.y * 512 - h / 2)}px`;
    }
  }
  async function arranca() {
    if (VISUAL.actual !== '3d' || !QUIEN) return;
    try {
      for (const f of ['aspecto.js', 'gestos.js', 'cine.js']) await script(f);
      const C = await CINE.crea(cv, lee);
      await C.pon(QUIEN.id, QUIEN);
      C.S.ps = 0.4; C.S.zoom = 0; C.S.sube = 0.1; /* a little wider and lower than the cast page: the bubbles live above his head */
      C.oculta(ruben.classList.contains('hidden'));
      if (ruben.classList.contains('hidden')) { C.S.abre = 1; C.S.foco = 0; } /* the empty room, whole and sharp */
      T.C = C; T.ok = true; cv.hidden = false; $('game').dataset.tres = 'on';
    } catch (e) { console.error(e); cv.remove(); return; }
    let t0 = performance.now();
    const paso = (now) => {
      const dt = Math.min(0.1, (now - t0) / 1000); t0 = now;
      try { sigue(now); T.C.pinta(now / 1000, dt, 1280, 1024); } catch (e) { console.error(e); }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  /* the letter being said, from the bubble that types his words; it holds a little so the mouth reads */
  T.di = (c) => { letra = c; letraHasta = performance.now() + 140; };
  /* in from the corridor, through the door, the chair pulled and down: resolves once he is seated */
  T.entra = () => new Promise((ok) => {
    const C = T.C; C.oculta(false); C.entra();
    const mira = () => { if (C.S.entra) { setTimeout(mira, 100); return; } ruben.classList.remove('hidden'); ok(); };
    mira();
  });
  T.sale = () => T.C.sale().then(() => ruben.classList.add('hidden'));
  T.listo = arranca();
  return T;
})();
