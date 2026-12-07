// What the player types, understood by the game itself (without any AI). Run from the repo root, after the build:
//   node --test .agent/guardia/v2/pregunta.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.join(dir, 'src/engine.js'), 'utf8');
const createEngine = new Function(`${src}\nreturn createEngine;`)();
const raw = readFileSync(path.join(dir, 'prototipo.html'), 'utf8').match(/<script type="application\/json" id="caso">([\s\S]*?)<\/script>/)[1];
const nuevo = () => createEngine(JSON.parse(raw));

// Wordings that are in no list: written as a student would type them, in voseo, in usted, without accents, with typos.
const DICE = {
  inicio: ["buenas noches jefe, que anda pasando?", "qué tenés", "qué sucede", "cuénteme todo", 'que le pasa don ruben', 'contame que te trae por aca', 'por que vino a la guardia'],
  cuando: ['desde cuando le duele', 'a que hora le empezo', 'hace cuanto esta asi'],
  donde: ['donde le duele', 'me señala donde le duele', 'en que parte le duele'],
  irradia: ['el dolor se le va al brazo?', 'le duele el brazo izquierdo', 'se irradia a algun lado'],
  como: ['como es ese dolor', 'que tipo de dolor es'],
  como_aprieta: ['siente como un peso en el pecho?', 'es un dolor opresivo?', 'le aprieta'],
  que_hacia: ['estaba haciendo algun esfuerzo', 'que estaba haciendo cuando empezo'],
  intensidad: ['que tan fuerte es el dolor', 'cuanto te duele del 1 al 10'],
  calma: ['tomo algo para el dolor?', 'se le calma con algo'],
  antes: ['ya le paso antes?', 'es la primera vez que le pasa'],
  sudor: ['estuvo transpirando?', 'tuvo sudor frio'],
  nauseas: ['vomito?', 'tiene nauseas'],
  aire: ['le cuesta respirar?', 'siente falta de aire'],
  medicacion: ['que remedios toma', 'tomas alguna medicacion', 'toma pastillas todos los dias?'],
  receta: ['y esta receta que es?', 'para que es la metformina', 'aca dice que toma enalapril'],
  azucar: ['sos diabetico?', 'tiene diabetes'],
  presion: ['sufre de presion alta', 'es hipertenso?'],
  alergias: ['es alergico a algun medicamento', 'tiene alguna alergia'],
  familia: ['hay enfermedades del corazon en la familia', 'de que murio su papa'],
  fuma: ['fuma?', 'usted es fumador', 'fumas'],
  alcohol: ['bebe alcohol', 'toma mucho vino'],
  trabajo: ['a que se dedica', 'en que trabaja usted'],
  comida: ['que comio hoy', 'que ceno'],
  a_camilla: ['acuestese en la camilla por favor', 'lo voy a revisar'],
  ex_cor: ['le voy a escuchar el corazon'],
  ch_viagra: ['tomo viagra?', 'usa sildenafil'],
  ch_tos: ['tiene tos?', 'tose'],
  ch_espalda: ['le duele la espalda', 'el dolor le va a la espalda?'],
  ch_cardiologo: ['tuvo algun infarto', 'alguna vez fue al cardiologo', 'sufre del corazon?'],
  ch_colesterol: ['tiene colesterol alto'],
  ch_ulcera: ['tiene gastritis', 'tuvo ulceras?'],
  ch_piernas: ['se le hinchan los pies', 'tiene las piernas hinchadas'],
  ch_hijos: ['tiene hijos?'],
  ch_nombre: ['como se llama usted'],
  ch_edad: ['cuantos años tiene'],
  ch_hola: ['hola', 'buenas noches ruben'],
  ch_dolor_ahora: ['le sigue doliendo?', 'ahora le duele'],
  ch_orina: ['orina mucho?', 'le arde al orinar'],
  ch_ejercicio: ['hace algun deporte', 'hace actividad fisica?'],
  ch_golpe: ['se golpeo el pecho?'],
  ch_como_vino: ['como llego hasta aca', 'vino solo?'],
};

