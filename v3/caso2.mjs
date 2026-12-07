// A second case runs: build it with CASO=_prueba node build.mjs, then node caso2.mjs [WxH].
// The synthetic case (casos/_prueba) has no prescription, three topics, two manoeuvres, an ECG and a report, its own model and look.
// It plays one short visit with the mouse and the page's own functions, then the owner's shortcuts; any page error fails.
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge' }), errs = [];
const page = await b.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
const wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
const libre = () => page.waitForFunction(() => libre(), null, { timeout: 60000 });
let n = 0; const shot = (t) => page.screenshot({ path: path.join(dir, 'out', `c2-${String(++n).padStart(2, '0')}-${t}.png`) });
/* the points on the body have no size of their own: the mouse goes to where they are */
const punto = async (sel) => { const r = await page.locator(sel).boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); };
const firmaYDa = async () => { await page.focus('#inCv'); await page.keyboard.press('Enter'); await page.waitForFunction(() => ui.firmada); await page.click('[data-act="dar-indic"]'); };

await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
await wait(1000);
if (await ev(() => CASO.id) !== 'prueba-sintetico') { console.log('FAIL the page is not the test case: build it with CASO=_prueba node build.mjs'); process.exit(1); }

/* ---------- the patient comes in, greets, and says what brings her ---------- */
await page.click('#btnProx');
await page.waitForFunction(() => G.s.doneSet.has(CASO.apertura) && libre(), null, { timeout: 60000 });
await shot('entra');
ok(await ev(() => !PAP.get('receta') && !!PAP.get('hoja')), 'no prescription on the desk, only the sheet');
ok(await ev(() => JSON.stringify(TEMAS)) === '["c_uno","c_dos","c_tres"]', 'the book has the case\'s three topics');
ok(await ev(() => LIBRO.estado.donde.c_tres > 0), 'and a page for each');

/* ---------- questions: the follow-up by the mouse, one by its id ---------- */
await page.waitForSelector('#repre [data-ask="p_uno_b"]', { timeout: 10000 });
await page.click('#repre [data-ask="p_uno_b"]'); await wait(300);
ok(await ev(() => G.s.doneSet.has('p_uno_b') && G.has('f_a')), 'the follow-up is asked and finds its fact');
ok(await ev(() => !!ui.reaccion && ui.reaccion.reaccion.dolor === 0.6), 'her answer carries its reaction for the 3D patient');
await wait(1500); await libre();
await page.click('#pide'); await wait(300);
ok(await page.locator('#cuerpoP [data-d="frente"][data-pide]').count() === 1, 'pointing: her forehead lights up');
ok(await page.locator('#cuerpoP [data-d="bolsillo"][data-pide]').count() === 0, 'pointing: no pocket in this case');
await page.locator('#cuerpoP [data-d="frente"]').click(); await wait(400);
ok(await ev(() => G.s.doneSet.has('p_dos_a') && !!ui.reaccion && ui.reaccion.aspecto.sudor === 0.5), 'pointing asks the question, and the answer carries its look');
await wait(1500); await libre();
await ev(() => ask('p_tres_a')); await wait(1500); await libre();
await shot('preguntas');

/* ---------- the stretcher: only this case's manoeuvres ---------- */
await page.click('#btnCama'); await page.waitForFunction(() => ui.pos === 'camilla' && !ui.busy, null, { timeout: 15000 }); await wait(300);
ok(await ev(() => [...document.querySelectorAll('[data-zona]')].map((x) => x.dataset.zona).join()) === 'ex_cor,ex_abdomen', 'two points on the body, in the catalog order');
await punto('[data-zona="ex_cor"]'); await wait(1200); await libre();
await punto('[data-zona="ex_abdomen"]'); await wait(1200); await libre();
ok(await ev(() => /Corazón: hallazgo de prueba/.test(document.getElementById('hgEx').textContent)), 'the sheet writes the exam with the catalog\'s label');
await shot('camilla');
await page.click('#btnCama'); await page.waitForFunction(() => ui.pos === 'silla' && !ui.busy, null, { timeout: 15000 });

/* ---------- the studies: the tracing on the stretcher, the report later ---------- */
await ev(() => { anotarOrden('ecg'); anotarOrden('hemograma'); });
await firmaYDa();
await page.waitForFunction(() => !!haciendoEcg(), null, { timeout: 15000 });
ok(true, 'the tracing is taken like an ECG');
await page.waitForFunction(() => !!PAP.get(ECG_RES), null, { timeout: 60000 }); await wait(800);
ok(await ev(() => ECG_RES) === 'res:e_ecg', 'the tracing comes out as the case\'s own paper');
await page.locator(`[data-id="res:e_ecg"]`).click(); await wait(1500);
ok(await ev(() => G.s.hoja.some((e) => e.sec === 'estudios')), 'reading it writes it on the sheet');
await shot('trazado');
await libre();
await page.click('[data-dx="s_uno"]'); await wait(400);
ok(await ev(() => G.s.sospecha) === 's_uno', 'a suspicion marked');

/* ---------- the treatment, and the stamp ---------- */
await ev(() => anotarOrden('paracetamol_vo'));
await firmaYDa();
await page.waitForFunction(() => !martaHace() && G.has('trat_hecho'), null, { timeout: 60000 }); await wait(1500); await libre();
await page.click('.hg__dest'); await wait(700);
const d = await ev(() => { const c = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; return { s: c(document.querySelector('[data-sello="clinica"] .sello__hueco')), d: c(document.querySelector('.hg__dest')), h: c(document.querySelector('.hoja .hg__h')) }; });
await page.mouse.move(...d.h); await page.mouse.down(); await page.mouse.move(d.h[0] + d.s[0] - d.d[0], d.h[1] + d.s[1] - d.d[1], { steps: 8 }); await page.mouse.up(); await wait(300);
await page.click('[data-sello="clinica"]'); await wait(900);
ok(await ev(() => ui.sellada && ui.sellada.id) === 'clinica', 'the sheet is stamped: pass to clínica');
await page.click('[data-act="dar-hoja"]');
await page.waitForFunction(() => PAP.get('final'), null, { timeout: 30000 }); await wait(900);
const fin = await ev(() => ({ key: G.s.end.key, v: G.s.end.d.veredicto }));
ok(fin.key === 'pase_clinica' && fin.v === 'bien', `the destination is judged by the case (${fin.key}: ${fin.v})`);
await shot('final');

/* ---------- the owner's shortcuts, read from the case ---------- */
for (const e of ['silla', 'ecg', 'sellar']) { await ev((e) => escena(e), e); await wait(600); }
ok(await ev(() => G.s.sospecha === 's_uno' && !!PAP.get('res:e_ecg') && !!G.anotado('paracetamol_vo')), 'shortcut "sellar": right suspicion, tracing filed, the plan given');

await b.close();
console.log(errs.length ? `FAILED ${errs.length}` : 'all good');
process.exit(errs.length ? 1 : 0);
