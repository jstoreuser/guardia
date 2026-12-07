/* ================= la charla en la ventanilla ================= */
function setBubble(el, who, html, opts = {}) {
  const inner = html ? `${who ? `<b>${esc(who)}</b>` : ''}${html}` : '';
  if (el.dataset.src === inner) { el.classList.toggle('on', !!inner); return; }
  stopTyping(el);
  el.classList.remove('on');
  if (inner) { el.classList.toggle('note', opts.cls === 'note'); el.innerHTML = inner; }
  el.dataset.src = inner;
  if (inner) { requestAnimationFrame(() => el.classList.add('on')); if (!quiet) typeBubble(el, opts.voice); }
}
/* en la ventanilla habla uno por vez: lo nuevo tapa lo anterior */
let calla = 0;
const BURB = { [PAC_NAME]: ['bPac', 'ruben'], [NURSE.nombre]: ['bNurse', 'nurse'], [JEFE]: ['bJefe', 'ibarra'] };
function burbuja(quien, text, o = {}) {
  clearTimeout(calla);
  const [id, voice] = BURB[quien] || ['bPac', ''];
  if (id === 'bPac') ui.reaccion = o.reaccion || null; // the 3D patient wears it while this bubble is up (tres.js)
  for (const x of ['bPac', 'bNurse', 'bJefe']) if (x !== id) setBubble($(x), '', '');
  setBubble($(id), quien === PAC_NAME && !ui.nombre ? 'Paciente' : quien, text ? esc(text) + (o.gesto ? `<em class="gesto">${esc(o.gesto)}</em>` : '') : '', { voice, cls: o.cls });
  if (text && !o.queda) calla = setTimeout(() => { setBubble($(id), '', ''); }, 3500 + text.length * 70);
}
function callarBurbujas() { clearTimeout(calla); for (const x of ['bPac', 'bNurse', 'bJefe']) setBubble($(x), '', ''); }
const voces = { cola: [], libre: 0, t: 0 };
const dura = (text) => 800 + (text || '').length * 45;
function hablar(text, run, quien) {
  if (quiet) return;
  voces.cola.push({ text, run, quien });
  clearTimeout(voces.t);
  voces.t = setTimeout(turno, 0);
}
function turno() {
  clearTimeout(voces.t);
  if (!voces.cola.length || G.s.end) return;
  const falta = voces.libre - performance.now();
  if (falta > 0 || ui.busy || ui.pensando || ui.jefe || haciendoEcg() || (acostado() && ui.camAuto)) { // el electro se toma en silencio
    voces.t = setTimeout(turno, Math.max(falta, 200)); return; }
  const x = voces.cola.shift();
  x.run();
  voces.libre = performance.now() + dura(x.text);
  voces.t = setTimeout(turno, 60);
}
function say(o) {
  if (o.say) registrar({ who: o.who, t: o.say });
  voces.libre = performance.now() + (o.say ? dura(o.say) : 0);
  burbuja(o.who, o.say, o);
  if (o.close === 'puno') life.pose('chest', 7000);
  if (o.close) { closes.show(o.close, quiet); foto(o.close); }
}
function foto(kind) {
  if (!CLOSE_TXT[kind] || PAP.get(`foto:${kind}`)) return;
  const pone = () => {
    if (G.s.end || PAP.get(`foto:${kind}`)) return;
    PAP.add(`foto:${kind}`, { w: 340, h: 336,  t: CLOSE_TXT[kind], cls: 'foto', home: () => [GW - 240, 722], desde: [90, 440], html: `<div class="foto__art">${closeSVG(kind)}</div><p class="pen">${esc(CLOSE_TXT[kind])}</p>` });
    SND.play('paper');
  };
  if (quiet || reduce) pone(); else later(pone, 3600);
}
const diceRuben = (t) => hablar(t, () => say({ who: PAC_NAME, say: t }));
const diceMarta = (t) => hablar(t, () => say({ who: NURSE.nombre, say: t }), NURSE.nombre);
/* respuesta inmediata de quien recibe un papel */
const yaDice = (who, t) => { if (!quiet) say({ who, say: t }); };
function followUps(n) {
  return (n.abre || []).filter((id) => { const x = G.byId.get(id); return x && G.tipo(x) === 'pregunta' && G.s.visible.has(id) && !G.s.doneSet.has(id) && !G.missing(x).length; }).slice(0, 2);
}
function sigueIgual() { const l = PAC.igual || ['Sigo igual, doctor.']; return l[ui.iguales++ % l.length]; }

/* ================= dibujar ================= */
let shownT = null;
function renderReloj() {
  const t = G.s.t;
  $('reloj').textContent = fmtT(t);
  if (shownT !== null && t > shownT && !quiet && !G.enMarcha()) { const p = $('relojMas'); p.textContent = `+${t - shownT} min`; p.classList.remove('on'); p.getBoundingClientRect(); p.classList.add('on'); }
  shownT = t;
}
function renderLinea() {
  if (PIDE.on) { pinta('repre', PIDE.linea()); return; }
  const on = libre(), f = ui.follow.filter((id) => !G.s.doneSet.has(id));
  $('ask').placeholder = ui.pos === 'fuera' || !ui.nombre ? '' : `Decile algo a ${PAC_NAME}`;
  $('ask').disabled = ui.pos === 'fuera' || !!G.s.end || !!ui.jefe || ui.pensando;
  $('askBtn').disabled = !on;
  /* what the doctor last said stays written in his own line, where he speaks; the window is the patient's */
  const a = $('ask'), dicho = a.classList.contains('dicho');
  if (document.activeElement !== a && (dicho || !a.value)) { a.value = ui.dijo || ''; a.classList.toggle('dicho', !!ui.dijo); }
  const botones = ui.jefe && ui.jefe.acts ? ui.jefe.acts : f.map((id) => `<button type="button" class="rep" data-ask="${id}">${esc(G.byId.get(id).q)}</button>`).join('');
  pinta('repre', botones);
}
function render() {
  game.dataset.busy = ui.busy ? '1' : '';
  game.dataset.fin = G.s.end ? '1' : '';
  FALTAS.limpiar();
  renderBotonera();
  renderHoja(); renderGuia(); renderIndic(); renderSalida(); renderReloj(); renderLinea(); renderZonas(); FALTAS.pintar(); PIDE.pintar();
  const via = G.anotado('via_colocar');
  Object.assign($('lying').dataset, { ecg: haciendoEcg() ? '1' : '', via: via && via.estado !== 'espera' ? '1' : '' });
  if (ui.newest >= 0 && !quiet) SND.play('pen', 150);
  ui.newest = -1;
}
const actuo = () => { ui.actua = performance.now(); };
const haciendoEcg = () => G.s.orden.find((o) => o.estado === 'haciendo' && ECG_PRES.includes(o.pres));