test('a question in the player\'s own words reaches the right answer, even as the very first one', () => {
  const mal = [];
  let n = 0;
  for (const [id, frases] of Object.entries(DICE)) {
    for (const f of frases) {
      n++;
      const G = nuevo(), r = G.entender(f);
      if (r.ids[0] !== id) mal.push(`"${f}" -> ${r.ids.join() || '(nothing)'} (${r.cerca.slice(0, 3).join()}), expected ${id}`);
    }
  }
  assert.deepEqual(mal, [], `${mal.length} of ${n}`);
});

test('what the patient cannot know is not forced into an answer', () => {
  for (const f of ['cual es su color favorito', 'le duele la oreja', 'que opina del gobierno', 'tiene perro', 'asdfgh', 'cual es la capital de francia']) {
    assert.deepEqual(nuevo().entender(f).ids, [], f);
  }
});

test('two questions in one line are two answers', () => {
  assert.deepEqual(nuevo().entender('¿Fuma? ¿Toma alcohol?').ids, ['fuma', 'alcohol']);
  assert.deepEqual(nuevo().entender('hola, que le pasa?').ids, ['inicio']);
});

test('a question that only makes sense after another one asks that one first', () => {
  const G = nuevo();
  assert.deepEqual(G.entender('seguro que no fuma?').ids, ['fuma']);
  G.preguntar('fuma');
  assert.deepEqual(G.entender('seguro que no fuma?').ids, ['fuma_ni_uno']);
});

test('asking freely opens hidden nodes, sets the facts and costs the minute', () => {
  const G = nuevo(), t = G.s.t;
  const ev = G.preguntar('como_aprieta', '¿Siente un peso en el pecho?');
  assert.equal(ev.kind, 'pregunta');
  assert.ok(G.has('opresivo') && G.s.opened);
  assert.equal(G.s.t, t + 1);
  G.preguntar('receta');
  assert.ok(G.has('contradiccion'));
});

test('small talk costs no time and is not written on the sheet; a clinical negative is', () => {
  const G = nuevo(), t = G.s.t;
  G.preguntar('ch_hola');
  assert.equal(G.s.t, t);
  assert.equal(G.s.hoja.length, 0);
  G.preguntar('ch_tos');
  assert.equal(G.s.hoja.length, 1);
});

test('an improvised answer (the AI) costs a minute, goes to the sheet as a quote and changes no fact', () => {
  const G = nuevo(), t = G.s.t, f = G.s.flags.size;
  G.improvisar('¿Le duele la oreja?', 'No, la oreja no.');
  assert.equal(G.s.t, t + 1);
  assert.equal(G.s.flags.size, f);
  assert.match(G.s.hoja[0].text, /oreja no/);
});

test('small talk never shows up in the lists of suggested questions', () => {
  const G = nuevo();
  G.preguntar('inicio');
  assert.equal([...G.s.visible].some((id) => id.startsWith('ch_')), false);
});

test('one trip to the camilla: Marta does the whole sheet and waits for the drugs to work, not for the laboratory', () => {
  const G = nuevo();
  G.preguntar('inicio'); G.run('a_camilla'); G.firmar(['ecg', 'troponina', 'glucemia']);
  const ev = [];
  for (let r = G.trabajar(); r.length; r = G.trabajar()) ev.push(...r);
  assert.deepEqual(ev.map((e) => e.node.id), ['ecg', 'lab', 'hgt']);
  assert.equal(G.s.esperado, 0);
  assert.equal(G.s.pending.length, 1);
  G.levantarse();
  assert.equal(G.has('en_camilla'), false);
  assert.equal(G.run('ex_cor').kind, 'blocked');
  assert.equal(G.run('a_camilla').kind, 'accion');
  assert.equal(G.run('ex_cor').kind, 'examen');
});
