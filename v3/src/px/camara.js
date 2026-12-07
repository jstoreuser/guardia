/* ================= the camera =================
   The game's logic still moves invisible figures, a door angle and a few flags. The camera reads them and draws the
   window in two layers: the room, with its light (kept while nothing in it changes), and whoever is in front, in the
   palette's own colours so that the person is what stands out. */
const CAM = (() => {
  const cv = document.createElement('canvas');
  cv.id = 'cam';
  $('world').after(cv);
  const g = cv.getContext('2d', { willReadFrequently: true });
  let aw = 0, ah = 0, hg, back, bg, front, fg, backKey = '', frenteKey = '', bbAntes = null, last = '', tick = 0;
  function size() {
    const u = PX.u;
    aw = Math.round(CZ.W / u); ah = Math.round(CZ.H / u);
    [, hg] = PX.mk(aw * 3, ah * 3, true);
    [back, bg] = PX.mk(aw, ah, true);
    [front, fg] = PX.mk(aw, ah);
    cv.width = aw; cv.height = ah;
    cv.style.width = `${(aw * u).toFixed(3)}px`; cv.style.height = `${(ah * u).toFixed(3)}px`;
    backKey = frenteKey = last = '';
    FONDO.hace(aw, ah, u);
    TELON.size();
  }
  const world = (c) => { c.setTransform(3 / PX.u, 0, 0, 3 / PX.u, 0, 0); c.translate(-CZ.x, -CZ.y); c.scale(CZ.s, CZ.s); };
  const flat = (c) => c.setTransform(3 / PX.u, 0, 0, 3 / PX.u, 0, 0);
  const limpia = (c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, aw * 3, ah * 3); };
  /* ---------- what the logic says right now ---------- */
  function figState(el, who, now) {
    if (el.classList.contains('hidden')) return null;
    const m = getComputedStyle(el).transform, v = m.startsWith('matrix(') ? m.slice(7, -1).split(',').map(Number) : null;
    if (!v) return null;
    const q = PX.u / CZ.s, p = el._p || {}, walk = el.classList.contains('jswalk'), z = p.z || 2;
    /* he faces where he goes; standing, he faces the desk */
    const h = el._h || { X: p.X, z }, dX = (p.X == null ? h.X : p.X) - h.X, dz = z - h.z, dt = Math.min(0.2, (now - (el._hn || now)) / 1000);
    if (walk && Math.hypot(dX, dz) > 0.002) { el._ga = Math.atan2(dX, -dz) * 180 / Math.PI; if (Math.abs(el._ga) < 100) { const g = z < 3.4 ? 12 : 26; el._ga = Math.max(-g, Math.min(g, el._ga)); } el._h = { X: p.X, z }; } // up close the drawn face cannot look away from where the body points
    if (walk && el.dataset.frente) el._ga = 0;
    if (!walk) { el._ga = +el.dataset.mira || 0; el._h = null; }
    if (walk && !el._h) el._h = { X: p.X, z };
    el._hn = now;
    const falta = ((el._ga || 0) - (el._gi || 0) + 540) % 360 - 180;
    el._gi = (el._gi || 0) + Math.max(-dt * 320, Math.min(dt * 320, falta));
    const s = el._sit, k = s ? Math.min(1, (now - s.t0) / s.ms) : 1, silla = !!p.sienta;
    return { who, u: +v[0].toFixed(3), x: Math.round(v[4] / q) * q, y: Math.round(v[5] / q) * q, z: +z.toFixed(2), X: +(p.X || 0).toFixed(3), giro: Math.round(el._gi / 4) * 4,
      osc: z > RM.ZB ? 0.25 : Math.round(Math.max(0, Math.min(1, (z - 2.2) / 3)) * 4) / 4,
      modo: walk ? 'camina' : k < 1 ? s.modo : silla ? (stage.dataset.talk === who ? 'sentadoHabla' : 'sentado') : stage.dataset.talk === who ? 'hablar' : 'parado', k: !walk && k < 1 ? +k.toFixed(3) : null, silla: silla ? (s && k < 1 ? k : 1) : s && k < 1 ? 1 - k : 0,
      pose: silla && k >= 1 ? el.dataset.pose || 'rest' : el.dataset.anda || 'rest', ph: walk ? +(el._ph || 0).toFixed(2) : 0, amp: walk ? +(el._amp || 0).toFixed(1) : 0, t: Math.floor(now / 80),
      st: { ...(who === 'ruben' ? ESTADO.cara(now) : null), blink: el.classList.contains('blink') ? 1 : 0, wince: el.classList.contains('wince') ? 1 : 0, look: el.classList.contains('look') ? 1 : el.classList.contains('tw-l') ? -1 : 0, mo: stage.dataset.mo === who ? 1 : 0, baja: walk && who === 'ruben' ? 1 : 0 }, r: who === 'ruben' ? ESTADO.hoy.respira : 1,
      v: who === 'ruben' ? RBV : '' };
  }
  function state(now) {
    const cama = $('btnCama');
    return {
      pos: stage.dataset.pos, min: Math.floor(G.s.t) % 720, silla: +SILLA.z.toFixed(3), deg: +doorDeg.toFixed(1),
      tube: stage.dataset.tube === 'off' ? 0 : stage.dataset.flk === '1' ? 0.3 : 1,
      figs: [figState(ruben, 'ruben', now), figState(ibarra, 'ibarra', now), figState(marta, 'marta', now), stage.dataset.pos === 'camilla' ? null : VIDA.figura(now)].filter(Boolean), bicho: stage.dataset.pos === 'camilla' ? null : VIDA.bicho(now, FONDO.lampara),
      plate: !cama.disabled, plateDown: cama.matches(':active') ? 1 : 0, plateHot: cama.matches(':hover') ? 1 : 0,
      shake: stage.classList.contains('shake') ? tick % 2 : -1,
      bed: stage.dataset.pos === 'camilla' ? camaEstado(now) : null,
    };
  }
  /* ---------- draw ---------- */
  const recorta = (x, y, w, h) => { hg.setTransform(1, 0, 0, 1, 0, 0); hg.beginPath(); hg.rect(x * 3, y * 3, w * 3, h * 3); hg.clip(); };
  /* work(c, o): what to do with the person once the canvas is in his units */
  function drawFig(f, hace = figura) {
    const c = hg;
    world(c);
    c.save();
    c.translate(f.x, f.y); c.scale(f.u, f.u);
    const F = hace(c, { who: f.who, E: f.E, z: f.z, ojo: 336 + 88 * f.silla, giro: f.giro, osc: f.osc, st: f.st, resp: f.modo === 'camina' ? 0 : Math.sin(f.t * 80 / 1000 * 1.9 * f.r) * (f.r > 1.5 ? 1.5 : 1) });
    c.restore();
    return F;
  }
  function cuarto(S, far) {
    const key = S.bed ? `cama${S.bed.ecg}${S.bed.via}${S.bed.zoom}` : JSON.stringify([S.deg, S.tube, S.min, far.map((f) => ({ ...f, E: 0 }))]);
    if (key === backKey) return;
    backKey = key;
    const u = PX.u;
    if (S.bed) {
      hg.save(); recorta(0, 0, aw, ah); limpia(hg); flat(hg); PX.paint(hg, camaFondo(u, S.bed), 1 / u); hg.restore();
      bg.putImageData(PX.down(hg, aw, ah), 0, 0);
      PX.sombra(bg, aw, ah, camaLuz);
      return;
    }
    /* whoever is in the corridor, cut to the opening */
    let gente = null;
    if (far.length) {
      const v = { ...FONDO.vano, h: ah - FONDO.vano.y0 };
      hg.save(); recorta(v.x0, v.y0, v.w, v.h); limpia(hg);
      for (const f of far) { if (f.lleva) { world(hg); PX.paint(hg, VIDA.cosa(f, u / CZ.s), CZ.s / u); } drawFig(f); }
      hg.restore();
      gente = PX.down(hg, v.w, v.h, v.x0, v.y0).data;
      gente.delante = S.deg < 0 && far.some((f) => f.actor !== 'pasillo' && f.z < 6.6); // he pushed it away from us: he is in front of it
      gente.dentro = Math.max(0, Math.min(1, (RM.ZB - Math.min(...far.map((f) => f.z))) / 0.7)); // how much of the room's light he already has
    }
    bg.putImageData(FONDO.pinta({ deg: S.deg, tube: S.tube, min: S.min, door: Math.pow(Math.min(1, Math.abs(S.deg) / 80), 0.75) }, gente), 0, 0);
  }
  function frame(now) {
    tick++;
    if (!aw || stage.offsetParent === null) return;
    CONSOLA.frame(now);
    const S = state(now), key = JSON.stringify(S);
    if (key === last) return;
    last = key;
    const u = PX.u, q = u / CZ.s, sc = 1 / u;
    for (const f of S.figs) f.E = actua(f.actor || f.who, f, now);
    const tras = (f) => f.z > RM.ZB - 0.03 || (S.deg > 2 && S.deg < PUERTA.tope && f.z > 4.4 && f.X > 1); // in the corridor, or already in the opening but behind the leaf he pushes
    const far = S.figs.filter(tras), near = S.figs.filter((f) => !tras(f)).sort((a, b) => b.z - a.z);
    cuarto(S, far);
    /* in front of the room only people move: what they covered before and what they cover now is all there is to paint */
    const fk = S.bed ? '' : JSON.stringify([S.tube, S.plate, S.plateDown, S.plateHot, S.silla, far.some((f) => f.E.sobre.puerta) && S.deg > 46 ? [S.deg, tick] : 0]), hechos = new Map(S.bed ? [] : near.map((f) => [f, drawFig(f, (c, o) => ({ o, F: calcula(c, o) }))]));
    const bb = [...hechos.values()].reduce((a, { F: { bb: b } }) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [1e9, 1e9, -1e9, -1e9]);
    let x0 = 0, y0 = 0, w = aw, h = ah;
    if (fk && fk === frenteKey) {
      const t = bbAntes;
      x0 = Math.max(0, Math.floor(Math.min(bb[0], t[0])) - 1); y0 = Math.max(0, Math.floor(Math.min(bb[1], t[1])) - 1);
      w = Math.min(aw, Math.ceil(Math.max(bb[2], t[2])) + 1) - x0; h = Math.min(ah, Math.ceil(Math.max(bb[3], t[3])) + 1) - y0;
    }
    frenteKey = fk; bbAntes = bb;
    if (w > 0 && h > 0) {
    hg.save();
    recorta(x0, y0, w, h);
    limpia(hg);
    if (S.bed) { flat(hg); camaCuerpo(hg, u, S.bed); } else {
      let silla = false;
      const ponSilla = () => { silla = true; world(hg); PX.paint(hg, salaSilla(q, S.silla), CZ.s * sc); };
      for (const f of near) { if (!silla && f.z < S.silla) ponSilla(); const { o, F } = hechos.get(f); ponFigura(hg, o, F); }
      if (!silla) ponSilla();
      const agarra = near.find((f) => f.E.sobre.silla && f.z > S.silla);
      if (agarra) drawFig(agarra, (c, o) => figura(c, { ...o, manos: agarra.E.sobre.silla }));
      const abre = far.find((f) => f.E.sobre.puerta && S.deg > 46);
      if (abre) drawFig(abre, (c, o) => figura(c, { ...o, manos: abre.E.sobre.puerta }));
      flat(hg); PX.paint(hg, salaCortina(u, S), sc);
    }
    flat(hg); PX.paint(hg, salaMarco(u), sc);
    hg.restore();
    const im = PX.down(hg, w, h, x0, y0);
    if (!S.bed) { /* people, chair and curtain stand under the same tube: brighter towards it, warmer and darker towards the floor */
      const d = im.data, n = Math.round(CORT.W / u) + 1, p0 = Math.round((CORT.TIE + 24 + (S.plateDown ? 2 * u : 0)) / u), p1 = p0 + Math.round(34 / u), p2 = Math.round(10 / u), p3 = p2 + Math.round(98 / u), on = S.tube < 0.2 ? 0.46 : S.tube < 0.5 ? 0.6 : 1;
      for (let y = 0; y < h; y++) {
        const j = y + y0, Y = j / ah, tela = 0.6 + 0.36 * Math.exp(-(((Y - 0.2) / 0.36) ** 2)), gente = 1.05 - 0.3 * Math.max(0, Y - 0.3) / 0.7;
        if (j < 3) continue;
        for (let x = 0; x < w; x++) {
          const o = (y * w + x) * 4, i = x + x0;
          if (!d[o + 3] || i > aw - 4 || (S.plate && i >= p2 && i < p3 && j >= p0 && j < p1)) continue;
          const k = (i < n ? tela + 0.08 * i / n : gente) * on;
          d[o] *= k; d[o + 1] *= k * 0.985; d[o + 2] *= k * (i < n ? 0.86 : 0.93);
        }
      }
    }
    fg.putImageData(im, x0, y0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const dx = S.shake < 0 ? 0 : S.shake ? 1 : -1;
    g.drawImage(back, dx, 0);
    if (S.bicho) { g.fillStyle = PXPAL.k3; g.fillRect(S.bicho[0], S.bicho[1], 1, 1); g.fillStyle = PXPAL.c4; g.fillRect(S.bicho[0] - 1, S.bicho[1] - S.bicho[2], 1, 1); g.fillRect(S.bicho[0] + 1, S.bicho[1] - S.bicho[2], 1, 1); }
    g.drawImage(front, dx, 0);
  }
  function start() {
    size();
    calienta();
    PX.onScale(size);
    let n = 0;
    setInterval(() => {
      /* thirty times a second while someone walks, fifteen while they only breathe */
      n++;
      if (n % 2 && !walking.size && doorQuieta) return;
      try { frame(performance.now()); } catch (e) { console.error(e); }
    }, 33);
  }
  return { start, /* everything again, from nothing */ frame: (now = performance.now()) => { last = backKey = frenteKey = ''; frame(now); }, paso: (now) => { last = backKey = ''; frame(now); } };
})();
CAM.start();
