// Plays the whole case with the mouse only: node flow.mjs [WxH]. Screenshots in out/f-<size>-NN-<step>.png
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const size = process.argv[2] || '1440x780';
const [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'msedge', args: process.env.URL ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
const page = await b.newPage({ viewport: { width, height } });
if (process.env.URL) await page.addInitScript(() => localStorage.setItem('guardia.visual', '3d')); // served: the 3D window is what is checked
const errs = [];
page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
await page.goto(process.env.URL || pathToFileURL(path.join(dir, 'prototipo.html')).href, { waitUntil: 'networkidle' });
if (process.env.URL) await page.waitForFunction(() => TRES.ok, null, { timeout: 30000 });
let n = 0;
const shot = async (t) => page.screenshot({ path: path.join(dir, 'out', `f-${size}-${String(++n).padStart(2, '0')}-${t}.png`) });
const st = (js) => page.evaluate(`(() => { const { G, PAP, ui } = window.__guardia; const s = G.s; return (${js}); })()`);
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
/* game units -> screen */
const g2s = async (x, y) => page.evaluate(([x, y]) => { const r = document.getElementById('game').getBoundingClientRect(), k = r.height / 900; return [r.left + x * k, r.top + y * k]; }, [x, y]);
const center = async (sel) => { const r = await page.locator(sel).first().boundingBox(); if (!r) throw new Error(`no box ${sel}`); return [r.x + r.width / 2, r.y + r.height / 2]; };
const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 6 }); await page.mouse.move(...to, { steps: 8 }); await page.waitForTimeout(80); await page.mouse.up(); };
const click = async (sel) => { const [x, y] = await center(sel); await page.mouse.move(x, y, { steps: 3 }); const hit = await page.evaluate(([x, y, sel]) => { const e = document.elementFromPoint(x, y); return !!e && (!!e.closest(sel) || !!e.querySelector(sel)) ? '' : (e ? `${e.tagName}.${e.className}` : 'nothing'); }, [x, y, sel]); if (hit) ok(false, `${sel} is covered by ${hit}`); await page.mouse.down(); await page.mouse.up(); };
const libre = () => page.waitForFunction(() => { const { ui, G } = window.__guardia; return !ui.busy && !ui.jefe && !ui.pensando && ui.pos !== 'fuera' && !G.s.end; }, null, { timeout: 60000 });
const wait = (ms) => page.waitForTimeout(ms);
const VENT = () => g2s(330, 250);
const noScroll = async (t) => { const r = await page.evaluate(() => [...document.querySelectorAll('.hojap:not(.chico) .hojap__in, #pgI .pg__c, #pgD .pg__c, .hg__txt, .in__l, .ct__f, .fi__m, .nota .hojap__in, .tablero ol')].filter((e) => e.offsetParent && !e.querySelector('#libro') && e.clientHeight > 4 && e.scrollHeight > e.clientHeight + 3).map((e) => `${e.id || e.className} of ${e.closest('.hojap')?.dataset.id} ${e.scrollHeight}>${e.clientHeight}`)); ok(!r.length, `${t}: nothing cut ${r.join(' | ')}`); };