/* ================= preguntar ================= */
const ORDENA = /^\s*(hac[eé](le|me)|hag[aá](n|mos)?(le|sele)?|d[ae]le|denle|pon[eé]le|ponganle|ped[ií](le|me)?|pid[ao]|quiero|indico|pas[aá](le|me)|necesito)\b/i; // se lo dice a enfermería, no al paciente
const SEGURO = 0.86; // de acá para arriba no hace falta preguntarle a la IA
async function preguntarLibre(texto) {
  if (!libre()) return;
  actuo();
  ocultarSug();
  ui.dijo = texto;
  registrar({ yo: true, t: texto });
  const r = G.entender(texto), ind = G.s.opened ? G.matchCatalog(texto)[0] : null;
  if (ind && ind.score >= G.ASK_MIN && (ind.score > r.score || ORDENA.test(texto))) { // "hacele un electro": la guía se abre ahí
    ui.log.pop();
    PAP.abrir(PAP.get('guia'));
    render();
    LIBRO.ir(0, ind.item.id);
    return;
  }
  // entendido por el banco: se muestra la pregunta bien escrita
  const corregida = () => { ui.dijo = r.ids.map((id) => G.byId.get(id).q).join(' '); contestar(r.ids); };
  if (r.ids.length && (r.score >= SEGURO || !IA.on)) { corregida(); return; }
  if (IA.on) {
    const G0 = G.s;
    ui.pensando = true;
    burbuja(PAC_NAME, '…', { queda: true });
    render();
    const x = await IA.entender(CASO, G, texto, ui.log.slice(0, -1));
    if (G.s !== G0) return; // empezó otro caso mientras tanto
    ui.pensando = false;
    if (x && x.ids) { contestar(x.ids); return; }
    if (x && x.dice) {
      const ev = G.improvisar(texto, x.dice);
      ui.newest = G.s.hoja.indexOf(ev.entry);
      ui.follow = [];
      say({ who: PAC_NAME, say: x.dice });
      llegan(ev.arrivals);
      render();
      return;
    }
  }
  if (r.ids.length) { corregida(); return; }
  const d = PAC.desvios || ['¿Cómo dice, doctor?'];
  ui.follow = [];
  say({ who: PAC_NAME, say: d[ui.deflect++ % d.length] });
  mostrarSug(sugerencias(texto), '¿Quisiste preguntar…?', true);
  render();
}
/* sin IA: se comparan los pedacitos de tres letras, que perdonan errores de tipeo */
const trigramas = (x) => { const t = `  ${norm(x)} `, set = new Set(); for (let i = 0; i < t.length - 2; i++) set.add(t.slice(i, i + 3)); return set; };
function sugerencias(texto) {
  const q = trigramas(texto), cerca = G.entender(texto);
  // lo que ya está en la guía, más lo que el motor reconoce en lo escrito (así no se adelanta nada)
  const pool = [...CASO.nodos.filter((n) => G.tipo(n) === 'pregunta' && !n.requiere_cruce && !n.solo_despues && (G.s.visible.has(n.id) || cerca.cerca.includes(n.id) || cerca.ids.includes(n.id))), ...G.charla.filter((n) => !n.solo_despues)];
  return pool.map((n) => {
    let best = 0;
    for (const frase of [n.q, ...(n.alias || [])]) {
      const f = trigramas(frase);
      let comun = 0;
      for (const x of q) if (f.has(x)) comun++;
      best = Math.max(best, 0.7 * (comun / q.size) + 0.3 * (2 * comun / (q.size + f.size)));
    }
    if (cerca.ids.includes(n.id)) best += 0.5; else if (cerca.cerca.includes(n.id)) best += 0.2;
    return { id: n.id, q: n.q, p: best - (G.s.doneSet.has(n.id) ? 0.01 : 0) };
  }).filter((x) => x.q && x.p >= 0.34).sort((a, b) => b.p - a.p).slice(0, 3);
}
function mostrarSug(l, titulo, fijo) {
  ui.sugFijo = !!fijo && !!l.length;
  $('sug').hidden = !l.length;
  $('sug').innerHTML = l.length ? `<b>${titulo}</b>${l.map((x) => `<button type="button" data-sug="${esc(x.id)}">${esc(x.q)}</button>`).join('')}` : '';
}
function ocultarSug() { mostrarSug([]); }
function ask(id, dice = G.byId.get(id).q) {
  if (!libre()) return;
  actuo();
  ui.dijo = dice;
  registrar({ yo: true, t: ui.dijo });
  contestar([id]);
}
function contestar(ids) {
  const n0 = G.byId.get(ids[0]), tp = G.tipo(n0);
  if (tp === 'accion') { if (acostado()) yaDice(PAC_NAME, PAC.ya || ''); else aCamilla(); return; }
  if (tp === 'examen') { examinar(ids[0]); return; }
  responder(ids.filter((id) => ['pregunta', 'charla'].includes(G.tipo(G.byId.get(id)))).map((id) => G.preguntar(id)));
}
function responder(evs) {
  evs = evs.filter((e) => e.a);
  if (!evs.length) { render(); return; }
  ui.follow = evs.flatMap((e) => (e.kind === 'pregunta' ? followUps(e.node) : [])).slice(0, 2);
  const g = evs.find((e) => e.a.gesto), c = evs.find((e) => e.a.close), x = evs.find((e) => e.a.reaccion || e.a.aspecto);
  say({ who: PAC_NAME, say: evs.map((e) => e.a.t).join(' '), gesto: g && g.a.gesto, close: c && c.a.close, reaccion: x && { reaccion: x.a.reaccion, aspecto: x.a.aspecto } });
  for (const e of evs) { if (e.entry) ui.newest = G.s.hoja.indexOf(e.entry); llegan(e.arrivals || []); }
  render();
}

/* ================= la camilla: la cortina tapa el cambio ================= */
/* nada de lo que se puede tocar aparece hasta que la cortina terminó de correrse */
function cortina(medio, fin) {
  ui.busy = ui.telon = true;
  const listo = () => { ui.busy = ui.telon = false; render(); if (fin) fin(); };
  if (quiet || reduce) { medio(); listo(); return; }
  render();
  SND.play('cortina');
  SND.play('cortina', 690);
  TELON.pasa(() => { medio(); render(); CAM.frame(); }, listo);
}
/* auto: lo acostó el juego (para un estudio) y vuelve solo; si lo acostó el médico, se queda hasta que él diga */
function aCamilla(luego, auto) {
  if (acostado()) { if (luego) luego(); return; }
  callarBurbujas();
  ui.camAuto = !!auto;
  cortina(() => { llegan(G.run(CAM_NODE).arrivals || []); ruben.classList.add('hidden'); setPos('camilla'); MARTA.detras(); }, luego);
}
function aSilla(luego) {
  if (!acostado()) { if (luego) luego(); return; }
  callarBurbujas();
  closes.dismiss();
  cortina(() => { G.levantarse(); seatInstant(); }, luego);
}
function botonCamilla() {
  if (!libre() || haciendoEcg()) return;
  actuo();
  if (acostado()) aSilla(); else aCamilla();
}
function seatInstant() {
  setDoor(0, 0);
  stage.dataset.tube = 'on';
  stopWalk(ruben);
  ruben.classList.remove('hidden');
  ruben.dataset.light = 'lit';
  ruben.dataset.pose = 'rest';
  ruben.dataset.anda = ruben.dataset.frente = '';
  mueveSilla(SILLA.cerca, 0, 'sentado');
  setPos('silla');
  MARTA.detras();
}

