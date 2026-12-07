// node --test casos/  — one JSON file is a whole case: checked (the same check the request page runs) and installed as a draft
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { exporta, confere, instala, lePacote, jogavel, novos, confereNovos } from './pacote.mjs';
import { armaCaso } from './arma.mjs';

const ruben = () => structuredClone(exporta('ruben'));
const prueba = () => structuredClone(exporta('_prueba'));

test('a case exported as one file passes the check as it is', () => {
  for (const P of [ruben(), prueba()]) {
    const r = confere(P);
    assert.deepEqual(r.erros, [], `${P.caso.id}: ${r.erros.join('\n')}`);
    assert.equal(P.formato, 'guardia-caso/1');
  }
  const r = confere(ruben());
  assert.equal(r.resumo.id, 'ruben-iam-inferior');
  assert.ok(r.resumo.nodos.pregunta > 10);
  assert.ok(r.resumo.destinos.some((d) => d.veredicto === 'bien'));
});

test('the answer of another AI is read with prose around it and a code block', () => {
  const txt = 'Claro, aquí está:\n\n```json\n' + JSON.stringify(prueba(), null, 2) + '\n```\nSi querés, hago otro.';
  const P = lePacote(txt);
  assert.equal(P.caso.id, 'prueba-sintetico');
  assert.deepEqual(confere(txt).erros, []);
  assert.throws(() => lePacote('no tengo nada'), /JSON/);
});

test('a broken reference says where it is', () => {
  const P = prueba();
  P.caso.nodos.find((n) => n.id === 'p_inicio').abre = ['p_no_existe'];
  delete P.sospechas;
  const e = confere(P).erros.join('\n');
  assert.match(e, /nodos\.p_inicio\.abre: nó "p_no_existe" não existe/);
  assert.match(e, /sospechas/);
});

test('emoji and a case with no right destination do not pass', () => {
  const P = prueba();
  P.caso.nodos[0].r[0].t = 'Me duele acá 😣';
  for (const d of Object.values(P.caso.destinos)) if (d.veredicto === 'bien') d.veredicto = 'con faltas';
  const e = confere(P).erros.join('\n');
  assert.match(e, /emoji/);
  assert.match(e, /nenhum destino com veredicto "bien"/);
});

test('what can be deduced is filled in: the guard sheet from the triage, the measures from the flags', () => {
  const P = prueba();
  delete P.caso.papeles_iniciales; delete P.caso.medidas;
  const r = confere(P);
  assert.deepEqual(r.erros, []);
  const hoja = r.pecas.caso.papeles_iniciales.find((p) => p.id === 'hoja');
  assert.equal(hoja.campos.motivo, P.caso.triage.motivo);
  assert.ok(r.pecas.caso.medidas.some((m) => m.id === 'datos' && m.de.includes('f_a')));
  assert.ok(r.pecas.caso.medidas.some((m) => m.id === 'puerta_ecg_hecho'));
});

test('the 16-question request is recognised and sent the right way', () => {
  const pedido = [{ q1: 'Angina instável', q4_nome: 'Marcelo R.', q4_idade: 62, q15_dest_alta: 'error grave' }];
  const e = confere(JSON.stringify(pedido)).erros.join('\n');
  assert.match(e, /pedido de caso \(as 16 perguntas\)/);
});

test('the ready prompt lists what the check accepts, and its example passes', async () => {
  const { promptCaso } = await import('./prompt-caso.mjs');
  const t = promptCaso().texto;
  const lee = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
  for (const id of Object.keys(lee('./comun/examen.json').maniobras)) assert.ok(t.includes(id), `exame ${id}`);
  for (const g of lee('./comun/formulario.json').estudios) for (const i of g.items) assert.ok(t.includes(i.id), `estudo ${i.id}`);
  for (const s of ['coronaria', 'clinica', 'cirugia', 'terapia', 'error grave', 'guardia-caso/1']) assert.ok(t.includes(s), s);
  assert.match(t, /Que doença ou situação você quer\?/);
  assert.deepEqual(confere(t).erros, []);
});

