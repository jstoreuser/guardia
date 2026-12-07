/* ================= lo que dice cada papel ================= */
const inicial = (id) => (CASO.papeles_iniciales || []).find((p) => p.id === id) || { campos: {} };
const paperSpec = (id) => (CASO.papeles || {})[id] || {};
/* the ECG: the nodes whose paper is a tracing, and every study of the same group of the formulario (the right-sided leads too)
   is taken the same way, on the stretcher, in silence */
const ECG_NODOS = CASO.nodos.filter((n) => n.papel && paperSpec(n.papel).tipo === 'ecg');
const ECG_RES = ECG_NODOS.length ? `res:${ECG_NODOS[0].id}` : null;
const ECG_PRES = (() => {
  const items = new Set(ECG_NODOS.map((n) => n.item));
  return (CASO.formulario.estudios || []).filter((g) => g.items.some((i) => items.has(i.id))).flatMap((g) => g.items.map((i) => i.id));
})();
/* the prescription he brings, and the question it answers (requiere_cruce): a case may have neither */
const RECETA = (CASO.papeles_iniciales || []).find((p) => p.id === 'receta');
const CRUCE = RECETA && CASO.nodos.find((n) => n.requiere_cruce && n.requiere_cruce.papel === RECETA.id);
const titleOf = (pid, node) => paperSpec(pid).titulo || (node && G.byId.get(node)?.titulo) || 'el resultado';
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const sinArt = (t) => cap(t.replace(/^(el|la|los|las) /, ''));
/* lo que se entrega tiene un talón troquelado: se arranca */
const talon = (act, t, hace) => `<button type="button" class="talon" data-act="${act}"><span>${t}</span><b>${hace}</b></button>`;
const pen = (t, cls = '') => `<span class="pen ${cls}">${esc(t)}</span>`;

