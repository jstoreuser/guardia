// Builds the desk version of the prototype: node .agent/guardia/v3/build.mjs
// Reuses the sound, engine and AI of ../v2/src. The case comes from ../casos (CASO=<id>, default ruben), checked before it builds;
// the page also carries the case rules, so the menu can open another case from one JSON file (src/arquivo.js).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { armaCaso, casos } from '../casos/arma.mjs';
import { novos } from '../casos/pacote.mjs';
import { motorSrc } from '../casos/motor-pagina.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(path.join(dir, p), 'utf8');
const padrao = armaCaso(process.env.CASO || 'ruben');
/* the repository's other cases (the case folders and casos/novos), chosen in the menu (src/arquivo.js); one with a problem stops the build */
const outros = [...casos().map((pasta) => armaCaso(pasta)), ...novos(process.env.CASOS_NOVOS || undefined).map((x) => x.caso)].filter((c) => c.id !== padrao.id);
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const caso = json(padrao), repo = json(Object.fromEntries(outros.map((c) => [c.id, c])));
const js = ['src/arquivo.js', 'src/lamina.js', '../v2/src/audio.js', '../v2/src/engine.js', '../v2/src/ia.js',
  'src/base.js', 'src/bed.js', 'src/px/pix.js', 'src/px/huesos.js', 'src/px/medidas.js', 'src/px/molde.js', 'src/px/cuerpo.js', 'src/px/rostros.js', 'src/px/cara.js', 'src/estado.js', 'src/px/gente.js', 'src/px/sorteo.js', 'src/px/sala.js', 'src/px/fondo.js', 'src/px/cosas.js', 'src/px/sellos.js', 'src/px/libro.js', 'src/px/consola.js', 'src/px/papel.js', 'src/desk.js', 'src/scene.js', 'src/papeles.js', 'src/libro.js', 'src/faltas.js', 'src/enfermera.js', 'src/fichas.js', 'src/pregunta.js', 'src/vida.js', 'src/juego.js', 'src/px/camara.js', 'src/tres.js', 'src/elenco.js'].map(read).join('\n').replace('ANIM_PACK)', () => `${read('src/anim.json')})`)
  .replace('const motor = MOTOR_CASO;', () => `const motor = ${motorSrc()};`); // the case rules, for a case opened from a file
// the room's painted signs use the same printed face as the desk
const fuentes = (t) => t.replace(/font-family="(Fraunces|Space Grotesk|Plus Jakarta Sans), (serif|sans-serif)"/g, 'font-family="Jersey 10, sans-serif"');
const html = read('src/page.html')
  .replace('/*@css*/', () => `${read('src/scene.css')}\n${read('src/style.css')}`)
  .replace('/*@caso*/', () => caso)
  .replace('/*@casos*/', () => repo)
  .replace('/*@js*/', () => fuentes(js))
  // the request page only exists next to the game on the site (site.mjs sets PEDIDO)
  .replace(/<a href="pedido\.html"[^>]*>[^<]*<\/a>/, (a) => (process.env.PEDIDO ? a : ''));
for (const u of html.matchAll(/https?:\/\/[^"'\s)]+/g)) if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com|^http:\/\/www\.w3\.org\/2000\/svg/.test(u[0])) throw new Error(`external URL in build: ${u[0]}`);
writeFileSync(path.join(dir, process.env.PROTO || 'prototipo.html'), process.env.ABRE ? html.replace('<html lang="es">', `<html lang="es" data-abre="${process.env.ABRE}">`) : html);
console.log('ok', (html.length / 1024).toFixed(0), 'KB,', 1 + outros.length, 'caso(s)');