test('a stamp with no destination is pointed out', () => {
  const P = prueba();
  const r = confere(P);
  assert.ok(r.avisos.some((a) => a.includes('pase a coronaria')));
  assert.ok(!r.avisos.some((a) => a.includes('pase a clinica')));
});

test('install writes a draft folder the game reads, and never overwrites without being told', () => {
  const raiz = mkdtempSync(path.join(tmpdir(), 'guardia-'));
  try {
    const P = prueba();
    P.caso.id = 'prueba-instalada';
    const r = instala(P, { raiz });
    assert.deepEqual(r.erros, []);
    const pasta = path.join(raiz, 'prueba-instalada');
    const caso = JSON.parse(readFileSync(path.join(pasta, 'caso.json'), 'utf8'));
    assert.equal(caso.revision, 'rascunho');
    assert.ok(existsSync(path.join(pasta, 'conducta.json')) && existsSync(path.join(pasta, 'sospechas.json')));
    assert.throws(() => instala(P, { raiz }), /já existe/);
    assert.deepEqual(instala(P, { raiz, sobrescreve: true }).erros, []);
    const mal = prueba(); mal.caso.id = '../fora';
    assert.match(instala(mal, { raiz }).erros.join('\n'), /caso\.id/);
    assert.ok(!existsSync(path.join(raiz, '..', 'fora')));
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test('a valid file becomes the very object the game is built with', () => {
  for (const [id, P] of [['ruben', ruben()], ['_prueba', prueba()]]) {
    const r = jogavel(JSON.stringify(P));
    assert.deepEqual(r.erros, []);
    assert.deepEqual(r.caso, armaCaso(id), id);
  }
});

test('a file with a problem gives no game object', () => {
  const P = prueba();
  P.caso.nodos.find((n) => n.id === 'p_inicio').abre = ['p_no_existe'];
  const r = jogavel(P);
  assert.equal(r.caso, null);
  assert.ok(r.erros.length);
});

test('cases sent as one file live in casos/novos and build like the others', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'novos-'));
  const P = prueba(); P.caso.id = 'teste-novo';
  writeFileSync(path.join(dir, 'teste-novo.json'), JSON.stringify(P));
  const r = novos(dir);
  assert.deepEqual(r.map((x) => x.id), ['teste-novo']);
  assert.equal(r[0].caso.paciente.nombre, P.caso.paciente.nombre);
  assert.deepEqual(novos(path.join(dir, 'nao-existe')), []);
  rmSync(dir, { recursive: true });
});

test('the check of casos/novos says what is wrong with each file, in a report for the pull request', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'novos-'));
  const P = prueba(); P.caso.id = 'teste-bom';
  writeFileSync(path.join(dir, 'teste-bom.json'), JSON.stringify(P));
  const Q = prueba(); Q.caso.id = 'outro-nome';
  writeFileSync(path.join(dir, 'nome-errado.json'), JSON.stringify(Q));
  const R = prueba(); R.caso.id = 'teste-quebrado'; R.caso.nodos.find((n) => n.id === 'p_inicio').abre = ['p_no_existe'];
  writeFileSync(path.join(dir, 'teste-quebrado.json'), JSON.stringify(R));
  const S = prueba(); S.caso.id = 'ruben-iam-inferior';
  writeFileSync(path.join(dir, 'ruben-iam-inferior.json'), JSON.stringify(S));
  const r = confereNovos(dir);
  assert.equal(r.ok, false);
  assert.match(r.relatorio, /teste-bom\.json.*passou/);
  assert.match(r.relatorio, /nome-errado\.json[\s\S]*outro-nome\.json/);
  assert.match(r.relatorio, /teste-quebrado\.json[\s\S]*p_no_existe/);
  assert.match(r.relatorio, /ruben-iam-inferior\.json[\s\S]*já existe/);
  rmSync(dir, { recursive: true });
  const vazio = mkdtempSync(path.join(tmpdir(), 'novos-'));
  assert.equal(confereNovos(vazio).ok, true);
  rmSync(vazio, { recursive: true });
});