/* ---------- la hoja de guardia: el formulario es la guía ---------- */
/* Está impresa con lo que hay que averiguar, en orden, y se va llenando sola con la letra del médico. */
/* un círculo hecho a mano, distinto para cada diagnóstico */
function circulo(i) {
  const r = rng(31 + i * 17), j = (n) => (r() - 0.5) * n;
  return `<svg class="circ" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M${30 + j(10)} ${6 + j(3)} C${90 + j(20)} ${-3 + j(3)} ${196 + j(4)} ${-2 + j(4)} ${196 + j(4)} ${19 + j(4)} C${196 + j(4)} ${39 + j(3)} ${120 + j(20)} ${41 + j(3)} ${70 + j(20)} ${38 + j(3)} C${14 + j(8)} ${36 + j(3)} ${-2 + j(5)} ${26 + j(4)} ${6 + j(5)} ${15 + j(4)} C${14 + j(6)} ${4 + j(3)} ${60 + j(14)} ${1 + j(3)} ${96 + j(16)} ${4 + j(4)}"/></svg>`;
}
function hojaHTML() {
  const H = inicial('hoja').campos, tri = String(CASO.triage.color || '').toLowerCase();
  const vit = Object.entries(CASO.vitales).map(([k, x]) => `<span><u>${k}</u>${pen(x)}</span>`).join('');
  return `<header class="hg__h"><div><b>Hoja de guardia</b><small>${esc(SEDE.hospital)}</small></div><div class="hg__n">N.º ${SEDE.hoja}<br>${esc(PAC.hora)}</div></header>
    <div class="hg__dat"><div class="hg__r"><u>Paciente</u><span id="hgNom"></span><span class="triage" style="--tri: var(--g-triage-${esc(tri)})">Triage ${esc(tri)}</span></div>
    <div class="hg__r"><u>Motivo</u><span id="hgMot"></span></div><div class="hg__r"><u>Enfermería</u>${pen(H.enfermeria || '')}</div><div class="hg__r hg__v">${vit}</div></div>
    <h4>Interrogatorio</h4><div class="hg__txt hg__ir" id="hgInt" data-ir="preguntar"></div>
    <h4>Examen físico</h4><div class="hg__txt hg__ex hg__ir" id="hgEx" data-ir="examinar"></div>
    <h4>Estudios</h4><div class="hg__txt hg__est hg__ir" id="hgEst" data-ir="estudios"></div>
    <div class="hg__fin"><div id="hgDxC"><h4>Diagnóstico presuntivo</h4><div class="hg__dx" id="hgDx" role="radiogroup" aria-label="Diagnóstico presuntivo: marcar uno con un círculo"></div></div><button type="button" class="hg__dest" data-act="sellos"><span>Sellar acá</span></button></div>${talon('dar-hoja', 'Original para enfermería', 'Entregar')}`;
}
const pintado = new Map();
function pinta(id, html) { const el = document.getElementById(id); if (!el || (pintado.get(id) === html && el.innerHTML)) return false; pintado.set(id, html); el.innerHTML = html; return true; }
/* el médico anota corto: con sus palabras si el caso las trae (anota); si no, la primera frase, y la pregunta sólo cuando sin ella no se entiende */
function breve(e) {
  if (e.anota) return e.anota;
  if (e.fact || e.sec !== 'anamnesis') return e.text;
  const q = lowerFirst(e.q).replace(/[¿?]/g, ''), t = e.text.replace(/^«|»$/g, ''), f = t.split(/(?<=[.!?])\s/), c = f[0].length < 12 && f[1] ? `${f[0]} ${f[1]}` : f[0];
  return `${q.length <= 12 ? `${q}: ` : ''}«${c.replace(/\.$/, '')}»`;
}
/* el talón dice qué falta, y recién se pone amarillo cuando el papel se puede entregar */
const FALTA_T = { dx: 'el diagnóstico', sello: 'el sello', firma: 'la firma' };
function listoPara(id, l) {
  const el = PAP.get(id).el, s = el.querySelector('.talon span'), t = !l.length ? 'Original para enfermería' : l[0] === 'pedir' ? 'No hay nada anotado' : `Falta ${l.map((k) => FALTA_T[k]).join(' y ')}`;
  el.classList.toggle('firmada', !l.length);
  if (s.textContent !== t) s.textContent = t;
}
function renderHoja() {
  if (!PAP.get('hoja')) return;
  const all = G.s.hoja, li = (e) => `<span class="pen${all.indexOf(e) === ui.newest ? ' new' : ''}">${esc(breve(e))}</span>`;
  /* el nombre y el motivo los escribe el médico cuando el paciente los dice */
  const dato = (id, si, t) => pinta(id, si ? pen(t, quiet ? '' : 'new') : '');
  dato('hgNom', ui.nombre, `${PAC.nombre}, ${PAC.edad} años`);
  dato('hgMot', G.s.doneSet.has(CASO.apertura), inicial('hoja').campos.motivo || CASO.triage.motivo);
  const int = all.filter((e) => e.sec === 'anamnesis');
  if (pinta('hgInt', int.map(li).join(' '))) escribir(document.getElementById('hgInt'));
  const ex = EXORD.map((id) => all.find((x) => x.id === id)).filter(Boolean);
  if (pinta('hgEx', ex.map((e) => `<span class="pen${all.indexOf(e) === ui.newest ? ' new' : ''}">${esc(EXAM[e.id].label)}: ${esc((e.anota || lowerFirst(e.text)).replace(/\.$/, ''))}</span>`).join(' '))) escribir(document.getElementById('hgEx'));
  if (pinta('hgEst', all.filter((e) => e.sec === 'estudios').map(li).join(' '))) escribir(document.getElementById('hgEst'));
  const cur = G.s.sospecha, antes = new Set(G.s.sospechas.map((x) => x.id));
  pinta('hgDx', CASO.sospechas.map((q, i) => `<button type="button" class="dx${q.id === cur ? ' on' : antes.has(q.id) ? ' tach' : ''}" role="radio" aria-checked="${q.id === cur}" data-dx="${esc(q.id)}" ${G.s.end || ui.pos === 'fuera' ? 'disabled' : ''}>${esc(q.label)}${q.id === cur ? circulo(i) : ''}</button>`).join(''));
  listoPara('hoja', FALTAS.deHoja());
}

/* ---------- la hoja de indicaciones ---------- */
const indicHTML = () => `<header class="hg__h"><div><b>Indicaciones</b><small>${esc(PAC.nombre)}, ${PAC.edad} años · ${esc(SEDE.corto)}</small></div><div class="hg__n">N.º ${SEDE.hoja}</div></header><div class="in__c"><ol class="in__l" id="inL"></ol>
  <div class="in__f"><canvas class="in__cv" id="inCv" tabindex="0" role="button" aria-label="Firmar la hoja"></canvas><span class="in__aca" aria-hidden="true">Firmá acá</span><span class="in__flag" aria-hidden="true">Firma</span><span class="in__x" aria-hidden="true">×</span><span class="in__t">Firma del médico</span></div></div>${talon('dar-indic', 'Original para enfermería', 'Entregar')}`;
