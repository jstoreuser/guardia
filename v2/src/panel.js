/* ================= el panel: todo lo que se puede hacer, siempre en el mismo lugar =================
   Cuatro pasos numerados, una línea que dice qué conviene hacer ahora y, debajo, sólo lo del paso elegido.
   La escena acompaña: en "Examinar" Rubén está en la camilla; en los otros tres, sentado enfrente. */
const PASOS = [
  { id: 'hablar', t: 'Preguntar' },
  { id: 'examinar', t: 'Examinar' },
  { id: 'indicar', t: 'Indicar' },
  { id: 'decidir', t: 'Decidir' },
];
const TEMAS = ['dolor', 'acompanantes', 'antecedentes', 'habitos'];
const libre = () => !ui.busy && !ui.jefe && !ui.viaje && !ui.pensando && !G.s.end && ui.pos !== 'fuera';
const pregNodes = () => CASO.nodos.filter((n) => G.tipo(n) === 'pregunta');
const hechas = (cat) => pregNodes().filter((n) => n.cat === cat && G.s.doneSet.has(n.id)).length;
const temaDe = (id) => (CASO.categorias.find((c) => c.id === id) || {}).label || id;
const exHechos = () => examNodes().filter((n) => G.s.doneSet.has(n.id)).length;
const vivas = () => G.s.orden.filter((o) => o.estado !== 'frenada');
const sinLeer = () => resultados().filter(([p]) => !p.read);

/* ---------- la charla entera, escrita ---------- */
function registrar(l) { ui.log.push(l); }
function logHTML() {
  const ult = ui.log.length - 1, escribe = typing.has($('bPac'));
  const li = (l, i) => {
    if (l.yo) return `<li class="dice yo"><span class="sr">Vos: </span>${l.html || esc(l.t)}</li>`;
    if (!l.who) return `<li class="dice narr">${esc(l.t)}</li>`;
    const cuerpo = i === ult && escribe && l.who === PAC_NAME ? '<span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span>' : `${esc(l.t)}${l.gesto ? `<em>${esc(l.gesto)}</em>` : ''}`;
    return `<li class="dice ${l.who === PAC_NAME ? 'pac' : 'otro'}"><b>${esc(l.who)}</b>${cuerpo}</li>`;
  };
  return ui.log.map(li).join('') + (ui.pensando ? `<li class="dice pac"><b>${esc(PAC_NAME)}</b><span class="puntos"><i></i><i></i><i></i><span class="sr">pensando</span></span></li>` : '');
}
function renderLog() {
  const el = $('log');
  if (!el) return;
  const html = logHTML();
  if (html !== ui.logHTML) { ui.logHTML = html; el.innerHTML = html; ui.logAlto = 0; }
  // al final cuando hay algo nuevo o cuando cambió el alto; si no, donde la dejó el que está leyendo
  if (ui.logAlto !== el.clientHeight) { ui.logAlto = el.clientHeight; el.scrollTop = el.scrollHeight; }
}