/* ================= examinar: se señala en el cuerpo ================= */
/* la toma del electro es su propia escena: sin puntos ni rótulos, y se vuelve enseguida */
const enElectro = () => acostado() && (!!haciendoEcg() || ui.camAuto);
function renderZonas() {
  stage.dataset.ecg = enElectro() ? '1' : '';
  const on = acostado() && !G.s.end && !enElectro() && !ui.telon;
  pinta('zonas', on ? Object.entries(EXAM).map(([id, x]) => {
    const [px, py] = CAMA.p(...x.at);
    return `<button type="button" class="zona zona--${x.side}${G.s.doneSet.has(id) ? ' ya' : ''}" data-zona="${id}" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px"><i></i><span>${esc(x.accion)}</span></button>`;
  }).join('') : '');
}
function examinar(id) {
  if (!libre() || haciendoEcg()) return;
  actuo();
  if (!acostado()) { aCamilla(() => examinar(id)); return; }
  ui.camAuto = false; // ahora es el médico el que lo está revisando
  const ev = G.run(id);
  if (!ev.a) { render(); return; }
  ui.follow = [];
  ui.dijo = '';
  if (ev.entry) ui.newest = G.s.hoja.indexOf(ev.entry);
  if (!reduce) { const [x, y] = CAMA.p(...EXAM[id].at); Object.assign($('zonaPulso').style, { left: `${x}px`, top: `${y}px` }); pulseClass($('zonaPulso'), 'late', 900); }
  SND.play('rustle');
  say({ who: '', say: `${EXAM[id].label}: ${lowerFirst(ev.a.t)}`, cls: 'note', close: ev.a.close });
  llegan(ev.arrivals || []);
  render();
}

/* ================= indicar, firmar, entregar ================= */
function anotarOrden(id) {
  if (!libre() || G.anotado(id) || ui.firmada) return;
  actuo();
  const i = ui.sel.indexOf(id);
  if (i >= 0) ui.sel.splice(i, 1); else ui.sel.push(id);
  if (!PAP.get('indic')) abrirIndic();
  else if (i < 0) PAP.abrir(PAP.get('indic'));
  SND.play('pen');
  render();
}
function abrirIndic() {
  PAP.add('indic', { w: 520, h: 336, t: 'Indicaciones', cls: 'papel indic', home: () => [Math.min(LEFT + 728, GW - 326), 724], desde: [GW - 120, 840], big: true, html: indicHTML() });
  pintado.delete('inL');
  SND.play('paper');
  montarFirma();
}
function montarFirma() {
  $('inCv').addEventListener('pointerdown', () => $('inCv').parentElement.classList.add('firmando'));
  FIRMA.montar($('inCv'), () => { ui.firmada = true; actuo(); render(); });
}
function entregarIndic() {
  if (!libre()) return;
  actuo();
  const falta = FALTAS.deIndic();
  if (falta.length) {
    yaDice(NURSE.nombre, falta[0] === 'pedir' ? 'Está en blanco, doctor. Los estudios y los remedios se marcan en la guía.' : 'Le falta la firma, doctor. Acá abajo, sobre la línea.');
    FALTAS.senalar(falta);
    return;
  }
  FICHERO.copia(PAP.get('indic'), `Indicaciones ${fmtT(G.s.t)}`);
  const r = G.firmar(ui.sel);
  ui.sel = []; ui.firmada = false;
  PAP.quitar('indic', [430, 300]);
  SND.play('paper');
  if (r.frenadas.length) {
    const alto = Math.min(680, 120 + r.frenadas.reduce((a, f) => a + 34 + f.labels.length * 26 + Math.ceil(f.say.length / 38) * 25, 0));
    PAP.add(`nota${++ui.notas}`, { w: 380, h: alto, t: 'No lo pasé', cls: 'papel nota', home: () => [GW - 260, 690], html: notaHTML(r.frenadas) });
  }
  llegan(r.arrivals);
  const sinDx = !!r.encargadas.length && !G.sospecha() && !ui.dichas.has('dx'), donde = [...new Set(r.frenadas.map((f) => f.donde).filter(Boolean))];
  if (sinDx) ui.dichas.add('dx');
  if (!haciendoEcg() || sinDx || r.frenadas.length) diceMarta(`${!r.encargadas.length ? 'Esto no se lo paso, doctor. Le dejo escrito por qué.' : r.frenadas.length ? 'Lo hago ya. Hay algo que no le paso: se lo dejé escrito.' : 'Enseguida, doctor.'}${sinDx ? ' En la hoja falta marcar el diagnóstico.' : ''}`);
  const marcas = donde.map((k) => (['dx', 'estudios', 'leer'].includes(k) ? k : FALTAS.deDato(k)));
  if (sinDx || marcas.length) FALTAS.senalar(sinDx ? ['dx', ...marcas.filter((k) => k !== 'dx')] : marcas);
  render();
}

/* lo que pasó mientras corría el reloj */
function llegan(evs) {
  for (const e of evs) {
    const n = e.node;
    if (e.entry && e.entry.sec === 'estudios') ui.newest = G.s.hoja.indexOf(e.entry);
    if (e.kind === 'estado') { if (e.dice) diceRuben(e.dice); continue; }
    if (e.kind === 'efecto') { diceRuben(n.paciente || sigueIgual()); continue; }
    if (e.pending) continue; // el tablero dice cuándo llega
    if (e.paper) { trae(e.paper); continue; }
    if (n.enfermera) MARTA.hizo(n.enfermera, G.tipo(n) === 'estudio'); else if (e.entry) MARTA.hizo(`${n.q}: ${lowerFirst(e.entry.text)}`, true);
    if (n.paciente && !n.efecto) diceRuben(n.paciente);
  }
}
/* los resultados salen impresos por la ranura del mostrador */
const SALIDA = [320, 550];
function dejar(p, sinSonido) {
  const ecg = paperSpec(p.id).tipo === 'ecg', t = sinArt(titleOf(p.id, p.node)), largo = p.text.split(/\.\s+/).filter(Boolean).length;
  PAP.add(`res:${p.node}`, { w: ecg ? 700 : 380, h: ecg ? 372 : 190 + largo * 40, t, cls: `papel res${ecg ? ' res--ecg' : ''}`, home: () => (ecg ? [LEFT + 430, 250] : [GW - 280, 720]), html: resultadoHTML(p), res: p, desde: SALIDA });
  if (!sinSonido) SND.play('paper');
}
const esEcg = (p) => paperSpec(p.id).tipo === 'ecg';
function trae(p) {
  if (quiet) { dejar(p, true); return; }
  ui.bandeja.push(p);
}
/* lo que está por salir en pocos minutos se espera, para que llegue todo junto */
const vienePronto = () => G.s.pending.some((p) => p.at - G.s.t <= 12) || G.s.orden.some((o) => {
  const n = G.byId.get(o.node);
  return (o.estado === 'haciendo' || o.estado === 'espera') && n.papel && (n.demora || 0) <= 12 && !ECG_PRES.includes(o.pres);
});
function imprimir() {
  // el electro sale de su propia máquina y no espera a nadie
  const ya = vienePronto() ? ui.bandeja.filter(esEcg) : ui.bandeja.slice();
  if (!ya.length) return;
  ui.bandeja = ui.bandeja.filter((p) => !ya.includes(p));
  pulseClass($('salida'), 'imprime', 1100);
  SND.play('pen');
  ya.forEach((p, i) => later(() => { dejar(p); render(); }, 450 + i * 280));
}

