// node --test casos/  — the validator: Rubén passes, and each kind of broken reference is caught where it is
import test from 'node:test';
import assert from 'node:assert/strict';
import { piezas, armaCaso, casos } from './arma.mjs';
import { valida } from './valida.mjs';

const base = () => structuredClone(piezas('ruben'));
const nodo = (P, id) => P.caso.nodos.find((n) => n.id === id);
const pega = (P, trecho) => { const e = valida(P); assert.ok(e.some((x) => x.includes(trecho)), `esperava um erro com "${trecho}", vieram:\n${e.join('\n')}`); };

test('every case in casos/ builds', () => {
  for (const id of casos()) assert.doesNotThrow(() => armaCaso(id), id);
});

test('Rubén passes clean', () => assert.deepEqual(valida(base()), []));

test('a flag that is set has to exist', () => { const P = base(); nodo(P, 'inicio').set = ['nao_existe']; pega(P, 'flag "nao_existe" não está em flags'); });
test('a flag nobody sets is an error', () => { const P = base(); P.caso.flags.solta = { label: 'x' }; pega(P, 'flags.solta: nenhum nó liga essa flag'); });
test('abre points to a node', () => { const P = base(); nodo(P, 'inicio').abre.push('fantasma'); pega(P, 'nodos.inicio.abre: nó "fantasma" não existe'); });
test('a study needs an item of the formulario', () => { const P = base(); nodo(P, 'ecg').item = 'tomografia_de_alma'; pega(P, 'nodos.ecg.item: "tomografia_de_alma" não está no formulario'); });
test('a question needs a category', () => { const P = base(); nodo(P, 'inicio').cat = 'outra'; pega(P, 'cat "outra" não está em categorias'); });
test('a close-up has to exist', () => { const P = base(); nodo(P, 'inicio').r[0].close = 'tosse'; pega(P, '"tosse" não tem quadro'); });
test('a reaction is checked by the 3D contract', () => { const P = base(); nodo(P, 'inicio').r[0].reaccion = { dolro: 0.5 }; pega(P, 'no conozco "dolro"'); });
test('a reaction that is right passes', () => { const P = base(); nodo(P, 'inicio').r[0].reaccion = { dolor: 0.6, mano: 'epigastrio' }; assert.deepEqual(valida(P), []); });
test('a look is checked by the 3D contract', () => { const P = base(); P.caso.aspecto = { suor: 1 }; pega(P, 'no conozco "suor"'); });
test('the 3D model has to be in the cast', () => { const P = base(); P.caso.personaje = { modelo: 'Ninguem_01' }; pega(P, '"Ninguem_01" não está no elenco'); P.caso.personaje = { modelo: 'Male_Adult_05' }; assert.deepEqual(valida(P), []); });
test('a destination goes to a service that exists', () => { const P = base(); P.caso.destinos.pase_dermato = { t: 'x', veredicto: 'error' }; pega(P, 'serviço desconhecido'); });
test('a verdict has to be one the game knows', () => { const P = base(); P.caso.destinos.alta.veredicto = 'meh'; pega(P, 'destinos.alta.veredicto: "meh"'); });
test('the jefe needs a right hypothesis', () => { const P = base(); for (const h of P.caso.jefe.hipotesis) delete h.correcta; pega(P, 'jefe.hipotesis: nenhuma marcada como correta'); });
test('a drug held back needs why and a source', () => { const P = base(); const [k] = Object.keys(P.conducta.frena); delete P.conducta.frena[k].fuente; pega(P, `conducta.frena.${k}: precisa de "porque" e "fuente"`); });
test('a suspicion needs its source', () => { const P = base(); delete P.sospechas.sospechas[0].items[0].fuente; pega(P, 'sem fonte'); });
test('hypotheses and suspicions are the same list', () => { const P = base(); P.caso.jefe.hipotesis.push({ id: 'otra', label: 'Otra' }); pega(P, 'jefe.hipotesis.otra: não está em sospechas.json'); });
test('the last step of the greeting has no answer', () => { const P = base(); P.caso.paciente.presentacion.at(-1).responde = 'x'; pega(P, 'o último passo só tem "dice"'); });
test('a reviewed case lists its sources', () => { const P = base(); P.caso.revision = 'revisado'; pega(P, 'precisa da lista de fontes'); });
test('an exam is done on the stretcher', () => { const P = base(); const n = P.caso.nodos.find((x) => x.tipo === 'examen'); n.requiere = []; pega(P, 'exame físico se faz na camilla'); });
test('the same id twice', () => { const P = base(); P.caso.nodos.push({ ...nodo(P, 'inicio') }); pega(P, 'nodos.inicio: id repetido'); });
test('the AI persona needs both texts', () => { const P = base(); P.caso.ia = { quien: 'x' }; pega(P, 'caso.ia: precisa de "quien" e "personalidad"'); delete P.caso.ia; assert.deepEqual(valida(P), []); });
test('the synthetic test case builds', () => { const c = armaCaso('_prueba'); assert.deepEqual(Object.keys(c.examen), ['ex_cor', 'ex_abdomen']); assert.equal(c.personaje.sexo, 'f'); });
test('a built case carries its exam in catalog order and its resolved 3D patient', () => {
  const c = armaCaso('ruben');
  assert.deepEqual(Object.keys(c.examen), ['ex_piel', 'ex_murphy', 'ex_yugular', 'ex_cor', 'ex_pulmon', 'ex_abdomen', 'ex_pulsos']);
  assert.deepEqual(c.personaje, { id: 'Male_Adult_05', tipo: 'rb', sexo: 'm', viste: true, escote: false, guantes: false });
});
test('a broken case does not build, and says why', () => {
  assert.throws(() => armaCaso('nao-existe'), /no existe el caso "nao-existe"/);
});