/* ---------- qué conviene hacer ahora: una sola cosa, con su botón ---------- */
const paso = (id, label) => `<button type="button" class="go" data-paso="${id}">${label}${ICON.chev}</button>`;
function ahora() {
  if (G.s.end) return { t: 'Caso cerrado.', b: '<button type="button" class="go" data-act="restart">Atender de nuevo</button>' };
  if (ui.jefe) return { t: 'El Dr. Ibarra está en el consultorio.', b: ui.jefe.acts || '' };
  if (ui.pos === 'fuera') {
    const N = ui.nurseSay;
    return N && N.espera ? { t: 'Marta te trajo la hoja de un paciente.', b: '<button type="button" class="go" data-act="pasar">Hacelo pasar</button>' } : { t: ui.busy ? 'Entra el paciente.' : 'Empieza tu guardia.' };
  }
  if (ui.viaje) return { t: 'Marta está haciendo lo que firmaste. Después Rubén vuelve a sentarse.', b: '<button type="button" class="go" data-act="saltar">Saltar</button>' };
  if (ui.busy) return { t: ui.paso === 'examinar' ? `${PAC_NAME} se acuesta en la camilla.` : `${PAC_NAME} vuelve a sentarse.` };
  const nl = sinLeer()[0];
  if (nl) return { t: `Tenés un resultado sin leer: ${titleOf(nl[0].id, nl[0].node)}.`, b: `<button type="button" class="go" data-paper="${nl[1]}">Leerlo</button>` };
  if (ui.paso === 'hablar') {
    if (!G.s.opened) return { t: 'Preguntale qué le pasa, con tus palabras.' };
    const falta = TEMAS.find((c) => hechas(c) < (c === 'dolor' ? 3 : 1));
    if (falta) return { t: hechas(falta) ? `Seguí con: ${lowerFirst(temaDe(falta))}.` : `Todavía no le preguntaste por: ${lowerFirst(temaDe(falta))}.`, b: ui.tema === falta ? '' : `<button type="button" class="go" data-tema="${falta}">Ver ideas</button>` };
    if (!exHechos()) return { t: 'Ya lo escuchaste. Ahora revisalo.', b: paso('examinar', 'Examinar') };
    if (!vivas().length) return { t: 'Ya lo escuchaste y lo revisaste. ¿Qué le pedís?', b: paso('indicar', 'Indicar') };
    return { t: 'Cuando tengas una idea clara, decidí qué hacer con él.', b: paso('decidir', 'Decidir') };
  }
  if (ui.paso === 'examinar') {
    if (exHechos() < 3) return { t: 'Elegí qué revisar, acá o sobre su cuerpo.' };
    return vivas().length ? { t: 'Ya lo revisaste.', b: paso('decidir', 'Decidir') } : { t: 'Ya lo revisaste. ¿Qué le pedís?', b: paso('indicar', 'Indicar') };
  }
  if (ui.paso === 'indicar') return vivas().length ? { t: '¿Le falta algo más? Si no, decidí qué hacer con él.', b: paso('decidir', 'Decidir') } : { t: 'Pedí estudios o dale un remedio. Marta se ocupa.' };
  return { t: `¿Qué hacés con ${PAC_NAME}? Si dudás, contale el caso al jefe.` };
}

/* ---------- los papeles y la sospecha: siempre a mano ---------- */
function papelesHTML() {
  if (ui.pos === 'fuera') return '';
  const rx = G.s.papers.find((p) => p.id === 'receta');
  const b = (attrs, label, nuevo) => `<button type="button" class="doc${nuevo ? ' nuevo' : ''}" ${attrs}>${esc(label)}${nuevo ? '<span class="sr"> (sin leer)</span>' : ''}</button>`;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return b('data-act="hoja"', 'Hoja de guardia') + (rx ? b('data-act="receta"', 'Su receta', !rx.read) : '')
    + resultados().map(([p, i]) => b(`data-paper="${i}"`, cap(titleOf(p.id, p.node).replace(/^(el|la|los|las) /, '')), !p.read)).join('');
}

