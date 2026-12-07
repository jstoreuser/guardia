// Every character a case can pick has its 3D model in modelos/, and no model sits there unused.
//   node --test casos/elenco.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELENCO } from './valida.mjs';

const MODELOS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'modelos');

test('the cast is not empty', () => {
  assert.ok(ELENCO.length > 50, `only ${ELENCO.length} characters`);
});

test('every character in the cast has its model', () => {
  const faltam = ELENCO.map((e) => e.id).filter((id) => !existsSync(path.join(MODELOS, `${id}.glb`)));
  assert.equal(faltam.join(', '), '');
});

test('every model belongs to somebody in the cast', () => {
  const ids = new Set(ELENCO.map((e) => e.id));
  const sobram = readdirSync(MODELOS).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).filter((id) => !ids.has(id));
  assert.equal(sobram.join(', '), '');
});