/* the pixel patient: a drawn face, or what the case fixes for the lots (v3/src/px/sorteo.js) */
test('figura names a drawn face', () => { const P = base(); P.caso.paciente.figura = 'nadie'; pega(P, 'paciente.figura: "nadie" não é um rosto desenhado'); });
test('figura fixes only what the lots know', () => { const P = base(); P.caso.paciente.figura = { sexo: 'f', olhos: 'verdes' }; pega(P, 'paciente.figura: "olhos" não existe'); });
test('figura checks words and ranges', () => { const P = base(); P.caso.paciente.figura = { sexo: 'x', peso: 3 }; pega(P, 'sexo: "x" não existe'); pega(P, 'peso: número de -1 a 1'); });
test('a skirt or a beard goes with the sex', () => { const P = base(); P.caso.paciente.figura = { sexo: 'm', abajo: 'falda' }; pega(P, 'abajo: "falda" só com sexo "f"'); });
test('a figura that is right passes', () => { const P = base(); P.caso.paciente.figura = { sexo: 'm', tez: 'moreno', peso: 0.4, arriba: 'cardigan', anteojos: true }; assert.deepEqual(valida(P), []); });
test('a state may bring its own look', () => { const P = base(); P.caso.estados = { ...P.caso.estados, grave: { ...(P.caso.estados || {}).grave, aspecto: { cianosi: 1 } } }; pega(P, 'no conozco "cianosi"'); });

test('a node moves the patient only to a state that exists', () => { const P = base(); nodo(P, 'nitro').estado = 'curado'; pega(P, 'nodos.nitro.estado: "curado" não existe'); });
test('the worsening names a state, a time and nodes that exist', () => {
  const P = base(); P.caso.evolucion = [{ min: 0, estado: 'peor', salvo: ['fantasma'] }];
  pega(P, 'evolucion[0].min'); pega(P, 'evolucion[0].estado: "peor" não existe'); pega(P, 'evolucion[0].salvo: nó "fantasma" não existe');
});
test('the services are the ones the case declares', () => {
  const P = base(); P.caso.sellos.pase.servicios.push({ id: 'pediatria', label: 'Pediatría' });
  P.caso.destinos.pase_pediatria = { t: 'No es un chico.', veredicto: 'error' };
  assert.deepEqual(valida(P), []);
  delete P.caso.destinos.pase_pediatria; P.caso.destinos.pase_trauma = { t: 'x', veredicto: 'error' };
  pega(P, 'destinos.pase_trauma: serviço desconhecido');
});
test('no more stamps than fit on the bar', () => { const P = base(); for (const id of ['a', 'b', 'c', 'd']) P.caso.sellos.pase.servicios.push({ id: `x${id}`, label: id }); pega(P, 'não cabem na barra'); });
test('sex, entry, farewell and place are checked', () => {
  const P = base(); Object.assign(P.caso.paciente, { sexo: 'x', entra: 'rodilla', sale: { chau: 'x' } }); P.caso.sede = { hoja: 'abc' };
  pega(P, 'paciente.sexo'); pega(P, 'paciente.entra: "rodilla"'); pega(P, 'paciente.sale'); pega(P, 'caso.sede.hoja');
});
test('a drawn face of the other sex cannot play the patient', () => { const P = base(); Object.assign(P.caso.paciente, { figura: 'chofer', sexo: 'f' }); pega(P, 'o rosto "chofer" é m, o paciente é f'); });