function renderIndic() {
  if (!PAP.get('indic')) return;
  const html = ui.sel.map((id) => `<li><button type="button" data-order="${esc(id)}" aria-label="Tachar ${esc(G.presById.get(id).label)}" ${ui.firmada ? 'disabled' : ''}><span class="pen">${esc(G.presById.get(id).label)}</span></button></li>`).join('');
  if (pinta('inL', html)) ajustar(document.getElementById('inL'));
  PAP.get('indic').el.classList.toggle('con-firma', ui.firmada);
  listoPara('indic', FALTAS.deIndic());
}

/* ---------- la receta que trae, los resultados, los avisos, el pase ---------- */
const walletSVG = () => '<i class="pxi wallet" data-px="billetera"></i>';
function recetaHTML() {
  const R = inicial('receta'), meds = Object.entries(R.campos).filter(([k]) => k !== 'fecha').map(([, x]) => esc(x)).join('<br>');
  return `<h4>${esc(R.titulo)}</h4><p>Paciente: ${esc(PAC.nombre)}<br>Fecha: ${esc(R.campos.fecha || '')}</p><div class="rp">Rp/<br>${meds}</div><div class="rx__f">Firma y sello</div>`;
}
function resultadoHTML(p) {
  const spec = paperSpec(p.id), n = G.byId.get(p.node);
  if (spec.tipo === 'ecg') return `<header class="rs__h"><b>${esc(n.q)}</b><span>${esc(PAC.nombre)}, ${PAC.edad} · ${fmtT(p.t)} · 25 mm/s · 10 mm/mV</span></header><div class="ecgwrap">${ecgSVG(spec, { mm: 4 })}</div>`;
  return `<header class="rs__h"><b>${esc(sinArt(titleOf(p.id, p.node)))}</b><span>${esc(spec.encabezado || SEDE.hospital)}</span><span>${esc(PAC.nombre)}, ${PAC.edad} · ${fmtT(p.t)}</span></header><ul class="rs__l">${p.text.split(/\.\s+/).filter(Boolean).map((x) => `<li>${esc(x.replace(/\.$/, ''))}</li>`).join('')}</ul>`;
}
const notaHTML = (fr) => `<header class="nt__h"><b>No lo pasé</b><span>Enfermería · ${fmtT(G.s.t)}</span></header>${fr.map((f) => `<div class="nt"><b>${f.labels.map((l) => `<s>${esc(l)}</s>`).join('<br>')}</b><p>${esc(f.say)}</p></div>`).join('')}`;
const devueltoHTML = (d, S) => `<header class="nt__h"><b>Pase devuelto</b><span>${esc(S.t)} · ${fmtT(G.s.t)}</span></header><div class="nt"><p>${esc(d.t)}</p></div>`;

function contarHTML() {
  const facts = G.facts(), P0 = ui.contar, q = G.sospecha(), J = CASO.jefe;
  return `<header class="hg__h"><div><b>Para contarle a ${esc(JEFE_CORTO)}</b><small>${esc(PAC.nombre)}, ${PAC.edad} años</small></div></header>
    <div class="ct__2"><div class="ct__a"><h4>Tiene <small>(hasta tres cosas de la hoja)</small></h4><div class="ct__f" id="ctF">${facts.length ? facts.map((f) => `<button type="button" class="ctb${f.label.length > 36 ? ' ctb--a' : ''}" data-tiene="${esc(f.id)}" aria-pressed="${P0.tiene.has(f.id)}"><i></i><span>${esc(f.label)}</span></button>`).join('') : '<span class="pen">Todavía no anotaste nada.</span>'}</div></div>
    <div class="ct__b"><h4>Pienso en</h4><div class="ct__d">${q ? pen(q.label) : '<button type="button" class="ct__no" data-act="ir-dx">Falta marcarlo en la hoja</button>'}</div>
    <h4>Quiero</h4><div class="ct__p">${J.planes.map((p) => `<button type="button" class="ctb" data-plan="${esc(p.id)}" aria-pressed="${P0.plan === p.id}"><i></i><span>${esc(p.label)}</span></button>`).join('')}</div>
    <button type="button" class="rep ct__go${q && P0.plan ? '' : ' pronto'}" data-act="contar">Contárselo</button></div></div>`;
}
function renderContar() {
  const p = PAP.get('contar');
  if (!p) return;
  p.el.querySelector('.hojap__in').innerHTML = contarHTML();
  ajustar(document.getElementById('ctF'));
  FALTAS.pintar();
}