/* ================= el reloj corre solo mientras hay algo en marcha ================= */
let antesT = performance.now();
function latido() {
  const now = performance.now(), dt = Math.min(400, now - antesT);
  antesT = now;
  if (document.hidden || G.s.end || ui.pos === 'fuera') return;
  const quieto = ui.busy || ui.jefe || ui.pensando || ui.tel;
  if (!quieto && G.enMarcha()) {
    ui.frac += dt / (martaHace() ? 1150 : 600);
    if (ui.frac >= 1) {
      ui.frac = 0;
      const evs = G.avanzar(1);
      if (evs.length) { llegan(evs); render(); } else renderReloj();
      // si espera mucho y no le dieron nada para el dolor, pregunta
      if (!martaHace() && ++ui.visto % 14 === 0 && (PAC.quejas || []).length && !G.s.orden.some((o) => G.byId.get(o.node).alivia && o.estado === 'hecho')) diceRuben(PAC.quejas[ui.quejas++ % PAC.quejas.length]);
    }
    renderSalida();
  } else if (!G.enMarcha()) ui.frac = 0;
  if (!quieto && ui.bandeja.length) imprimir();
  if (!quieto) { MARTA.cuenta(); MARTA.mira(now); }
  if (PIDE.on && !PIDE.puede()) PIDE.mover(false);
  PIDE.pintar();
  const ecg = haciendoEcg();
  if (ecg) {
    stage.style.setProperty('--ecgp', Math.min(1, (G.s.t + ui.frac - ecg.ini) / Math.max(1, ecg.fin - ecg.ini)).toFixed(2));
    if (!quieto && ui.pos === 'silla') { aCamilla(null, true); return; }
    if (acostado()) { ui.camAuto = true; ui.ecgFin = now; }
    return;
  }
  const sereno = !quieto && !voces.cola.length && now > voces.libre && !typing.size;
  // nadie queda acostado porque sí
  // después del electro vuelve enseguida; si lo acostó el médico, cuando él se desentiende
  if (!quieto && acostado() && ui.camAuto && now - ui.ecgFin > 1100) { aSilla(); return; }
  if (sereno && acostado() && !ui.camAuto && now - ui.actua > 45000) { aSilla(); return; }
  if (sereno && ui.pos === 'silla' && now - ui.actua > 26000) animarse();
}
/* Si el médico se queda quieto, el paciente dice lo que diría cualquiera. Cada cosa, una sola vez. */
function animarse() {
  const s = G.s, pregs = s.done.filter((d) => G.tipo(G.byId.get(d.id)) === 'pregunta').length, exs = EXORD.filter((id) => s.doneSet.has(id)).length;
  const sinLeer = PAP.all().some((p) => p.res && !p.abierto);
  const o = !s.opened ? ['abre', '¿Le cuento qué me pasa, doctor?']
    : sinLeer ? ['leer', 'Eso que salió impreso, ¿es mío?']
      : ui.sel.length ? ['entregar', '¿Eso que escribió es para la enfermera?']
        : pregs < 4 ? ['mas', '¿No me va a preguntar nada más, doctor?']
          : !exs ? ['revisar', '¿No me va a revisar, doctor?']
            : !s.orden.length ? ['estudio', '¿Me van a hacer algún estudio?']
              : G.enMarcha() ? null
                : !s.sospecha ? ['que', 'Y, doctor, ¿qué cree que tengo?']
                  : ui.sellada ? ['papel', 'Esa hoja sellada, ¿a quién se la da?']
                    : ['irme', 'Doctor, ¿me voy a casa o me quedo?'];
  actuo();
  if (!o || ui.dichas.has(o[0])) return;
  ui.dichas.add(o[0]);
  diceRuben(o[1]);
}

/* ================= el próximo ================= */
function proximo() {
  if (ui.pos !== 'fuera' || ui.busy || G.s.end) return;
  ui.busy = true;
  render();
  $('grito').textContent = '¡Próximooo!';
  pulseClass($('grito'), 'on', 1700);
  speakSample('ibarra', 'Proximooo');
  later(entraRuben, 1100);
}

/* ================= entra el paciente ================= */
/* viene por el pasillo, empuja la puerta, pide permiso y camina hasta la silla mirando dónde pisa, con la mano en el estómago */
function entraRuben() {
  if (TRES.ok) { /* in 3D he walks the corridor, pushes the door and pulls the chair himself */
    later(() => burbuja(PAC_NAME, PAC.permiso || 'Permiso, doctor.'), 2600);
    TRES.entra().then(() => {
      callarBurbujas();
      seatInstant();
      ponerHoja();
      ponerReceta();
      LIBRO.ir('preguntar');
      presentar();
    });
    return;
  }
  Object.assign(ruben.dataset, { pose: ENTRA, anda: ENTRA, light: 'lit' });
  placeRaw(ruben, figAt('ruben', ...SPOT.corr));
  ruben.classList.remove('hidden');
  cruza(ruben);
  later(() => burbuja(PAC_NAME, PAC.permiso || 'Permiso, doctor.'), 1650);
  walkPath(ruben, PATHS.entra, 3900, () => {
    callarBurbujas();
    tomaAsiento(() => {
      setPos('silla');
      ponerHoja();
      ponerReceta();
      LIBRO.ir('preguntar');
      presentar();
      later(() => { ruben.dataset.pose = 'rest'; ruben.dataset.anda = ''; }, 1500);
    });
  }, true);
}
/* toda consulta empieza igual: el saludo, el nombre y qué lo trae. Va solo; un clic la apura */
let apura = null;
function presentar() {
  const pasos = PAC.presentacion || [{ dice: G.byId.get(CASO.apertura).q }], G0 = G.s;
  const espera = (f, ms) => { let ya = false; apura = () => { if (ya || G.s !== G0) return; ya = true; apura = null; f(); }; setTimeout(apura, reduce ? 0 : ms); };
  const sigue = (i) => {
    const p = pasos[i];
    ui.dijo = p.dice;
    registrar({ yo: true, t: p.dice });
    callarBurbujas();
    render();
    espera(() => { /* the doctor's own words go only to the record: in the window only the patient speaks */
      if (i === pasos.length - 1) { ui.busy = false; actuo(); responder([G.preguntar(CASO.apertura)]); LIBRO.ir(TEMAS[0]); return; }
      if (p.escribe === 'nombre') { ui.nombre = true; if (!quiet) SND.play('pen', 900); }
      say({ who: PAC_NAME, say: p.responde, gesto: i ? null : (RECETA && RECETA.llega) || null });
      render();
      espera(() => sigue(i + 1), dura(p.responde) + 250);
    }, i ? 500 : 300);
  };
  sigue(0);
}
function ponerHoja(quieta) {
  PAP.add('hoja', { w: 432, h: 720, t: 'Hoja de guardia', mini: `<p>N.º ${SEDE.hoja}</p><p>Triage ${esc(String(CASO.triage.color).toLowerCase())}</p>`, cls: 'papel hoja', home: () => [LEFT + 224, 372], desde: quieta ? null : [330, 430], big: true, html: hojaHTML() });
  pintado.clear();
  SND.play('paper');
  render();
}
function ponerGuia(big) {
  PAP.add('guia', { w: 560, h: 536, t: 'Guía de guardia', cls: 'guia', mini: LIBRO.mini, home: LIBRO.home, html: LIBRO.html });
  LIBRO.abrirEn(0);
  LIBRO.cerrada(!quiet);
  LIBRO.armar();
  const p = PAP.get('guia');
  p.el.classList.remove('nuevo');
  if (big) { PAP.place(p, ...LIBRO.home(), true); p.abierto = true; }
}
function ponerReceta() {
  if (!RECETA) return;
  PAP.add('receta', { w: 330, h: 400, t: 'Su receta', cls: 'papel rx', home: () => [GW - 230, 664], desde: [240, 420], html: recetaHTML() + walletSVG() });
  SND.play('paper');
}

