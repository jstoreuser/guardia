// node --test casos/  — the sheet says everything a case has: a case written as a sheet and read back is the same case
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fichaDe, casoDe, cru } from './ficha.mjs';
import { armaCaso } from './arma.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const outros = (md) => {
  let cab = null; const out = [];
  for (const l of md.split('\n')) {
    if (!l.startsWith('|')) { cab = null; continue; }
    const cs = l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    if (!cab) { cab = cs; continue; }
    if (cs.every((c) => /^-+$/.test(c))) continue;
    const v = cab[0] === 'Campo' ? (cs[0] === 'Outros' ? cs[1] : '') : cs[cab.indexOf('Outros')];
    if (v) out.push(v);
  }
  return out;
};

for (const id of ['ruben', '_prueba']) {
  test(`${id}: written as a sheet and read back, every file is the same`, () => {
    const P = cru(id), Q = casoDe(fichaDe(P));
    for (const k of ['caso', 'conducta', 'sospechas', 'charla']) assert.deepEqual(Q[k], P[k], k);
  });
}
test('the Rubén fits in the columns: nothing goes to "Outros"', () => assert.deepEqual(outros(fichaDe(cru('ruben'))), []));

test('the example in casos/ is the Rubén of today', () => assert.equal(readFileSync(path.join(DIR, 'ficha-ruben.md'), 'utf8'), fichaDe(cru('ruben'))));
test('FICHA.md is the empty sheet of today', () => assert.equal(readFileSync(path.join(DIR, 'FICHA.md'), 'utf8'), fichaDe(null)));

test('the empty sheet reads as an empty case', () => {
  const P = casoDe(fichaDe(null));
  assert.equal(P.caso.id, undefined);
  assert.equal(P.conducta, null);
});

test('a wrong value says the section, the line and the column', () => {
  const md = fichaDe(cru('_prueba')).replace(/^(\| p_inicio \|.*?\| p_uno_b \|(?: *\|){4}) 1 \|/m, '$1 muitos |');
  assert.throws(() => casoDe(md), /seção 6\.1 \(Perguntas\), linha 1, Min: "muitos" não é número/);
});

test('an answer for a node that does not exist is caught', () => {
  const md = fichaDe(cru('_prueba')).replace('| p_inicio |  | Respuesta de prueba.', '| p_fantasma |  | Respuesta de prueba.');
  assert.throws(() => casoDe(md), /não está em 6\.1 a 6\.5/);
});

test('para-caso writes a case the game builds, and refuses one with problems', () => {
  const id = '_ficha_teste', d = path.join(DIR, id), f = path.join(DIR, `${id}.md`);
  const md = fichaDe(cru('_prueba')).replace(/^\| Id \| prueba-sintetico \|/m, `| Id | ${id} |`);
  try {
    writeFileSync(f, md);
    execFileSync(process.execPath, [path.join(DIR, 'ficha.mjs'), 'para-caso', f], { stdio: 'pipe' });
    const { id: _a, ...a } = armaCaso(id), { id: _b, ...b } = armaCaso('_prueba');
    assert.deepEqual(a, b);
    assert.throws(() => execFileSync(process.execPath, [path.join(DIR, 'ficha.mjs'), 'para-caso', f], { stdio: 'pipe' }), /já existe/);
    rmSync(d, { recursive: true });
    writeFileSync(f, md.replace(/^\| Estado inicial \| \w+ \|/m, '| Estado inicial | morto |'));
    assert.throws(() => execFileSync(process.execPath, [path.join(DIR, 'ficha.mjs'), 'para-caso', f], { stdio: 'pipe' }), /caso\.estado: "morto" não existe/);
    assert.equal(existsSync(d), false);
  } finally {
    rmSync(d, { recursive: true, force: true });
    rmSync(f, { force: true });
  }
});
