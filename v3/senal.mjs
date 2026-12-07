// The nurse makes one visit per delivery, and every correction marks the exact place to fix. node senal.mjs [WxH]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), errs = [];
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
let page, n = 0;
const abre = async (escena) => {
  if (page) await page.close();
  page = await b.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
  await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#${escena}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  /* a visit is the nurse showing up; she pushes the door when she goes through it, and it stops by itself */
  await page.evaluate(() => { window.__p = { visitas: 0, e0: empujes }; let no = true; setInterval(() => { const h = marta.classList.contains('hidden'); if (no && !h) __p.visitas++; no = h; }, 16); });
};
const wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a), shot = (t) => page.screenshot({ path: path.join(dir, 'out', `s-${String(++n).padStart(2, '0')}-${t}.png`) });
const puerta = () => ev(() => ({ visitas: __p.visitas, empujes: empujes - __p.e0 }));
/* the red mark is on that place, on the screen, with nothing over it */
const marcado = (sel) => ev((sel) => {
  const t = [...document.querySelectorAll(sel)].find((e) => e.offsetParent);
  if (!t) return 'not there';
  if (!t.matches('.rojo, .falta') && !t.querySelector('.rojo')) return 'no mark';
  const r = t.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, e = document.elementFromPoint(x, y);
  if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return `off the screen ${r.x | 0},${r.y | 0}`;
  return e && (t.contains(e) || e.contains(t)) ? '' : `covered by ${e && (e.id || e.className)}`;
}, sel);
const limpio = (sel) => ev((sel) => { const t = document.querySelector(sel); return !t || (!t.matches('.falta') && !t.querySelector('.rojo')); }, sel);
const senala = async (sel, t) => { const r = await marcado(sel); ok(r === '', `${t} ${r && `(${r})`}`); };
const firma = async () => { await page.focus('#inCv'); await page.keyboard.press('Enter'); await page.waitForFunction(() => __guardia.ui.firmada); };
const alVano = async (sel) => { const h = await page.locator(sel).first().boundingBox(), v = await ev(() => { const r = document.getElementById('game').getBoundingClientRect(), k = r.height / 900; return [r.left + 330 * k, r.top + 250 * k]; }); await page.mouse.move(h.x + 40, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(v[0] + 60, v[1], { steps: 8 }); await page.mouse.move(...v, { steps: 4 }); await wait(60); await page.mouse.up(); };
const pide = (ids) => ev((ids) => { for (const x of ids) anotarOrden(x); }, ids);
const quieta = async () => { await page.waitForFunction(() => !martaHace() && !voces.cola.length && doorQuieta && marta.classList.contains('hidden') && ibarra.classList.contains('hidden'), null, { timeout: 90000 }); await wait(1500); };

/* ---------- one visit ---------- */
await abre('ecg');
await ev(() => { G.sospechar('sca'); PAP.abrir(PAP.get('res:ecg'), true); PAP.guardar(PAP.get('res:ecg')); render(); });
await wait(1600);
await pide(['via_colocar', 'aas_300', 'clopidogrel_300', 'atenolol_50', 'morfina_4']); await wait(300);
console.log('ordered', await ev(() => ui.sel.join()));
await firma(); await page.click('[data-act="dar-indic"]');
await wait(4200); await shot('enfermera-trabaja');
await page.waitForFunction(() => !martaHace(), null, { timeout: 60000 }); await wait(1500); await shot('enfermera-avisa');
await quieta(); await shot('enfermera-se-fue');
{ const p = await puerta(); ok(p.visitas === 1 && p.empujes === 2, `several drugs: one visit, the door pushed going in and going out (${p.visitas}, ${p.empujes})`); }
ok(await ev(() => marta.classList.contains('hidden')), 'she is gone when the door is closed');

/* ---------- a loose order: nothing written, no signature, no diagnosis ---------- */
await abre('silla');
await pide(['dipirona_1']); await wait(500);
await page.click('[data-act="dar-indic"]'); await wait(900); await senala('.in__f', 'no signature: the line to sign on'); await shot('firma');
ok((await puerta()).visitas === 0, 'the paper itself says what is missing: nobody has to come in');
await alVano('.indic .hg__h'); await wait(1500); await senala('.in__f', 'handed over without signature: the paper comes back to the line'); await shot('firma-vano');
await quieta();
{ const p = await puerta(); ok(p.visitas === 1 && p.empujes <= 2, `refusing a paper: one visit (${p.visitas}, ${p.empujes})`); }
await firma(); await wait(200); ok(await limpio('.in__f'), 'signed: the mark goes away');
await page.click('[data-act="dar-indic"]'); await wait(2500); await senala('#hgDxC', 'orders without a diagnosis: the list on the sheet'); await shot('dx');
await page.click('[data-dx="reflujo"]'); await wait(300); ok(await limpio('#hgDxC'), 'any diagnosis marked: the mark goes away');
await pide(['ecg']); await ev(() => { for (const x of ui.sel.slice()) anotarOrden(x); }); await wait(300);
await page.click('[data-act="dar-indic"]'); await wait(1400); await senala('.sen--estudios', 'blank sheet: the bookmark of the studies'); await senala('.sen--medicacion', 'blank sheet: the bookmark of the drugs');

/* ---------- the sheet ---------- */
await abre('silla');
await page.click('[data-act="dar-hoja"]'); await wait(1300); await senala('#hgDxC', 'sheet without diagnosis'); await senala('.hg__dest', 'sheet without stamp'); await shot('hoja');
ok(!await ev(() => BARRA.fuera), 'the stamps wait: they would cover the list'); ok(!await ev(() => document.querySelector('.hoja').classList.contains('firmada')), 'the stub is not ready');
await page.click('[data-dx="sca"]'); await wait(300); ok(await limpio('#hgDxC') && !await limpio('.hg__dest'), 'each mark goes away on its own'); ok(await ev(() => BARRA.fuera), 'only the stamp is left: the stamps come out');
await ev(() => { const h = PAP.get('hoja'); PAP.guardar(h); }); await wait(400);
await alVano('[data-id="hoja"]'); await wait(1500); await senala('.hg__dest', 'handed over small from the counter: it opens at the place'); await quieta();

/* ---------- what the chief says by phone ---------- */
const jefe = async (prep, sel, t) => {
  await abre('silla'); await ev(prep); await ev(() => render()); await wait(300);
  await page.click('#tel'); await wait(400); await page.click('[data-marca="jefe"]'); await page.waitForFunction(() => PAP.get('contar')); await wait(900);
  if (await ev(() => !G.sospecha())) { await senala('#hgDxC', 'calling without a diagnosis: the list on the sheet'); await shot('contar-sin-dx'); await page.click('[data-dx="sca"]'); await wait(300); }
  await page.click('[data-act="contar"]'); await wait(400); await senala('.ct__p', 'telling without a plan: the list of plans');
  await page.click('[data-plan="coronaria"]'); await wait(200); await page.click('[data-act="contar"]'); await wait(2200);
  console.log('    jefe:', await ev(() => document.getElementById('bTel').innerText.replace(/\n/g, ' ')));
  await senala(sel, t); await shot(`jefe-${n}`);
};
await jefe(() => {}, '[data-item="ecg"]', 'chief, no ECG: the ECG in the book');
await jefe(() => { G.sospechar('sca'); G.hacer('ecg'); G.s.flags.delete('opresivo'); G.s.doneSet.delete('como_aprieta'); }, '[data-ask="como"], [data-ask="como_aprieta"]', 'chief, pain not asked: the question in the book');
await jefe(() => { G.sospechar('sca'); G.hacer('ecg'); G.preguntar('como'); G.preguntar('como_aprieta'); }, '.rx .rp', 'chief, the prescription: the paper itself');
const base = `G.sospechar('sca'); G.hacer('ecg'); for (const q of ['como', 'como_aprieta', 'medicacion']) G.preguntar(q); G.cross('medicacion', 'receta');`;
await jefe(base, '#libro .gi[data-exam="ex_piel"]', 'chief, look at him: the exam in the book');
await jefe(`${base} G.preguntar('sudor');`, '#libro h5:has(.rojo)', 'chief, what did you give him: the group, not the answer');
await jefe(`${base} G.preguntar('sudor'); G.hacer('aas');`, '[data-item="derechas"]', 'chief, right leads: the study in the book');
await pide(['derechas']); await wait(300); ok(await limpio('[data-item="derechas"]'), 'ordered: the mark goes away');
await jefe(`${base} G.preguntar('sudor'); G.hacer('aas'); G.hacer('v4r'); G.sospechar('reflujo');`, '#hgDxC', 'chief, wrong idea: the diagnosis');

/* ---------- what the nurse does not pass ---------- */
const frena = async (prep, ids, sel, t) => { await abre('silla'); await ev(prep); await ev(() => render()); await pide(ids); await wait(300); await firma(); await page.click('[data-act="dar-indic"]'); await wait(2200); await senala(sel, t); await shot(`frena-${n}`); };
await frena(`G.sospechar('sca')`, ['aas_300'], '.sen--estudios', 'nothing confirms it yet: the studies');
await frena(`G.sospechar('sca'); G.firmar(['ecg']); llegan(G.terminar());`, ['aas_300'], '[data-id="res:ecg"]', 'ECG not read: the paper on the counter');

/* ---------- the pass that comes back ---------- */
await abre('sellar');
await ev(() => { G.sospechar('sca'); ui.sellada = SELLOS.find((x) => x.id === 'clinica'); render(); });
await wait(1200); await page.click('[data-act="dar-hoja"]'); await wait(1800); await senala('.hg__dest', 'returned: the sheet is back on the desk, at the stamp box'); await shot('devuelta');
/* ---------- the chief at the door, and the ECG without a word over it ---------- */
await abre('silla');
await ev(() => { G.sospechar('reflujo'); ui.sellada = SELLOS[0]; render(); }); await page.click('[data-act="dar-hoja"]'); await page.waitForSelector('[data-act="jefe-si"]', { timeout: 15000 }); await page.click('[data-act="jefe-si"]'); await wait(3600); await senala('[data-item="ecg"]', 'stopped at the door: the ECG in the book'); await shot('jefe-puerta');
await quieta(); { const p = await puerta(); ok(p.empujes === 2, `the chief comes and goes: the door pushed twice (${p.empujes})`); }
await pide(['ecg', 'via_colocar', 'aas_300']); await firma(); await page.click('[data-act="dar-indic"]'); await page.waitForFunction(() => ui.pos === 'camilla' && !ui.busy, null, { timeout: 15000 }); await wait(1500);
ok(await ev(() => !['bPac', 'bNurse', 'bJefe'].some((x) => document.getElementById(x).dataset.src)), 'nobody talks over the ECG'); await shot('electro-mudo');
await page.waitForFunction(() => ui.pos === 'silla' && !ui.busy, null, { timeout: 60000 }); await wait(900); await shot('vuelve-del-electro');
await quieta(); { const p = await puerta(); ok(p.visitas <= 2, `ECG and a drip: one more visit at most (${p.visitas})`); }
console.log(errs.length ? `PROBLEMS ${errs.length}\n- ${errs.join('\n- ')}` : 'all fine');
await b.close();
