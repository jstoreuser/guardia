/* ================= la enfermera: entra una vez, hace todo lo que hay, avisa y se va =================
   Un solo lugar decide dónde está. Si sólo tiene que decir algo, se asoma; si hay trabajo, entra y se queda al lado
   del paciente hasta terminar, hable quien hable. La puerta la empuja al entrar y al salir, y vuelve sola. */
const MARTA = (() => {
  const ASOMA = [1.25, 5.04], AL_LADO = [0.6, 2.1], ENTRA = [...VANO, [1.0, 3.0], AL_LADO], VUELVE = [ASOMA, ...VANO.slice(0, 3).reverse()];
  let donde = 'fuera', anda = false, hasta = 0, viaje = 0, hizo = [];
  const pone = (p) => { stopWalk(marta); Object.assign(marta.dataset, { face: 'front', carry: '', light: 'lit' }); placeRaw(marta, figAt('marta', ...p)); marta.classList.remove('hidden'); };
  const esconde = () => { stopWalk(marta); marta.classList.add('hidden'); };
  function va(a, o = {}) {
    const de = donde, yo = ++viaje;
    if (a === de) { if (o.luego) o.luego(); return; }
    const fin = () => { if (yo !== viaje) return; anda = false; if (donde === 'fuera') esconde(); if (o.luego) o.luego(); };
    const paso = (f, ms) => later(() => { if (yo === viaje) f(); }, ms);
    donde = a; anda = true;
    stage.dataset.marta = a;
    if (a === 'puerta') { pone(SPOT.corr); cruza(marta); walkPath(marta, VUELVE.slice().reverse(), 1500, fin); return; } // se asoma y se queda con la mano en la hoja
    if (a === 'adentro') {
      if (de === 'fuera') { pone(SPOT.corr); walkPath(marta, ENTRA, 3000, fin); } else walkPath(marta, [ASOMA, ...ENTRA.slice(3)], 1900, fin);
      if (de === 'fuera') cruza(marta);
      return;
    }
    if (de === 'puerta') { marta.dataset.frente = '1'; walkPath(marta, VUELVE, 1300, () => { marta.dataset.frente = ''; fin(); }); return; } // se va para atrás, y la hoja la acompaña
    walkPath(marta, ENTRA.slice().reverse(), 2900, fin);
    cruza(marta, true);
  }
  const trabaja = () => martaHace() && !haciendoEcg();
  const habla = () => !!$('bNurse').dataset.src || voces.cola.some((x) => x.quien === NURSE.nombre);
  /* se mira en cada latido */
  function mira(now) {
    if (quiet || anda || ui.busy || ui.jefe || ui.pos !== 'silla' || G.s.end || haciendoEcg()) return; // para el electro se corre la cortina: no entra por la puerta
    const a = trabaja() ? 'adentro' : habla() || hizo.length ? (donde === 'adentro' ? 'adentro' : 'puerta') : 'fuera';
    if (a !== 'fuera') hasta = now + 700;
    if (a === 'fuera' && now < hasta) return;
    marta.dataset.mira = donde === 'adentro' && trabaja() ? '-48' : '';
    if (a !== donde) va(a);
  }
  /* detrás de la cortina nadie la ve llegar ni irse */
  function detras() {
    viaje++; anda = false;
    donde = !quiet && ui.pos === 'silla' && trabaja() ? 'adentro' : 'fuera';
    stage.dataset.marta = donde;
    if (donde === 'adentro') pone(AL_LADO); else esconde();
    setDoor(0, 0);
  }
  /* lo que fue haciendo se cuenta junto, al terminar */
  function cuenta() {
    if (!hizo.length || martaHace() || (acostado() && ui.camAuto)) return;
    const datos = hizo.filter((x) => x.dato).map((x) => x.t);
    diceMarta(hizo.length === 1 ? hizo[0].t : [hizo.length > datos.length ? 'Listo, doctor: ya está todo lo que anotó.' : '', ...datos].filter(Boolean).join(' '));
    hizo = [];
  }
  return { mira, detras, cuenta, va, hizo: (t, dato) => hizo.push({ t, dato }), reset() { viaje++; donde = 'fuera'; anda = false; hizo = []; hasta = 0; stage.dataset.marta = donde; esconde(); }, get donde() { return donde; } };
})();
