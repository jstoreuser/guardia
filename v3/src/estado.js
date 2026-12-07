/* ================= how the patient is =================
   A state belongs to him from the corridor on: nobody has to ask for it to show. The case says which one he comes in with
   ("estado"), may adjust one or add its own ("estados"), and ESTADO.pasa(id) moves him to another one. The engine keeps which
   one he is in (G.s.estado): a node with "estado" moves him when it takes effect, and "evolucion" moves him with time.
   suda 0-2 · palido 0-2 · dolor 0-3 (how often it shows) · respira: breaths against a calm man's · gestos: what his hands do, in order of habit */
const ESTADO = (() => {
  const BASE = {
    bien: { t: 'Bem', suda: 0, palido: 0, dolor: 0, respira: 1, gestos: [] },
    dolor: { t: 'Com dor', suda: 2, palido: 1, dolor: 2, respira: 1.25, gestos: ['rub', 'chest', 'brow'] },
    grave: { t: 'Piorando', suda: 2, palido: 2, dolor: 3, respira: 1.9, gestos: ['chest', 'brow'] },
  };
  const TODOS = Object.fromEntries(Object.entries({ ...BASE, ...CASO.estados }).map(([k, e]) => [k, { ...BASE[k], ...e }]));
  if (!TODOS[CASO.estado]) throw new Error(`the case starts in an unknown state: "${CASO.estado}"`);
  const E = { get id() { return TODOS[G.s.estado] ? G.s.estado : CASO.estado; }, get hoy() { return TODOS[this.id]; } };
  return {
    TODOS,
    get id() { return E.id; }, get hoy() { return E.hoy; },
    pasa(id) { if (!TODOS[id]) throw new Error(`no state "${id}"`); G.s.estado = id; },
    reset() { this.pasa(CASO.estado); },
    /* for whoever draws him: the drops run down little by little. The look (aspecto, 0..1) comes from the case, from the state he
       is in and from the answer he is giving (juego.js, ui.reaccion); each sign at its highest, sweat and pallor as steps 0-2 */
    cara(now = 0, e = E.hoy) {
      const b = typeof ui !== 'undefined' && ui && ui.reaccion ? $('bPac') : null, r = b && b.classList.contains('on') ? ui.reaccion.aspecto : null;
      const de = [CASO.aspecto, e.aspecto, r].filter(Boolean), alto = (k) => Math.max(0, ...de.map((a) => a[k] || 0));
      const sweat = Math.max(e.suda, SENAL.nivel(alto('sudor'))), pale = Math.max(e.palido, SENAL.nivel(alto('palidez')));
      const les = [...de].reverse().find((a) => a.lesiones && a.lesiones.length);
      return { sweat, pale, gota: sweat > 1 ? Math.floor(now / 420) % 12 : 0, ict: alto('ictericia'), cian: alto('cianosis'), rub: alto('rubor'), ...(les ? { les: les.lesiones } : {}) };
    },
  };
})();
