// Checks one case before it reaches the game: valida(piezas('ruben')) → list of problems (empty = ok).
// Every reference has to land somewhere: a flag that is set exists, a node that is opened exists, a study is in the formulario,
// a stamp goes to a service that exists, a reaction or a look is one the 3D patient knows. Messages in Portuguese, for whoever writes cases.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
/* the 3D patient's own contracts: the same files the game loads */
const G = {};
for (const f of ['aspecto.js', 'gestos.js', 'elenco.js']) vm.runInNewContext(`${readFileSync(path.join(DIR, '../visual/cine', f), 'utf8')}\n;globalThis.__ = { ASPECTO: globalThis.ASPECTO, GESTOS: globalThis.GESTOS, ELENCO: typeof ELENCO === 'undefined' ? globalThis.ELENCO : ELENCO };`, G);
const { ASPECTO, GESTOS } = G.__;
/* the pixel patient: what the lots may be told (sorteo.js) and the drawn faces (rostros.js), read from the game's own files */
const V3 = path.join(DIR, '../v3/src/px');
const S = {};
vm.runInNewContext(`${readFileSync(path.join(V3, 'sorteo.js'), 'utf8')}
;globalThis.__ = SORTEO;`, S);
const SORTEO = S.__;
const rb = readFileSync(path.join(V3, 'rostros.js'), 'utf8');
export const ROSTROS = [...rb.slice(rb.indexOf('const RB = {')).matchAll(/^  ([a-z]+): \{$/gm)].map((m) => m[1]);
export const ELENCO = G.__.ELENCO || [];
/* the sex a drawn face is marked with (RB.<face>.sexo), read from its block */
const RB_TXT = rb.slice(rb.indexOf('const RB = {')), RB_AT = [...RB_TXT.matchAll(/^ {2}([a-z]+): \{\r?$/gm)];
export const ROSTRO_SEXO = Object.fromEntries(RB_AT.map((m, i) => [m[1], (RB_TXT.slice(m.index, RB_AT[i + 1] ? RB_AT[i + 1].index : undefined).match(/sexo: '([mf])'/) || [])[1]]).filter(([, s]) => s));

/* the rules themselves live in confere.js, which the request page also runs in the browser; loaded here in this realm */
const CAIXA = {};
new Function('globalThis', readFileSync(path.join(DIR, 'confere.js'), 'utf8'))(CAIXA);
export const CONFERE = CAIXA.CONFERE;
export const { TIPOS, ESTADOS_BASE, CLOSES, BOLSILLOS, SELLOS, SERVICIOS, VEREDICTOS, DERIVACIONES, SENALAR_PACIENTE, ENTRADAS, REVISION } = CONFERE;
/* what the game lends to the rules */
export const JOGO = { ASPECTO, GESTOS, ELENCO, SORTEO, ROSTROS, ROSTRO_SEXO };
export function valida(P) { return CONFERE.valida(P, JOGO); }
