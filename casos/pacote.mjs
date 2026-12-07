// One JSON file is a whole case (the "pacote": { formato, caso, conducta, sospechas, charla }).
//   node casos/pacote.mjs confere <arquivo.json>                 check it, the same check the request page runs
//   node casos/pacote.mjs instala <arquivo.json> [--sobrescreve]  check, then write casos/<id>/ as a draft (revision: rascunho)
//   node casos/pacote.mjs exporta <id> [saida.json]                an existing case as one file
//   node casos/pacote.mjs prompt                                   write PROMPT-CASO.md, the ready request for another AI
//   node casos/pacote.mjs novos [relatorio.md]                    check every file in casos/novos/ (what a pull request adds)
// The file may be another AI's whole answer: prose and a code block around the JSON are fine.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFERE, JOGO } from './valida.mjs';
import { piezas, casos } from './arma.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const lee = (p) => JSON.parse(readFileSync(path.join(DIR, p), 'utf8'));
export const base = () => ({ padrao: lee('comun/padrao.json'), formulario: lee('comun/formulario.json'), examen: lee('comun/examen.json'), fuentes: lee('comun/fuentes-formulario.json') });

export function exporta(id) {
  const P = piezas(id, { cru: true });
  return {
    formato: CONFERE.FORMATO,
    caso: P.caso,
    ...(P.conducta ? { conducta: P.conducta } : {}),
    sospechas: P.sospechas,
    ...(P.charla.length ? { charla: P.charla } : {}),
  };
}

export const confere = (entrada) => CONFERE.confere(entrada, base(), JOGO);
export const lePacote = (entrada) => CONFERE.lePacote(entrada);
export const jogavel = (entrada) => CONFERE.jogavel(entrada, base(), JOGO);

/* ---------- casos/novos/<id>.json: a case sent as one file, played as it is (always a draft until someone reviews it) ---------- */
const NOVOS = path.join(DIR, 'novos');
const arquivosNovos = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);
/* the ids already taken by the case folders */
const idsDasPastas = () => new Map(casos().map((pasta) => [lee(`${pasta}/caso.json`).id, pasta]));

/* every file, checked: { arquivo, id, caso (the game's object) | null, erros, avisos } */
function confereCada(dir) {
  const pastas = idsDasPastas(), vistos = new Map();
  return arquivosNovos(dir).map((arquivo) => {
    const r = jogavel(readFileSync(path.join(dir, arquivo), 'utf8'));
    const erros = [...r.erros], id = r.resumo ? r.resumo.id : (r.caso && r.caso.id);
    if (r.pedido) erros.splice(0, erros.length, 'é um pedido de caso (as 16 perguntas), não um caso completo: use o prompt de caso completo (casos/PROMPT-CASO.md)');
    if (id && `${id}.json` !== arquivo) erros.push(`o nome do arquivo tem que ser o id do caso: ${id}.json`);
    if (id && pastas.has(id)) erros.push(`o id "${id}" já existe (casos/${pastas.get(id)}): escolha outro`);
    if (id && vistos.has(id)) erros.push(`o id "${id}" já está em ${vistos.get(id)}`);
    if (id) vistos.set(id, arquivo);
    return { arquivo, id, caso: erros.length ? null : r.caso, erros, avisos: r.avisos, resumo: r.resumo };
  });
}

/* the cases that go into the game; one with a problem stops the build, saying which file */
export function novos(dir = NOVOS) {
  return confereCada(dir).map((x) => {
    if (x.erros.length) throw new Error(`casos/novos/${x.arquivo}:\n- ${x.erros.join('\n- ')}`);
    return { id: x.id, arquivo: x.arquivo, caso: x.caso };
  });
}

/* the same check written for a pull request: one section per file */
export function confereNovos(dir = NOVOS) {
  const todos = confereCada(dir);
  const secoes = todos.map((x) => {
    const s = x.resumo;
    const cab = x.erros.length ? `### ${x.arquivo}: ${x.erros.length} erro(s)` : `### ${x.arquivo}: passou`;
    const corpo = x.erros.length
      ? x.erros.map((e, i) => `${i + 1}. ${e}`).join('\n')
      : [`- ${s.titulo}: ${s.verdad}`, `- paciente: ${s.paciente}; ${s.total} nós`, `- destinos: ${s.destinos.map((d) => `${d.destino} = ${d.veredicto}`).join('; ')}`].join('\n');
    const avisos = x.avisos.length ? '\n\nAvisos:\n' + x.avisos.map((a) => `- ${a}`).join('\n') : '';
    return `${cab}\n\n${corpo}${avisos}`;
  });
  const ok = todos.every((x) => !x.erros.length);
  const topo = !todos.length ? 'Nenhum caso em casos/novos.'
    : ok ? `Os ${todos.length} caso(s) de casos/novos passaram na conferência do jogo. Falta a revisão clínica.`
      : 'A conferência do jogo achou problemas. Corrija cada um (ou cole a lista na IA que fez o caso e peça o JSON inteiro de volta) e suba o arquivo de novo.';
  return { ok, relatorio: ['## Conferência dos casos', topo, ...secoes].join('\n\n') + '\n', casos: todos };
}

