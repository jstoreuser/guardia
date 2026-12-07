/* ================= ¿y esto? =================
   La tecla del rincón. No reemplaza al interrogatorio: cada caso elige unas pocas cosas que se ven y que piden una explicación
   (un papel que trajo, una marca en el cuerpo), en "senalar": { en, pregunta, dice }. Con la tecla apretada sólo eso queda a la luz,
   un clic pregunta, y lo que ya se preguntó no se vuelve a marcar. */
const PIDE = (() => {
  const btn = $('pide'), cuerpo = $('cuerpoP'), LISTA = CASO.senalar || [];
  let on = false, sobre = null;
  /* lo que hay a la vista y falta preguntar */
  const cosas = () => LISTA.filter((s) => !G.s.doneSet.has(s.pregunta)).map((s) => {
    const [de, parte] = s.en.split(':'), p = PAP.get(s.en);
    const el = de === 'paciente' ? ui.pos === 'silla' && cuerpo.querySelector(`[data-d="${parte}"]`) : p && p.el;
    return el && { el, s };
  }).filter(Boolean);
  const puede = () => libre() && !ui.tel && !haciendoEcg() && !ui.telon && cosas().length > 0;
  const frase = (s) => s.dice || G.byId.get(s.pregunta).q;

  function pintar() {
    const hay = new Map(on ? cosas().map(({ el, s }) => [el, s.pregunta]) : []);
    for (const el of document.querySelectorAll('[data-pide]')) if (!hay.has(el)) delete el.dataset.pide;
    for (const [el, id] of hay) if (el.dataset.pide !== id) el.dataset.pide = id;
    for (const p of PAP.all()) p.el.classList.toggle('sorda', on && !hay.has(p.el));
    btn.disabled = !puede();
    btn.setAttribute('aria-pressed', String(on));
    // la primera vez se prende sola, cuando ya hay algo por lo que preguntar
    btn.classList.toggle('llama', !on && !btn.disabled && !ui.pidio);
  }
  /* mientras señala, el renglón dice lo que va a preguntar */
  const linea = () => `<span class="vos">${esc(sobre ? frase(LISTA.find((s) => s.pregunta === sobre.dataset.pide)) : '¿Y esto?')}</span>`;
  function mover(v) {
    v = v && puede();
    if (v === on) return;
    on = v; sobre = null;
    game.dataset.senala = on ? '1' : '';
    SND.play('tecla', 0, on ? 5 : 2);
    if (on) { ui.pidio = true; actuo(); ocultarSug(); callarBurbujas(); closes.dismiss(); BARRA.mover(false, true); FICHERO.mover(false); }
    pintar();
    renderLinea();
  }
  function preguntar(el) {
    const s = LISTA.find((x) => x.pregunta === el.dataset.pide);
    mover(false);
    if (CRUCE && s.pregunta === CRUCE.id) preguntarReceta(); else ask(s.pregunta, frase(s));
  }
  /* se escucha antes que los demás: con la tecla apretada, un clic sólo señala */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#pide')) { e.stopPropagation(); mover(!on); return; }
    if (!on) return;
    const el = t.closest('[data-pide]');
    if (el) { e.stopPropagation(); e.preventDefault(); preguntar(el); return; }
    if (t.closest('.hojap')) { e.stopPropagation(); e.preventDefault(); return; }
    mover(false); // tocó otra cosa: se deja de señalar y la otra cosa anda
  }, { capture: true });
  document.addEventListener('pointerover', (e) => {
    if (!on) return;
    const el = e.target.closest('[data-pide]');
    if (el === sobre) return;
    sobre = el;
    renderLinea();
  });
  $('ask').addEventListener('focus', () => mover(false));
  return { mover, pintar, linea, puede, get on() { return on; } };
})();