/* si antes dijo que no tomaba nada, el papel lo desmiente */
function preguntarReceta() {
  if (!libre() || !CRUCE) return;
  actuo();
  ui.dijo = CRUCE.q;
  registrar({ yo: true, t: ui.dijo });
  const x = G.cross(CRUCE.requiere_cruce.frase, CRUCE.requiere_cruce.papel);
  responder([x.kind === 'cross-miss' ? G.preguntar(CRUCE.id) : x]);
}
/* ================= dar un papel por la ventanilla ================= */
PAP.hooks.da = (p) => {
  if (!libre() || p.id === 'guia' || p.id === 'contar' || p.id.startsWith('ficha:') || p.id.startsWith('foto:')) return null;
  if (p.id === 'indic') return 'Pasar a enfermería';
  if (p.id === 'hoja') return FALTAS.deHoja().length ? `Falta ${FALTAS.deHoja().map((k) => FALTA_T[k]).join(' y ')}` : 'Entregar la hoja';
  return `Mostrárselo a ${PAC_NAME}`;
};
PAP.hooks.lleva = FICHERO.lleva;
PAP.hooks.deja = FICHERO.deja;
PAP.hooks.dar = (p) => {
  actuo();
  if (p.id === 'indic') { entregarIndic(); return; }
  if (p.id === 'hoja') { entregarHoja(); return; }
  if (p.id === 'receta' && CRUCE) {
    if (G.s.doneSet.has(CRUCE.id)) yaDice(PAC_NAME, 'Eso ya se lo dije, doctor.'); else preguntarReceta();
    return;
  }
  yaDice(PAC_NAME, 'Yo de esos papeles no entiendo nada, doctor. ¿Es malo?');
};
/* abrir un papel es leerlo: lo que dice queda escrito en la hoja */
PAP.hooks.abre = (p) => {
  actuo();
  const rx = G.s.papers.find((x) => x.id === p.id);
  if (rx) G.readPaper(rx);
  if (!p.res) return;
  G.readPaper(p.res);
  const e = G.notePaper(p.res);
  if (e) later(() => { ui.newest = G.s.hoja.indexOf(e); render(); }, quiet ? 0 : 1400);
};

/* ================= sellar ================= */
BARRA.alSellar = (S, gx, gy) => {
  actuo();
  const d = PAP.debajo(gx, gy), marca = document.createElement('div');
  marca.className = 'marca';
  marca.appendChild(goma(S));
  if (!d) { Object.assign(marca.style, { left: `${gx - LEFT}px`, top: `${gy}px` }); $('manchas').appendChild(marca); if (!G.s.end && PAP.get('hoja')?.big) FALTAS.senalar(['sello']); return; }
  Object.assign(marca.style, { left: `${d.x}px`, top: `${d.y}px` });
  d.p.el.querySelector('.hojap__marcas').appendChild(marca);
  if (d.p.id !== 'hoja' || G.s.end) return;
  for (const m of d.p.el.querySelectorAll('.marca.vale')) m.classList.replace('vale', 'anulada');
  marca.classList.add('vale');
  ui.sellada = S;
  ui.devuelta = false;
  render();
};
function anularSello() { for (const m of document.querySelectorAll('.marca.vale')) m.classList.replace('vale', 'anulada'); ui.sellada = null; }
function entregarHoja(forzar) {
  if (!libre()) return;
  const S = ui.sellada;
  const falta = FALTAS.deHoja();
  if (falta.length) {
    yaDice(NURSE.nombre, falta.length > 1 ? 'Le faltan el diagnóstico y el sello, doctor. Se los marqué.' : falta[0] === 'dx' ? 'Le falta el diagnóstico, doctor. Se lo marqué en la hoja.' : 'Le falta el sello, doctor. Va en el recuadro.');
    FALTAS.senalar(falta);
    return;
  }
  if (martaHace()) for (const e of G.terminar()) if (e.paper) dejar(e.paper);
  const r = G.stamp(S.sello, { servicio: S.sello === 'pase' ? S.id : undefined, label: S.t, forzar });
  if (r.kind === 'intercepta') { frenaJefe(r.t, r.falta); return; }
  if (r.kind === 'rechazado') {
    anularSello();
    ui.devuelta = true;
    PAP.add(`nota${++ui.notas}`, { w: 360, h: 230, t: 'Pase devuelto', cls: 'papel nota', home: () => [LEFT + 500, 360], html: devueltoHTML(r.d, S) });
    yaDice(NURSE.nombre, `Me devolvieron la hoja, doctor. ${S.t} no lo recibe.`);
    FALTAS.senalar(['sello']);
    render();
    return;
  }
  cerrar(S);
}
function cerrar(S) {
  FICHERO.copia(PAP.get('hoja'), 'Hoja de guardia');
  PAP.quitar('hoja', [430, 300]);
  BARRA.mover(false);
  FICHERO.mover(false);
  telefono(false);
  callarBurbujas();
  voces.cola = [];
  ui.bandeja = [];
  ui.busy = true;
  const fin = () => {
    ui.busy = false;
    render();
    // se levanta la mesa, y recién entonces llega el pase
    later(pase, FICHERO.junta());
  };
  const pase = () => {
    PAP.add('final', { w: 700, h: 650, t: 'Pase de guardia', cls: 'papel final', home: () => [LEFT + (GW - LEFT) / 2, 452], desde: [430, 430], big: true, html: finalHTML() });
    SND.play('paper');
    ajustar($('fiM'));
    render();
  };
  if (acostado()) seatInstant();
  MARTA.va('fuera');
  render();
  burbuja(PAC_NAME, S.sello === 'alta' ? SALE.alta : SALE.otro);
  if (S.sello !== 'pase') {
    later(() => {
      callarBurbujas(); setPos('moving');
      if (TRES.ok) { TRES.sale().then(() => later(fin, 700)); return; }
      dejaAsiento(() => { cruza(ruben, true); walkPath(ruben, PATHS.entra.slice().reverse(), 3700, () => { ruben.classList.add('hidden'); later(fin, 700); }); });
    }, 1900);
    return;
  }
  // al que se interna lo llevan en camilla
  later(() => { callarBurbujas(); SND.play('camilla', 400); cortina(() => { setPos('moving'); ruben.classList.add('hidden'); }, () => later(fin, 500)); }, 1800);
}
/* el jefe entra cuando se va alguien sin electro */
function frenaJefe(t, falta) {
  ui.jefeMira = FALTAS.deDato(falta);
  const sigue = () => {
    ui.busy = true; ui.jefe = { acts: '' };
    const h = PAP.get('hoja'); // lo que se arrastró hasta los sellos no puede taparle la cara al jefe
    BARRA.mover(false);
    if (h && h.big) PAP.place(h, ...h.home());
    render();
    const entra = () => {
      ibarra.dataset.light = 'lit';
      placeRaw(ibarra, figAt('ibarra', ...SPOT.corr));
      ibarra.classList.remove('hidden');
      cruza(ibarra);
      walkPath(ibarra, PATHS.ibIn, 2800, () => {
        stage.dataset.ib = 'in';
        burbuja(JEFE, t, { queda: true });
        ui.jefe = { acts: '<button type="button" class="rep" data-act="jefe-si">Tiene razón, jefe</button><button type="button" class="rep" data-act="jefe-no">Se va igual</button>' };
        render();
      });
    };
    MARTA.va('fuera', { luego: entra });
  };
  if (acostado()) aSilla(sigue); else sigue();
}
function saleJefe(luego) {
  ui.jefe = null;
  callarBurbujas();
  stage.dataset.ib = '';
  cruza(ibarra, true);
  walkPath(ibarra, PATHS.ibIn.slice().reverse(), 2700, () => ibarra.classList.add('hidden'));
  later(() => { ui.busy = false; actuo(); render(); if (luego) luego(); }, 2000);
  render();
}

