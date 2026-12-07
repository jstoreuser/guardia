// What the case says reaches the screen: he gets worse with time, and the stamps are the case's services. node evolucion.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) process.exitCode = 1; };
/* the Rubén, with a worsening at 20 minutes and a fifth service */
const html = readFileSync(path.join(dir, 'prototipo.html'), 'utf8').replace(/(<script type="application\/json" id="caso">)([\s\S]*?)(<\/script>)/, (m, a, j, b) => {
  const c = JSON.parse(j);
  c.evolucion = [{ min: 20, estado: 'grave', salvo: ['nitro'], dice: 'Me aprieta más, doctor.' }];
  c.sellos.pase.servicios.push({ id: 'guardia', label: 'Guardia de trauma' });
  return a + JSON.stringify(c) + b;
});
const file = path.join(dir, 'out', '_evol.html');
writeFileSync(file, html);
const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), page = await b.newPage({ viewport: { width: 1440, height: 780 } });
page.on('pageerror', (e) => ok(false, e.stack));
await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
ok(await page.evaluate(() => [...document.querySelectorAll('#barra .sello')].map((s) => s.dataset.sello).join(',')) === 'alta,observacion,clinica,cirugia,coronaria,terapia,guardia', 'the stamps are the case\'s: alta, observación and its five services');
ok(await page.evaluate(() => ESTADO.id === 'dolor'), 'he comes in as the case says');
const dicho = await page.evaluate(() => { const evs = G.avanzar(25); llegan(evs); render(); return evs.some((e) => e.kind === 'estado'); });
ok(dicho, 'at 25 minutes the worsening happens');
ok(await page.evaluate(() => ESTADO.id === 'grave' && ESTADO.hoy.palido === 2), 'and the screen follows: grave, pallor 2');
ok(await page.evaluate(() => /Me aprieta más/.test(document.getElementById('bPac').textContent)), 'he says so');
await page.evaluate(() => BARRA.mover(true, true));
await page.waitForTimeout(700);
const caixas = await page.evaluate(() => [...document.querySelectorAll('#barra .sello')].map((s) => s.getBoundingClientRect()).map((r) => [r.left, r.right]));
ok(caixas.every((c, i) => !i || c[0] - caixas[i - 1][0] >= 0.9 * (c[1] - c[0])), 'seven stamps side by side: the drawn plates do not touch');
await page.screenshot({ path: path.join(dir, 'out', 'evolucion.png') });
await b.close();
