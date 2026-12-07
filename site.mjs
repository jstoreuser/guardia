// Builds the public site into _site/ (GitHub Pages serves it): node site.mjs
//   index.html   the game, with every case of the repository (case folders and casos/novos)
//   pedido.html  the case request page: the ready prompt for another AI, and the same check the game runs
//   the prebuilt files the game loads (estaticos/: the 3D window and its clips) and the two 3D contracts (visual/cine)
//   m/<id>.json  each character's model from modelos/<id>.glb, in the wrapper the 3D window reads ({ glb: base64 })
// A case with a problem stops the build, saying which file and what.
import { cpSync, mkdirSync, rmSync, copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const R = path.dirname(fileURLToPath(import.meta.url)), S = path.join(R, '_site');
const roda = (script, env) => execFileSync(process.execPath, [path.join(R, script)], { env: { ...process.env, ...env }, stdio: 'inherit' });

rmSync(S, { recursive: true, force: true });
mkdirSync(S);
roda('v3/build.mjs', { PROTO: path.relative(path.join(R, 'v3'), path.join(S, 'index.html')), CASO: '', PEDIDO: '1' });
roda('casos/ficha-curta-html.mjs', { GUARDIA_JOGO: 'index.html', FICHA_SAIDA: path.join(S, 'pedido.html') });
cpSync(path.join(R, 'estaticos'), S, { recursive: true });
for (const f of ['aspecto.js', 'gestos.js']) copyFileSync(path.join(R, 'visual', 'cine', f), path.join(S, f));
copyFileSync(path.join(R, 'casos', 'PROMPT-CASO.md'), path.join(S, 'prompt-caso.md'));
mkdirSync(path.join(S, 'm'), { recursive: true });
const modelos = readdirSync(path.join(R, 'modelos')).filter((f) => f.endsWith('.glb'));
for (const f of modelos) writeFileSync(path.join(S, 'm', f.replace(/\.glb$/, '.json')), JSON.stringify({ glb: readFileSync(path.join(R, 'modelos', f)).toString('base64') }));
console.log(modelos.length, 'personagens');
console.log('site em', S);
