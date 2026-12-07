/* ================= el fichero: terminada la atención, todo lo del paciente va a su carpeta =================
   Una carpeta guarda copias de los papeles tal como quedaron (hoja sellada, indicaciones firmadas, resultados, avisos,
   fotos y el pase). Vive en un cajón del escritorio. Cuando se saca una, en el cajón queda el hueco: anda por el escritorio
   como cualquier papel, y sólo vuelve si alguien la guarda (con el botón de adentro o arrastrándola hasta el cajón). */
const FICHERO = (() => {
  const CLAVE = 'guardia-fichas', TOPE = 12, el = document.getElementById('fichero');
  let fichas = [], abierto = false, clave = 0;
  const nombra = (f) => { f.k = `${++clave}`; return f; }, id = (f) => `ficha:${f.k}`, afuera = (f) => !!PAP.get(id(f)), deLa = (p) => fichas.find((f) => p && id(f) === p.id);
  try { const x = JSON.parse(localStorage.getItem(CLAVE) || '[]'); if (Array.isArray(x)) fichas = x.filter((f) => f && f.nombre && Array.isArray(f.docs)).map(nombra); } catch (e) { console.warn('Las fichas no se pudieron leer:', e.message); }
  function graba() {
    for (let n = fichas.length; n >= 0; n--) {
      try { localStorage.setItem(CLAVE, JSON.stringify(fichas.slice(0, n).map(({ k, ...f }) => f))); return; } catch (e) { if (!n) console.warn('Las fichas duran esta sesión:', e.message); }
    }
  }

  /* ---------- la copia: lo dibujado pasa a imagen, y ningún id se repite con los papeles del próximo ---------- */
  function copia(p, t) {
    const c = p.el.cloneNode(true), cv = p.el.querySelectorAll('canvas');
    c.querySelectorAll('canvas').forEach((x, i) => {
      if (x.closest('.pxi')) return;
      const im = document.createElement('img');
      im.src = cv[i].toDataURL(); im.alt = ''; im.className = x.className; im.style.cssText = x.style.cssText;
      x.replaceWith(im);
    });
    for (const x of c.querySelectorAll('.pxi')) { x.innerHTML = ''; delete x.dataset.key; }
    for (const x of c.querySelectorAll('.talon, .rojo, .lapiz, .in__aca, .in__flag, .wallet')) x.remove(); // el talón se lo llevó quien recibió el papel, y la billetera, su dueño
    for (const x of c.querySelectorAll('[id]')) { x.classList.add(x.id); x.removeAttribute('id'); }
    const d = { t, w: p.w, h: p.h, cls: `${p.cls} firmada con-firma`, html: c.querySelector('.hojap__in').innerHTML, marcas: c.querySelector('.hojap__marcas').innerHTML };
    ui.copias.push({ id: p.id, ...d });
    return d;
  }
  const ORDEN = (id) => ['hoja', 'indic', 'res:', 'nota', 'receta', 'foto:', 'final'].findIndex((x) => id.startsWith(x));
  /* levantar la mesa: todo lo que es del paciente entra en la carpeta abierta */
  const CENTRO = () => [LEFT + (GW - LEFT) / 2, 450];
  function junta() {
    const l = PAP.all().filter((p) => !['guia', 'contar', 'carpeta'].includes(p.id) && !p.id.startsWith('ficha:')), [x, y] = CENTRO();
    PAP.quitar('contar');
    LIBRO.cerrar();
    PAP.add('carpeta', { w: 780, h: 744, t: PAC.nombre, cls: 'carpeta', home: CENTRO, desde: [GW + 300, 640], big: true, html: `${solapa({ nombre: PAC.nombre, edad: PAC.edad, hora: PAC.hora })}<div class="cp__e"><span>${esc(SEDE.hospital)}</span><span>Guardia externa</span><b>${esc(PAC.nombre)}</b><span>Hoja N.º 0417</span></div>` });
    l.forEach((p, i) => later(() => {
      if (!PAP.get(p.id)) return;
      copia(p, p.id.startsWith('foto:') ? 'Fotos' : p.t);
      PAP.top(p);
      PAP.quitar(p.id, [x - 60 + i * 24, y - 120]);
      SND.play('rustle');
    }, 420 + i * 130));
    return 900 + l.length * 130;
  }
  const solapa = (f) => `<div class="cp__t"><b>${esc(f.nombre)}</b><span>${f.edad} años · ${esc(f.hora)}</span></div>`;
  /* las fotos van juntas, pegadas en una sola hoja */
  function ordenar(l) {
    const s = l.slice().sort((a, b) => ORDEN(a.id) - ORDEN(b.id)), fotos = s.filter((d) => d.id.startsWith('foto:')), out = [];
    for (const d of s) {
      if (!d.id.startsWith('foto:')) { out.push(d); continue; }
      if (d === fotos[0]) out.push({ id: 'fotos', t: 'Fotos', w: 680, h: 70 + Math.ceil(fotos.length / 3) * 250, cls: 'papel fotos', html: `<header class="hg__h"><b>Lo que se vio</b></header><div class="fotos__l">${fotos.map((x) => `<div>${x.html}</div>`).join('')}</div>`, marcas: '' });
    }
    return out.map(({ id, ...d }) => d);
  }
  function archiva(luego) {
    const f = PAP.get('final'), S = ui.sellada, E = G.s.end;
    if (f) copia(f, 'Pase de guardia');
    fichas.unshift(nombra({ nombre: PAC.nombre, edad: PAC.edad, hora: PAC.hora, fin: fmtT(E.at), dx: (G.sospecha() || {}).label || '', destino: S ? S.t : '', cls: S ? S.cls : 'obs', docs: ordenar(ui.copias) }));
    for (const f of fichas.slice(TOPE)) PAP.quitar(id(f));
    fichas = fichas.slice(0, TOPE);
    graba();
    const [x, y] = CENTRO();
    PAP.quitar('final', [x, y - 60]);
    SND.play('paper');
    const vieja = fichas.shift(); // el cajón se abre con las de antes, y la nueva cae adelante
    later(() => { pintar(); el.hidden = false; mover(true); }, 320);
    later(() => { sobre(true); PAP.quitar('carpeta', [GW - CAJA.w / 2, CAJA.y + CAJA.h - CAJA.frente - 150], (CAJA.w - 56) / 780); SND.play('rustle'); }, 760);
    later(() => { sobre(false); fichas.unshift(vieja); pintar(true); SND.play('paper'); }, 1020);
    later(() => { mover(false); luego(); }, 2300);
  }

  /* ---------- el cajón: las carpetas paradas una detrás de la otra; de cada una sólo asoma la pestaña con el nombre ---------- */
  const ALTO = CAJA.h - CAJA.frente, pestana = (i) => ALTO - 8 - CAJA.paso * (i + 1);
  function pintar(nueva) {
    el.hidden = !fichas.length;
    const ent = nueva === true ? fichas[0] : nueva;
    el.innerHTML = `<button type="button" class="cajon__tab" data-act="fichero" aria-expanded="${abierto}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Fichas</span></button>
      <div class="cajon__in"><i class="pxi" data-px="cajon"></i>${fichas.map((f, i) => (afuera(f) ? '' : `<button type="button" class="fich${f === ent ? ' entra' : ''}" style="top:${pestana(i)}px;height:${ALTO - pestana(i)}px;z-index:${TOPE - i};--p:${(fichas.length - i) % 3}" data-ficha="${i}" aria-label="Ficha de ${esc(f.nombre)}, ${esc(f.hora)}" ${abierto ? '' : 'tabindex="-1"'}><span class="fich__p fich__p--${f.cls}"><b>${esc(f.nombre)}</b>${esc(f.hora)}</span></button>`)).join('')}<i class="pxi cajon__f" data-px="cajonFrente"></i><span class="cajon__c">Pacientes</span></div>`;
    el.classList.toggle('afuera', abierto);
  }
  /* la carpeta que entra o sale pasa por arriba del cajón */
  const sobre = (on) => { game.dataset.saca = on ? '1' : ''; };
  function mover(on) {
    if (on === abierto) return;
    abierto = on;
    SND.play(on ? 'riel' : 'rielVuelve');
    if (on) BARRA.mover(false, true);
    el.classList.toggle('afuera', on);
    el.querySelector('.cajon__tab')?.setAttribute('aria-expanded', String(on));
    for (const b of el.querySelectorAll('.fich')) b.tabIndex = on ? 0 : -1;
  }

  /* ---------- la carpeta abierta ---------- */
  const INDICE = 190, FW = INDICE + 714, FH = 744;
  const cuerpo = (f, n) => {
    const d = f.docs[n], k = Math.min(1, 716 / d.h, 700 / d.w);
    return `<div class="fc__i">${solapa(f)}<p>${esc(f.dx)}</p><p class="fc__d fich--${f.cls}">${esc(f.destino)}, ${esc(f.fin)}</p>
      <div class="fc__l">${f.docs.map((x, i) => `<button type="button" class="fc__b" data-doc="${i}" aria-pressed="${i === n}">${esc(x.t)}</button>`).join('')}</div>
      <button type="button" class="rep" data-act="guardar-ficha">Guardar en el cajón</button></div>
      <div class="fc__p"><i class="fc__br"></i><div class="fc__h ${d.cls}" style="width:${d.w}px;height:${d.h}px${k < 1 ? `;zoom:${k.toFixed(3)}` : ''}" inert><div class="hojap__in">${d.html}</div><div class="hojap__marcas">${d.marcas}</div></div></div>`;
  };
  const vestir = (f, n) => { const d = f.docs[n]; PAPEL.viste(PAP.get(id(f)).el.querySelector('.fc__h'), PAPEL.clase(d.cls), `${f.hora}${d.t}`, d.w, d.h); };
  const K0 = (CAJA.w - 56) / FW; // del tamaño que se la ve en el cajón
  /* se levanta de su lugar, y ahí queda el hueco */
  function abrir(i) {
    const f = fichas[i], x = GW - CAJA.w / 2, y = CAJA.y + pestana(i) + FH * K0 / 2 - 120, n = fichas.filter(afuera).length;
    if (!f || afuera(f)) return;
    const saca = () => {
      sobre(true);
      PAP.add(id(f), { w: FW, h: FH, k0: K0, t: f.nombre, cls: 'ficha', home: () => [Math.max(LEFT + FW / 2 - 60, GW - FW / 2 - 60) - n * 34, 432 + n * 26], desde: [x, y], big: true, html: cuerpo(f, 0) });
      vestir(f, 0);
      pintar();
      SND.play('paper');
      setTimeout(() => { sobre(false); mover(false); }, quiet || reduce ? 0 : 420);
    };
    const b = el.querySelector(`[data-ficha="${i}"]`);
    if (!b || quiet || reduce) { saca(); return; }
    b.classList.add('sube');
    SND.play('rustle');
    setTimeout(saca, 170);
  }
  function ver(p, n) { const f = deLa(p); if (!f) return; p.el.querySelector('.hojap__in').innerHTML = cuerpo(f, n); vestir(f, n); SND.play('hoja'); }
  /* el cajón se abre, la carpeta baja a su hueco, y se cierra */
  function guardar(p) {
    const f = deLa(p), i = fichas.indexOf(f);
    if (!f) return;
    mover(true);
    sobre(true);
    PAP.quitar(p.id, [GW - CAJA.w / 2, CAJA.y + pestana(i) + FH * K0 / 2 - 120], K0);
    const luego = quiet || reduce ? (g) => g() : setTimeout;
    luego(() => { sobre(false); pintar(f); SND.play('paper'); }, 400);
    luego(() => { if (!fichas.some((g) => g === f && afuera(g))) mover(false); }, 1250);
  }
  /* mientras se la lleva en la mano: cerca del borde el cajón se abre, y soltarla ahí es guardarla */
  const enCajon = (gx, gy) => gx > GW - (abierto ? CAJA.w - 30 : 80) && gy > CAJA.y - 30 && gy < CAJA.y + CAJA.h + 40;
  function lleva(p, gx, gy) { if (!deLa(p)) return; const on = enCajon(gx, gy); if (on) mover(true); el.classList.toggle('recibe', on); }
  function deja(p, gx, gy) { el.classList.remove('recibe'); if (!deLa(p) || !enCajon(gx, gy)) return false; guardar(p); return true; }
  pintar();
  return { copia, junta, archiva, abrir, ver, guardar, mover, pintar, lleva, deja, get fuera() { return abierto; }, get fichas() { return fichas; }, borrar() { for (const f of fichas) PAP.quitar(id(f)); fichas = []; graba(); abierto = false; pintar(); } };
})();
