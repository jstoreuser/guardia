/* how the patient reacts: what each moment of a case asks of the face and the body. Knows nothing of the illness; the case decides, this only checks.

   One plain object, every number from 0 (nothing) to 1 (as much as it goes); what is missing is 0. Several at once mix:
     { alegria, tristeza, dolor, miedo, enojo, asco, cansancio, mano: { lugar, nivel } }   (mano: 'pecho' is the same as { lugar: 'pecho', nivel: 1 })
   Example, two lines of a case:
     { dice: 'Ahora que lo dice... aprieta.', gesto: { dolor: 0.8, miedo: 0.2, mano: 'pecho' } }
     { dice: '¿Me voy a morir, doctor?', gesto: { miedo: 0.7, tristeza: 0.4 } }

   To add a reaction: one line in EMOCIONES, with the face controls every person has (CARA) and how much the body bends.
   To add a place for the hand: one line in LUGARES. */
{
  /* the 23 face controls of every person, in our words: mouths for speech, then jaw, brows, cheeks, nose, mouth corners, lids, gaze */
  const CARA = ['pp', 'ff', 'ss', 'aa', 'e', 'i', 'o', 'u', 'abre', 'pena', 'ceno', 'mejilla', 'nariz', 'sonrie', 'baja', 'estira', 'aprieta', 'entrecierra', 'pisca', 'izq', 'der', 'arriba', 'abajo'];

  /* cara: control → how much at level 1. late: how much of it comes and goes, in waves. encoge: the trunk bends forward (radians). cabeza: the head goes down (+) or up (-) */
  const EMOCIONES = {
    alegria: { cara: { sonrie: 1, mejilla: 0.85, entrecierra: 0.3, i: 0.35, abre: 0.06 } },
    tristeza: { cara: { pena: 1, baja: 0.65, abajo: 0.35, entrecierra: 0.25 }, cabeza: 0.1 },
    dolor: { cara: { ceno: 0.45, pena: 0.95, entrecierra: 0.75, mejilla: 0.6, baja: 0.25, estira: 0.6, nariz: 0.15, abre: 0.1 }, late: 0.28, encoge: 0.17, cabeza: 0.16 },
    miedo: { cara: { pena: 0.85, estira: 0.5, abre: 0.12, arriba: 0.1 }, cabeza: -0.03 },
    enojo: { cara: { ceno: 1, aprieta: 0.7, nariz: 0.35, entrecierra: 0.3 } },
    asco: { cara: { nariz: 0.9, baja: 0.45, ceno: 0.4, aprieta: 0.3, entrecierra: 0.3 }, cabeza: -0.04 },
    cansancio: { cara: { entrecierra: 0.6, baja: 0.25, abajo: 0.3 }, cabeza: 0.12, encoge: 0.06 },
  };

  /* where the right hand rests, open on the skin. hueso: the bone it follows; alto: metres above it; x: where the wrist goes, + to the patient's left (the fingers go on across) */
  const LUGARES = {
    frente: { hueso: 'Bip01_Head', alto: 0.13, x: -0.09 },
    garganta: { hueso: 'Bip01_Neck', alto: -0.05, x: -0.08 },
    pecho: { hueso: 'Bip01_Spine2', alto: 0, x: -0.095 },
    pecho_izq: { hueso: 'Bip01_Spine2', alto: 0, x: -0.03 },
    epigastrio: { hueso: 'Bip01_Spine1', alto: -0.02, x: -0.095 },
    hipocondrio_der: { hueso: 'Bip01_Spine1', alto: -0.04, x: -0.17 },
    abdomen: { hueso: 'Bip01_Spine', alto: 0.06, x: -0.09 },
  };

  const num = (v, k) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`gesto: ${k} tiene que ser un número, vino ${JSON.stringify(v)}`); return Math.min(1, Math.max(0, v)); };

  /* the same object, checked and complete; an unknown word is an error, never ignored */
  const normaliza = (g = {}) => {
    if (g === null || typeof g !== 'object' || Array.isArray(g)) throw new Error('gesto: tiene que ser un objeto');
    for (const k of Object.keys(g)) if (k !== 'mano' && !EMOCIONES[k]) throw new Error(`gesto: no conozco "${k}" (sí: ${Object.keys(EMOCIONES).join(', ')}, mano)`);
    const o = Object.fromEntries(Object.keys(EMOCIONES).map((k) => [k, g[k] === undefined ? 0 : num(g[k], k)]));
    const m = typeof g.mano === 'string' ? { lugar: g.mano } : g.mano;
    if (m === undefined || m === null) o.mano = null;
    else {
      if (!LUGARES[m.lugar]) throw new Error(`gesto: mano.lugar "${m.lugar}" no existe (sí: ${Object.keys(LUGARES).join(', ')})`);
      o.mano = { lugar: m.lugar, nivel: m.nivel === undefined ? 1 : num(m.nivel, 'mano.nivel') };
    }
    return o;
  };

  /* every face control an emotion names has to exist: a typo in the table breaks here, at load, not in silence */
  for (const [k, e] of Object.entries(EMOCIONES)) for (const c of Object.keys(e.cara)) if (!CARA.includes(c)) throw new Error(`gestos.js: ${k} usa "${c}", que no es un control de la cara`);

  globalThis.GESTOS = { CARA, EMOCIONES, LUGARES, normaliza };
}
