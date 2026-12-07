// One-off: moves Rubén from caso/ + v2/ruben.*.json into casos/ruben/, folding extra, nodos_extra and alias_extra in. Lossless: arma.mjs must give the same case as v2/build.mjs did.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)), R = (p) => JSON.parse(readFileSync(path.join(dir, p), 'utf8')), W = (p, o) => writeFileSync(path.join(dir, p), JSON.stringify(o, null, 2) + '\n');
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const fill = (b, e) => { if (!isObj(b) || !isObj(e)) return b ?? e; const o = { ...b }; for (const [k, v] of Object.entries(e)) o[k] = k in b ? fill(b[k], v) : v; return o; };
const caso = R('../caso/ruben.json'), { nodos_extra: nx = {}, _nota: _n, ...extra } = R('../v2/ruben.extra.json'), { alias_extra: ax, charla } = R('../v2/ruben.charla.json');
const m = fill(caso, extra);
m.nodos = caso.nodos.map((n) => { const o = fill(n, nx[n.id] ?? {}); if (ax[n.id]) o.alias = [...(o.alias || []), ...ax[n.id]]; return o; });
W('ruben/caso.json', m);
W('ruben/charla.json', { charla });
copyFileSync(path.join(dir, '../caso/ruben.conducta.json'), path.join(dir, 'ruben/conducta.json'));
copyFileSync(path.join(dir, '../caso/sospechas.json'), path.join(dir, 'ruben/sospechas.json'));
copyFileSync(path.join(dir, '../caso/formulario.json'), path.join(dir, 'comun/formulario.json'));
copyFileSync(path.join(dir, '../caso/fuentes-formulario.json'), path.join(dir, 'comun/fuentes-formulario.json'));
console.log('ok', m.nodos.length, 'nodos');
