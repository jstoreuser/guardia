/* ================= ir a la camilla y volver =================
   Rubén va a la camilla para que lo examinen o para que Marta haga lo firmado, y después vuelve a sentarse enfrente. */

/* repreguntas: lo que la respuesta recién destapó, ofrecido al toque */
function followUps(n) {
  return (n.abre || []).filter((id) => {
    const x = G.byId.get(id);
    return x && G.tipo(x) === 'pregunta' && G.s.visible.has(id) && !G.s.doneSet.has(id) && !G.missing(x).length;
  }).slice(0, 3);
}
/* cuántas marcadas tiene un grupo cerrado de la hoja de indicaciones */
function mkCount(k) { return k ? `<span class="mkn" aria-label="${k} para tu sospecha">${k}</span>` : ''; }
/* una opción del menú chico sobre la escena */
function optHTML(n) {
  const mk = G.sirveNodo(n.id);
  return `<button type="button" class="opt${mk ? ' mk' : ''}" data-ask="${n.id}" data-done="${G.s.doneSet.has(n.id) ? 1 : 0}"><span class="opt__q"><span class="opt__t">${esc(n.q)}</span></span><span class="opt__tag">${n.min || 0} min</span></button>`;
}
function titleOf(pid, node) { return paperSpec(pid).titulo || (node && G.byId.get(node)?.titulo) || 'el resultado'; }

/* lo que pasó mientras corría el reloj: lo que Marta terminó, lo que hizo efecto, lo que mandó el laboratorio */
function llegan(evs) {
  for (const e of evs) {
    const n = e.node;
    if (e.entry) ui.newest = G.s.hoja.indexOf(e.entry);
    if (e.kind === 'efecto') { espontaneo(n.paciente || sigueIgual()); continue; }
    if (e.pending) { nurse.visit({ say: `Mandé la muestra o el pedido de ${lowerFirst(e.orden.label)}. Tarda ${e.pending.at - e.t} minutos.` }); continue; }
    if (e.paper) {
      // en la camilla los resultados se juntan y los deja todos al final; lo del laboratorio lo trae al escritorio
      if (ui.viaje) { ui.held.add(e.paper); ui.viaje.papeles.push(e.paper); nurse.visit({ say: `Ya está ${titleOf(e.paper.id, e.paper.node)}.` }); } else nurse.visit({ paper: e.paper, say: `Llegó ${titleOf(e.paper.id, e.paper.node)}, doctor.` });
      continue;
    }
    nurse.visit({ say: n.enfermera || `${n.q}: ${lowerFirst(e.entry.text)}` });
    if (n.paciente && !n.efecto) espontaneo(n.paciente);
  }
}
function sigueIgual() { const l = PAC.igual || ['Sigo igual, doctor.']; return l[(ui.iguales = (ui.iguales || 0) + 1) % l.length]; }
/* si el médico se queda esperando y no le dio nada para el dolor, pregunta él */
function quejarse() {
  if (!(PAC.quejas || []).length || G.s.orden.some((o) => G.byId.get(o.node).alivia && o.estado === 'hecho')) return;
  espontaneo(PAC.quejas[ui.quejas++ % PAC.quejas.length]);
}
/* una pregunta o un examen elegidos con un clic */
function ask(id, opts = {}) {
  if (!opts.script && !libre()) return;
  closePop();
  const n = G.byId.get(id);
  if (G.tipo(n) === 'pregunta') registrar({ yo: true, t: n.q });
  if (opts.script && G.tipo(n) === 'accion') { aCamilla(null, true); return; }
  contestar([id], opts.script);
}

/* luego: qué sigue cuando ya está acostado (o sentado) */
function aCamilla(luego, instant) {
  closePop();
  llegan(G.run(CAM_NODE).arrivals || []);
  if (instant || reduce) {
    ruben.classList.add('hidden');
    setPos('camilla');
    buildCamPlateSoon();
    render();
    if (luego) luego();
    return;
  }
  ui.busy = true;
  ui.last = null;
  setPos('moving');
  render();
  ruben.dataset.pose = 'chest';
  standUp();
  later(() => { ruben.dataset.light = 'half'; walkPath(ruben, PATHS.biombo, 1700); }, 650);
  later(() => { ruben.classList.add('hidden'); SND.play('camilla'); }, 2400);
  later(() => { setPos('camilla'); render(); SND.play('lampOn', 500); buildCamPlateSoon(); }, 2600);
  later(() => { ui.busy = false; render(); if (luego) luego(); }, 3700);
}
function aSilla(luego, instant) {
  closePop();
  G.levantarse();
  if (instant || reduce) { ui.busy = false; seatInstant(); render(); if (luego) luego(); return; }
  ui.busy = true;
  ui.last = null;
  setPos('moving');
  placeRaw(ruben, figAt('ruben', ...SPOT.biombo));
  ruben.dataset.pose = 'rest';
  ruben.dataset.light = 'half';
  render();
  SND.play('camilla');
  later(() => { ruben.classList.remove('hidden'); walkPath(ruben, PATHS.biombo.slice().reverse(), 1700); }, 900);
  later(() => { ruben.dataset.light = 'lit'; }, 2000);
  later(() => sitDown(), 2650);
  later(() => { setPos('silla'); ui.busy = false; render(); if (luego) luego(); }, 3450);
}

