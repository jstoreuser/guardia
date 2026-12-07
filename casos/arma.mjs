// Puts one case together for the game: armaCaso('ruben') → the CASO object the game reads.
// A case is a folder casos/<id>/ (caso.json, conducta.json, sospechas.json, charla.json); casos/comun/ is the same for every case.
// Everything is checked first (valida.mjs): a case with a problem does not build, and the error says where.
// What only the authors need (sources, notes) stays out of what the game gets.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFERE, JOGO } from './valida.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const lee = (p) => JSON.parse(readFileSync(path.join(DIR, p), 'utf8'));
const opcional = (p, vacio) => (existsSync(path.join(DIR, p)) ? lee(p) : vacio);

export const casos = () => readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'comun' && !d.name.startsWith('_') && existsSync(path.join(DIR, d.name, 'caso.json'))).map((d) => d.name);

/* what every case inherits (comun/padrao.json): the case wins field by field, and a default node or line goes in only
   when the case has none with that id */
const PADRAO = lee('comun/padrao.json');
export const completa = (caso, charla) => CONFERE.completa(caso, charla, PADRAO);

/* the pieces, with what every case inherits: what valida() checks. { cru: true } gives them as written */
export function piezas(id, { cru = false } = {}) {
  if (!existsSync(path.join(DIR, id, 'caso.json'))) throw new Error(`no existe el caso "${id}" (casos: ${casos().join(', ')})`);
  const caso0 = lee(`${id}/caso.json`), charla0 = opcional(`${id}/charla.json`, { charla: [] }).charla;
  const { caso, charla } = cru ? { caso: caso0, charla: charla0 } : completa(caso0, charla0);
  return {
    id,
    caso,
    conducta: opcional(`${id}/conducta.json`, null),
    sospechas: opcional(`${id}/sospechas.json`, { sospechas: [] }),
    charla,
    formulario: lee('comun/formulario.json'),
    fuentes: lee('comun/fuentes-formulario.json'),
    examen: lee('comun/examen.json'),
  };
}

/* checked first: a case with a problem does not build, and the error says where (the rules: confere.js, arma) */
export const armaCaso = (id) => CONFERE.arma(piezas(id), JOGO);
