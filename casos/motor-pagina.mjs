// The case check as browser code, for a page that runs it without Node: the request page and the game.
// motorSrc() is a JS expression, () => ({ confere, jogo, base }): confere.js and the game files it leans on, each in its
// own function with a private globalThis, and the shared data (padrao, formulario, examen; the formulario's sources stay in Node).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { base } from './pacote.mjs';
import { ROSTROS, ROSTRO_SEXO } from './valida.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const fonte = (f) => {
  const t = readFileSync(path.join(DIR, f), 'utf8');
  if (/<\/script|<!--/i.test(t)) throw new Error(`${f} não pode entrar num <script> da página`);
  return t;
};
const json = (o) => JSON.stringify(o).replace(/</g, '\u003c');

export function motorSrc() {
  const B = base();
  delete B.fuentes;
  return `() => ({
confere: (function (globalThis) {\n${fonte('confere.js')}\nreturn globalThis.CONFERE; })({}),
jogo: {
ASPECTO: (function (globalThis) {\n${fonte('../visual/cine/aspecto.js')}\nreturn globalThis.ASPECTO; })({}),
GESTOS: (function (globalThis) {\n${fonte('../visual/cine/gestos.js')}\nreturn globalThis.GESTOS; })({}),
ELENCO: (function (globalThis) {\n${fonte('../visual/cine/elenco.js')}\nreturn ELENCO; })({}),
SORTEO: (function (globalThis) {\n${fonte('../v3/src/px/sorteo.js')}\nreturn SORTEO; })({}),
ROSTROS: ${json(ROSTROS)},
ROSTRO_SEXO: ${json(ROSTRO_SEXO)},
},
base: ${json(B)},
})`;
}
