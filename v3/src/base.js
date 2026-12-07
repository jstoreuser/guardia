/* ================= base: caso, motor y estado de la pantalla ================= */
const CASO = JSON.parse(document.getElementById('caso').textContent);
const G = createEngine(CASO);
const $ = (id) => document.getElementById(id);
const stage = $('stage'), ruben = $('ruben'), ibarra = $('ibarra'), marta = $('marta');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAC = CASO.paciente, PAC_NAME = PAC.nombre.split(' ')[0];
const NURSE = { ...(CASO.enfermera || {}), nombre: 'Enfermería' };
const CAM_NODE = (CASO.camilla || {}).accion || 'a_camilla';
/* where it happens and who answers the phone: the case may say it (sede, jefe.nombre); the sheet number comes from the case id */
const SEDE = { hospital: 'Hospital General de Agudos', consultorio: 'Consultorio 3', ...(CASO.sede || {}) };
SEDE.hoja = SEDE.hoja || String(1000 + ([...String(CASO.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 8999, 7))).padStart(4, '0');
SEDE.corto = SEDE.corto || SEDE.consultorio.replace(/^Consultorio/, 'Cons.');
const JEFE = ((CASO.jefe || {}).nombre) || 'Dr. Ibarra', JEFE_CORTO = JEFE.split(' ').pop();
/* how he comes in and how he leaves: the hand where it hurts (entra) and his last words (sale: { alta, otro }) */
const ENTRA = { epigastrio: 'rub', pecho: 'chest', frente: 'brow', ninguna: 'rest' }[PAC.entra] || (CASO.estado === 'bien' ? 'rest' : 'rub');
const SALE = { alta: 'Gracias, doctor.', otro: 'Gracias, doctor.', ...(PAC.sale || {}) };
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lowerFirst = (x) => (/^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
const ICON = {
  ok: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  no: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  warn: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.5"/></svg>',
};
let ui, timers = [], doorAnim = null, doorDeg = 0, quiet = false;
function freshUI() {
  return { pos: 'fuera', nombre: false, busy: false, pidio: false, jefe: null, pensando: false, newest: -1, follow: [], dijo: '', log: [], deflect: 0, quejas: 0, iguales: 0,
    bandeja: [], sel: [], firmada: false, sellada: null, contar: null, camAuto: false, ecgFin: 0, faltan: [], dxEra: null, devuelta: false, planMal: false, copias: [], sugFijo: false, tel: null, frac: 0, notas: 0, visto: 0, actua: performance.now(), dichas: new Set(),
    guia: { abierta: false } };
}
const libre = () => !ui.busy && !ui.jefe && !ui.pensando && !G.s.end && ui.pos !== 'fuera';
const acostado = () => ui.pos === 'camilla';
const martaHace = () => G.s.orden.some((o) => o.estado === 'haciendo' || o.estado === 'espera');
function setPos(pos) { ui.pos = pos; stage.dataset.pos = pos; game.dataset.pos = pos; }
function registrar(l) { ui.log.push(l); }
function renderLog() { /* en la mesa no hay charla escrita: se oye y se lee en la ventanilla */ }

/* which window the owner wants: the pixel one (his pick, 05/12: more personality) or the 3D one to compare. Kept in this browser; a page opened from disk is always pixel */
const VISUAL = (() => {
  const GUARDA = 'guardia.visual';
  let v = 'pixel';
  try { v = localStorage.getItem(GUARDA) || 'pixel'; } catch { /* no storage: the default */ }
  const actual = location.protocol === 'file:' ? 'pixel' : v;
  return { actual, elige(x) { if (x === actual) return; try { localStorage.setItem(GUARDA, x); } catch (e) { console.error(e); } location.reload(); } };
})();
