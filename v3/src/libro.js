/* ================= la guía de guardia: un libro de verdad =================
   Se lo ve desde arriba, abierto en dos páginas. Para llegar a algo se pasan hojas (por la punta doblada, con la rueda
   o con las flechas) o se tira de un señalador, que está pegado al borde de su hoja y viaja con ella.
   Las páginas se arman una vez, midiendo lo que entra; lo que cambia (tachado, a lápiz, tildado) no mueve nada. */
const EXN = new Map(EXORD.map((id, i) => [id, i + 1]));
/* the chapters of "Preguntar": the case's categories that have questions, in its order; the book opens where the first question is */
const TEMAS = CASO.categorias.map((c) => c.id).filter((id) => CASO.nodos.some((n) => (n.tipo || 'pregunta') === 'pregunta' && n.cat === id));
const TEMA_APERTURA = (CASO.nodos.find((n) => n.id === CASO.apertura) || {}).cat;
const mk = (on) => (on ? ' mk' : '');
const pregNodes = () => CASO.nodos.filter((n) => G.tipo(n) === 'pregunta');
const temaDe = (id) => (CASO.categorias.find((c) => c.id === id) || {}).label || id;
const pedido = (pid) => G.anotado(pid) || ui.sel.includes(pid);

const LIBRO = (() => {
  const SENAL = [['preguntar', 'Preguntar'], ['examinar', 'Examinar'], ['estudios', 'Estudios'], ['medicacion', 'Medicación'], ['indice', 'Índice']];
  let P = 260, H = 536, M = 16, pags = [], donde = new Map(), s = 0, p = 0, anda = false, mano = null, sucio = false, todo = false, cerrado = false, tapa = 0; // tapa: 0 abierto, 1 la tapa de atrás ya está arriba de las hojas, 2 cerrado
  const raiz = () => document.getElementById('libro');

  /* ---------- lo que está impreso ---------- */
  /* lo que se aprende a preguntar durante el caso no estaba impreso: lo agrega el médico con la lapicera */
  const agregada = (n) => n.oculto || n.requiere_cruce || n.solo_despues;
  const preg = (n) => () => {
    if (!todo && !G.s.opened) return ''; // primero, qué lo trae
    if (!todo && agregada(n) && !G.s.visible.has(n.id)) return '';
    return `<button type="button" class="gi${mk(G.sirveNodo(n.id))}${G.s.doneSet.has(n.id) ? ' ya' : ''}${agregada(n) ? ' pen' : ''}" data-ask="${n.id}">${esc(n.q)}${FALTAS.marca(`q:${n.id}`)}</button>`;
  };
  const exam = (id) => () => `<button type="button" class="gi gi--n${mk(G.sirveNodo(id))}${G.s.doneSet.has(id) ? ' ya' : ''}" data-exam="${id}"><b>${EXN.get(id)}</b><span>${esc(G.byId.get(id).q)}</span>${FALTAS.marca(`e:${id}`)}</button>`;
  const orden = (it) => () => {
    const uno = it.pres.length === 1;
    const b = (x) => `<button type="button" class="${uno ? 'gi' : 'gd'}${pedido(x.id) ? ' puesto' : ''}${uno ? mk(G.sirveItem(it.id)) : ''}" data-order="${esc(x.id)}" aria-pressed="${!!pedido(x.id)}" ${G.anotado(x.id) ? 'disabled' : ''}>${esc(uno ? x.label : x.dosis)}</button>`;
    return `<div class="gm" data-item="${esc(it.id)}">${uno ? '' : `<span class="gm__n${mk(G.sirveItem(it.id))}">${esc(it.nombre)}</span>`}${it.pres.map(b).join('')}${FALTAS.marca(`i:${it.id}`)}</div>`;
  };
  const renglon = (t, pag, item) => `<button type="button" class="ix" data-pag="${pag}"${item ? ` data-halla="${esc(item)}"` : ''}><span>${esc(t)}</span><i></i><u>${pag}</u></button>`;

  /* ---------- armar las páginas ---------- */
  function armar() {
    const papel = PAP.get('guia'), el = raiz();
    if (!papel || !el) return;
    const q = PX.u, en = (n) => Math.round(n / q) * q;
    M = en(16);
    P = en(Math.max(224, Math.min(330, (GW - LEFT - 436 - 2 * M - 42) / 2)));
    H = en(536);
    papel.w = 2 * (P + M); papel.h = H;
    papel.sk = 140 / H;
    papel.el.style.width = `${papel.w}px`; papel.el.style.height = `${H}px`;
    papel.el.style.setProperty('--sk', papel.sk.toFixed(4));
    el.style.setProperty('--P', `${P}px`); el.style.setProperty('--M', `${M}px`);
    const mide = document.createElement('div');
    mide.className = 'pg pg--d mide';
    el.appendChild(mide);
    const entra = (t, bs) => { mide.innerHTML = cuerpo({ t, b: bs }); const c = mide.querySelector('.pg__c'); return c.scrollHeight <= c.clientHeight + 1; };
    pags = [{ tapa: true }, { t: 'Guía de guardia', indice: true, b: [] }];
    donde = new Map();
    const izq = () => { if (pags.length % 2) pags.push({ notas: true, b: [] }); };
    /* cada bloque pasa entero a la página siguiente si no entra */
    const poner = (t, bloques, hecho = () => {}) => {
      let pg = null;
      for (const x of bloques) {
        if (!pg || !entra(t, [...pg.b, x.h])) { pg = { t, b: [] }; pags.push(pg); }
        pg.b.push(x.h);
        hecho(x, pags.length - 1);
      }
    };
    todo = true;
    izq(); donde.set('preguntar', pags.length);
    pags.push({ t: 'Preguntar', b: [], temas: true });
    for (const c of TEMAS) {
      const l = pregNodes().filter((n) => n.cat === c && n.id !== CASO.apertura).map((n) => ({ id: n.id, h: preg(n) })), m = Math.ceil(l.length / 2);
      donde.set(c, pags.length);
      /* si no entra en una, se reparte en dos: no queda una sola pregunta en la página de al lado */
      for (const parte of entra(temaDe(c), l.map((x) => x.h)) ? [l] : [l.slice(0, m), l.slice(m)]) poner(temaDe(c), parte, (x, i) => donde.set(`q:${x.id}`, i));
    }
    izq(); donde.set('examinar', pags.length);
    pags.push({ t: 'Examinar', lamina: true, b: [] });
    poner('Examinar', EXORD.map((id) => ({ id, h: exam(id) })), (x, i) => donde.set(`e:${x.id}`, i));
    const items = [];
    for (const [sec, t] of [['estudios', 'Estudios'], ['medicacion', 'Medicación']]) {
      izq(); donde.set(sec, pags.length);
      const bl = G.catalog[sec].flatMap((g) => g.items.map((it, i) => ({ g: i ? null : g.grupo, it, h: i ? orden(it) : () => `<h5>${esc(g.grupo)}${FALTAS.marca(`g:${g.grupo}`)}</h5>${orden(it)()}` })));
      poner(t, bl, (x, i) => { if (x.g) donde.set(`g:${x.g}`, i); donde.set(`i:${x.it.id}`, i); items.push([x.it.nombre, i, x.it.id]); });
    }
    izq(); donde.set('indice', pags.length);
    poner('Índice', items.sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([t, i, id]) => { const r = renglon(t.replace(/ \(.*/, ''), i, id); return { h: () => r }; }));
    izq();
    todo = false;
    mide.remove();
    s = Math.min(s, pags.length / 2 - 1);
    vestir();
    for (const k in visto) delete visto[k];
    pintar();
  }
  const gruposDe = (sec) => G.catalog[sec].map((g) => renglon(g.grupo.length > 22 ? g.grupo.split(' y ')[0] : g.grupo, donde.get(`g:${g.grupo}`)).replace('"ix"', '"ix ix--2"')).join('');
  function cuerpo(x) {
    if (x.tapa) return `<div class="pg__ex"><b>Guía de guardia</b><span>${esc(SEDE.hospital)}</span><span>Guardia externa</span><u>${esc(SEDE.consultorio)}</u></div>`;
    if (x.notas) return '<h3>Notas</h3><div class="pg__c pg__ren"></div>';
    let c = x.b.map((h) => h()).join('');
    if (x.indice) c = SENAL.filter(([id]) => id !== 'indice').map(([id, t]) => renglon(t, donde.get(id)) + (id === 'medicacion' ? gruposDe(id) : '')).join('') + renglon('Índice alfabético', donde.get('indice'));
    if (x.temas) c = '<i class="pxi vin" data-px="esteto"></i>' + TEMAS.map((t) => renglon(temaDe(t), donde.get(t))).join('');
    if (x.lamina) c = `<div class="lam"><i class="pxi" data-px="torso"></i>${EXORD.map((id) => { const [a, b] = EXAM[id].lamina; return `<button type="button" class="lam__n${G.s.doneSet.has(id) ? ' ya' : ''}" style="left:${a / 2}%;top:${b / 2.8}%" data-exam="${id}" aria-label="${esc(G.byId.get(id).q)}">${EXN.get(id)}</button>`; }).join('')}</div>`;
    return `<h3>${esc(x.t)}</h3><div class="pg__c">${c}</div>`;
  }
  function pagina(i) {
    const x = pags[i];
    if (!x) return '';
    const c = cuerpo(x), q = G.sospecha();
    return `${c}${x.tapa ? '' : `<footer>${q && / mk["\s]/.test(c) ? `<em class="mk">${esc(q.label)}</em>` : ''}<u>${i}</u></footer>`}`;
  }

  /* ---------- lo que se ve ---------- */
  const visto = {};
  function poner(id, i) {
    const el = document.getElementById(id), h = pagina(i);
    if (!el || visto[id] === h) return;
    visto[id] = h;
    el.innerHTML = h;
    const { clientWidth: w, clientHeight: hh } = document.getElementById('pgI'); // the turning page may still be hidden
    if (w) PAPEL.viste(el, 'pagina', `${i % 10}`, w, hh);
  }
  const abajo = (k) => [2 * Math.floor(k), 2 * Math.floor(k) + 1];
  /* a, b: las dos dobles entre las que va la hoja; p = 0 la hoja está a la derecha, p = 1 a la izquierda */
  let a = 0, b = 0;
  function pintar() {
    const el = raiz();
    if (!el) return;
    const q = PX.u, g = document.getElementById('giro'), va = a !== b;
    poner('pgI', abajo(va ? a : s)[0]);
    poner('pgD', abajo(va ? b : s)[1]);
    g.hidden = !va;
    if (va) {
      const k = Math.cos(Math.PI * p), der = k > 0, w = Math.round(Math.abs(k) * P / q) * q;
      poner('pgF', der ? abajo(a)[1] : abajo(b)[0]);
      const f = document.getElementById('pgF');
      f.className = `pg ${der ? 'pg--d' : 'pg--i'}`;
      f.style.transform = `scaleX(${(w / P).toFixed(4)})`;
      g.dataset.lado = der ? 'd' : 'i';
      g.style.setProperty('--som', (Math.sin(Math.PI * p) * 0.2).toFixed(2));
      g.style.setProperty('--ancho', `${w}px`);
    }
    const cur = va ? (p > 0.5 ? b : a) : s, N = pags.length / 2 - 1;
    const sec = !tapa && [...SENAL].reverse().find(([id]) => donde.get(id) <= 2 * cur + 1);
    for (const x of el.querySelectorAll('.sen')) { const i = !tapa && donde.get(x.dataset.sec) / 2 <= cur; x.classList.toggle('izq', i); x.classList.toggle('act', !!sec && sec[0] === x.dataset.sec); x.setAttribute('aria-pressed', String(!!sec && sec[0] === x.dataset.sec)); }
    el.querySelector('.esq--i').hidden = va || !!tapa;
    el.querySelector('.esq--d').hidden = va || !!tapa || s >= N;
    for (const lado of ['i', 'd']) {
      const f = el.querySelector(`.lomo--${lado}`), st = `libro:${Math.round(cur / Math.max(1, N) * 4)}${lado}`;
      if (f.dataset.px !== st) { const n = f.cloneNode(false); n.dataset.px = st; delete n.dataset.key; f.replaceWith(n); }
    }
    /* al cerrarlo, la mitad izquierda se pliega sobre la derecha, y lo que queda a la vista es la tapa */
    const pp = PAP.get('guia'), k1 = Math.cos(Math.PI / 2 * Math.min(1, tapa)), k2 = Math.sin(Math.PI / 2 * Math.max(0, tapa - 1)), en = (k) => (Math.round(k * P / q) * q / P).toFixed(4);
    for (const x of el.querySelectorAll('.lomo--i, #pgI')) { x.style.transform = tapa ? `scaleX(${en(k1)})` : ''; x.style.visibility = tapa >= 1 ? 'hidden' : ''; }
    const t = el.querySelector('.tapa');
    t.style.transform = tapa < 2 ? `scaleX(${en(k2)})` : ''; t.style.visibility = tapa > 1 ? 'visible' : 'hidden'; t.tabIndex = tapa === 2 ? 0 : -1;
    el.querySelector('.cinta').hidden = va || !!tapa;
    pp.el.classList.toggle('cerrada', tapa === 2); pp.el.classList.toggle('doblando', tapa > 0 && tapa < 2);
  }
  function vestir() {
    raiz().innerHTML = `<i class="pxi lomo lomo--i" data-px="libro:0i"></i><i class="pxi lomo lomo--d" data-px="libro:0d"></i>
      ${SENAL.map(([id, t], i) => `<button type="button" class="sen sen--${id}" style="--i:${i}" data-sec="${id}">${t}</button>`).join('')}
      <div class="pg pg--i" id="pgI"></div><div class="pg pg--d" id="pgD"></div>
      <div class="giro" id="giro" hidden><div class="pg pg--d" id="pgF"></div></div>
      <button type="button" class="esq esq--i" data-gira="-1" aria-label="Hoja anterior"><i class="pxi" data-px="punta:i"></i></button><button type="button" class="esq esq--d" data-gira="1" aria-label="Hoja siguiente"><i class="pxi" data-px="punta:d"></i></button>
      <button type="button" class="cinta" data-act="cerrar-guia">Cerrar</button>
      <button type="button" class="tapa" data-act="abrir-guia" aria-label="Abrir la guía de guardia"><i class="pxi" data-px="tapa"></i><span><b>Guía<br>de guardia</b>${esc(SEDE.consultorio)}</span></button>`;
  }

  /* ---------- pasar hojas ---------- */
  const fin = (hasta) => { s = hasta; a = b = 0; p = 0; anda = false; mano = null; pintar(); if (sucio) { sucio = false; pintar(); } };
  function animar(de, hacia, ms, luego) {
    const t0 = performance.now();
    const go = (n) => { const k = Math.min(1, (n - t0) / ms); p = de + (hacia - de) * (ms > 120 ? k * k * (3 - 2 * k) : k); pintar(); if (k < 1) requestAnimationFrame(go); else luego(); };
    requestAnimationFrame(go);
  }
  let meta = 0, halla = null;
  function seguir() {
    if (s === meta) { anda = false; if (halla) marcar(halla); halla = null; return; }
    anda = true;
    const d = meta - s, paso = Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) / 5)), sig = Math.abs(d) < Math.abs(paso) ? meta : s + paso, ida = d > 0;
    a = Math.min(s, sig); b = Math.max(s, sig);
    SND.play('hoja');
    animar(ida ? 0 : 1, ida ? 1 : 0, Math.abs(d) > 1 ? 110 : 300, () => { fin(sig); seguir(); });
  }
  function marcar(id) {
    const el = raiz().querySelector(`[data-item="${CSS.escape(id)}"]`);
    if (el) pulseClass(el, 'halla', 2400);
  }
  const doble = (d) => Math.floor((typeof d === 'number' ? d : donde.get(d) ?? 0) / 2);
  /* ---------- cerrarlo y abrirlo: la mitad izquierda gira sobre el lomo ---------- */
  function girarTapa(cierra, luego = () => {}) {
    cerrado = cierra;
    const hacia = cierra ? 2 : 0, de = tapa;
    if (quiet || reduce || de === hacia) { tapa = hacia; pintar(); luego(); return; }
    anda = true;
    SND.play(cierra ? 'hoja' : 'tapaAbre');
    const t0 = performance.now(), ms = 420;
    const go = (n) => {
      const k = Math.min(1, (n - t0) / ms);
      tapa = de + (hacia - de) * (cierra ? k * k * (1.6 - 0.6 * k) : 1 - (1 - k) * (1 - k));
      pintar();
      if (k < 1) { requestAnimationFrame(go); return; }
      anda = false;
      if (cierra) { SND.play('tapaCae'); pulseClass(PAP.get('guia').el, 'salta', 320); }
      if (sucio) { sucio = false; pintar(); }
      luego();
    };
    requestAnimationFrame(go);
  }
  const cerrar = () => { if (!anda && !mano && !cerrado) girarTapa(true); };
  const abrir = () => { if (!anda && cerrado) girarTapa(false, () => { if (meta !== s) seguir(); }); };
  /* a una página, una sección o un ítem del catálogo; si está cerrado, primero se abre */
  function ir(d, item) {
    meta = Math.max(0, Math.min(pags.length / 2 - 1, item ? doble(`i:${item}`) : doble(d)));
    halla = item || null;
    if (mano) return;
    if (cerrado && !quiet && !reduce) { if (!anda) { s = a = b = meta; a = b = 0; girarTapa(false, () => { if (meta !== s) seguir(); else if (halla) { marcar(halla); halla = null; } }); } return; }
    if (cerrado) girarTapa(false);
    if (quiet || reduce) { s = meta; pintar(); if (halla) marcar(halla); halla = null; return; }
    if (!anda) seguir();
  }
  const pasar = (n) => { if (anda || mano) return; if (cerrado) { if (n > 0) abrir(); } else if (n < 0 && s === 0) cerrar(); else ir(2 * (s + n)); };

  /* la punta doblada se puede llevar con la mano de un lado al otro */
  addEventListener('pointerdown', (e) => {
    const t = e.target.closest && e.target.closest('[data-gira]');
    if (!t || e.button || anda || mano) return;
    const n = +t.dataset.gira;
    if (n < 0 && s === 0) return; // no queda hoja para atrás: el clic lo cierra
    mano = { n, id: e.pointerId, x: toGame(e)[0], on: false };
  });
  addEventListener('pointermove', (e) => {
    if (!mano || e.pointerId !== mano.id) return;
    const dx = (toGame(e)[0] - mano.x) * -mano.n;
    if (!mano.on) {
      if (dx < 6) return;
      mano.on = true;
      a = Math.min(s, s + mano.n); b = Math.max(s, s + mano.n);
      SND.play('rustle');
    }
    const k = Math.max(0, Math.min(1, dx / (2 * P)));
    p = mano.n > 0 ? k : 1 - k;
    pintar();
  });
  const suelta = (e) => {
    if (!mano || e.pointerId !== mano.id) return;
    const { n, on } = mano;
    if (!on) { mano = null; return; } // fue un clic: lo toma el escuchador de clics
    const k = n > 0 ? p : 1 - p, va = k > 0.3;
    anda = true;
    if (va) SND.play('hoja');
    animar(p, (n > 0) === va ? 1 : 0, 200, () => { mano = null; fin(va ? s + n : s); meta = s; });
  };
  addEventListener('pointerup', suelta);
  addEventListener('pointercancel', suelta);
  let rueda = 0;
  document.addEventListener('wheel', (e) => {
    if (!e.target.closest || !e.target.closest('.guia:not(.chico)') || performance.now() - rueda < 330 || Math.abs(e.deltaY) < 8) return;
    rueda = performance.now();
    pasar(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.target.matches('input, textarea') || !PAP.get('guia')?.big || !document.getElementById('elenco').hidden) return;
    pasar(e.key === 'ArrowRight' ? 1 : -1);
  });

  return {
    html: '<div class="libro" id="libro"></div>',
    mini: '<i class="pxi tapita" data-px="tapita"></i>',
    home: () => [GW - 23 - (P + M), 28 + H / 2],
    armar, ir, pasar, cerrar, abrir,
    abrirEn: (d) => { s = meta = doble(d); },
    cerrada(on) { cerrado = on; tapa = on ? 2 : 0; },
    render() {
      const pp = PAP.get('guia');
      if (!pp) return;
      pp.el.classList.toggle('apagada', ui.pos === 'fuera' || !!G.s.end);
      if (anda || mano) sucio = true; else pintar();
      /* contestada la primera, se da vuelta la hoja del capítulo */
      if (G.s.opened && !ui.guia.abierta) { ui.guia.abierta = true; if (s === doble('preguntar') && !cerrado) ir(TEMA_APERTURA); }
    },
    seccion: (d) => { const i = donde.get(d); return ([...SENAL].reverse().find(([id]) => donde.get(id) <= i) || [])[0]; },
    get estado() { return { s, N: pags.length / 2, anda, cerrado, P, donde: Object.fromEntries(donde) }; },
  };
})();
const renderGuia = () => LIBRO.render();