await wait(1200); await shot('puerta');
ok(await st('!PAP.get("hoja") && ui.pos === "fuera"'), 'nobody comes in before being called');
await click('#btnProx'); await wait(700); await shot('proximo');
await libre(); await wait(1500); await shot('sentado');
await noScroll('start');
ok(await st('s.doneSet.has("inicio")') && /Rub/.test(await page.textContent('#hgNom')) && /cidez/.test(await page.textContent('#hgMot')), 'greeting, name and reason come first, by themselves'); await wait(2600);
await click('#repre .rep'); await wait(3000); await shot('pregunta');
const hojea = async (sec) => { await page.evaluate((s) => __guardia.LIBRO.ir(s), sec); await wait(60); await page.waitForFunction(() => !__guardia.LIBRO.estado.anda); };
const marcador = async (sec) => { await click(`.sen[data-sec="${sec}"]`); await wait(60); await page.waitForFunction(() => !__guardia.LIBRO.estado.anda); };
for (const q of ['donde', 'irradia', 'como']) { await click(`#libro [data-ask="${q}"]`); await wait(700); }
await page.click('#ask'); await page.keyboard.type('dond le duel'); await wait(400); await shot('sugerencia');
ok(await page.locator('#sug [data-sug]').count() > 0, 'suggestions while typing, even with typos');
await page.keyboard.press('Control+A'); await page.keyboard.type('qwe pizza lunes'); await page.keyboard.press('Escape'); ok(!await page.locator('#sug').isVisible(), 'escape hides the suggestions');
await page.keyboard.press('Control+A'); await page.keyboard.type('¿está transpirando mucho?'); await page.keyboard.press('Enter'); await wait(2500); await shot('libre');
ok(await st('s.doneSet.has("sudor")'), 'free question understood');
while (!await page.locator('#libro [data-ask="fuma"]').count()) { await click('.esq--d'); await wait(420); } await click('#libro [data-ask="fuma"]'); await wait(2500);
await noScroll('habits');
// recipe: open and show it
await click('[data-id="receta"]'); await wait(700); await shot('receta');
await drag(await center('[data-id="receta"]'), await VENT()); await wait(2500); await shot('receta-dada');
await drag(await center('[data-id="receta"]'), await g2s(80, 620)); await wait(500);
// exam: pull the curtain and point at the body
await click('#btnCama span'); await wait(1700); await shot('camilla');
await click('[data-zona="ex_cor"]'); await wait(1500); await click('[data-zona="ex_pulmon"]'); await wait(1800); await shot('ausculta');
await click('[data-zona="ex_abdomen"]'); await wait(1500);
await wait(5000); ok(await st('ui.pos === "camilla"'), 'he stays on the stretcher while the doctor wants');
await marcador('examinar'); await wait(300); await noScroll('exam tab'); await shot('guia-examinar');
await click('#libro .gi[data-exam="ex_piel"]'); await wait(1500);
ok(await st('["ex_cor","ex_pulmon","ex_abdomen","ex_piel"].every((x) => s.doneSet.has(x))'), 'four exams done');
await click('#btnCama span'); await wait(1600); await libre(); ok(await st('ui.pos === "silla"'), 'back to the chair with the lever');
// wrong diagnosis, then studies
await click('[data-dx="reflujo"], [data-dx]:nth-child(1)'); await wait(700);
await marcador('estudios'); await wait(300); await noScroll('studies'); await shot('estudios');
await click('[data-order="ecg"]'); await wait(900);
await marcador('medicacion'); await wait(300); await shot('medicacion');
console.log('orders', await st('[...document.querySelectorAll("#libro [data-order]")].map((x) => x.dataset.order).join(" ")'));
for (let i = 0; i < 4; i++) { await click('.esq--d'); await wait(420); await noScroll(`med leaf ${i}`); }
await wait(300); await shot('indic');
// give unsigned
await drag(await center('.indic .hg__h'), await VENT()); await wait(1100); await shot('sin-firma');
ok(await st('MARTA.donde === "puerta"'), 'the nurse speaks from the door');
ok(await st('!s.orden.length'), 'unsigned is not accepted');
// sign
{ const r = await page.locator('#inCv').boundingBox(); const P = (x, y) => [r.x + r.width * x, r.y + r.height * y];
  await page.mouse.move(...P(.2, .7)); await page.mouse.down(); for (const [x, y] of [[.25, .2], [.3, .8], [.36, .35], [.42, .7], [.5, .4], [.58, .65], [.8, .35]]) await page.mouse.move(...P(x, y), { steps: 5 }); await page.mouse.up(); }
