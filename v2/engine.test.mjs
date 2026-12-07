// The clock shared by the doctor and Marta. Run from the repo root: node --test .agent/guardia/v2/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.join(dir, 'src/engine.js'), 'utf8');
const createEngine = new Function(`${src}\nreturn createEngine;`)();
const html = readFileSync(path.join(dir, 'prototipo.html'), 'utf8');
const raw = html.match(/<script type="application\/json" id="caso">([\s\S]*?)<\/script>/)[1];
const nuevo = () => { const G = createEngine(JSON.parse(raw)); G.run('inicio'); G.run('a_camilla'); return G; };
const conEcg = () => { const G = nuevo(); G.firmar(['ecg']); while (!G.has('ecg')) G.wait(); G.notePaper(G.s.papers.find((p) => p.id === 'ecg')); return G; };
const at = (G, id) => G.s.orden.find((o) => o.pres === id);

test('signing the sheet costs one minute and does nothing by itself: Marta works while the clock runs', () => {
  const G = nuevo(), t = G.s.t;
  const r = G.firmar(['ecg', 'glucemia']);
  assert.equal(G.s.t, t + 1);
  assert.equal(r.encargadas.length, 2);
  assert.equal(G.has('ecg'), false);
  assert.equal(at(G, 'ecg').estado, 'haciendo');
  assert.equal(at(G, 'glucemia').estado, 'espera');
});

test('she does one thing at a time, in the order of the sheet, and the questions asked meanwhile are free time', () => {
  const G = nuevo();
  G.firmar(['ecg', 'glucemia']);
  const t = G.s.t, seen = [];
  for (const q of ['cuando', 'donde', 'como', 'calma', 'sudor']) seen.push(...G.run(q).arrivals.map((e) => `${e.node.id}@${e.t - t}`));
  assert.deepEqual(seen, ['ecg@5']);
  assert.equal(G.s.flagAt.ecg, t + 5);
  assert.deepEqual(G.run('aire').arrivals.map((e) => e.node.id), ['hgt']);
});

test('an action longer than a task finishes several, each with its own time', () => {
  const G = nuevo();
  G.firmar(['glucemia', 'via_colocar']);
  const t = G.s.t;
  const ev = G.run('ex_pulsos').arrivals;
  assert.deepEqual(ev.map((e) => [e.node.id, e.t - t]), [['hgt', 1], ['via', 3]]);
});

test('waiting jumps to the next thing and is counted as time without doing anything', () => {
  const G = nuevo();
  G.firmar(['ecg']);
  const t = G.s.t, ev = G.wait();
  assert.equal(G.s.t, t + 5);
  assert.equal(ev[0].kind, 'hecho');
  assert.equal(ev[0].paper.id, 'ecg');
  assert.equal(G.s.esperado, 5);
});

test('a study with a delay frees Marta when the sample is taken; the result arrives later', () => {
  const G = nuevo();
  G.firmar(['troponina', 'glucemia']);
  const t = G.s.t;
  assert.equal(G.wait()[0].pending.at, t + 42);
  assert.equal(at(G, 'troponina').estado, 'laboratorio');
  assert.equal(G.wait()[0].node.id, 'hgt');
  const last = G.wait()[0];
  assert.equal(last.kind, 'llega');
  assert.equal(last.paper.id, 'lab');
  assert.equal(G.s.t, t + 42);
});

test('a drug is given in a minute and its effect comes later, while she goes on with the next one', () => {
  const G = conEcg();
  G.firmar(['via_colocar', 'morfina_2', 'aas_300']);
  const t = G.s.t, ev = [];
  while (G.proximo() != null) ev.push(...G.wait());
  assert.deepEqual(ev.map((e) => [e.kind, e.node.base || e.node.id, e.t - t]), [['hecho', 'via', 2], ['hecho', 'morfina', 3], ['hecho', 'aas', 4], ['efecto', 'morfina', 7]]);
});

test('an intravenous drug without a line makes her place the line first', () => {
  const G = conEcg();
  G.firmar(['morfina_2']);
  assert.deepEqual(G.s.orden.map((o) => o.pres), ['ecg', 'via_colocar', 'morfina_2']);
  while (!G.has('via')) G.wait();
  G.firmar(['tramadol_50']);
  assert.equal(G.s.orden.filter((o) => o.pres === 'via_colocar').length, 1);
});

test('what she refuses does not stop the rest of the sheet, and the same reason is said once', () => {
  const G = nuevo();
  const r = G.firmar(['ecg', 'ketorolac_ev', 'aas_300']);
  assert.equal(r.encargadas.length, 1);
  assert.equal(r.frenadas.length, 1);
  assert.deepEqual(r.frenadas[0].labels.length, 2);
  assert.doesNotMatch(r.frenadas[0].say, /infarto|coronari/i);
  assert.equal(at(G, 'ketorolac_ev').estado, 'frenada');
  assert.equal(G.s.orden.some((o) => o.pres === 'via_colocar'), false);
});

test('the same thing is not ordered twice, and a refused drug can be ordered again later', () => {
  const G = nuevo();
  G.firmar(['ecg', 'aas_300']);
  assert.equal(G.firmar(['ecg']).encargadas.length, 0);
  while (!G.has('ecg')) G.wait();
  G.notePaper(G.s.papers.find((p) => p.id === 'ecg'));
  assert.equal(G.firmar(['aas_300']).encargadas.length, 1);
  assert.equal(G.s.orden.filter((o) => o.pres === 'aas_300').length, 1);
});

test('before the patient leaves she finishes what she has in hand, without waiting for the laboratory', () => {
  const G = conEcg();
  G.firmar(['troponina', 'aas_300', 'via_colocar']);
  G.terminar();
  assert.ok(G.has('aas') && G.has('via'));
  assert.equal(G.s.papers.some((p) => p.id === 'lab'), false);
});

test('the clock runs by itself only while something is in progress, and it brings everything in without waiting by hand', () => {
  const G = nuevo();
  assert.equal(G.enMarcha(), false);
  G.firmar(['ecg', 'troponina']);
  const seen = [];
  for (let i = 0; G.enMarcha() && i < 200; i++) seen.push(...G.avanzar(1).map((e) => `${e.kind}:${e.node.id}`));
  assert.ok(seen.includes('hecho:ecg') && seen.includes('llega:lab'));
  assert.equal(G.s.esperado, 0);
  assert.equal(G.enMarcha(), false);
});
