// A case that came as one file plays in the game: node build.mjs (Rubén), then node arquivo.mjs [WxH].
// The menu opens the file, the game checks it with the case rules (casos/confere.js) and comes back with that case;
// a broken file changes nothing and says why; the built-in case comes back from the same menu. Any page error fails.
import path from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { exporta } from '../casos/pacote.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const tmp = mkdtempSync(path.join(tmpdir(), 'guardia-arquivo-'));
const bom = path.join(tmp, 'prueba.json'), ruim = path.join(tmp, 'quebrado.json');
const P = exporta('_prueba');
writeFileSync(bom, JSON.stringify(P, null, 2));
P.caso.nodos.find((n) => n.id === 'p_inicio').abre = ['p_no_existe'];
writeFileSync(ruim, JSON.stringify(P));

const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), errs = [];
const page = await b.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
const ev = (f, a) => page.evaluate(f, a);
const menu = async () => { if (!(await ev(() => document.getElementById('menu').open))) await page.click('#menu > summary'); };

await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'ruben-iam-inferior', 'starts with the built-in case');

/* a good file: the page comes back with it */
await menu();
await Promise.all([page.waitForEvent('load'), page.setInputFiles('#casoArquivoIn', bom)]);
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'prueba-sintetico', 'the file\'s case is the one in play');
ok(await ev(() => document.title.includes(CASO.paciente.nombre.split(' ')[0])), 'the tab says who the patient is');
await menu();
const txt = await page.textContent('#menuIn');
ok(/rascunho/.test(txt) && txt.includes('Rubén'), 'the menu lists the built-in case and the file\'s, marked as draft');

/* it plays: the patient comes in */
await page.click('#menu > summary');
await page.click('#btnProx');
await page.waitForFunction(() => G.s.doneSet.has(CASO.apertura) && libre(), null, { timeout: 60000 });
ok(true, 'the patient comes in and talks');

/* a broken file: nothing changes, the menu says why */
await menu();
await page.setInputFiles('#casoArquivoIn', ruim);
await page.waitForTimeout(500);
ok(await ev(() => CASO.id) === 'prueba-sintetico', 'a broken file does not replace the case');
ok((await page.textContent('#menuIn')).includes('p_no_existe'), 'and the menu shows the error');

/* back to the built-in case, and the file's case can leave the list */
await menu();
await Promise.all([page.waitForEvent('load'), page.click('#menuIn [data-caso=""]')]);
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'ruben-iam-inferior', 'the built-in case comes back');
await menu();
await page.click('#menuIn [data-tira="prueba-sintetico"]');
ok(!(await page.isVisible('#menuIn [data-caso="prueba-sintetico"]')), 'the file\'s case left the list');

ok(!errs.length, 'no page errors');
await b.close();
process.exit(errs.length ? 1 : 0);