/* ================= el teléfono ================= */
const INTERNOS = [{ id: 'jefe', t: 'Jefe de guardia', n: 214 }, { id: 'lab', t: 'Laboratorio', n: 118 }];
function telefono(on) {
  if (on === !!ui.tel || (on && !libre())) return;
  ui.tel = on ? 'tono' : null;
  SND.play('handset');
  if (on) SND.play('tono', 200);
  game.dataset.tel = on ? '1' : '';
  if (!on) { PAP.quitar('contar', [556, 860]); ui.contar = null; setBubble($('bTel'), '', ''); actuo(); }
  renderTel();
  render();
}
function renderTel() {
  $('internos').classList.toggle('on', !!ui.tel);
  const suena = ui.tel && ui.tel !== 'tono';
  pinta('internos', !ui.tel ? '' : `<b>Internos</b>${INTERNOS.map((x) => `<button type="button" data-marca="${x.id}" aria-pressed="${ui.tel === x.id}" ${suena ? 'disabled' : ''}><i>${x.n}</i><span>${x.t}</span></button>`).join('')}<button type="button" class="colgar" data-act="colgar">Colgar</button>`);
}
function marcar(id) {
  if (!ui.tel) telefono(true);
  if (ui.tel !== 'tono') return;
  ui.tel = id;
  renderTel();
  String(INTERNOS.find((x) => x.id === id).n).split('').forEach((d, i) => SND.play('tecla', i * 170, +d));
  pulseClass($('tel'), 'discando', 560);
  SND.play('ring', 750);
  later(() => {
    if (ui.tel !== id) return;
    SND.play('pickup');
    if (id === 'lab') {
      const p = G.s.pending.slice().sort((a, b) => a.at - b.at);
      setBubble($('bTel'), 'Laboratorio', esc(p.length ? `Lo de ${PAC.nombre} está en proceso, doctor. ${p.map((x) => `${cap(titleOf(G.byId.get(x.id).papel, x.id))} sale a las ${fmtT(x.at)}`).join('. ')}.` : 'De ese paciente no tengo nada pendiente, doctor.'), { voice: 'nurse' });
      return;
    }
    setBubble($('bTel'), JEFE, esc(CASO.jefe.entra || 'A ver, contame.'), { voice: 'ibarra' });
    ui.contar = { tiene: new Set(), plan: null };
    PAP.add('contar', { w: 640, h: 470, t: `Para contarle a ${JEFE_CORTO}`, cls: 'papel contar', home: () => [GW - 400, 648], desde: [556, 860], big: true, html: '' });
    renderContar();
    if (!G.sospecha()) FALTAS.senalar(['dx']);
  }, 1700);
}
function contar() {
  const sel = ui.contar, falta = [G.sospecha() ? '' : 'dx', sel.plan ? '' : 'plan'].filter(Boolean);
  ui.planMal = false;
  if (falta.length) { FALTAS.senalar(falta); return; }
  const r = G.present({ hip: G.s.sospecha, plan: sel.plan, tiene: [...sel.tiene] });
  if (r.mal === 'plan') { ui.planMal = true; sel.plan = null; renderContar(); } else { ui.contar = null; PAP.quitar('contar', [556, 860]); }
  registrar({ who: JEFE, t: r.t });
  setBubble($('bTel'), JEFE, esc(r.t), { voice: 'ibarra' });
  llegan(G.tick());
  ui.dxEra = G.s.sospecha;
  FALTAS.senalar([r.mal === 'hip' ? 'otrodx' : r.mal === 'plan' ? 'plan' : r.falta ? FALTAS.deDato(r.falta) : '']);
  // dicho lo suyo, Ibarra corta: lo que sigue se hace en la mesa
  const yo = ui;
  if (r.mal !== 'plan') later(() => { if (ui === yo && ui.tel === 'jefe' && !ui.contar) telefono(false); }, 3600 + r.t.length * 62);
}

/* ================= el mate ================= */
function tomarMate() {
  if ($('mateUp').classList.contains('go')) return;
  SND.play('sip', 250); SND.play('ronco', 1500);
  pulseClass($('mateUp'), 'go', 2600);
  if (ui.pos === 'silla') setTimeout(() => pulseClass(ruben, 'look', 1500), 900);
}

/* ================= vida ================= */
const life = (() => {
  let t = 0;
  return { pose(p, ms) { if (reduce) return; ruben.dataset.pose = p; clearTimeout(t); t = setTimeout(() => { if (ui.pos === 'silla') ruben.dataset.pose = 'rest'; }, ms); } };
})();
function startLife() {
  if (reduce) return;
  const blink = (f) => pulseClass(f, 'blink', 150);
  const loop = (fn, a, b) => { const go = () => { fn(); setTimeout(go, a + Math.random() * (b - a)); }; setTimeout(go, a + Math.random() * (b - a)); };
  loop(() => { blink(ruben); blink($('lying')); blink(ibarra); }, 2200, 5600);
  loop(() => {
    if (acostado()) { pulseClass($('lying'), Math.random() * 3 < ESTADO.hoy.dolor ? 'wince' : 'look', 1600); return; }
    if (ui.pos !== 'silla' || ui.busy || stage.dataset.talk === 'ruben') return;
    /* the worse he is, the more often it shows */
    const e = ESTADO.hoy, k = Math.random(), duele = 0.21 * e.dolor;
    if (k < duele * 0.75 && e.gestos.length) life.pose(e.gestos[Math.floor(Math.random() ** 1.4 * e.gestos.length)], 2600 + Math.random() * 1600);
    else if (k < duele) { pulseClass(ruben, 'wince', 1300); SND.play('sigh', 200); }
    else if (k < duele + (1 - duele) * 0.35) pulseClass(ruben, Math.random() < 0.5 ? 'tw-l' : 'tw-r', 550);
    else if (k < duele + (1 - duele) * 0.6) { pulseClass(ruben, 'shift', 1900); SND.play('chair'); }
    else pulseClass(ruben, 'look', 2400);
  }, 4200, 8500);
  loop(() => {
    if (stage.dataset.tube === 'off') return;
    SND.play('flicker');
    for (const [t, x] of [[0, '1'], [70, ''], [150, '1'], [260, '']]) setTimeout(() => { stage.dataset.flk = x; }, t);
  }, 7000, 16000);
}