/* ---------- el cuerpo de cada paso ---------- */
function temasHTML() {
  const fol = (ui.follow || []).filter((id) => !G.s.doneSet.has(id));
  const idea = (n) => `<li><button type="button" class="idea${G.sirveNodo(n.id) ? ' mk' : ''}" data-ask="${n.id}" data-done="${G.s.doneSet.has(n.id) ? 1 : 0}"><span class="opt__t">${esc(n.q)}</span>${G.sirveNodo(n.id) ? '<span class="sr"> · sirve para tu sospecha</span>' : ''}</button></li>`;
  if (!G.s.opened) return `<ul class="ideas">${idea(G.byId.get(CASO.apertura))}</ul>`;
  const cab = `<div class="temas" role="group" aria-label="Ideas de preguntas por tema">${TEMAS.map((c) => `<button type="button" class="tema" data-tema="${c}" aria-expanded="${ui.tema === c}">${esc(temaDe(c))}${hechas(c) ? ICON.ok : ''}</button>`).join('')}</div>`;
  if (ui.tema) {
    const l = pregNodes().filter((n) => n.cat === ui.tema && G.s.visible.has(n.id)).sort((a, b) => G.s.doneSet.has(a.id) - G.s.doneSet.has(b.id));
    return `${cab}<ul class="ideas ideas--tema">${l.map(idea).join('')}</ul>`;
  }
  return `${cab}${fol.length ? `<ul class="ideas" aria-label="Repreguntar">${fol.map((id) => idea(G.byId.get(id))).join('')}</ul>` : ''}`;
}
function examinarHTML() {
  return `<ul class="lista">${examNodes().map((n) => {
    const ok = G.s.doneSet.has(n.id), mk = G.sirveNodo(n.id);
    return `<li><button type="button" class="fila${ok ? ' ok' : ''}${mk ? ' mk' : ''}" data-ask="${n.id}" ${libre() ? '' : 'disabled'}><span class="opt__t">${esc(n.q)}</span>${ok ? ICON.ok : `<small>${n.min} min</small>`}${ok ? `<span class="res1">${esc(n.r[0].t)}</span>` : ''}</button></li>`;
  }).join('')}</ul>`;
}
function ordenLi(o) {
  const n = G.byId.get(o.node);
  const est = { espera: 'en espera', haciendo: 'haciendo', efecto: 'haciendo efecto', laboratorio: `llega ${fmtT(o.at || 0)}`, hecho: 'hecho', frenada: 'no lo pasó' }[o.estado];
  const papel = G.s.papers.find((p) => p.node === n.id), txt = o.estado === 'hecho' && !papel && G.tipo(n) === 'estudio' ? n.r[0].t : o.estado === 'frenada' ? o.porque : '';
  return `<li class="ord ord--${o.estado}"><span class="ord__n">${esc(o.label)}</span><span class="ord__t">${o.estado === 'hecho' ? ICON.ok : ''}${esc(est)}</span>${txt ? `<span class="res1">${esc(txt)}</span>` : ''}</li>`;
}
function indicarHTML() {
  const l = G.s.orden, at = !ui.viaje && G.s.pending.length ? G.proximo() : null, off = libre() ? '' : 'disabled';
  return `${ui.viaje ? '' : `<div class="dos"><button type="button" class="grande" data-indic="estudios" ${off}><b>Pedir estudios</b><small>Electro, laboratorio, imágenes</small></button>
    <button type="button" class="grande" data-indic="medicacion" ${off}><b>Dar un remedio</b><small>Medicación, vía, oxígeno</small></button></div>`}
    ${at != null ? `<button type="button" class="btn2" data-act="wait" ${off}>Esperar el resultado (${at - G.s.t} min)</button>` : ''}
    ${l.length ? `<h3 class="sub">Lo que firmaste</h3><ul class="lista">${l.map(ordenLi).join('')}</ul>` : ''}`;
}
function decidirHTML() {
  const off = libre() ? '' : 'disabled';
  const g = (hot, t, d) => `<button type="button" class="grande" data-hot="${hot}" ${off}><b>${t}</b><small>${d}</small></button>`;
  return `<div class="pila">${g('phone', 'Contarle el caso al jefe', 'Te dice si se te escapa algo. 3 minutos.')}
    <h3 class="sub">Cerrar el caso</h3>
    ${g('alta', 'Alta', 'Se va a su casa.')}${g('observacion', 'Observación', 'Se queda en una cama de la guardia.')}${g('pase', 'Pase a sala', 'Lo recibe otro servicio. Elegís cuál.')}</div>`;
}

/* ---------- dibujar ---------- */
/* sólo si cambió: un botón que se redibuja entre que se aprieta y se suelta pierde el clic */
function pintar(id, html) { if (ui.pintado[id] !== html) { ui.pintado[id] = html; $(id).innerHTML = html; } }
function renderPanel() {
  const fuera = ui.pos === 'fuera', a = ahora(), act = document.activeElement;
  const foco = act && $('panel').contains(act) && act.id !== 'ask' ? ['data-ask', 'data-tema', 'data-paso', 'data-indic', 'data-hot', 'data-act', 'data-paper'].map((k) => act.hasAttribute(k) && `[${k}="${CSS.escape(act.getAttribute(k))}"]`).find(Boolean) : null;
  const ok = { hablar: TEMAS.every((c) => hechas(c)), examinar: exHechos() > 0, indicar: vivas().length > 0, decidir: !!G.s.end };
  pintar('pasos', PASOS.map((p, i) => `<button type="button" class="paso${ok[p.id] ? ' ok' : ''}" data-paso="${p.id}" ${p.id === ui.paso && !fuera ? 'aria-current="step"' : ''} ${fuera || G.s.end || ui.jefe || ui.viaje || ui.busy ? 'disabled' : ''}><i>${ok[p.id] ? ICON.ok : i + 1}</i>${p.t}</button>`).join(''));
  pintar('ahora', `<p>${esc(a.t)}</p>${a.b || ''}`);
  pintar('docs', papelesHTML() + (fuera ? '' : sospHTML()));
  const k = fuera ? 'fuera' : ui.paso;
  $('panel').dataset.en = k;
  const otro = k === 'examinar' ? examinarHTML() : k === 'indicar' ? indicarHTML() : k === 'decidir' ? decidirHTML() : '';
  pintar('cuerpo', otro);
  pintar('temas', k === 'hablar' && !G.s.end ? temasHTML() : '');
  const habla = (k === 'hablar' || k === 'examinar') && !G.s.end;
  $('pregunta').hidden = !habla;
  $('ask').disabled = !!ui.jefe || !!ui.viaje || ui.pensando;
  $('askBtn').disabled = $('ask').disabled || ui.busy;
  renderLog();
  if (foco && !document.contains(act)) { const b = $('panel').querySelector(foco); if (b) b.focus({ preventScroll: true }); }
}

