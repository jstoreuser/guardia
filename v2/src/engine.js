/* ================= motor del caso: todo sale del JSON, sin DOM ================= */
function hm(s) { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; }
function fmtT(t) { const h = Math.floor(t / 60) % 24, m = t % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }

/* ---------- emparejar lo que escribe el jugador ---------- */
/* palabras que no dicen qué se pregunta; el nombre del paciente se suma al armar el motor */
const STOP = new Set('el la los las de del y a al en un una unos unas se le lo les me mi su sus por con para es son esta este esto eso ese esa usted ud vos te tu sos algo o u que ha hay muy mas dos hoy ayer ultimo ultimos ultimamente dias recientemente guardia tiene tienes tenes tuvo tenido siente sentis sintio algun alguna alguno vez favor don senor doctor digame contame cuenteme aca aqui jefe amigo maestro caballero'.split(' '));
/* vocabulario médico general, no del caso: más alias van en el JSON */
const SYN = { electro: 'ecg', electrocardiograma: 'ecg', radiografia: 'rx', placa: 'rx', aspirina: 'aas', analisis: 'laboratorio', acuestese: 'camilla', acostese: 'camilla', recuestese: 'camilla', acostarse: 'camilla' };
function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function toks(s) {
  const all = norm(s).split(' ').filter(Boolean).map((w) => SYN[w] || w);
  const kept = all.filter((w) => !STOP.has(w));
  return kept.length ? kept : all;
}
function lev1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
function tokScore(q, c) {
  if (q === c) return 1;
  if (q.length >= 3 && c.startsWith(q)) return 0.85;      // palabra a medio escribir
  if (c.length >= 4 && q.startsWith(c)) return 0.8;       // fumas / fuma
  let p = 0;
  while (p < q.length && p < c.length && q[p] === c[p]) p++;
  if (p >= 5) return 0.7;                                   // transpira / transpiró
  if (q.length >= 5 && c.length >= 5 && lev1(q, c)) return 0.6; // una letra de más o de menos
  return 0;
}
/* pesos: cuánto vale cada palabra escrita (una rara dice más que "toma" o "duele") */
function phraseScore(qt, text, pesos) {
  const ct = toks(text);
  if (!ct.length) return 0;
  let sum = 0, tot = 0;
  const used = new Set();
  for (const q of qt) {
    const w = pesos ? pesos.get(q) : 1;
    tot += w;
    let best = 0, bi = -1;
    ct.forEach((c, i) => { const sc = tokScore(q, c); if (sc > best) { best = sc; bi = i; } });
    sum += best * w;
    if (bi >= 0) used.add(bi);
  }
  return (sum / tot) * 0.8 + (used.size / ct.length) * 0.2;
}
const SUGGEST_MIN = 0.45, ASK_MIN = 0.6;

function shortQuote(t) {
  if (t.length <= 72) return t;
  const m = t.match(/^.*?[.!?](\s|$)/);
  return m ? m[0].trim() : t.slice(0, 70) + '…';
}

