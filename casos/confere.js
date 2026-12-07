// The rules a case must meet, in one file that runs in Node (valida.mjs, pacote.mjs) and in the request page, in the browser.
// No imports: what it needs from the game (the 3D look and gestures, the cast, the face lots) comes in as K.
// A whole case can travel as one JSON file, the "pacote": { formato, caso, conducta, sospechas, charla }.
// globalThis.CONFERE = { valida, completa, preenche, lePacote, confere, resumo, and the closed lists }
(function (raiz) {
'use strict';
/* what the game knows how to do: anything else in a case would be silently ignored, so it is an error here */
const TIPOS = ['pregunta', 'accion', 'examen', 'estudio', 'tratamiento'];
const ESTADOS_BASE = ['bien', 'dolor', 'grave'];
const CLOSES = ['puno', 'sudor', 'palidez'];
const BOLSILLOS = ['cigarrillos'];
const SELLOS = ['alta', 'observacion', 'pase'];
const SERVICIOS = ['coronaria', 'clinica', 'cirugia', 'terapia'];
const VEREDICTOS = ['bien', 'con faltas', 'error', 'error grave', 'rechazado'];
const DERIVACIONES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
const SENALAR_PACIENTE = ['frente', 'bolsillo'];
const ENTRADAS = ['epigastrio', 'pecho', 'frente', 'ninguna'];
const REVISION = ['rascunho', 'revisado'];

const ehObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const ehTexto = (x) => typeof x === 'string' && x.trim() !== '';


/* jogo = what the game lends: { ASPECTO, GESTOS, ELENCO, SORTEO, ROSTROS, ROSTRO_SEXO } (valida.mjs in Node, the page in the browser) */
function valida(P, jogo) {
  const { ASPECTO, GESTOS, ELENCO, SORTEO, ROSTROS, ROSTRO_SEXO } = jogo;
  const E = [], erro = (onde, msg) => E.push(`${onde}: ${msg}`);
  const c = P.caso;
  if (!ehObj(c)) return ['caso.json: tem que ser um objeto'];

  /* ---------- o básico ---------- */
  for (const k of ['id', 'titulo', 'verdad', 'apertura', 'estado']) if (!ehTexto(c[k])) erro('caso', `falta "${k}" (texto)`);
  if (c.revision !== undefined && !REVISION.includes(c.revision)) erro('caso.revision', `"${c.revision}" não existe (sim: ${REVISION.join(', ')})`);
  if (c.revision === 'revisado' && !(Array.isArray(c.fuentes) && c.fuentes.length)) erro('caso.fuentes', 'um caso revisado precisa da lista de fontes');
  const pac = c.paciente;
  if (!ehObj(pac)) erro('caso.paciente', 'falta');
  else {
    if (!ehTexto(pac.nombre)) erro('paciente.nombre', 'falta');
    if (!Number.isInteger(pac.edad) || pac.edad < 14 || pac.edad > 110) erro('paciente.edad', `tem que ser um inteiro de 14 a 110, veio ${JSON.stringify(pac.edad)}`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(pac.hora || '')) erro('paciente.hora', `formato HH:MM, veio ${JSON.stringify(pac.hora)}`);
    if (pac.bolsillo !== undefined && !BOLSILLOS.includes(pac.bolsillo)) erro('paciente.bolsillo', `"${pac.bolsillo}" não tem desenho (sim: ${BOLSILLOS.join(', ')})`);
    if (pac.presentacion !== undefined) {
      if (!Array.isArray(pac.presentacion) || !pac.presentacion.length) erro('paciente.presentacion', 'lista com ao menos um passo');
      else pac.presentacion.forEach((p, i) => {
        const ult = i === pac.presentacion.length - 1;
        if (!ehTexto(p.dice)) erro(`paciente.presentacion[${i}]`, 'falta "dice"');
        if (ult && p.responde !== undefined) erro(`paciente.presentacion[${i}]`, 'o último passo só tem "dice": quem responde é a pergunta de abertura');
        if (!ult && !ehTexto(p.responde)) erro(`paciente.presentacion[${i}]`, 'falta "responde"');
        if (p.escribe !== undefined && p.escribe !== 'nombre') erro(`paciente.presentacion[${i}].escribe`, 'só "nombre"');
      });
    }
    if (typeof pac.figura === 'string') { if (!ROSTROS.includes(pac.figura)) erro('paciente.figura', `"${pac.figura}" não é um rosto desenhado (sim: ${ROSTROS.join(', ')}; ou um objeto com o que o sorteio deve respeitar)`); }
    else if (pac.figura !== undefined) for (const x of SORTEO.revisa(pac.figura)) erro('paciente.figura', x);
    if (pac.sexo !== undefined && !['m', 'f'].includes(pac.sexo)) erro('paciente.sexo', '"m" ou "f"');
    if (pac.sexo && pac.figura && typeof pac.figura === 'object' && pac.figura.sexo && pac.figura.sexo !== pac.sexo) erro('paciente.figura.sexo', `não bate com paciente.sexo "${pac.sexo}"`);
    if (pac.sexo && typeof pac.figura === 'string' && ROSTROS.includes(pac.figura)) { const r = ROSTRO_SEXO[pac.figura]; if (r && r !== pac.sexo) erro('paciente.figura', `o rosto "${pac.figura}" é ${r}, o paciente é ${pac.sexo}`); }
    if (pac.entra !== undefined && !ENTRADAS.includes(pac.entra)) erro('paciente.entra', `"${pac.entra}" (sim: ${ENTRADAS.join(', ')})`);
    if (pac.sale !== undefined && !(ehObj(pac.sale) && Object.entries(pac.sale).every(([k, v]) => ['alta', 'otro'].includes(k) && ehTexto(v)))) erro('paciente.sale', 'objeto { alta, otro } com frases');
    for (const k of ['permiso', 'ya']) if (pac[k] !== undefined && !ehTexto(pac[k])) erro(`paciente.${k}`, 'frase');
    for (const k of ['desvios', 'igual', 'quejas']) if (pac[k] !== undefined && !(Array.isArray(pac[k]) && pac[k].every(ehTexto))) erro(`paciente.${k}`, 'lista de frases');
  }
  if (c.sede !== undefined && !(ehObj(c.sede) && Object.entries(c.sede).every(([k, v]) => ['hospital', 'consultorio', 'corto', 'hoja'].includes(k) && ehTexto(v)))) erro('caso.sede', 'objeto { hospital, consultorio, corto, hoja } com textos');
  if (c.sede && c.sede.hoja && !/^[0-9]{3,6}$/.test(c.sede.hoja)) erro('caso.sede.hoja', 'número da folha, só dígitos');
  if (!ehObj(c.triage) || !ehTexto(c.triage.motivo) || !ehTexto(c.triage.color)) erro('caso.triage', 'precisa de "color" e "motivo"');
  if (c.ia !== undefined && !(ehObj(c.ia) && ehTexto(c.ia.quien) && ehTexto(c.ia.personalidad))) erro('caso.ia', 'precisa de "quien" e "personalidad" (textos para a IA)');
  if (!ehObj(c.vitales)) erro('caso.vitales', 'falta');

  /* ---------- como ele aparece em 3D ---------- */
  if (c.personaje !== undefined) {
    if (!ehObj(c.personaje) || !ehTexto(c.personaje.modelo)) erro('caso.personaje', 'precisa de "modelo" (id do elenco Rocketbox)');
    else {
      const e = ELENCO.find((x) => x.id === c.personaje.modelo);
      if (!e) erro('personaje.modelo', `"${c.personaje.modelo}" não está no elenco`);
      if (c.personaje.ropa !== undefined && !ELENCO.some((x) => x.id === c.personaje.ropa)) erro('personaje.ropa', `"${c.personaje.ropa}" não está no elenco`);
    }
  }
  const tenta = (onde, f) => { try { f(); } catch (x) { erro(onde, x.message); } };
  if (c.aspecto !== undefined) tenta('caso.aspecto', () => ASPECTO.normaliza(c.aspecto));

  /* ---------- flags e estados ---------- */
  const flags = ehObj(c.flags) ? c.flags : (erro('caso.flags', 'falta'), {});
  for (const [k, f] of Object.entries(flags)) if (!ehObj(f) || !ehTexto(f.label)) erro(`flags.${k}`, 'precisa de "label"');
  const flag = (onde, f) => { if (!flags[f]) erro(onde, `flag "${f}" não está em flags`); };
  const estados = { ...Object.fromEntries(ESTADOS_BASE.map((k) => [k, {}])), ...(c.estados || {}) };
  if (c.estado && !estados[c.estado]) erro('caso.estado', `"${c.estado}" não existe (sim: ${Object.keys(estados).join(', ')})`);
  for (const [k, e] of Object.entries(c.estados || {})) {
    for (const [campo, max] of [['suda', 2], ['palido', 2], ['dolor', 3]]) if (e[campo] !== undefined && !(Number.isInteger(e[campo]) && e[campo] >= 0 && e[campo] <= max)) erro(`estados.${k}.${campo}`, `inteiro de 0 a ${max}`);
    if (e.aspecto !== undefined) tenta(`estados.${k}.aspecto`, () => ASPECTO.normaliza(e.aspecto));
  }

  /* ---------- formulario (comum) ---------- */
  const F = P.formulario, itemsF = new Map(), presF = new Map();
  for (const k of ['medicacion', 'estudios']) for (const g of F[k] || []) for (const i of g.items) { itemsF.set(i.id, { ...i, tipo: k === 'estudios' ? 'estudio' : 'medicacion' }); for (const p of i.pres || [{ id: i.id }]) presF.set(p.id, i.id); }
  const fontes = new Map((P.fuentes || []).map((x) => [x.id, x]));
  /* the shared formulario's doses have their sources checked where the file lives (Node); a page that checks one case skips it */
  if (P.fuentes) for (const g of F.medicacion || []) for (const i of g.items) for (const p of i.pres) {
    const x = fontes.get(p.id);
    if (!x || x.dosis_actual !== p.dosis || !(x.estado === 'sin_dosis' || (x.estado === 'ok' && x.fuente?.cita))) erro('comun/formulario', `"${p.id}" (${p.dosis}) sem fonte conferida em fuentes-formulario.json`);
  }
  const noFormulario = (id) => itemsF.has(id) || presF.has(id);

  /* ---------- papéis ---------- */
  const iniciales = Array.isArray(c.papeles_iniciales) ? c.papeles_iniciales : (erro('caso.papeles_iniciales', 'falta'), []);
  const idsIni = new Set(iniciales.map((p) => p.id));
  if (!idsIni.has('hoja')) erro('caso.papeles_iniciales', 'falta a "hoja" (folha de guardia)');
  for (const p of iniciales) if (!['hoja', 'receta'].includes(p.id)) erro(`papeles_iniciales.${p.id}`, 'o jogo só sabe pôr na mesa "hoja" e "receta"');
  const papeles = c.papeles || {};
  for (const [k, p] of Object.entries(papeles)) {
    if (k === 'receta') continue;
    if (!['ecg', 'informe'].includes(p.tipo)) erro(`papeles.${k}.tipo`, `"${p.tipo}" (sim: ecg, informe)`);
    if (p.tipo === 'ecg') {
      if (typeof p.fc !== 'number') erro(`papeles.${k}.fc`, 'número (lpm)');
      for (const d of Object.keys(p.st || {})) if (!DERIVACIONES.includes(d)) erro(`papeles.${k}.st`, `derivação "${d}" não existe`);
    }
  }

  /* ---------- nós ---------- */
  const nodos = Array.isArray(c.nodos) ? c.nodos : (erro('caso.nodos', 'falta'), []);
  const ids = new Map();
  for (const n of nodos) { if (!ehTexto(n.id)) { erro('nodos', `nó sem id: ${JSON.stringify(n).slice(0, 60)}`); continue; } if (ids.has(n.id)) erro(`nodos.${n.id}`, 'id repetido'); ids.set(n.id, n); }
  for (const ch of P.charla || []) { if (!ehTexto(ch.id)) erro('charla', 'linha sem id'); else if (ids.has(ch.id)) erro(`charla.${ch.id}`, 'id igual ao de um nó'); if (!ehTexto(ch.q) || !(ehTexto(ch.t) || Array.isArray(ch.r))) erro(`charla.${ch.id}`, 'precisa de "q" e de "t" (ou "r")'); }
  const nodo = (onde, id) => { if (!ids.has(id)) erro(onde, `nó "${id}" não existe`); };
  const cats = new Set((c.categorias || []).map((x) => x.id));
  if (!cats.size) erro('caso.categorias', 'falta');
  const exames = P.examen ? new Set(Object.keys(P.examen.maniobras || {})) : null;
  const seta = new Set();
  for (const n of nodos) {
    const o = `nodos.${n.id}`, tipo = n.tipo || 'pregunta';
    if (n.estado !== undefined && !estados[n.estado]) erro(`${o}.estado`, `"${n.estado}" não existe (sim: ${Object.keys(estados).join(', ')})`);
    if (!TIPOS.includes(tipo)) erro(o, `tipo "${n.tipo}" não existe (sim: ${TIPOS.join(', ')})`);
    if (!ehTexto(n.q)) erro(o, 'falta "q"');
    if (tipo === 'pregunta' && !cats.has(n.cat)) erro(o, `cat "${n.cat}" não está em categorias`);
    if (!Array.isArray(n.r) || !n.r.length) erro(o, 'falta "r" (ao menos uma resposta)');
    else n.r.forEach((a, i) => {
      if (!ehTexto(a.t)) erro(`${o}.r[${i}]`, 'falta "t"');
      for (const f of a.si || []) flag(`${o}.r[${i}].si`, f);
      if (a.close !== undefined && !CLOSES.includes(a.close)) erro(`${o}.r[${i}].close`, `"${a.close}" não tem quadro (sim: ${CLOSES.join(', ')})`);
      if (a.reaccion !== undefined) tenta(`${o}.r[${i}].reaccion`, () => GESTOS.normaliza(a.reaccion));
      if (a.aspecto !== undefined) tenta(`${o}.r[${i}].aspecto`, () => ASPECTO.normaliza(a.aspecto));
    });
    if (n.r?.length > 1 && n.r.filter((a) => !a.si).length === 0) erro(o, 'todas as respostas têm "si": falta a resposta padrão');
    for (const f of n.set || []) { flag(`${o}.set`, f); seta.add(f); }
    for (const f of n.requiere || []) flag(`${o}.requiere`, f);
    for (const id of n.abre || []) nodo(`${o}.abre`, id);
    if (n.requiere_cruce) { nodo(`${o}.requiere_cruce.frase`, n.requiere_cruce.frase); if (!idsIni.has(n.requiere_cruce.papel)) erro(`${o}.requiere_cruce.papel`, `"${n.requiere_cruce.papel}" não está nos papéis iniciais`); }
    if (tipo === 'estudio' || tipo === 'tratamiento') {
      if (!n.item) erro(o, `${tipo} precisa de "item" (id do formulario)`);
      else if (!noFormulario(n.item)) erro(`${o}.item`, `"${n.item}" não está no formulario`);
    } else if (n.item !== undefined) erro(`${o}.item`, `só estudio e tratamiento têm item`);
    if (n.papel !== undefined && !papeles[n.papel]) erro(`${o}.papel`, `"${n.papel}" não está em papeles`);
    if (tipo === 'examen') {
      if (!(n.requiere || []).includes(c.camilla?.flag || 'en_camilla')) erro(o, 'exame físico se faz na camilla: falta requiere');
      if (exames && !exames.has(n.id)) erro(o, `exame "${n.id}" não está no catálogo comun/examen.json`);
    }
    if (n.min !== undefined && !(Number.isInteger(n.min) && n.min >= 0)) erro(`${o}.min`, 'inteiro ≥ 0');
  }
  const ap = ids.get(c.apertura);
  if (c.apertura && !ap) erro('caso.apertura', `nó "${c.apertura}" não existe`);
  else if (ap && (ap.tipo || 'pregunta') !== 'pregunta') erro('caso.apertura', 'tem que ser uma pergunta');
  for (const f of Object.keys(flags)) if (!seta.has(f)) erro(`flags.${f}`, 'nenhum nó liga essa flag');
  const cam = c.camilla || { flag: 'en_camilla', accion: 'a_camilla' };
  flag('camilla.flag', cam.flag); nodo('camilla.accion', cam.accion);
  for (const k of Object.keys(c.requiere_msg || {})) flag('requiere_msg', k);

  /* ---------- o que se aponta ---------- */
  for (const [i, s] of (c.senalar || []).entries()) {
    nodo(`senalar[${i}].pregunta`, s.pregunta);
    const [a, b] = String(s.en).split(':');
    if (a === 'paciente' ? !SENALAR_PACIENTE.includes(b) : !idsIni.has(s.en)) erro(`senalar[${i}].en`, `"${s.en}" (sim: um papel inicial, ou paciente:${SENALAR_PACIENTE.join('|')})`);
  }

  /* ---------- jefe, destinos, medidas ---------- */
  const J = c.jefe;
  if (ehObj(J) && J.nombre !== undefined && !ehTexto(J.nombre)) erro('jefe.nombre', 'texto, ex.: "Dr. Ibarra"');
  if (!ehObj(J)) erro('caso.jefe', 'falta');
  else {
    for (const k of ['entra', 'aprueba']) if (!ehTexto(J[k])) erro(`jefe.${k}`, 'falta');
    for (const k of ['hipotesis', 'planes']) {
      if (!Array.isArray(J[k]) || !J[k].length) { erro(`jefe.${k}`, 'falta'); continue; }
      if (!J[k].some((h) => h.correcta)) erro(`jefe.${k}`, 'nenhuma marcada como correta');
    }
    (J.pistas || []).forEach((p, i) => { if (!ehTexto(p.t)) erro(`jefe.pistas[${i}]`, 'falta "t"'); for (const f of p.falta || []) flag(`jefe.pistas[${i}].falta`, f); });
    (J.intercepta || []).forEach((p, i) => { if (!SELLOS.includes(p.sello)) erro(`jefe.intercepta[${i}].sello`, `"${p.sello}" (sim: ${SELLOS.join(', ')})`); for (const f of p.falta || []) flag(`jefe.intercepta[${i}].falta`, f); });
    for (const k of ['hipotesis', 'planes']) { const v = (J[k] || []).map((h) => h.id); for (const id of v.filter((x, i) => v.indexOf(x) !== i)) erro(`jefe.${k}.${id}`, 'id repetido'); }
  }
  /* ---------- evolução: com o tempo ele muda sozinho, salvo o que se fez antes ---------- */
  if (c.evolucion !== undefined && !Array.isArray(c.evolucion)) erro('caso.evolucion', 'lista de { min, estado, salvo, dice }');
  (Array.isArray(c.evolucion) ? c.evolucion : []).forEach((e, i) => {
    const o = `evolucion[${i}]`;
    if (!(Number.isFinite(e.min) && e.min > 0)) erro(`${o}.min`, 'minutos desde a chegada, maior que 0');
    if (!estados[e.estado]) erro(`${o}.estado`, `"${e.estado}" não existe (sim: ${Object.keys(estados).join(', ')})`);
    for (const id of e.salvo || []) if (!ids.has(id)) erro(`${o}.salvo`, `nó "${id}" não existe`);
    if (e.dice !== undefined && !ehTexto(e.dice)) erro(`${o}.dice`, 'texto');
  });

  /* ---------- carimbos: os serviços são os que o caso declara ---------- */
  const servicos = c.sellos && c.sellos.pase && Array.isArray(c.sellos.pase.servicios) ? c.sellos.pase.servicios.map((v) => v.id) : SERVICIOS;
  if (c.sellos && c.sellos.pase) (c.sellos.pase.servicios || []).forEach((v, i) => { if (!/^[a-z]+$/.test(v.id || '') || !ehTexto(v.label)) erro(`sellos.pase.servicios[${i}]`, 'precisa de "id" (letras minúsculas, sem _) e "label"'); });
  const nSellos = (c.sellos ? (c.sellos.alta ? 1 : 0) + (c.sellos.observacion ? 1 : 0) : 2) + servicos.length;
  if (nSellos > 7) erro('sellos', `${nSellos} carimbos não cabem na barra (até 7)`);
  const D = ehObj(c.destinos) ? c.destinos : (erro('caso.destinos', 'falta'), {});
  const bases = new Set();
  for (const [k, d] of Object.entries(D)) {
    const m = k.match(/^(alta|observacion|pase_([a-z]+))(?:_[a-z_]+)?$/);
    if (!m) { erro(`destinos.${k}`, 'chave tem que começar por alta, observacion ou pase_<serviço>'); continue; }
    if (m[2] && !servicos.includes(m[2]) && !servicos.some((s) => k.startsWith(`pase_${s}`))) erro(`destinos.${k}`, `serviço desconhecido (sim: ${servicos.join(', ')})`);
    bases.add(m[1]);
    if (!ehTexto(d.t)) erro(`destinos.${k}`, 'falta "t"');
    if (!VEREDICTOS.includes(d.veredicto)) erro(`destinos.${k}.veredicto`, `"${d.veredicto}" (sim: ${VEREDICTOS.join(', ')})`);
    for (const f of [...(d.si || []), ...(d.requiere || [])]) flag(`destinos.${k}`, f);
  }
  for (const s of ['alta', 'observacion']) if (!bases.has(s)) erro('caso.destinos', `falta o destino "${s}"`);
  if (Object.values(D).some((d) => (c.no_terminal || []).includes(d.veredicto)) && !Array.isArray(c.no_terminal)) erro('caso.no_terminal', 'falta');
  for (const [i, m] of (c.medidas || []).entries()) {
    if (!ehTexto(m.label)) erro(`medidas[${i}]`, 'falta "label"');
    for (const f of m.de || []) flag(`medidas[${i}].de`, f);
    if (m.id?.startsWith('puerta_')) flag(`medidas[${i}]`, m.id.slice(7));
  }

  /* ---------- conduta ---------- */
  const K = P.conducta;
  if (K) {
    nodo('conducta.sabe', K.sabe);
    for (const k of ['antes', 'antes_sospecha', 'sin_leer', 'temprano']) if (!ehTexto(K[k])) erro(`conducta.${k}`, 'falta');
    for (const id of K.despues || []) if (!noFormulario(id)) erro('conducta.despues', `"${id}" não está no formulario`);
    for (const [id, r] of Object.entries(K.frena || {})) {
      if (!noFormulario(id)) erro(`conducta.frena.${id}`, 'não está no formulario');
      if (!ehTexto(r.porque) || !r.fuente) erro(`conducta.frena.${id}`, 'precisa de "porque" e "fuente"');
      for (const f of r.salvo || []) flag(`conducta.frena.${id}.salvo`, f);
    }
  }

  /* ---------- suspeitas ---------- */
  const hips = new Set((J?.hipotesis || []).map((h) => h.id));
  const sos = P.sospechas?.sospechas || [];
  if (!sos.length) erro('sospechas.json', 'falta a lista de suspeitas (o diagnóstico da folha sai dela)');
  for (const q of sos) {
    if (!hips.has(q.id)) erro(`sospechas.${q.id}`, 'não está em jefe.hipotesis');
    if (!ehTexto(q.label)) erro(`sospechas.${q.id}`, 'falta "label"');
    for (const i of q.items || []) {
      const ok = i.tipo === 'estudio' || i.tipo === 'medicacion' ? itemsF.has(i.id) : ids.has(i.id);
      if (!ok) erro(`sospechas.${q.id}`, `"${i.id}" (${i.tipo}) não existe`);
      if (!i.fuente?.cita) erro(`sospechas.${q.id}.${i.id}`, 'sem fonte (fuente.cita)');
    }
  }
  for (const h of hips) if (!sos.some((q) => q.id === h)) erro(`jefe.hipotesis.${h}`, 'não está em sospechas.json');
  return E;
}

/* ---------- what every case inherits (comun/padrao.json): the case wins field by field, and a default node or line
   goes in only when the case has none with that id ---------- */
const OBJETOS = ['enfermera', 'camilla', 'requiere_msg', 'zonas', 'herramientas', 'flags', 'paciente', 'jefe'];
function completa(caso, charla, PADRAO) {
  const c = { ...caso };
  for (const k of OBJETOS) c[k] = { ...PADRAO[k], ...(caso[k] || {}) };
  if (c.no_terminal === undefined) c.no_terminal = PADRAO.no_terminal;
  const nodos = caso.nodos || [], tem = new Set(nodos.map((n) => n.id));
  c.nodos = [...nodos, ...PADRAO.nodos.filter((n) => !tem.has(n.id))];
  const falas = new Set(charla.map((x) => x.id));
  return { caso: c, charla: [...PADRAO.charla.filter((x) => !falas.has(x.id)), ...charla] };
}

/* ---------- one file, one case ---------- */
const FORMATO = 'guardia-caso/1';
const ID_CASO = /^[a-z0-9][a-z0-9-]{1,40}$/;

/* the JSON inside whatever came: a bare file, or another AI's answer with prose and a code block around it */
function lePacote(entrada) {
  if (entrada !== null && typeof entrada === 'object') return entrada;
  const s = String(entrada || '');
  const bloco = s.match(/```(?:json)?[ \t]*\r?\n([\s\S]*?)```/);
  const corpo = bloco ? bloco[1] : s;
  const ini = corpo.search(/[[{]/), fim = Math.max(corpo.lastIndexOf('}'), corpo.lastIndexOf(']'));
  if (ini < 0 || fim < ini) throw new Error('Não achei JSON no texto.');
  try { return JSON.parse(corpo.slice(ini, fim + 1)); } catch (e) { throw new Error('O JSON não fecha: ' + e.message); }
}
const charlaDe = (P) => (Array.isArray(P.charla) ? P.charla : P.charla && Array.isArray(P.charla.charla) ? P.charla.charla : []);
const ehPedido = (P) => {
  const um = Array.isArray(P) ? P[0] : P;
  return ehObj(um) && !um.caso && Object.keys(um).some((k) => /^q\d+(_|$)/.test(k));
};

/* what can be deduced is filled in, so the author writes less: the guard sheet from the triage, the measures from the flags */
const maiuscula = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
function preenche(caso0) {
  const c = JSON.parse(JSON.stringify(caso0));
  if (!Array.isArray(c.papeles_iniciales) && ehObj(c.triage)) {
    c.papeles_iniciales = [{ id: 'hoja', titulo: 'Hoja de guardia', campos: { motivo: c.triage.motivo, triage: maiuscula(c.triage.color), ...(c.triage.enfermeria ? { enfermeria: c.triage.enfermeria } : {}) } }];
  }
  if (!Array.isArray(c.medidas)) {
    const nodos = Array.isArray(c.nodos) ? c.nodos : [], flags = ehObj(c.flags) ? c.flags : {};
    const ecg = nodos.find((n) => n.item === 'ecg' && Array.isArray(n.set) && n.set.length);
    const datos = Object.keys(flags).filter((k) => ehObj(flags[k]) && (flags[k].roja || flags[k].factor));
    c.medidas = [
      ...(ecg ? [{ id: 'puerta_' + ecg.set[0], label: 'Minutos hasta el electro', meta: 10 }] : []),
      ...(datos.length ? [{ id: 'datos', label: 'Datos clave encontrados', de: datos }] : []),
      { id: 'pistas', label: 'Pistas pedidas al jefe' },
    ];
  }
  return c;
}

/* rules of the house that the game itself would not notice */
const EMOJI = /\p{Extended_Pictographic}/u;
function checaPacote(P) {
  const E = [];
  if (ehPedido(P)) return { fatal: true, erros: ['Isto é um pedido de caso (as 16 perguntas), não um caso completo. Ele entra na lista de casos da página do pedido ("Importar casos"); para um caso jogável, use o prompt de caso completo.'] };
  if (!ehObj(P) || !ehObj(P.caso)) return { fatal: true, erros: ['O arquivo precisa ser um objeto com "caso", "conducta" e "sospechas" (formato ' + FORMATO + ').'] };
  if (P.formato !== undefined && P.formato !== FORMATO) E.push(`formato: "${P.formato}" (sim: ${FORMATO})`);
  if (!ID_CASO.test(P.caso.id || '')) E.push('caso.id: só letras minúsculas sem acento, números e hífen, de 2 a 41 caracteres (vira o nome da pasta)');
  const achados = [];
  const anda = (x, onde) => {
    if (achados.length >= 5) return;
    if (typeof x === 'string') { if (EMOJI.test(x)) achados.push(onde); return; }
    if (Array.isArray(x)) x.forEach((v, i) => anda(v, `${onde}[${i}]`));
    else if (ehObj(x)) for (const [k, v] of Object.entries(x)) anda(v, onde ? `${onde}.${k}` : k);
  };
  anda({ caso: P.caso, conducta: P.conducta, sospechas: P.sospechas, charla: P.charla }, '');
  for (const a of achados) E.push(`${a}: tem emoji (o jogo não usa emoji)`);
  const D = ehObj(P.caso.destinos) ? Object.values(P.caso.destinos) : [];
  if (D.length && !D.some((d) => d && d.veredicto === 'bien')) E.push('caso.destinos: nenhum destino com veredicto "bien": o caso precisa de um caminho certo');
  return { fatal: false, erros: E };
}

/* what a reviewer reads first */
function resumo(c) {
  const nodos = {};
  for (const n of c.nodos || []) { const t = n.tipo || 'pregunta'; nodos[t] = (nodos[t] || 0) + 1; }
  const certa = (k) => ((c.jefe && c.jefe[k]) || []).filter((h) => h.correcta).map((h) => h.label).join(' / ');
  const p = c.paciente || {};
  return {
    id: c.id, titulo: c.titulo, verdad: c.verdad, revision: c.revision || 'rascunho',
    paciente: [p.nombre, p.edad, p.sexo].filter((x) => x !== undefined).join(', '),
    nodos, total: (c.nodos || []).length,
    destinos: Object.entries(c.destinos || {}).map(([destino, d]) => ({ destino, veredicto: d.veredicto })),
    hipotese: certa('hipotesis'), plano: certa('planes'),
  };
}

/* the whole check: base = { padrao, formulario, examen, fuentes? }, jogo = what the game lends (see valida) */
function confere(entrada, base, jogo) {
  let P;
  try { P = lePacote(entrada); } catch (e) { return { erros: [e.message], avisos: [], pecas: null, resumo: null }; }
  const pre = checaPacote(P);
  if (pre.fatal) return { erros: pre.erros, avisos: [], pecas: null, resumo: null, pedido: ehPedido(P) };
  const caso = preenche(P.caso), charla = charlaDe(P);
  const conducta = ehObj(P.conducta) ? P.conducta : null, sospechas = ehObj(P.sospechas) ? P.sospechas : { sospechas: [] };
  const C = completa(caso, charla, base.padrao);
  const erros = [...pre.erros, ...valida({ caso: C.caso, conducta, sospechas, charla: C.charla, formulario: base.formulario, fuentes: base.fuentes, examen: base.examen }, jogo)];
  const avisos = [];
  const n = (caso.nodos || []).length;
  if (n < 20) avisos.push(`caso curto: ${n} nós (um caso jogável costuma ter de 30 a 60)`);
  if (!conducta) avisos.push('sem "conducta": a enfermeira não freia nenhum remédio errado');
  const servicos = C.caso.sellos && C.caso.sellos.pase && Array.isArray(C.caso.sellos.pase.servicios) ? C.caso.sellos.pase.servicios.map((v) => v.id) : SERVICIOS;
  const chaves = Object.keys(C.caso.destinos || {});
  for (const s of servicos) if (!chaves.some((k) => k === 'pase_' + s || k.startsWith('pase_' + s + '_'))) avisos.push(`o carimbo "pase a ${s}" não tem destino: o jogo responde "Nadie recibe ese pase." (rechazado)`);
  return { erros, avisos, pecas: { caso, conducta, sospechas, charla }, resumo: resumo(C.caso) };
}

/* pieces → the CASO object the game reads (checked first); what only the authors need (sources, notes) stays out */
const sinNota = (o) => { const r = Object.assign({}, o); delete r._nota; return r; };
function arma(P, jogo) {
  const errores = valida(P, jogo);
  if (errores.length) throw new Error(`el caso "${P.id || (P.caso && P.caso.id)}" tiene ${errores.length} problema(s):\n- ${errores.join('\n- ')}`);
  const c = sinNota(P.caso);
  c.formulario = sinNota(P.formulario);
  if (P.conducta) {
    const { sabe, antes, antes_sospecha, sin_leer, temprano, despues, frena } = P.conducta;
    c.conducta = { sabe, antes, antes_sospecha, sin_leer, temprano, despues, frena: Object.fromEntries(Object.entries(frena).map(([k, v]) => { const r = Object.assign({}, v); delete r.fuente; return [k, r]; })) };
  }
  const deFormulario = (i) => i.tipo === 'estudio' || i.tipo === 'medicacion';
  c.sospechas = P.sospechas.sospechas.map((q) => ({ id: q.id, label: q.label, nodos: q.items.filter((i) => !deFormulario(i)).map((i) => i.id), items: q.items.filter(deFormulario).map((i) => i.id) }));
  c.charla = P.charla;
  /* the exam: only the manoeuvres this case has a node for, in the order of the catalog */
  const exames = new Set(P.caso.nodos.filter((n) => n.tipo === 'examen').map((n) => n.id));
  c.examen = Object.fromEntries(Object.entries(P.examen.maniobras).filter(([k]) => exames.has(k)));
  /* the 3D patient as the cast page loads it: what the cast says of that model (valida already checked it is there) */
  if (P.caso.personaje) {
    const { modelo, ropa } = P.caso.personaje, e = jogo.ELENCO.find((x) => x.id === modelo);
    c.personaje = { id: modelo, tipo: 'rb', sexo: e.sexo, viste: e.viste, escote: e.escote, guantes: e.guantes, ...(ropa ? { ropa } : {}) };
  }
  return c;
}

/* one file → the object the game plays, or the errors; the game and the request page both call this */
function jogavel(entrada, base, jogo) {
  const r = confere(entrada, base, jogo);
  const fim = { erros: r.erros, avisos: r.avisos, resumo: r.resumo, pedido: !!r.pedido, caso: null };
  if (r.erros.length || !r.pecas) return fim;
  const C = completa(r.pecas.caso, r.pecas.charla, base.padrao);
  fim.caso = arma({ caso: C.caso, conducta: r.pecas.conducta, sospechas: r.pecas.sospechas, charla: C.charla, formulario: base.formulario, fuentes: base.fuentes, examen: base.examen }, jogo);
  return fim;
}

raiz.CONFERE = {
  FORMATO, TIPOS, ESTADOS_BASE, CLOSES, BOLSILLOS, SELLOS, SERVICIOS, VEREDICTOS, DERIVACIONES, SENALAR_PACIENTE, ENTRADAS, REVISION,
  valida, completa, preenche, lePacote, confere, resumo, arma, jogavel,
};
})(globalThis);