const grava = (arquivo, obj) => writeFileSync(arquivo, JSON.stringify(obj, null, 2) + '\n');
export function instala(entrada, { raiz = DIR, sobrescreve = false } = {}) {
  const r = confere(entrada);
  if (r.erros.length) return r;
  const { caso, conducta, sospechas, charla } = r.pecas;
  const pasta = path.join(raiz, caso.id);
  if (path.dirname(pasta) !== path.resolve(raiz)) return { ...r, erros: [`caso.id: "${caso.id}" sairia da pasta dos casos`] };
  if (existsSync(path.join(pasta, 'caso.json')) && !sobrescreve) throw new Error(`o caso "${caso.id}" já existe em ${pasta} (use --sobrescreve para trocar)`);
  mkdirSync(pasta, { recursive: true });
  /* whatever the file says, an installed case is a draft until one person reviews it */
  grava(path.join(pasta, 'caso.json'), { ...caso, revision: 'rascunho' });
  if (conducta) grava(path.join(pasta, 'conducta.json'), conducta);
  grava(path.join(pasta, 'sospechas.json'), sospechas);
  if (charla.length) grava(path.join(pasta, 'charla.json'), { charla });
  return { ...r, pasta };
}

function relata(r) {
  const s = r.resumo;
  if (s) {
    console.log(`${s.titulo} (${s.id}), ${s.revision}`);
    console.log(`  paciente: ${s.paciente}`);
    console.log(`  verdade: ${s.verdad}`);
    console.log(`  nós: ${s.total} (${Object.entries(s.nodos).map(([k, v]) => `${v} ${k}`).join(', ')})`);
    console.log(`  hipótese certa: ${s.hipotese || '(nenhuma)'}; plano certo: ${s.plano || '(nenhum)'}`);
    console.log(`  destinos: ${s.destinos.map((d) => `${d.destino} = ${d.veredicto}`).join('; ')}`);
  }
  for (const a of r.avisos) console.log(`  aviso: ${a}`);
  if (r.erros.length) { console.log(`\n${r.erros.length} problema(s):`); r.erros.forEach((e, i) => console.log(`  ${i + 1}. ${e}`)); }
  else console.log('\nconferido: nada a corrigir');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  const sobrescreve = process.argv.includes('--sobrescreve');
  try {
    if (cmd === 'confere' && a) { const r = confere(readFileSync(a, 'utf8')); relata(r); process.exitCode = r.erros.length ? 1 : 0; }
    else if (cmd === 'instala' && a) {
      const r = instala(readFileSync(a, 'utf8'), { sobrescreve });
      relata(r);
      if (r.pasta) console.log(`instalado em ${r.pasta}\njogar: CASO=${r.pecas.caso.id} node v3/build.mjs`);
      process.exitCode = r.erros.length ? 1 : 0;
    } else if (cmd === 'exporta' && a) {
      const P = exporta(a), saida = b || `${a.replace(/^_/, '')}.pacote.json`;
      grava(saida, P);
      console.log(`escrito ${saida}`);
    } else if (cmd === 'novos') {
      const r = confereNovos();
      console.log(r.relatorio);
      if (a) writeFileSync(a, r.relatorio);
      process.exitCode = r.ok ? 0 : 1;
    } else if (cmd === 'prompt') {
      const { promptCaso } = await import('./prompt-caso.mjs');
      writeFileSync(path.join(DIR, 'PROMPT-CASO.md'), promptCaso().md);
      console.log('escrito PROMPT-CASO.md');
    } else {
      console.log('uso: node casos/pacote.mjs confere|instala <arquivo.json> [--sobrescreve] | exporta <id> [saida.json] | prompt | novos [relatorio.md]');
      process.exitCode = 2;
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
