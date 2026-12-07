// node --test casos/  — what every case inherits (comun/padrao.json) and how the case wins over it
import test from 'node:test';
import assert from 'node:assert/strict';
import { completa, piezas } from './arma.mjs';
import { valida } from './valida.mjs';

const cru = () => structuredClone(piezas('ruben', { cru: true }));

test('a case that says nothing of the nurse, the stretcher or the boss gets the usual ones', () => {
  const P = cru();
  for (const k of ['enfermera', 'camilla', 'requiere_msg', 'zonas', 'herramientas', 'no_terminal']) delete P.caso[k];
  delete P.caso.jefe.entra; delete P.caso.paciente.desvios;
  P.caso.nodos = P.caso.nodos.filter((n) => n.id !== 'a_camilla');
  const { caso } = completa(P.caso, P.charla);
  assert.equal(caso.enfermera.nombre, 'Marta');
  assert.equal(caso.camilla.accion, 'a_camilla');
  assert.equal(caso.jefe.entra, 'A ver, contame.');
  assert.ok(caso.paciente.desvios.length >= 3);
  assert.equal(caso.nodos.filter((n) => n.id === 'a_camilla').length, 1);
  assert.deepEqual(valida({ ...P, caso }), []);
});

test('what the case writes wins, field by field', () => {
  const P = cru();
  const { caso, charla } = completa(P.caso, P.charla);
  assert.equal(caso.jefe.aprueba, P.caso.jefe.aprueba);
  assert.equal(caso.paciente.nombre, P.caso.paciente.nombre);
  assert.deepEqual(caso.paciente.desvios, P.caso.paciente.desvios);
  assert.equal(caso.nodos.find((n) => n.id === 'a_camilla').r[0].t, P.caso.nodos.find((n) => n.id === 'a_camilla').r[0].t);
  assert.equal(charla.find((c) => c.id === 'ch_hola').t, P.charla.find((c) => c.id === 'ch_hola').t);
  assert.equal(charla.filter((c) => c.id === 'ch_hola').length, 1);
});

test('the default lines go in only when the case does not have its own', () => {
  const P = cru();
  const { charla } = completa(P.caso, []);
  assert.deepEqual(charla.map((c) => c.id), ['ch_hola', 'ch_gracias', 'ch_calma']);
});