/* ================= escenas para el dueño ================= */
const ESCENAS = [['llegada', 'Chegada'], ['silla', `${PAC_NAME} sentado`], ['ecg', 'ECG no balcão'], ['sellar', 'Pronto para carimbar']];
/* what the shortcuts do, read from the case: the questions that find something (set a flag), the first four manoeuvres,
   the right hypothesis, the ECG, and what the destination judged "bien" requires. A step the case has nothing for is skipped. */
const presDe = (n) => [...G.presById.values()].find((x) => x.node === n.id || (G.byId.get(x.node) || {}).base === n.id);
const ATAJO = (() => {
  const nodos = CASO.nodos, tipo = (n) => n.tipo || 'pregunta';
  const preguntas = nodos.filter((n) => tipo(n) === 'pregunta' && n.id !== CASO.apertura && !n.requiere_cruce && (n.set || []).length).map((n) => n.id);
  const examen = nodos.filter((n) => tipo(n) === 'examen').slice(0, 4).map((n) => n.id);
  const sospecha = (CASO.jefe.hipotesis.find((h) => h.correcta) || {}).id;
  const bien = new Set(Object.values(CASO.destinos).filter((d) => d.veredicto === 'bien').flatMap((d) => d.requiere || []));
  const ecg = ECG_NODOS[0] || null;
  const plan = nodos.filter((n) => (tipo(n) === 'tratamiento' || tipo(n) === 'estudio') && n !== ecg && (n.set || []).some((f) => bien.has(f)));
  return { preguntas, examen, sospecha, ecg, plan };
})();
/* sigue: viene el próximo paciente; las fichas que estaban afuera siguen donde las dejaron */
function escena(id, sigue) {
  clearTimers(); clearTimeout(voces.t); clearTimeout(calla);
  Object.assign(voces, { cola: [], libre: 0 });
  for (const f of [ruben, ibarra]) { stopWalk(f); f.classList.add('hidden'); }
  for (const x of ['bPac', 'bNurse', 'bJefe', 'bTel']) setBubble($(x), '', '');
  closes.reset();
  PAP.vaciar((p) => sigue && p.id.startsWith('ficha:'));
  FICHERO.pintar();
  TELON.corta();
  pintado.clear();
  BARRA.mover(false, true);
  FICHERO.mover(false);
  $('manchas').innerHTML = '';
  $('grito').classList.remove('on');
  ocultarSug();
  game.dataset.tel = '';
  G.reset();
  ESTADO.reset();
  ui = freshUI();
  MARTA.reset();
  shownT = null;
  setPos('fuera');
  setDoor(0, 0);
  mueveSilla(SILLA.cerca, 0);
  Object.assign(stage.dataset, { tube: 'on', ib: '', talk: '', mo: '' });
  renderTel();
  if (id === 'llegada') { ponerGuia(true); render(); return; }
  quiet = true;
  ui.nombre = true;
  ponerGuia(true); ponerHoja(true);
  seatInstant();
  ponerReceta();
  G.preguntar(CASO.apertura);
  LIBRO.abrirEn(TEMA_APERTURA);
  if (id !== 'silla') {
    for (const q of ATAJO.preguntas) G.preguntar(q);
    G.run(CAM_NODE);
    for (const e of ATAJO.examen) G.run(e);
    if (ATAJO.sospecha) G.sospechar(ATAJO.sospecha);
    if (ATAJO.ecg) { G.firmar([presDe(ATAJO.ecg).id]); llegan(G.terminar()); }
    if (id === 'sellar') {
      const res = ECG_RES && PAP.get(ECG_RES);
      if (res) { PAP.abrir(res, true); PAP.guardar(res); }
      const plan = ATAJO.plan.map((n) => presDe(n)).filter(Boolean).map((p) => p.id);
      if (plan.length) { G.firmar(plan); llegan(G.terminar()); }
    }
    G.levantarse();
  }
  quiet = false;
  ui.newest = -1;
  render();
}

/* ================= eventos ================= */
const ACTOS = {
  'dar-hoja': () => entregarHoja(),
  proximo,
  camilla: botonCamilla,
  'dar-indic': entregarIndic,
  contar,
  'ir-dx': () => FALTAS.senalar(['dx']),
  colgar: () => telefono(false),
  sellos: () => { FICHERO.mover(false); BARRA.mover(true); },
  'cerrar-guia': () => LIBRO.cerrar(),
  'abrir-guia': () => LIBRO.abrir(),
  restart: () => { if (!ui.archiva) { ui.archiva = true; FICHERO.archiva(() => { escena('llegada', true); renderMenu(); }); } },
  fichero: () => FICHERO.mover(!FICHERO.fuera),
  'guardar-ficha': (b) => FICHERO.guardar(PAP.get(b.closest('.hojap').dataset.id)),
  'jefe-si': () => { anularSello(); saleJefe(() => FALTAS.senalar([ui.jefeMira])); },
  'jefe-no': () => saleJefe(() => entregarHoja(true)),
};
document.addEventListener('click', (e) => {
  if (apura && e.target.closest('#stage, #linea')) { apura(); return; }
  const t = e.target, at = (sel) => t.closest(`[${sel}]`);
  let b;
  if ((b = at('data-act'))) {
    if (b.disabled || b.classList.contains('arranca')) return;
    const falta = b.dataset.act === 'dar-hoja' ? FALTAS.deHoja() : b.dataset.act === 'dar-indic' ? FALTAS.deIndic() : [];
    if (falta.length) { actuo(); pulseClass(b, 'sacude', 420); FALTAS.senalar(falta); return; } // el propio papel dice qué le falta: no hace falta que entre nadie
    if (!b.classList.contains('talon') || reduce) { ACTOS[b.dataset.act](b); return; }
    // el talón se despega por el troquel; si no se lo aceptan, el papel sigue entero
    b.classList.add('arranca');
    SND.play('arranca');
    later(() => { b.classList.remove('arranca'); ACTOS[b.dataset.act](); }, 260);
    return;
  }
  if ((b = at('data-dx'))) { if (b.disabled) return; actuo(); G.sospechar(b.dataset.dx); SND.play('pen'); render(); if (PAP.get('contar')) renderContar(); return; }
  if ((b = at('data-zona'))) { examinar(b.dataset.zona); return; }
  if ((b = at('data-exam'))) { examinar(b.dataset.exam); return; }
  if ((b = at('data-ask'))) { ocultarSug(); ask(b.dataset.ask); return; }
  if ((b = at('data-sug'))) { ocultarSug(); $('ask').value = ''; ask(b.dataset.sug); return; }
  if ((b = at('data-order'))) { if (!b.disabled) anotarOrden(b.dataset.order); return; }
  if ((b = at('data-gira'))) { LIBRO.pasar(+b.dataset.gira); return; }
  if ((b = at('data-sec'))) { LIBRO.ir(b.dataset.sec); return; }
  if ((b = at('data-pag'))) { LIBRO.ir(+b.dataset.pag, b.dataset.halla); return; }
  if ((b = at('data-ir'))) { PAP.abrir(PAP.get('guia')); LIBRO.ir(b.dataset.ir); return; }
  if ((b = at('data-ficha'))) { FICHERO.abrir(+b.dataset.ficha); return; }
  if ((b = at('data-doc'))) { FICHERO.ver(PAP.get(b.closest('.hojap').dataset.id), +b.dataset.doc); return; }
  if ((b = at('data-tiene'))) { const s = ui.contar.tiene, id = b.dataset.tiene; if (s.has(id)) s.delete(id); else if (s.size < 3) s.add(id); SND.play('pen'); renderContar(); return; }
  if ((b = at('data-plan'))) { ui.contar.plan = b.dataset.plan; SND.play('pen'); renderContar(); return; }
  if ((b = at('data-marca'))) { marcar(b.dataset.marca); return; }
  if ((b = at('data-escena'))) { $('menu').open = false; escena(b.dataset.escena); return; }
  if ((b = at('data-voz'))) { SND.setStyle(b.dataset.voz); renderMenu(); return; }
  if (t.closest('#tel')) { telefono(!ui.tel); return; }
  if (t.closest('#mate')) { tomarMate(); return; }
  if (t.closest('#close')) { closes.dismiss(); return; }
  if ((b = t.closest('.bubble'))) { stopTyping(b); return; }
  if (!t.closest('#menu')) $('menu').open = false;
  if (!t.closest('#sug, #linea')) ocultarSug();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'ask') return;
  actuo();
  const x = e.target.value.trim();
  mostrarSug(x.length >= 3 ? sugerencias(x) : [], 'Quizás querés decir');
});
$('ask').addEventListener('focus', () => { const a = $('ask'); if (a.classList.contains('dicho')) { a.value = ''; a.classList.remove('dicho'); } });
$('linea').addEventListener('submit', (e) => { e.preventDefault(); if ($('ask').classList.contains('dicho')) return; const x = $('ask').value.trim(); if (!x || !libre()) return; $('ask').value = ''; preguntarLibre(x); });
document.addEventListener('pointerdown', () => SND.unlock(), { capture: true });
addEventListener('keydown', (e) => {
  SND.unlock();
  if (e.key !== 'Escape') return;
  if (PIDE.on) PIDE.mover(false); else if (!$('sug').hidden) ocultarSug(); else if (ui.tel) telefono(false); else if (BARRA.fuera) BARRA.mover(false); else if (FICHERO.fuera) FICHERO.mover(false); else closes.dismiss();
});

