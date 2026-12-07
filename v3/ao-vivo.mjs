// Checks the published site (GitHub Pages): the game, the request page and the 3D files load.
//   node v3/ao-vivo.mjs [base url]
import { chromium } from 'playwright';
import { ELENCO } from '../casos/valida.mjs';

const base = (process.argv[2] || 'https://jstoreuser.github.io/guardia/').replace(/\/?$/, '/');
const browser = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const erros = [], falhas = [];
page.on('pageerror', (e) => erros.push(String(e)));
page.on('response', (r) => { if (r.status() >= 400) falhas.push(`${r.status()} ${r.url()}`); });

let ruim = 0;
const ok = (cond, msg) => { console.log(cond ? 'ok  ' : 'FALHA', msg); if (!cond) ruim++; };

await page.goto(base, { waitUntil: 'networkidle' });
ok(await page.locator('#caso').count() === 1, 'jogo: index.html tem o caso embutido');
ok(/Rub[eé]n/.test(await page.title()) || (await page.title()).length > 0, `jogo: título "${await page.title()}"`);
await page.screenshot({ path: 'out/ao-vivo-jogo.png' });

for (const f of ['aspecto.js', 'gestos.js', 'cine.js', 'm/clips.json', 'prompt-caso.md', 'licencas.txt']) {
  const r = await page.request.get(base + f);
  ok(r.ok(), `arquivo ${f} (${r.status()})`);
}

const semModelo = [];
for (const e of ELENCO) { const r = await page.request.head(`${base}m/${e.id}.json`); if (!r.ok()) semModelo.push(`${e.id} ${r.status()}`); }
ok(semModelo.length === 0, `os ${ELENCO.length} personagens têm modelo ${semModelo.join(', ')}`);

await page.goto(base + 'pedido.html', { waitUntil: 'networkidle' });
ok(await page.locator('#conferir').count() === 1, 'pedido: seção de conferir caso');
ok(await page.evaluate(() => typeof (window.fichaGuardia && window.fichaGuardia.conferirCaso)) === 'function', 'pedido: conferirCaso existe');
await page.screenshot({ path: 'out/ao-vivo-pedido.png' });

ok(erros.length === 0, `sem erro de página ${erros.join(' | ')}`);
ok(falhas.length === 0, `sem resposta 4xx/5xx ${falhas.join(' | ')}`);
await browser.close();
process.exit(ruim ? 1 : 0);
