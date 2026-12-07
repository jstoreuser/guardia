// Every case of the repository is in the game: node repo.mjs [WxH].
// Builds out/repo-teste.html with one extra case in a temporary casos/novos (CASOS_NOVOS), then: the menu lists it as a draft,
// choosing it brings the page back with that case, the patient comes in, and the built-in case comes back. Any page error fails.
import path from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { exporta } from '../casos/pacote.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url)), size = process.argv[2] || '1440x780', [width, height] = size.split('x').map(Number);
const novos = mkdtempSync(path.join(tmpdir(), 'guardia-novos-'));
const P = exporta('_prueba');
P.caso.id = 'teste-repo';
writeFileSync(path.join(novos, 'teste-repo.json'), JSON.stringify(P));
execFileSync(process.execPath, [path.join(dir, 'build.mjs')], { env: { ...process.env, PROTO: 'out/repo-teste.html', CASOS_NOVOS: novos, CASO: '' }, stdio: 'inherit' });

const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), errs = [];
const page = await b.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => { errs.push(e.message); console.error('PAGE ERROR', e.stack); });
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) errs.push(t); };
const ev = (f, a) => page.evaluate(f, a);
const menu = async () => { if (!(await ev(() => document.getElementById('menu').open))) await page.click('#menu > summary'); };

await page.goto(pathToFileURL(path.join(dir, 'out', 'repo-teste.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'ruben-iam-inferior', 'starts with the default case');
await menu();
ok(await page.isVisible('#menuIn [data-caso="repo:teste-repo"]'), 'the menu lists the repository\'s other case');
ok(/Caso de prueba \([^)]*rascunho\)/.test(await page.textContent('#menuIn')), 'marked as a draft');

await Promise.all([page.waitForEvent('load'), page.click('#menuIn [data-caso="repo:teste-repo"]')]);
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'teste-repo', 'choosing it brings the page back with that case');
await page.click('#btnProx');
await page.waitForFunction(() => G.s.doneSet.has(CASO.apertura) && libre(), null, { timeout: 60000 });
ok(true, 'the patient comes in and talks');

await menu();
await Promise.all([page.waitForEvent('load'), page.click('#menuIn [data-caso=""]')]);
await page.waitForTimeout(800);
ok(await ev(() => CASO.id) === 'ruben-iam-inferior', 'the default case comes back');

ok(!errs.length, 'no page errors');
await b.close();
process.exit(errs.length ? 1 : 0);
