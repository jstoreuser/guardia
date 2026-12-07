// node --test casos/  — what a case can make the engine do: the patient changes with treatment and with time
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { armaCaso } from './arma.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const createEngine = new Function(`${readFileSync(path.join(dir, '../v2/src/engine.js'), 'utf8')}\nreturn createEngine;`)();
const nodo = (C, id) => C.nodos.find((n) => n.id === id);
const presDe = (G, node) => [...G.presById.values()].find((p) => p.node === node || p.node.startsWith(`${node}:`)).id;
const abre = (C) => { const G = createEngine(C); G.run('inicio'); G.run(C.camilla.accion); return G; };

test('the patient starts in the state the case gives', () => {
  const G = createEngine(armaCaso('ruben'));
  assert.equal(G.s.estado, 'dolor');
});

test('an action with estado moves him when it is done', () => {
  const C = armaCaso('ruben');
  nodo(C, C.camilla.accion).estado = 'bien';
  const G = abre(C);
  assert.equal(G.s.estado, 'bien');
});

test('a treatment with estado moves him when its effect lands, not when it is given', () => {
  const C = armaCaso('ruben');
  nodo(C, 'omeprazol').estado = 'bien';
  const G = abre(C);
  const r = G.firmar([presDe(G, 'omeprazol')]);
  assert.equal(r.frenadas.length, 0, JSON.stringify(r.frenadas));
  assert.equal(G.s.estado, 'dolor');
  const evs = [];
  while (G.enMarcha()) evs.push(...G.wait());
  assert.equal(G.s.estado, 'bien');
  assert.ok(evs.some((e) => e.kind === 'efecto' && e.estado === 'bien'));
});

test('with time he gets worse, unless what the case names was done first', () => {
  const C = armaCaso('ruben');
  C.evolucion = [{ min: 20, estado: 'grave', salvo: ['omeprazol'], dice: 'Me aprieta más, doctor.' }];
  const G = abre(C);
  let evs = [];
  while (G.s.t < G.start + 25) evs.push(...G.avanzar(1));
  assert.equal(G.s.estado, 'grave');
  const e = evs.find((x) => x.kind === 'estado');
  assert.equal(e.estado, 'grave');
  assert.equal(e.dice, 'Me aprieta más, doctor.');

  const H = abre(C);
  H.firmar([presDe(H, 'omeprazol')]);
  evs = [];
  while (H.s.t < H.start + 25) evs.push(...H.avanzar(1));
  assert.equal(H.s.estado, 'dolor');
  assert.ok(!evs.some((x) => x.kind === 'estado'));
});

test('the worsening does not make the clock run by itself', () => {
  const C = armaCaso('ruben');
  C.evolucion = [{ min: 20, estado: 'grave' }];
  const G = abre(C);
  assert.equal(G.enMarcha(), false);
});

test('reset puts him back as he came in', () => {
  const C = armaCaso('ruben');
  nodo(C, C.camilla.accion).estado = 'bien';
  const G = abre(C);
  G.reset();
  assert.equal(G.s.estado, 'dolor');
});