/* ---------- cambiar de paso: la escena va con él ---------- */
function irPaso(id, luego) {
  if (!libre()) return;
  closePop();
  ui.paso = id;
  if (id !== 'hablar') ui.tema = null;
  if (id === 'examinar' && ui.pos !== 'camilla') { aCamilla(luego); return; }
  if (id !== 'examinar' && ui.pos === 'camilla') { aSilla(luego); return; }
  render();
  if (luego) luego();
}

/* ---------- preguntar lo que sea ---------- */
const SEGURO = 0.86; // de acá para arriba no hace falta preguntarle a la IA
async function preguntarLibre(texto) {
  if (!libre()) return;
  closePop();
  ui.tema = null;
  registrar({ yo: true, t: texto });
  const r = G.entender(texto), ind = G.s.opened ? G.matchCatalog(texto)[0] : null;
  if (ind && ind.score >= G.ASK_MIN && ind.score > r.score) { ui.log.pop(); openIndic(texto); return; }
  if (r.ids.length && (r.score >= SEGURO || !IA.on)) { contestar(r.ids); return; }
  if (IA.on) {
    const G0 = G.s;
    ui.pensando = true;
    render();
    const x = await IA.entender(CASO, G, texto, ui.log.slice(0, -1));
    if (G.s !== G0) return; // empezó otro caso mientras tanto
    ui.pensando = false;
    if (x && x.ids) { contestar(x.ids); $('ask').focus({ preventScroll: true }); return; }
    if (x && x.dice) {
      const ev = G.improvisar(texto, x.dice);
      ui.newest = G.s.hoja.indexOf(ev.entry);
      ui.follow = [];
      say({ who: PAC_NAME, say: x.dice });
      llegan(ev.arrivals);
      render();
      $('ask').focus({ preventScroll: true });
      return;
    }
  }
  if (r.ids.length) { contestar(r.ids); return; }
  const d = PAC.desvios || ['¿Cómo dice, doctor?'];
  ui.follow = r.cerca.filter((id) => G.tipo(G.byId.get(id)) === 'pregunta' && !G.s.doneSet.has(id)).slice(0, 3);
  say({ who: PAC_NAME, say: d[ui.deflect++ % d.length] });
  render();
}
/* una o más respuestas a la misma línea */
function contestar(ids, script) {
  const n0 = G.byId.get(ids[0]);
  if (G.tipo(n0) === 'accion') { if (ui.pos === 'camilla') { say({ who: PAC_NAME, say: PAC.ya || '' }); render(); } else irPaso('examinar'); return; }
  if (G.tipo(n0) === 'examen') {
    if (ui.pos !== 'camilla' && !script) { ui.pensando = false; irPaso('examinar', () => contestar([ids[0]])); return; }
    responder([G.run(ids[0])]);
    return;
  }
  responder(ids.filter((id) => ['pregunta', 'charla'].includes(G.tipo(G.byId.get(id)))).map((id) => G.preguntar(id)));
}
function responder(evs) {
  evs = evs.filter((e) => e.a);
  if (!evs.length) { render(); return; }
  ui.follow = evs.flatMap((e) => (e.kind === 'pregunta' ? followUps(e.node) : [])).slice(0, 3);
  const ex = evs[0].kind === 'examen', conGesto = evs.find((e) => e.a.gesto), conClose = evs.find((e) => e.a.close), ult = evs[evs.length - 1];
  say({ who: ex ? 'Examen' : PAC_NAME, say: evs.map((e) => e.a.t).join(' '), gesto: conGesto && conGesto.a.gesto, close: conClose && conClose.a.close, cls: ex ? 'note' : '', frase: evs.length === 1 && !ex && ult.kind === 'pregunta' ? ult.node.id : '' });
  for (const e of evs) { if (e.entry) ui.newest = G.s.hoja.indexOf(e.entry); llegan(e.arrivals || []); }
  render();
}