/* ================= el menú del dueño (portugués) ================= */
const VOZES = { suave: 'Formantes suaves', chirp: 'Pio por letra', blip: 'Bipe por caractere', wah: 'Trombone abafado', sims: 'Algaravia', tick: 'Só máquina de escrever' };
/* which case is in play: the built-in one, another case of the repository, or one opened from a file (src/arquivo.js) */
function menuCaso() {
  const E = ARQUIVO.embutido, nota = (c, extra) => [c.paciente && c.paciente.split(' ')[0], extra, c.rascunho && 'rascunho'].filter(Boolean).join(', ');
  const botao = (id, c, extra) => { const n = nota(c, extra); return `<button type="button" data-caso="${esc(id)}" aria-pressed="${ARQUIVO.atual === id}">${esc(c.titulo)}${n ? ` (${esc(n)})` : ''}</button>`; };
  return '<p>Caso</p>' + botao('', E) + ARQUIVO.repo().map((c) => botao(c.id, c)).join('')
    + ARQUIVO.lista().map((c) => botao(c.id, { titulo: c.titulo, rascunho: true }, 'arquivo') + `<button type="button" class="menu__tira" data-tira="${esc(c.id)}">Tirar da lista</button>`).join('')
    + '<button type="button" id="casoArquivo">Abrir caso de arquivo</button>'
    + (ARQUIVO.aviso ? `<p class="menu__aviso" role="status">${esc(ARQUIVO.aviso)}</p>` : '');
}
function renderMenu() {
  $('menuIn').innerHTML = `${menuCaso()}<button type="button" id="somBtn" aria-pressed="${!SND.muted}">Som: ${SND.muted ? 'desligado' : 'ligado'}</button><button type="button" data-escena="llegada">Recomeçar</button>
    <p>Ir direto para</p>${ESCENAS.slice(1).map(([id, t]) => `<button type="button" data-escena="${id}">${t}</button>`).join('')}
    <p>Visual</p>${[['pixel', 'Pixel'], ['3d', '3D']].map(([id, t]) => `<button type="button" data-visual="${id}" aria-pressed="${VISUAL.actual === id}">${t}</button>`).join('')}
    <p>Voz</p>${SND.STYLE_IDS.map((id) => `<button type="button" data-voz="${id}" aria-pressed="${SND.style === id}">${VOZES[id] || id}</button>`).join('')}
    ${FICHERO.fichas.length ? `<p>Arquivo</p><button type="button" id="vaciaFichas">Apagar as fichas (${FICHERO.fichas.length})</button>` : ''}<p>Outras telas</p><a href="pedido.html" target="_blank" rel="noopener">Pedir ou conferir um caso</a><button type="button" data-elenco="1">Personagens</button><a href="organograma.html">Organograma do caso</a><a href="v2.html">Versão anterior</a>`;
}
$('menuIn').addEventListener('click', (e) => {
  const t = e.target.closest('[data-caso],[data-tira],#casoArquivo');
  if (!t) return;
  e.stopPropagation();
  if (t.id === 'casoArquivo') { ARQUIVO.calaAviso(); $('casoArquivoIn').click(); return; }
  if (t.dataset.tira) { ARQUIVO.tira(t.dataset.tira); renderMenu(); return; }
  if (t.dataset.caso !== ARQUIVO.atual) ARQUIVO.escolhe(t.dataset.caso);
});
$('casoArquivoIn').addEventListener('change', async () => {
  const f = $('casoArquivoIn').files[0];
  $('casoArquivoIn').value = '';
  if (!f) return;
  let txt = '';
  try { txt = await f.text(); } catch (err) { console.error(err); }
  if (!ARQUIVO.abre(txt)) { renderMenu(); $('menu').open = true; }
});
$('menuIn').addEventListener('click', (e) => { const v = e.target.closest('[data-visual]'); if (v) { VISUAL.elige(v.dataset.visual); return; } if (e.target.id === 'vaciaFichas') { FICHERO.borrar(); renderMenu(); e.stopPropagation(); return; } if (e.target.id === 'somBtn') { SND.setMuted(!SND.muted); renderMenu(); e.stopPropagation(); } });

/* ================= montar ================= */
const closes = createCloses({ stage, reduce, play: (n) => { if (!quiet) SND.play(n); } });
/* the room, the people and the objects of the window are drawn by the camera (src/px); the page keeps only what the logic moves */
$('mateUp').innerHTML = mateBigSVG();
makeCursors();
renderMenu();
ui = freshUI();
fit();
addEventListener('resize', () => { fit(); LIBRO.armar(); const p = PAP.get('guia'); if (p && p.big) PAP.place(p, ...(p.ux ? [p.ux, p.uy] : LIBRO.home()), true); });
escena(ESCENAS.some(([x]) => x === location.hash.slice(1)) ? location.hash.slice(1) : 'llegada');
setInterval(latido, 100);
// la letra se ajusta con la tipografía ya cargada
document.fonts.ready.then(() => { pintado.clear(); LIBRO.armar(); render(); });
window.__guardia = { G, PAP, BARRA, LIBRO, get ui() { return ui; }, escena };
IA.iniciar();
startLife();
PAPEL.viste($('linea'), 'suelto', 'linea', 640, 74);
PAPEL.viste($('internos'), 'suelto', 'internos', 268, 180);