/* el nombre de pila tal como lo puede escribir el jugador, con o sin tilde: "rubén" → r[uú]b[eé]n */
const nombreRe = (nombre) => norm(String(nombre).split(' ')[0]).replace(/[aeioun]/g, (c) => ({ a: '[aá]', e: '[eé]', i: '[ií]', o: '[oó]', u: '[uúü]', n: '[nñ]' }[c]));
function createEngine(C) {
  const nodes = C.nodos;
  const nombre = C.paciente && C.paciente.nombre ? norm(C.paciente.nombre.split(' ')[0]) : '';
  if (nombre) STOP.add(nombre);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const order = new Map(nodes.map((n, i) => [n.id, i]));
  const start = hm(C.paciente.hora);
  const stateFlags = new Set(nodes.flatMap((n) => n.requiere || []));
  const SEC = { pregunta: 'anamnesis', charla: 'anamnesis', examen: 'examen', estudio: 'estudios', tratamiento: 'indicaciones' };
  const tipo = (n) => n.tipo || 'pregunta';
  /* lo que sólo se contesta si alguien lo escribe: no está en ninguna lista */
  for (const c of C.charla || []) { const n = { min: 1, ...c, tipo: 'charla', r: c.r || [{ t: c.t }] }; byId.set(n.id, n); }
  const charla = [...byId.values()].filter((n) => n.tipo === 'charla');
  const padre = new Map(nodes.flatMap((n) => (n.abre || []).map((id) => [id, n.id])));
  const isOrder = (n) => tipo(n) === 'estudio' || tipo(n) === 'tratamiento';
  let s;

  /* El formulario de la guardia: todo lo que se puede pedir o indicar, igual para todos los casos.
     Cada apresentación apunta a un nodo: el del caso que la nombra en "item" (id de la presentación o del
     ítem entero), o uno genérico armado acá, que contesta sin cambiar nada del caso. */
  const lc = (x) => (/^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
  const F = C.formulario || {};
  const catalog = { medicacion: [], estudios: [] };
  const presById = new Map();
  for (const sec of ['medicacion', 'estudios']) {
    for (const g of F[sec] || []) {
      const items = g.items.map((it) => {
        const out = { id: it.id, nombre: it.nombre, alias: it.alias || [], seccion: sec, grupo: g.grupo, pres: [] };
        const pres = sec === 'estudios' ? [{ id: it.id, dosis: '' }] : it.pres;
        for (const p of pres) {
          const label = p.dosis && p.dosis !== 'colocar' ? `${it.nombre} ${p.dosis}` : it.nombre;
          let n = nodes.find((x) => x.item === p.id) || nodes.find((x) => x.item === it.id);
          // un nodo del caso que vale para todo el ítem se copia por presentación: cada dosis y vía se indica por separado
          if (n && pres.length > 1 && n.item === it.id) { n = { ...n, id: `${n.id}:${p.id}`, base: n.id, q: label }; byId.set(n.id, n); }
          if (n) {
            if (n.min == null) n.min = p.min ?? it.min ?? 1;
            if (n.demora == null && it.demora) n.demora = it.demora;
            if (!n.titulo && it.titulo) n.titulo = it.titulo;
          } else {
            const est = sec === 'estudios';
            n = { id: 'f:' + p.id, q: label, tipo: est ? 'estudio' : 'tratamiento', min: p.min ?? it.min ?? 1, generico: true, titulo: it.titulo,
              r: [{ t: est ? 'Sin alteraciones relevantes.' : 'Sigue igual.' }] };
            if (est && it.demora) { n.demora = it.demora; n.papel = n.id; }
            if (!est) { n.enfermera = it.hecho || `Listo, doctor: ${lc(it.nombre)}, ${p.dosis}.`; n.igual = !it.hecho; if (n.igual) n.min = p.min ?? it.min ?? 5; } // saber que no hizo nada también lleva unos minutos
            byId.set(n.id, n);
          }
          const pr = { id: p.id, dosis: p.dosis || '', label, node: n.id };
            // dar un remedio lleva un minuto; lo que falta hasta su tiempo es lo que tarda en hacer efecto
          if (tipo(n) === 'tratamiento' && (n.paciente || n.igual) && n.min >= 5) { n.efecto = n.min - 1; n.min = 1; }
          out.pres.push(pr);
          presById.set(p.id, { ...pr, item: out });
        }
        return out;
      });
      catalog[sec].push({ grupo: g.grupo, items });
    }
  }

  function reset() {
    s = {
      t: start, flags: new Set(), flagAt: {},
      visible: new Set(nodes.filter((n) => !n.oculto && !n.requiere_cruce && !(C.apertura && tipo(n) === 'pregunta' && n.id !== C.apertura)).map((n) => n.id)),
      opened: !C.apertura,
      fresh: new Set(), done: [], doneSet: new Set(), hoja: [], papers: [], pending: [], noted: new Set(),
      orden: [], efectos: [], esperado: 0,
      hints: 0, intercepts: 0, frenadas: [], sospecha: null, sospechas: [], jefe: [], rejected: [], end: null,
      estado: C.estado || 'bien', evol: new Set(),
    };
    for (const p of C.papeles_iniciales || []) if (p.id !== 'hoja') s.papers.push({ id: p.id, inicial: true, read: false });
  }
  reset();

  const has = (f) => s.flags.has(f);
  const missing = (n) => (n.requiere || []).filter((f) => !has(f));
  const answerOf = (n) => n.r.find((a) => a.si && a.si.every(has)) || n.r.find((a) => !a.si) || n.r[0];

  /* how the patient is: a node with "estado" moves him when it takes effect */
  function mueve(n, ev) { if (n.estado) { s.estado = n.estado; if (ev) ev.estado = n.estado; } return ev; }
  /* with time he changes by himself (C.evolucion: [{ min, estado, salvo: [node ids], dice }]), unless what "salvo"
     names was already done. It does not make the clock run: it is seen as the minutes go by for other reasons */
  function evoluciona() {
    const out = [];
    (C.evolucion || []).forEach((e, i) => {
      if (s.evol.has(i) || s.t < start + e.min) return;
      s.evol.add(i);
      if ((e.salvo || []).some((id) => s.doneSet.has(id))) return;
      s.estado = e.estado;
      out.push({ kind: 'estado', estado: e.estado, ...(e.dice && { dice: e.dice }), t: s.t });
    });
    return out;
  }
  function setFlag(f) { if (has(f)) return false; s.flags.add(f); s.flagAt[f] = s.t; return true; }
  function reveal(id) { if (s.visible.has(id) || !byId.has(id)) return false; s.visible.add(id); s.fresh.add(id); return true; }

  function addHoja(n, a, newFacts) {
    const sec = SEC[tipo(n)];
    if (!sec || n.hoja === false) return null;
    let e;
    if (tipo(n) === 'pregunta' && (n.set || []).length) {
      if (!newFacts.length) return null;
      e = { sec, text: newFacts.map((f) => C.flags[f].label).join(' · '), fact: true };
    } else if (tipo(n) === 'pregunta' || tipo(n) === 'charla') {
      e = { sec, q: n.q, text: `«${shortQuote(a.t)}»`, frase: n.id, ...(a.anota && { anota: a.anota }) };
    } else {
      e = { sec, q: n.q, text: a.t, ...(a.anota && { anota: a.anota }) };
    }
    Object.assign(e, { id: n.id, t: s.t });
    s.hoja.push(e);
    return e;
  }
  function addPaper(n, a) {
    const p = { id: n.papel, node: n.id, text: a.t, read: false, t: s.t };
    s.papers.push(p);
    return p;
  }
  /* El reloj es uno solo para el médico y para Marta. Lo que él firma queda en s.orden y ella lo hace de a una cosa,
     en ese orden, mientras él sigue preguntando o examinando. Cada acción adelanta la hora y tick() cuenta todo lo
     que terminó hasta ahí, cada cosa con su propio minuto. */
  const enMano = () => s.orden.find((o) => o.estado === 'haciendo');
  function tomar(t) {
    if (enMano()) return;
    const o = s.orden.find((x) => x.estado === 'espera');
    if (o) Object.assign(o, { estado: 'haciendo', ini: t, fin: t + (byId.get(o.node).min || 1) });
  }
  function proximo() {
    const o = enMano(), ts = [...(o ? [o.fin] : []), ...s.efectos.map((e) => e.at), ...s.pending.map((p) => p.at)];
    return ts.length ? Math.min(...ts) : null;
  }
  function completar(o) {
    const n = byId.get(o.node), a = answerOf(n), ev = { kind: 'hecho', node: n, orden: o, t: s.t };
    o.estado = 'hecho';
    s.done.push({ id: n.id, t: s.t });
    s.doneSet.add(n.id);
    s.fresh.delete(n.id);
    (n.set || []).forEach(setFlag);
    (n.abre || []).forEach(reveal);
    if (n.demora) { ev.pending = { id: n.id, at: s.t + n.demora, orden: o }; s.pending.push(ev.pending); o.estado = 'laboratorio'; o.at = ev.pending.at; }
    else if (n.papel) ev.paper = addPaper(n, a);
    else if (n.efecto) { o.estado = 'efecto'; o.at = s.t + n.efecto; s.efectos.push({ id: n.id, at: o.at, orden: o }); }
    else ev.entry = addHoja(n, a, []);
    if (!n.efecto) mueve(n, ev);
    tomar(s.t);
    return ev;
  }
  function suceso() {
    const o = enMano();
    if (o && o.fin <= s.t) return completar(o);
    const e = s.efectos.find((x) => x.at <= s.t);
    if (e) {
      s.efectos.splice(s.efectos.indexOf(e), 1);
      e.orden.estado = 'hecho';
      const n = byId.get(e.id);
      return mueve(n, { kind: 'efecto', node: n, entry: addHoja(n, answerOf(n), []), t: s.t });
    }
    const p = s.pending.find((x) => x.at <= s.t);
    if (!p) return null;
    s.pending.splice(s.pending.indexOf(p), 1);
    p.orden.estado = 'hecho';
    const n = byId.get(p.id), a = answerOf(n), ev = { kind: 'llega', node: n, t: s.t };
    if (n.papel) ev.paper = addPaper(n, a); else ev.entry = addHoja(n, a, []);
    return ev;
  }
  function tick() {
    const out = [], now = s.t;
    for (let at = proximo(); at != null && at <= now; at = proximo()) { s.t = at; out.push(suceso(), ...evoluciona()); }
    s.t = now;
    out.push(...evoluciona());
    return out;
  }

  /* antes de la apertura sólo se ve "¿Qué lo trae?" en la lista, pero una pregunta escrita que
     la apertura destaparía se contesta igual, y abre la consulta */
  const gated = (n) => !s.opened && tipo(n) === 'pregunta' && !n.oculto && !n.requiere_cruce;
  function openConsulta() { s.opened = true; for (const x of nodes) if (tipo(x) === 'pregunta' && !x.oculto && !x.requiere_cruce) s.visible.add(x.id); }

  function run(id) {
    const n = byId.get(id);
    if (!n || !(s.visible.has(id) || gated(n) || n.item || n.generico)) return { kind: 'none' };
    const miss = missing(n);
    if (miss.length) return { kind: 'blocked', node: n, flag: miss[0], say: (C.requiere_msg || {})[miss[0]] || '' };
    if (tipo(n) === 'accion' && (n.set || []).length && n.set.every(has)) return { kind: 'already', node: n, say: C.paciente.ya || '' };
    if (isOrder(n)) return { kind: 'none' }; // estudios y remedios se firman en la hoja: los hace Marta
    const a = answerOf(n);
    const repeat = s.doneSet.has(id);
    s.t += n.min || 0;
    s.done.push({ id, t: s.t });
    s.doneSet.add(id);
    s.fresh.delete(id);
    if (id === C.apertura || gated(n)) openConsulta();
    const newFacts = (n.set || []).filter((f) => setFlag(f) && !stateFlags.has(f));
    const revealed = (n.abre || []).filter(reveal);
    const entry = repeat ? null : addHoja(n, a, newFacts);
    if (!repeat) mueve(n);
    return { kind: tipo(n), node: n, a, repeat, revealed, entry, ...(!repeat && n.estado && { estado: n.estado }), arrivals: tick() };
  }

  /* Preguntar con las propias palabras: lo escrito llega a cualquier nodo, aunque la lista todavía no lo ofrezca. */
  function preguntar(id) {
    const n = byId.get(id);
    if (!n || isOrder(n)) return { kind: 'none' };
    if (tipo(n) === 'pregunta' && !s.opened) openConsulta();
    if (tipo(n) !== 'charla') { s.visible.add(id); return run(id); }
    s.t += n.min;
    const a = answerOf(n), entry = s.doneSet.has(id) ? null : addHoja(n, a, []);
    s.done.push({ id, t: s.t });
    s.doneSet.add(id);
    return { kind: 'charla', node: n, a, entry, revealed: [], arrivals: tick() };
  }
  /* una respuesta que no está escrita en el caso: se anota tal cual y no cambia ningún dato */
  function improvisar(q, t) {
    if (!s.opened) openConsulta();
    s.t += 1;
    const entry = { id: 'libre', sec: 'anamnesis', q, text: `«${shortQuote(t)}»`, t: s.t };
    s.hoja.push(entry);
    return { entry, arrivals: tick() };
  }
  /* Marta hace toda la hoja firmada de un tirón: cada llamada llega hasta lo próximo que termina o hace efecto.
     El laboratorio no se espera acá. */
  function trabajar() {
    const o = enMano(), ts = [...(o ? [o.fin] : []), ...s.efectos.map((e) => e.at)];
    if (!ts.length) return [];
    s.t = Math.max(s.t, Math.min(...ts));
    return tick();
  }
  const levantarse = () => { s.flags.delete((C.camilla || {}).flag || 'en_camilla'); };

  /* esperar sin hacer nada hasta lo próximo que termine */
  function wait() {
    const at = proximo();
    if (at == null) return [];
    s.esperado += Math.max(0, at - s.t);
    s.t = Math.max(s.t, at);
    return tick();
  }

  /* el reloj corre solo mientras Marta o el laboratorio tienen algo en marcha */
  const enMarcha = () => proximo() != null;
  function avanzar(m = 1) { s.t += m; return tick(); }

  /* lo que dijo el paciente contra un papel */
  function cross(fraseId, papelId) {
    const n = nodes.find((x) => x.requiere_cruce && x.requiere_cruce.frase === fraseId && x.requiere_cruce.papel === papelId);
    if (!n || !s.doneSet.has(fraseId)) return { kind: 'cross-miss' };
    if (s.doneSet.has(n.id)) return { kind: 'cross-done', node: n };
    s.visible.add(n.id);
    return { ...run(n.id), cross: true };
  }

  function readPaper(p) { p.read = true; }
  function notePaper(p) {
    if (s.noted.has(p.node)) return null;
    s.noted.add(p.node);
    const n = byId.get(p.node);
    return addHoja(n, answerOf(n), []);
  }

  function match(text) {
    const qt = toks(text);
    if (!qt.length || !norm(text)) return [];
    const out = [];
    const pool = s.opened ? s.visible : new Set([...s.visible, ...nodes.filter(gated).map((n) => n.id)]);
    for (const id of pool) {
      const n = byId.get(id);
      if (isOrder(n)) continue;
      let best = 0;
      for (const c of [n.q, ...(n.alias || [])]) best = Math.max(best, phraseScore(qt, c));
      if (best >= SUGGEST_MIN) out.push({ id, score: best, node: n });
    }
    out.sort((a, b) => b.score - a.score || order.get(a.id) - order.get(b.id));
    return out.slice(0, 6);
  }

  /* Entender lo que el médico escribió, sin ayuda: cada pregunta de la línea va a su nodo. "cerca" son las más
     parecidas, por si ninguna alcanza. Una repregunta que no tiene sentido sola ("¿Ni uno?") lleva a la de antes. */
  const voc = new Map();
  const vocab = (n) => { if (!voc.has(n)) voc.set(n, [...new Set([n.q, ...(n.alias || [])].flatMap(toks))]); return voc.get(n); };
  function parecidas(text) {
    const qt = toks(text);
    if (!qt.length || !norm(text)) return [];
    const out = [], pool = [...nodes, ...charla].filter((n) => !isOrder(n));
    const pesos = new Map(qt.map((q) => [q, 1 / Math.sqrt(1 + Math.max(1.5, pool.filter((n) => vocab(n).some((c) => tokScore(q, c) >= 0.8)).length))]));
    const unicas = qt.filter((q) => q.length >= 4 && pool.filter((n) => vocab(n).some((c) => tokScore(q, c) >= 0.8)).length === 1);
    for (const n of pool) {
      let best = 0;
      for (const c of [n.q, ...(n.alias || [])]) best = Math.max(best, phraseScore(qt, c, pesos));
      // una palabra que sólo aparece en este tema alcanza para reconocerlo, aunque la frase sea larga
      if (best < ASK_MIN && n.hoja !== false && unicas.some((q) => vocab(n).some((c) => tokScore(q, c) >= 0.8))) best = ASK_MIN + best / 100;
      if (best >= SUGGEST_MIN) out.push({ id: n.solo_despues && !s.doneSet.has(padre.get(n.id)) ? padre.get(n.id) : n.id, score: best, charla: tipo(n) === 'charla' });
    }
    return out.sort((a, b) => b.score - a.score || a.charla - b.charla);
  }
  const SALUDO = new RegExp(`^[ ,]*(hola|buenas( noches)?|buen d[ií]a|disculpe|perd[oó]n|a ver|bueno|ok|y|pero|entonces|jefe|maestro|amigo|don|caballero|se[ñn]or${nombre ? `|${nombreRe(nombre)}` : ''})[ ,.:;!?¿¡]+`, 'i');
  function entender(text) {
    let resto = String(text);
    while (SALUDO.test(resto) && norm(resto.replace(SALUDO, '')).split(' ').some((w) => w && !STOP.has(w))) resto = resto.replace(SALUDO, '');
    const partes = resto.split(/[?¿!¡.;]+/).map((x) => x.trim()).filter((x) => norm(x)), ids = [], cerca = [];
    let score = 1;
    for (const p of partes.length ? partes : [text]) {
      const l = parecidas(p);
      cerca.push(...l.map((x) => x.id));
      if (l[0] && l[0].score >= ASK_MIN) { if (!ids.includes(l[0].id)) ids.push(l[0].id); score = Math.min(score, l[0].score); } else score = 0;
    }
    return { ids, score: ids.length ? score : 0, cerca: [...new Set(cerca)].filter((id) => !id.startsWith('ch_')) };
  }

  /* el formulario: buscar como en el anotador (sin acentos, palabras a medias) */
  function matchCatalog(text) {
    const qt = toks(text);
    if (!qt.length || !norm(text)) return [];
    const out = [];
    for (const sec of ['medicacion', 'estudios']) {
      for (const g of catalog[sec]) {
        for (const it of g.items) {
          let best = 0;
          for (const c of [it.nombre, ...it.alias]) best = Math.max(best, phraseScore(qt, c));
          if (best >= SUGGEST_MIN) out.push({ item: it, score: best });
        }
      }
    }
    return out.sort((a, b) => b.score - a.score);
  }
  /* Mala conducta: no se da. El caso la escribe en "conducta.frena", por presentación o por ítem entero;
     "salvo" son los datos que la habilitan. El porqué completo recién se dice cuando el médico ya anotó el
     estudio que lo explica (conducta.sabe): antes, la razón no puede entregar el diagnóstico. Por lo mismo,
     lo que sí va ("despues") también espera a ese estudio: si sólo frenara lo malo, lo que deja pasar sería la respuesta. */
  const CD = C.conducta || { frena: {}, despues: [] };
  function frenaDe(p) {
    const r = CD.frena[p.id] || CD.frena[p.item.id];
    return r && !(r.salvo && r.salvo.every(has)) ? r : null;
  }
  /* La sospecha que anota el médico. Marca lo que sirve para confirmarla, descartarla o tratarla, sea o no la
     correcta: ayuda a pensar con una hipótesis, no dice si está bien. Anotarla no cuesta minutos. */
  const SOSP = new Map((C.sospechas || []).map((q) => [q.id, { ...q, marca: new Set([...q.nodos.map((x) => 'n:' + x), ...q.items.map((x) => 'i:' + x)]) }]));
  const sospecha = () => SOSP.get(s.sospecha) || null;
  function sospechar(id) {
    if (id === s.sospecha || (id && !SOSP.has(id))) return;
    s.sospecha = id;
    if (id) s.sospechas.push({ id, label: SOSP.get(id).label, t: s.t });
  }
  const sirveNodo = (id) => !!sospecha()?.marca.has('n:' + id);
  const sirveItem = (id) => !!sospecha()?.marca.has('i:' + id);
  function frenar(p) {
    const sabe = !CD.sabe || s.noted.has(CD.sabe);
    const temprano = !sabe && [p.id, p.item.id].some((x) => CD.despues.includes(x));
    const r = frenaDe(p) || (temprano ? { porque: CD.temprano } : null);
    if (!r) return null;
    const say = sabe ? r.porque : s.papers.some((x) => x.node === CD.sabe) ? CD.sin_leer : sospecha() ? CD.antes_sospecha.replace('{x}', lc(sospecha().label)) : CD.antes;
    return { porque: r.porque, say, donde: sabe ? r.salvo && r.salvo.find((f) => !has(f)) : s.papers.some((x) => x.node === CD.sabe) ? 'leer' : sospecha() ? 'estudios' : 'dx' };
  }
  const anotado = (presId) => s.orden.find((o) => o.pres === presId && o.estado !== 'frenada');
  function encargar(p) {
    const viejo = s.orden.find((o) => o.pres === p.id);
    if (viejo) s.orden.splice(s.orden.indexOf(viejo), 1); // la que ella frenó antes se vuelve a escribir al final
    const o = { pres: p.id, label: p.label, node: p.node, estado: 'espera', t: s.t };
    s.orden.push(o);
    return o;
  }
  /* Firmar la hoja: un minuto, lleve lo que lleve. Marta toma lo que va y dice por qué no pasa lo que no va. */
  function firmar(presIds) {
    const encargadas = [], frenadas = [];
    const list = presIds.map((id) => presById.get(id)).filter((p) => p && !anotado(p.id));
    if (!list.length) return { encargadas, frenadas, arrivals: [] };
    s.t += 1;
    const arrivals = tick();
    for (const p of list) {
      if (anotado(p.id)) continue;
      const r = frenar(p);
      if (r) {
        Object.assign(encargar(p), { estado: 'frenada', porque: r.say });
        if (!s.frenadas.some((x) => x.id === p.id)) s.frenadas.push({ id: p.id, label: p.label, t: s.t, porque: r.porque });
        const same = frenadas.find((x) => x.say === r.say);
        if (same) same.labels.push(p.label); else frenadas.push({ labels: [p.label], say: r.say, donde: r.donde });
        continue;
      }
      // lo que va por vena necesita una vía: si no hay, es lo primero que hace
      if (/\bEV\b/.test(p.dosis) && presById.has('via_colocar') && !anotado('via_colocar')) encargadas.push(encargar(presById.get('via_colocar')));
      encargadas.push(encargar(p));
    }
    tomar(s.t);
    return { encargadas, frenadas, arrivals };
  }
  /* el paciente se va: Marta termina lo que tiene en la mano, sin esperar al laboratorio */
  function terminar() {
    const out = [];
    while (enMano()) { s.t = Math.max(s.t, enMano().fin); out.push(...tick()); }
    return out;
  }
  /* para los saltos de escena: pedir algo y tenerlo */
  function hacer(nodeId) {
    const p = [...presById.values()].find((x) => x.node === nodeId);
    encargar(p);
    tomar(s.t);
    return terminar();
  }

  /* hechos que el jugador ya encontró, para presentarle el caso al jefe */
  function facts() {
    const studyOnly = new Set(nodes.filter((n) => ['estudio', 'tratamiento'].includes(tipo(n))).flatMap((n) => n.set || []));
    const fromTalk = new Set(nodes.filter((n) => !['estudio', 'tratamiento'].includes(tipo(n))).flatMap((n) => n.set || []));
    const out = [];
    for (const f of Object.keys(C.flags)) {
      if (!has(f) || stateFlags.has(f) || (studyOnly.has(f) && !fromTalk.has(f))) continue;
      out.push({ id: 'f:' + f, label: C.flags[f].label });
    }
    for (const e of s.hoja) if (e.sec === 'estudios') out.push({ id: 'e:' + e.id, label: `${e.q}: ${e.text}` });
    return out;
  }

  function present(sel) {
    const J = C.jefe;
    s.t += J.min || 0;
    const hip = (J.hipotesis || []).find((h) => h.id === sel.hip);
    const plan = (J.planes || []).find((p) => p.id === sel.plan);
    const pista = (J.pistas || []).find((p) => p.falta.some((f) => !has(f)));
    let r;
    if (pista) r = { kind: 'pista', t: pista.t, falta: pista.falta.find((f) => !has(f)) };
    else if (hip && !hip.correcta && J.hipotesis_errada) r = { kind: 'pista', t: J.hipotesis_errada, mal: 'hip' };
    else if (plan && !plan.correcta && J.plan_errado) r = { kind: 'pista', t: J.plan_errado, mal: 'plan' };
    else r = { kind: 'aprueba', t: J.aprueba || '' };
    if (r.kind === 'pista') s.hints++;
    s.jefe.push({ ...sel, ...r, at: s.t });
    return r;
  }

  function destinoKey(base) {
    const keys = Object.keys(C.destinos).filter((k) => k === base || k.startsWith(base + '_'));
    const cond = (d) => [...(d.si || []), ...(d.requiere || [])];
    return keys.find((k) => cond(C.destinos[k]).length && cond(C.destinos[k]).every(has))
      || keys.find((k) => !cond(C.destinos[k]).length) || null;
  }

  function stamp(sello, det = {}) {
    const icp = (C.jefe.intercepta || []).find((i) => i.sello === sello && i.falta.some((f) => !has(f)));
    if (icp && !det.forzar) { s.intercepts++; return { kind: 'intercepta', t: icp.t, falta: icp.falta.find((f) => !has(f)) }; }
    const key = destinoKey(sello === 'pase' ? `pase_${det.servicio}` : sello);
    const d = key ? C.destinos[key] : { t: 'Nadie recibe ese pase.', veredicto: 'rechazado' };
    if ((C.no_terminal || []).includes(d.veredicto)) { s.rejected.push({ key, sello, det, at: s.t }); return { kind: 'rechazado', key, d }; }
    s.end = { key, d, sello, det, at: s.t };
    return { kind: 'fin', key, d };
  }

  function medidas() {
    return (C.medidas || []).map((m) => {
      if (m.de) return { ...m, n: m.de.filter(has).length, total: m.de.length, falta: m.de.filter((f) => !has(f)).map((f) => C.flags[f].label) };
      if (m.id.startsWith('puerta_')) { const at = s.flagAt[m.id.slice(7)]; return { ...m, min: at == null ? null : at - start }; }
      if (m.id === 'pistas') return { ...m, n: s.hints };
      return m;
    });
  }

  return {
    get s() { return s; }, C, byId, charla, start, tipo, reset, run, preguntar, improvisar, entender, trabajar, levantarse, wait, tick, proximo, enMarcha, avanzar, firmar, anotado, terminar, hacer, isOrder, cross, readPaper, notePaper, match, facts, present, stamp, medidas, missing, has,
    catalog, presById, matchCatalog, sospecha, sospechar, sirveNodo, sirveItem,
    canAsk: (n) => s.visible.has(n.id) && !missing(n).length,
    unset: (f) => s.flags.delete(f),
    ASK_MIN,
  };
}
