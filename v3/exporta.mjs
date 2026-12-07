// Our average bodies as OBJ meshes, to be shot beside other people in Blender: node exporta.mjs <out folder> [prefix]
// -> <prefix>_m_nu.obj, <prefix>_m_vestido.obj and the same for f: the bare body, and the same person dressed as the draw dresses her,
// in the mould of a 35-year-old of average build. PROTO picks another build (an older body, say).
// Units of the figure (482 tall), y up, the face towards +z.
import path from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [out, pre = 'nos'] = process.argv.slice(2);
if (!out) throw new Error('usage: node exporta.mjs <out folder> [prefix]');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage();
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(dir, process.env.PROTO || 'prototipo.html')).href, { waitUntil: 'networkidle' });
const objs = await page.evaluate(() => {
  const obj = (partes) => {
    const L = []; let base = 1;
    for (const m of partes) {
      const G = m.G || m.P;
      for (let i = 0; i < m.n; i++) L.push(`v ${G[i * 3].toFixed(2)} ${G[i * 3 + 1].toFixed(2)} ${G[i * 3 + 2].toFixed(2)}`);
      for (let t = 0; t < m.I.length; t += 3) L.push(`f ${m.I[t] + base} ${m.I[t + 1] + base} ${m.I[t + 2] + base}`);
      base += m.n;
    }
    return L.join('\n');
  };
  const hay = (k) => k in CUERPO.PIEZAS, out = {};
  for (const [sexo, semilla] of [['m', 3], ['f', 2]]) {
    let p = null; for (let i = semilla; !p; i++) { const q = SORTEO.crea(i); if (q.sexo === sexo) p = q; }
    p = SORTEO.registra({ ...p, id: `med${sexo}`, edad: 35, cuerpo: { sexo, edad: 35, peso: 0, musculo: 0, barriga: 0, busto: 0.5, piernas: 0, hombros: 0, cuello: 0 } });
    const M = MOLDES[p.id], manos = [...CUERPO.manoDe('suelta', 'I', M), ...CUERPO.manoDe('suelta', 'D', M)], R = ROPA[p.id];
    /* an older build may have no bare arms or legs: then the bare body is what it had */
    const nu = ['desnudo', hay('brazos') ? 'brazos' : null, hay('piernasDesnudas') ? 'piernasDesnudas' : 'pantalonFino', ...FIJAS].filter(Boolean);
    const vestido = [...FIJAS, ...R.P, ...(R.P.includes('pantalonFino') ? [] : ['pantalon'])];
    out[`${sexo}_nu`] = obj([...nu.flatMap((k) => CUERPO.pieza(k, M)), ...manos]);
    out[`${sexo}_vestido`] = obj([...vestido.flatMap((k) => CUERPO.pieza(k, M)), ...manos]);
  }
  return out;
});
for (const [s, t] of Object.entries(objs)) { writeFileSync(path.join(out, `${pre}_${s}.obj`), t); console.log(`${pre}_${s}`, t.length >> 10, 'KB'); }
await b.close();