/* ---------- firmar y que Marta lo haga ---------- */
/* Lo que Marta no pasa lo dice en el momento, en una hoja aparte; con lo demás se va a la camilla. */
function firmarHoja() {
  if (!libre() || !ui.sel.length) return;
  const sel = ui.sel;
  ui.sel = [];
  closeModal(true);
  ui.paso = 'indicar';
  const r = G.firmar(sel), labels = sel.map((id) => lowerFirst(G.presById.get(id).label)).join(', ');
  registrar({ yo: true, html: `<i>Firma: ${esc(labels)}.</i>`, t: `Firma: ${labels}.` });
  if (!quiet) SND.play('stamp');
  llegan(r.arrivals);
  const seguir = () => { if (r.encargadas.length) viajar(); else render(); };
  if (!r.frenadas.length) { seguir(); return; }
  const no = r.frenadas.map((f) => ({ l: f.labels.join(' y '), t: `No se ${f.labels.length > 1 ? 'los' : 'lo'} paso, doctor. ${f.say}` }));
  for (const f of no) registrar({ who: NURSE.nombre, t: `${f.l}: ${lowerFirst(f.t)}` });
  render();
  openModal(`<div class="paper freno"><h3 class="ptitle" id="modalTitle">${esc(NURSE.nombre)} no pasó ${no.length > 1 || r.frenadas[0].labels.length > 1 ? 'algunas indicaciones' : 'una indicación'}</h3>
    ${no.map((f) => `<p class="freno__l">${esc(f.l)}</p><p class="freno__t">«${esc(f.t)}»</p>`).join('')}
    ${r.encargadas.length ? `<p class="psub">Lo demás lo hace ahora: ${esc(r.encargadas.map((o) => lowerFirst(o.label)).join(', '))}.</p>` : ''}</div>
    <div class="modal__acts"><button type="button" class="btn btn--solid" data-act="close" data-autofocus>Entendido</button></div>`);
  ui.trasModal = seguir;
}
/* Todo lo firmado se hace de un tirón: Rubén se acuesta, Marta lo hace en orden, él vuelve a la silla y ella deja los
   resultados en el escritorio. "Saltar" lleva directo al final, sin perder nada de lo que se dijo. */
function viajar() {
  ui.viaje = { papeles: [] };
  const empezar = () => { nurse.toBed(); render(); later(unaCosa, 1300); };
  if (acostado()) empezar(); else aCamilla(empezar);
}
function unaCosa() {
  if (!ui.viaje) return;
  if (reduce) callar(true);
  if (voces.cola.length || performance.now() < voces.libre) { later(unaCosa, 200); return; }
  const evs = G.trabajar();
  if (!evs.length) { finViaje(); return; }
  if (!reduce) pulseClass(stage, 'lapso', 900);
  llegan(evs);
  render();
  later(unaCosa, 1000);
}
function dejaPapeles(v) { return v.papeles.length ? `Le dejo ${v.papeles.map((p) => titleOf(p.id, p.node)).join(' y ')} en el escritorio, doctor.` : ''; }
function entregar(v) {
  for (const p of v.papeles) ui.held.delete(p);
  ui.papersSig = '';
  ui.arriving = v.papeles[v.papeles.length - 1] || null;
}
function finViaje(instant) {
  const v = ui.viaje, dice = dejaPapeles(v);
  const sentado = () => { ui.viaje = null; render(); const b = $('ahora').querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  if (instant || reduce) {
    callar(true);
    nurse.reset();
    entregar(v);
    if (dice) registrar({ who: NURSE.nombre, t: dice });
    aSilla(sentado, true);
    return;
  }
  nurse.leave(dice, () => { entregar(v); render(); });
  aSilla(sentado);
}
function saltar() {
  if (!ui.viaje) return;
  clearTimers();
  stopWalk(ruben);
  for (let evs = G.trabajar(); evs.length; evs = G.trabajar()) llegan(evs);
  finViaje(true);
}
function waitNext() {
  if (!libre()) return;
  const t = G.s.t, evs = G.wait(), m = G.s.t - t;
  registrar({ yo: true, html: `<i>Espera ${m} minutos.</i>`, t: `Espera ${m} minutos.` });
  if (!reduce) pulseClass(stage, 'lapso', 900);
  llegan(evs);
  if (m > 5) quejarse();
  render();
}