function finalHTML() {
  const E = G.s.end, ver = E.d.veredicto || '', cls = ver === 'bien' ? 'bien' : ver === 'con faltas' ? 'faltas' : 'mal', S = ui.sellada;
  const fila = (l, r, c, d) => `<li><span>${l}</span><b class="${c}">${r}</b>${d ? `<small>${d}</small>` : ''}</li>`;
  const ms = G.medidas().map((m) => {
    if (m.id.startsWith('puerta_')) { const ok = m.min != null && (m.meta == null || m.min <= m.meta); return fila(esc(m.label), m.min == null ? 'Sin ECG' : `${m.min} min`, ok ? 'ok' : 'no', m.meta != null ? `Meta: ${m.meta} minutos o menos.` : ''); }
    if (m.de) return fila(esc(m.label), `${m.n} de ${m.total}`, m.n === m.total ? 'ok' : '', m.falta.length ? `Faltó: ${esc(m.falta.join(', ').toLowerCase())}.` : '');
    if (m.id === 'pistas') return fila(esc(m.label), m.n, '', G.s.intercepts ? `Además, el jefe te frenó ${G.s.intercepts === 1 ? 'una vez' : `${G.s.intercepts} veces`} en la puerta.` : '');
    return '';
  }).join('');
  const ideal = CASO.destinos[E.key.replace(/_incompleto$/, '')], sin = E.key.endsWith('_incompleto') ? (ideal.requiere || []).filter((f) => !G.has(f)).map((f) => CASO.flags[f].label) : [];
  return `<header class="hg__h"><div><b>Pase de guardia</b><small>${esc(PAC.nombre)}, ${PAC.edad} años · ${esc(SEDE.consultorio)}</small></div><div class="hg__n">${PAC.hora} a ${fmtT(E.at)}</div></header>
    <div class="fi__v fi__v--${cls}">${cls === 'bien' ? ICON.ok : cls === 'faltas' ? ICON.warn : ICON.no}<span>${esc(S ? (S.pase ? `Pase a ${lowerFirst(S.t)}` : S.t) : '')}: ${esc(ver)}</span></div><p class="fi__t">${esc(E.d.t)}</p>
    <ul class="fi__m" id="fiM">${sin.length ? fila('Llegó sin', esc(sin.join(', ').toLowerCase()), 'no') : ''}${ms}${fila('Lo que fuiste pensando', G.s.sospechas.length, '', G.s.sospechas.map((x) => `${fmtT(x.t)} ${esc(x.label)}`).join(' · '))}${G.s.frenadas.length ? fila('Enfermería no pasó', G.s.frenadas.length, 'no', G.s.frenadas.map((x) => `<strong>${esc(x.label)}.</strong> ${esc(x.porque)}`).join('<br>')) : ''}</ul>
    ${talon('restart', 'Copia para archivo', 'Archivar y seguir')}`;
}

/* ---------- la ranura: lo que está en marcha y a qué hora sale ---------- */
const ORDPOS = { haciendo: 0, espera: 1, efecto: 2, laboratorio: 3 };
function renderSalida() {
  const l = G.s.orden.map((o, i) => [o, i]).filter(([o]) => o.estado in ORDPOS).sort((a, b) => ORDPOS[a[0].estado] - ORDPOS[b[0].estado] || a[1] - b[1]).map(([o]) => o);
  const est = (o) => (o.estado === 'haciendo' ? 'ahora' : o.estado === 'espera' ? 'en cola' : o.estado === 'efecto' ? 'actuando' : fmtT(o.at));
  const ver = l.slice(0, 2);
  pinta('tbL', ver.map((o) => `<span><b>${esc(o.label.replace(/ de 12 derivaciones/, ''))}</b>${est(o)}</span>`).join('') + (l.length > ver.length ? `<span>y ${l.length - ver.length} más</span>` : ''));
  $('salida').classList.toggle('vacia', !l.length);
}
/* ---------- el parlante y la cortina ---------- */
function renderBotonera() {
  const px = $('btnProx'), cm = $('btnCama'), vacio = ui.pos === 'fuera' && !ui.busy && !G.s.end;
  px.disabled = !vacio;
  px.classList.toggle('llama', vacio);
  cm.disabled = ui.pos === 'fuera' || ui.pos === 'moving' || !!G.s.end || !!ui.jefe || !!haciendoEcg();
  cm.setAttribute('aria-pressed', String(acostado()));
  cm.querySelector('span').textContent = acostado() ? 'Volver' : 'Camilla';
  game.dataset.vacio = vacio ? '1' : '';
}
