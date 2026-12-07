/* ================= lo que falta, marcado con lápiz rojo en el lugar exacto =================
   Quien corrige (la enfermera, el jefe, el talón que no se deja arrancar) nunca deja al médico buscando: el papel viene
   al escritorio, el libro se abre en su página, y alrededor de lo que hay que tocar queda un óvalo rojo.
   La marca no se apaga sola: se va cuando está hecho. */
const FALTAS = (() => {
  const LUGAR = {
    dx: { papel: 'hoja', en: '#hgDxC', t: 'Marcá uno', listo: () => !!G.sospecha() },
    otrodx: { papel: 'hoja', en: '#hgDxC', t: 'Volvé a pensarlo', listo: () => G.s.sospecha !== ui.dxEra },
    sello: { papel: 'hoja', en: '.hg__dest', t: () => (ui.devuelta ? 'Otro servicio' : BARRA.fuera ? 'Traelo abajo de un sello' : 'Falta el sello'), sellos: true, listo: () => !!ui.sellada },
    firma: { papel: 'indic', en: '.in__f', listo: () => ui.firmada },
    plan: { papel: 'contar', en: '.ct__p', t: () => (ui.planMal ? 'Eso no lo trata' : 'Marcá uno'), listo: () => !ui.contar || !!ui.contar.plan },
    receta: { papel: 'receta', en: '.rp', t: 'Preguntale por esto', listo: () => !CRUCE || G.s.doneSet.has(CRUCE.id) },
    leer: { papel: ECG_RES, chico: true, listo: () => { const p = ECG_RES && PAP.get(ECG_RES); return !p || p.abierto; } },
    pedir: { secs: ['estudios', 'medicacion'], listo: () => ui.sel.length > 0 },
    estudios: { secs: ['estudios'], ir: 'estudios', listo: () => ui.sel.length > 0 || !!G.anotado((CASO.conducta || {}).sabe) },
  };
  /* en el libro: q:pregunta, e:examen, i:ítem, g:grupo */
  function lugar(k) {
    if (LUGAR[k]) return LUGAR[k];
    const [c, id] = [k[0], k.slice(2)], puesto = (it) => it.pres.some((p) => pedido(p.id));
    const items = ['estudios', 'medicacion'].flatMap((s) => G.catalog[s].map((g) => [s, g]));
    if (c === 'i') return { libro: k, listo: () => items.some(([, g]) => g.items.some((it) => it.id === id && puesto(it))) };
    if (c === 'g') return { libro: k, listo: () => items.some(([, g]) => g.grupo === id && g.items.some((it) => it.pres.some((p) => ui.sel.includes(p.id)))) };
    return { libro: k, listo: () => G.s.doneSet.has(id) };
  }
  /* dónde se consigue un dato que falta: una pregunta, un examen, un papel o un estudio; de un remedio, sólo el grupo */
  function deDato(f) {
    const l = CASO.nodos.filter((n) => (n.set || []).includes(f)), n = l.find((x) => G.tipo(x) === 'examen') || l[0];
    if (!n) return null;
    if (n.requiere_cruce) return n.requiere_cruce.papel;
    if (G.tipo(n) === 'examen') return `e:${n.id}`;
    if (G.tipo(n) === 'pregunta') { const v = G.s.visible.has(n.id) ? n : CASO.nodos.find((x) => (x.abre || []).includes(n.id) && G.s.visible.has(x.id) && !G.s.doneSet.has(x.id)) || n; return `q:${v.id}`; }
    const p = G.presById.get(n.item) || [...G.presById.values()].find((x) => x.node === n.id || x.item.id === n.item);
    if (!p) return null;
    return p.item.seccion === 'estudios' ? `i:${p.item.id}` : `g:${p.item.grupo}`;
  }
  const ovalo = (i = 3) => circulo(i).replace('"circ"', '"rojo"');
  /* alrededor de un bloque, un recuadro de un solo trazo: el óvalo le comería las esquinas */
  const recuadro = '<svg class="rojo" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M24 3 C80 0 150 1 194 4 C199 30 198 70 196 96 C140 99 60 98 5 97 C1 70 2 30 4 5 C20 1 60 3 92 6"/></svg>';
  const marca = (k) => (ui && ui.faltan.includes(k) ? ovalo(k.length) : '');

  /* marcas: todas las de ahora; lo de antes se borra */
  function senalar(marcas) {
    ui.faltan = marcas.filter((k) => k && !lugar(k).listo());
    const l = ui.faltan;
    if (!l.length) { render(); return; }
    const pone = () => {
      const L = ui.faltan.map(lugar), papeles = [...new Set(L.filter((x) => x.papel && !x.chico).map((x) => x.papel))];
      if (papeles.includes('hoja')) BARRA.mover(sellosYa(), sellosYa() === BARRA.fuera);
      for (const id of papeles) {
        const p = PAP.get(id);
        if (!p) continue;
        PAP.abrir(p);
        const [hx, hy] = p.home();
        if (id === 'hoja' && sellosYa() && aLaVista(p)) continue; // ya la estaba llevando abajo de un sello
        if (Math.abs(p.x - hx) > 4 || Math.abs(p.y - hy) > 4) PAP.place(p, hx, hy);
        if (id === 'hoja' && sellosYa()) later(alSello, reduce ? 0 : 320);
      }
      const b = L.find((x) => x.libro || x.secs);
      if (b) {
        BARRA.mover(false, true);
        const g = PAP.get('guia');
        PAP.abrir(g);
        PAP.place(g, ...LIBRO.home());
        if (b.libro) LIBRO.ir(b.libro); else if (b.ir) LIBRO.ir(b.ir);
      }
      SND.play('pen');
      render();
    };
    // si lo acaban de soltar en la ventanilla, primero vuelve a su lugar
    if (quiet) pone(); else later(pone, 60);
  }
  /* los sellos salen cuando es lo único que falta: antes taparían la lista del diagnóstico */
  const sellosYa = () => ui.faltan.includes('sello') && !ui.faltan.some((k) => k === 'dx' || k === 'otrodx');
  const aLaVista = (p) => { const r = p.el.querySelector('.hg__dest').getBoundingClientRect(), g = game.getBoundingClientRect(), y = (r.top - g.top) / KS, x = (r.left - g.left) / KS; return y > BAR.y + BAR.h - 10 && y < GH - 60 && x > LEFT && x < GW - 150; };
  /* con la bandeja afuera, el recuadro del sello queda a la altura en que cae: sólo hay que correr la hoja hasta el sello */
  function alSello() {
    const p = PAP.get('hoja');
    if (!p || !p.big || aLaVista(p) || p.el.classList.contains('agarrado')) return;
    const c = p.el.querySelector('.hg__dest').getBoundingClientRect(), h = p.el.getBoundingClientRect();
    PAP.place(p, p.x, BAR.y + BAR.h + 4 - (c.top - h.top) / KS + p.h / 2);
  }
  const limpiar = () => {
    if (!ui.faltan.length) return;
    const antes = sellosYa();
    ui.faltan = ui.faltan.filter((k) => !lugar(k).listo());
    if (!antes && sellosYa() && !quiet) BARRA.mover(true);
  };
  function pintar() {
    limpiar();
    const vivas = new Map();
    for (const k of ui.faltan) {
      const x = lugar(k), p = x.papel && PAP.get(x.papel), el = p && (x.chico ? p.el : p.el.querySelector(x.en));
      if (el) vivas.set(el, x);
    }
    for (const el of document.querySelectorAll('#papeles .falta:not(.sen)')) if (!vivas.has(el)) { el.classList.remove('falta'); el.querySelectorAll(':scope > .rojo, :scope > .lapiz').forEach((r) => r.remove()); }
    for (const [el, x] of vivas) {
      const t = typeof x.t === 'function' ? x.t() : x.t;
      if (!el.classList.contains('falta') || !el.querySelector(':scope > .rojo')) {
        el.classList.add('falta');
        el.insertAdjacentHTML('beforeend', `${x.chico ? ovalo() : recuadro}${t ? '<span class="lapiz"></span>' : ''}`);
      }
      const n = el.querySelector(':scope > .lapiz');
      if (n && n.textContent !== t) n.textContent = t;
    }
    for (const s of document.querySelectorAll('.sen')) s.classList.toggle('falta', ui.faltan.some((k) => { const x = lugar(k); return x.secs ? x.secs.includes(s.dataset.sec) : x.libro && LIBRO.seccion(x.libro) === s.dataset.sec; }));
  }
  /* lo que le falta a un papel para poder entregarlo */
  const deHoja = () => ['dx', 'sello'].filter((k) => !LUGAR[k].listo());
  const deIndic = () => (!ui.sel.length ? ['pedir'] : ui.firmada ? [] : ['firma']);
  return { alSello, senalar, limpiar, pintar, marca, deDato, deHoja, deIndic };
})();
