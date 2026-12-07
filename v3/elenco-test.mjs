// The owner's screen: choose a character, play every clip, drop a real pack and a broken file. node elenco-test.mjs
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), out = (n) => path.join(dir, 'out', n);
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage({ viewport: { width: 1440, height: 780 } }), errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const ok = (c, t) => { console.log(c ? 'ok ' : 'BAD', t); if (!c) process.exitCode = 1; };
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#silla`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('#menu summary'); await page.click('[data-elenco]');
await page.waitForTimeout(500);
/* the case sheet rules who may play the patient: the same sex and age, and only the drawn faces that fit it */
const regla = await page.evaluate(() => { const P = CASO.paciente, ids = [...document.querySelectorAll('[data-cara]')].map((x) => x.dataset.cara), sx = (k) => RB[k].sexo || (RB[k].tez ? null : undefined);
  const sorteados = ids.filter((k) => /^s\d/.test(k)), mal = sorteados.map((k) => MOLDES[k] ? null : k).filter(Boolean);
  return { edad: P.edad, ids, sorteados: sorteados.length, gente: sorteados.map((k) => ELENCO.quien(k)).map((q) => [q.sexo, q.edad, q.nombre]), perros: ids.filter((k) => RB[k].especie === 'perro'), mujeres: ids.filter((k) => RB[k].sexo === 'f'), sinRegistrar: mal }; });
ok(regla.sorteados === 24 && regla.gente.every(([sx, e, n]) => sx === 'm' && e === regla.edad && n === 'Rubén A.'), `every drawn candidate is a man of ${regla.edad} called Rubén A. (${JSON.stringify(regla.gente.slice(0, 3))}...)`);
ok(!regla.mujeres.length, 'no woman among the drawn faces offered');
await page.click('[data-sortea]'); await page.waitForTimeout(300);
ok(await page.evaluate(() => [...document.querySelectorAll('[data-cara]')].filter((x) => /^s\d/.test(x.dataset.cara)).every((x) => { const q = ELENCO.quien(x.dataset.cara); return q.sexo === 'm' && q.edad === CASO.paciente.edad; })), 'drawing others keeps to the sheet');
for (const k of await page.$$eval('[data-cara]', (l) => l.map((x) => x.dataset.cara))) { await page.click(`[data-cara="${k}"]`); await page.waitForTimeout(150); ok(await page.evaluate((v) => RBV === v && localStorage.getItem(`guardia-cara:${CASO.id}`) === v, k), `choose ${k}`); }
for (const k of await page.$$eval('#elencoClips [data-clip]', (l) => l.map((x) => x.dataset.clip))) { await page.click(`#elencoClips [data-clip="${k}"]`); await page.waitForTimeout(220); }
ok(!errs.length, `clips of the game play ${errs}`);
await page.setInputFiles('#elencoSuelta input', path.join(dir, '../../anim-dl/UAL1_Standard.glb'));
await page.waitForTimeout(1500);
ok((await page.$$('.elenco__propios button')).length === 43, 'the free pack brings 43 clips');
await page.click('[data-huesos]');
const shots = [];
for (const n of ['Jog_Fwd_Loop', 'Death01', 'Fixing_Kneeling', 'Dance_Loop', 'PickUp_Table', 'Driving_Loop', 'Roll', 'Idle_Torch_Loop']) {
  await page.click(`.elenco__propios button:text-is("${n}")`);
  await page.waitForTimeout(900);
  shots.push((await page.locator('#elencoCv').screenshot()).toString('base64'));
}
await page.screenshot({ path: out('el-pack.png') });
writeFileSync(out('roto.glb'), 'nope');
await page.setInputFiles('#elencoSuelta input', out('roto.glb'));
await page.waitForTimeout(300);
console.log('broken file says:', await page.textContent('.elenco__mal'));
writeFileSync(out('x.fbx'), 'nope');
await page.setInputFiles('#elencoSuelta input', out('x.fbx'));
await page.waitForTimeout(300);
ok(/Blender/.test(await page.textContent('.elenco__mal')), 'an FBX says what to do');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
ok(await page.isHidden('#elenco'), 'Escape closes it');
const elegido = await page.evaluate(() => RBV);
await page.evaluate(() => { RBV = 'chofer'; });
await page.reload({ waitUntil: 'networkidle' });
ok(elegido !== 'chofer' && await page.evaluate((v) => RBV === v, elegido), 'the choice is remembered');
ok(!errs.length, `no errors ${errs.join(' | ')}`);
await page.setContent(`<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px">${shots.map((s) => `<img style="width:345px" src="data:image/png;base64,${s}">`).join('')}`);
await page.setViewportSize({ width: 1410, height: 1130 });
await page.screenshot({ path: out('el-clips.png') });
await b.close();
