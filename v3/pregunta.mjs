// The key in the bottom right corner: point at a document, or at the patient, and ask about it. node pregunta.mjs [WxH]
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
  await page.goto(`${pathToFileURL(path.join(dir, process.env.PAGINA || 'prototipo.html')).href}#${escena}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
};
const wait = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a), shot = (t) => page.screenshot({ path: path.join(dir, 'out', `q-${size}-${String(++n).padStart(2, '0')}-${t}.png`) });
const modo = () => ev(() => document.getElementById('game').dataset.senala === '1');
const hecha = (id) => ev((id) => G.s.doneSet.has(id), id);
const dijo = () => ev(() => ui.dijo);
const pacDice = () => ev(() => $('bPac').innerText);
const tecla = async () => { await page.click('#pide'); await wait(250); };
/* on the screen, and what is under the middle of it is itself */
const visible = (sel) => ev((sel) => {
  const t = document.querySelector(sel), r = t && t.getClientRects()[0];
  if (!r) return 'not there';
  if (r.x < -1 || r.y < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return `off the screen ${r.x | 0},${r.y | 0}`;
  const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return e && (t.contains(e) || e.contains(t)) ? '' : `covered by ${e && (e.id || e.className)}`;
}, sel);
const toca = async (sel, t) => { const v = await visible(sel); ok(v === '', `${t}: can be touched ${v && `(${v})`}`); if (!v) await page.locator(sel).first().click(); await wait(400); };

/* ---------- nobody in the room ---------- */
await abre('llegada');
ok(await page.locator('#pide').isDisabled(), 'off while nobody is in the room');

/* ---------- the prescription, small on the counter: one press and one click ---------- */
await abre('silla');
ok((await visible('#pide')) === '', 'the key is in sight, with nothing over it');
{ const r = await ev(() => { const r = $('pide').getBoundingClientRect(); return [innerWidth - r.right, innerHeight - r.bottom]; }); ok(r[0] < 20 && r[1] < 20, `it is in the bottom right corner (${r.map(Math.round)})`); }
await page.click('#menu summary'); ok(await page.locator('#menuIn').isVisible() && (await visible('#somBtn')) === '', 'the owner\'s menu still opens'); await page.click('#menu summary');
await shot('reposo');
await tecla(); ok(await modo(), 'pressing it turns it on'); await shot('encendido');
const marcadas = () => ev(() => [...document.querySelectorAll('[data-pide]')].filter((e) => e.offsetParent).map((e) => e.dataset.pide).sort().join());
ok((await marcadas()) === 'fuma_ni_uno,receta,sudor', `only what the case chose can be pointed at (${await marcadas()})`);
ok((await page.locator('[data-id="hoja"].sorda').count()) === 1 && (await page.locator('[data-id="hoja"] [data-pide]').count()) === 0, 'the sheet, with its vitals, is not a questionnaire');
await page.hover('[data-id="receta"]'); await wait(150); ok(/receta/.test(await page.locator('#repre').innerText()), 'pointing at it shows what the doctor will ask');
await toca('[data-id="receta"]', 'the small prescription');
ok(await hecha('receta'), 'the patient admits it, without having asked about his drugs before');
ok(/receta/.test(await dijo()) && /se me terminaron/i.test(await pacDice()), `asked and answered: ${await dijo()} / ${(await pacDice()).replace(/\n/g, ' ')}`);
ok(!(await modo()), 'it turns itself off after asking'); ok(await ev(() => PAP.get('receta').big), 'the prescription is open on the desk');
await shot('receta');
await wait(2500);
/* ---------- what is seen on him ---------- */
await tecla(); await shot('receta-hecha'); ok((await marcadas()) === 'fuma_ni_uno,sudor', `what was already asked is no longer marked (${await marcadas()})`);
await page.hover('#cuerpoP [data-d="bolsillo"]'); await wait(150); ok(/cigarrillos/i.test(await page.locator('#repre').innerText()), 'the line says what will be asked, about what is seen');
await toca('#cuerpoP [data-d="bolsillo"]', 'the cigarettes in his pocket'); ok(await hecha('fuma_ni_uno') && (await ev(() => G.has('tabaco'))), 'he admits he smokes, without the whole interrogation');
ok(/cigarrillos/i.test(await dijo()) && /alguno a la noche/i.test(await pacDice()), `asked and answered: ${await dijo()} / ${(await pacDice()).replace(/\n/g, ' ')}`);
await wait(2500);
await ev(() => ask('fuma')); await wait(300); ok(!/dejé hace dos/i.test(await pacDice()), `and he does not deny it afterwards (${(await pacDice()).replace(/\n/g, ' ')})`);
await wait(2500);
await tecla(); await toca('#cuerpoP [data-d="frente"]', 'the sweat on his forehead'); ok(await hecha('sudor'), 'the sweat is asked about');
await wait(400); ok(await page.locator('#pide').isDisabled(), 'with nothing left to point at, the key is off');

/* ---------- leaving ---------- */
await abre('silla');
await tecla(); await page.keyboard.press('Escape'); ok(!(await modo()), 'Escape leaves');
await tecla(); await tecla(); ok(!(await modo()), 'pressing it again leaves');
await tecla(); await page.click('#ask'); ok(!(await modo()), 'going to write leaves');
{ const t = await ev(() => G.s.sospecha); await tecla(); await page.click('[data-dx="colico"], [data-dx]'); ok((await ev(() => G.s.sospecha)) === t, 'pointing never marks a diagnosis by accident'); await page.keyboard.press('Escape'); }
ok((await page.locator('.game [data-pide]').count()) === 0 || !(await modo()), 'nothing stays highlighted');

/* ---------- with the result ---------- */
await abre('ecg');
await tecla(); ok((await page.locator('[data-id="res:ecg"][data-pide]').count()) === 0, 'a result is read, not asked to the patient'); await page.keyboard.press('Escape');
await page.click('#tel'); await wait(400); ok(await page.locator('#pide').isDisabled(), 'off while on the phone'); await page.keyboard.press('Escape'); await wait(400);
await page.click('#btnCama'); await page.waitForFunction(() => ui.pos === 'camilla' && !ui.busy); await wait(300);
await tecla(); ok(await modo(), 'it also works with him on the stretcher'); ok(!(await page.locator('#cuerpoP [data-d="frente"]').isVisible()), 'there his body is for examining'); await shot('camilla'); await page.keyboard.press('Escape');

await b.close();
console.log(errs.length ? `FAILED ${errs.length}` : 'all good');
process.exit(errs.length ? 1 : 0);