await wait(1000); await shot('firmada'); ok(await st('ui.firmada'), 'signed');
await drag(await center('.indic .hg__h'), await VENT()); await wait(2600); await shot('ecg-haciendo');
ok(await st('s.orden.length === 1 && ui.pos === "camilla"'), 'the ECG is being taken behind the curtain');
ok(await page.locator('[data-zona]:visible').count() === 0 && await page.locator('.monitor').isVisible(), 'only the tracing: no exam points');
await page.waitForFunction(() => window.__guardia.PAP.get('res:ecg'), null, { timeout: 60000 }); await wait(900); await shot('ecg-llega');
await click('[data-id="res:ecg"]'); await wait(2200); await shot('ecg-abierto');
ok(await st('s.hoja.some((e) => e.sec === "estudios")'), 'reading the ECG writes it');
await wait(2500); ok(await st('ui.pos === "silla"'), 'after the ECG he goes back by himself, even while the doctor reads');
await drag(await center('[data-id="res:ecg"]'), await g2s(200, 620)); await wait(500);
await libre();
await click('[data-dx="sca"]'); await wait(800); await shot('sca');
// phone
await click('#tel'); await wait(700); await shot('telefono');
await click('[data-marca="jefe"]'); await wait(3200); await noScroll('phone'); await shot('contar');
await page.locator('[data-tiene]').first().click(); await page.locator('[data-tiene]').last().click();
console.log('planes', await st('[...document.querySelectorAll("[data-plan]")].map((x) => x.dataset.plan).join(" ")'));
await page.locator('[data-plan]').first().click(); await wait(200); await click('[data-act="contar"]'); await wait(2500); await shot('jefe-dice');
await click('[data-act="colgar"]'); await wait(700);
// treatment with one refusal
await libre();
const meds = await st('(G.catalog.medicacion.flatMap((g) => g.items.flatMap((i) => i.pres.map((p) => p.id + ":" + g.grupo))))');
console.log('meds', meds.join(' | '));
const pide = async (id) => { await hojea(await page.evaluate((id) => `i:${__guardia.G.catalog.medicacion.flatMap((g) => g.items).find((i) => i.pres.some((p) => p.id === id)).id}`, id)); await click(`#libro [data-order="${id}"]`); await wait(350); };
for (const id of (process.env.MEDS || 'aas_300,diclofenac_vo,nitro_sl').split(',')) if (meds.some((m) => m.startsWith(`${id}:`))) await pide(id); else console.log('no med', id);
await wait(500); await shot('indic2'); await noScroll('orders');
{ const [x, y] = await center('#inCv'); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); } await wait(1200);
ok(await st('ui.firmada'), 'second signature with one click');
await click('[data-act="dar-indic"]'); await wait(2500); await shot('nota-llega');
const nota = await st('PAP.all().find((p) => p.id.startsWith("nota"))?.id');
if (nota) { await click(`[data-id="${nota}"]`); await wait(800); await noScroll('note'); await shot('nota'); await drag(await center(`[data-id="${nota}"]`), await g2s(250, 650)); }
await page.waitForFunction(() => !window.__guardia.G.enMarcha(), null, { timeout: 90000 }); await wait(6500); await libre(); await shot('despues');
// stamps: pull the bar, drag the paper under one, stamp
{ const t = await center('#barraTab'); await drag(t, [t[0] - 700 * height / 900, t[1]]); } await wait(700); await shot('barra');
const target = async (id) => page.evaluate((id) => { const r = document.querySelector(`[data-sello="${id}"] .sello__hueco`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id);
const bajo = async (id) => { const [tx, ty] = await target(id), d = await center('.hg__dest'), h = await center('.hg__h'); await drag(h, [h[0] + tx - d[0], h[1] + ty - d[1]]); await wait(400); };
await wait(100); await bajo('clinica'); await shot('bajo-sello');
await click('[data-sello="clinica"]'); await wait(140); await shot('golpe'); await wait(700); await shot('sellada');
ok(await st('ui.sellada && ui.sellada.id === "clinica"'), 'stamped where the stamp is');
await drag(await center('.hg__h'), await VENT()); await wait(2500); await shot('devuelta');
ok(await st('!s.end'), 'wrong service gives it back');
await click('.hg__h'); await wait(700); await libre(); // its middle is under the stamp tray, which is why it slid down
if (!await page.evaluate(() => window.__guardia.BARRA.fuera)) { await click('#barraTab'); await wait(600); }
await bajo('coronaria'); await click('[data-sello="coronaria"]'); await wait(900); await shot('coronaria');
await drag(await center('.hg__h'), await VENT()); await wait(1500); await shot('gracias');
await page.waitForFunction(() => window.__guardia.G.s.end, null, { timeout: 15000 }); await wait(5000); await noScroll('final'); await shot('final');
console.log('photos', await st('PAP.all().filter((p) => p.id.startsWith("foto:")).map((p) => p.id).join()'));
console.log(errs.length ? `PROBLEMS ${errs.length}\n- ${errs.join('\n- ')}` : 'all fine');
await b.close();
