/* how a patient looks: what a clinical case asks of the picture. Knows nothing of the illness; the case decides, this only checks.

   One plain object, every number from 0 (nothing) to 1 (as much as it shows); what is missing is 0:
     { sudor, palidez, cianosis, ictericia, rubor, lesiones: [{ tipo, lugar, grado, tamano }] }
   tipo: corte | hematoma | raspon. lugar: one of LUGARES (der/izq are the patient's own). grado 0..1 (default 1), tamano 0.5..1.6 (default 1). At most 4 lesions.

   Example, a case of the generator:
     { id: 'iam-inferior', ..., aspecto: { sudor: 0.8, palidez: 0.6 } }
     { id: 'caida-de-moto', ..., aspecto: { palidez: 0.3, lesiones: [{ tipo: 'raspon', lugar: 'pomulo_der' }, { tipo: 'corte', lugar: 'ceja_izq', tamano: 1.3 }] } } */
{
  const SIGNOS = ['sudor', 'palidez', 'cianosis', 'ictericia', 'rubor'];
  const LESIONES = ['corte', 'hematoma', 'raspon'];
  const LUGARES = ['frente', 'ceja_der', 'ceja_izq', 'ojo_der', 'ojo_izq', 'pomulo_der', 'pomulo_izq', 'mejilla_der', 'mejilla_izq', 'menton'];
  /* where each kind goes when the case does not say */
  const LUGAR = { corte: 'ceja_izq', hematoma: 'ojo_der', raspon: 'pomulo_der' };
  const MAX = 4;
  const num = (v, k, lo, hi) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`aspecto: ${k} tiene que ser un número, vino ${JSON.stringify(v)}`); return Math.min(hi, Math.max(lo, v)); };

  /* the same object, checked and complete; an unknown word is an error, never ignored */
  const normaliza = (a = {}) => {
    if (a === null || typeof a !== 'object' || Array.isArray(a)) throw new Error('aspecto: tiene que ser un objeto');
    for (const k of Object.keys(a)) if (k !== 'lesiones' && !SIGNOS.includes(k)) throw new Error(`aspecto: no conozco "${k}" (sí: ${SIGNOS.join(', ')}, lesiones)`);
    const o = Object.fromEntries(SIGNOS.map((k) => [k, a[k] === undefined ? 0 : num(a[k], k, 0, 1)]));
    const L = a.lesiones ?? [];
    if (!Array.isArray(L)) throw new Error('aspecto: lesiones tiene que ser una lista');
    if (L.length > MAX) throw new Error(`aspecto: como mucho ${MAX} lesiones, vinieron ${L.length}`);
    o.lesiones = L.map((l, i) => {
      if (!LESIONES.includes(l?.tipo)) throw new Error(`aspecto: lesiones[${i}].tipo "${l?.tipo}" no existe (sí: ${LESIONES.join(', ')})`);
      const lugar = l.lugar ?? LUGAR[l.tipo];
      if (!LUGARES.includes(lugar)) throw new Error(`aspecto: lesiones[${i}].lugar "${lugar}" no existe (sí: ${LUGARES.join(', ')})`);
      return { tipo: l.tipo, lugar, grado: l.grado === undefined ? 1 : num(l.grado, `lesiones[${i}].grado`, 0, 1), tamano: l.tamano === undefined ? 1 : num(l.tamano, `lesiones[${i}].tamano`, 0.5, 1.6) };
    });
    return o;
  };

  /* looks to try on the cast page; named by what is seen, not by the illness */
  const MUESTRAS = [
    { sudor: 0.8, palidez: 0.7 },
    { palidez: 1, sudor: 0.4 },
    { ictericia: 0.8 },
    { cianosis: 0.8, sudor: 0.5 },
    { rubor: 0.8, sudor: 0.5 },
    { lesiones: [{ tipo: 'hematoma', lugar: 'ojo_der' }, { tipo: 'corte', lugar: 'ceja_izq' }] },
    { palidez: 0.3, lesiones: [{ tipo: 'raspon', lugar: 'pomulo_der' }, { tipo: 'raspon', lugar: 'menton', tamano: 0.7 }] },
    { lesiones: [{ tipo: 'corte', lugar: 'frente', tamano: 1.4 }], palidez: 0.4 },
  ];

  globalThis.ASPECTO = { SIGNOS, LESIONES, LUGARES, LUGAR, MAX, normaliza, MUESTRAS };
}
