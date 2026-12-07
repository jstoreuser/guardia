/* ================= drawing lots for patients =================
   A number becomes a person: name, age, height, body (molde.js), face (cara.js) and clothes (cuerpo.js), each chosen with the
   others in mind (the grey hair comes with the years, the belly with the age of a man, the skirt with a woman). The same number
   always gives the same person. registra() puts him where the figures look for him: MOLDES, RB, ROPA, HEIGHT.
   A case fixes what matters to it (paciente.figura: the sex, the build, the skin, what he wears) and the lots give the rest:
   crea(semilla, fija). OPCIONES is what fija may say; revisa(fija) lists what is wrong with one, in Portuguese, for whoever writes cases. */
const SORTEO = (() => {
  const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const NOMBRES = {
    m: [['Ramón', 'Osvaldo', 'Héctor', 'Alberto', 'Raúl', 'Carlos', 'Jorge', 'Miguel'], ['Walter', 'Daniel', 'Marcelo', 'Sergio', 'Gustavo', 'Luis', 'Fabián', 'Claudio'], ['Diego', 'Matías', 'Lucas', 'Nicolás', 'Facundo', 'Martín', 'Leandro', 'Brian']],
    f: [['Norma', 'Graciela', 'Susana', 'Beatriz', 'Elsa', 'Rosa', 'Marta', 'Nélida'], ['Silvia', 'Liliana', 'Patricia', 'Mónica', 'Claudia', 'Adriana', 'Viviana', 'Laura'], ['Florencia', 'Sofía', 'Camila', 'Carolina', 'Micaela', 'Valeria', 'Agustina', 'Lucía']],
  };
  const OCUPA = { m: ['colectivero', 'albañil', 'taxista', 'jubilado', 'empleado de comercio', 'estudiante', 'mecánico', 'docente', 'seguridad', 'cadete'], f: ['jubilada', 'docente', 'enfermera', 'empleada doméstica', 'estudiante', 'administrativa', 'comerciante', 'cocinera', 'peluquera', 'cajera'] };
  /* what a case may fix: words from a list, numbers in a range, yes or no */
  const OPCIONES = {
    sexo: ['m', 'f'], tez: ['claro', 'medio', 'moreno', 'ebano'], pelo: ['corto', 'raya', 'rapado', 'rulos', 'entradas', 'calvo', 'largo', 'recogido'],
    colorPelo: ['negro', 'castano', 'claro', 'rubio', 'colorado', 'entrecano', 'canoso', 'blanco'], barba: ['ninguna', 'sombra', 'bigote', 'barba', 'candado'],
    arriba: ['campera', 'cardigan', 'abrigo', 'saco', 'camisa', 'chomba', 'remera', 'buzo'], color: ['azul', 'negro', 'bordo', 'verde', 'tierra', 'gris', 'marino', 'celeste', 'crema', 'blanco'], abajo: ['pantalon', 'falda'],
    peso: [-1, 1], musculo: [0, 1], barriga: [0, 1], busto: [0, 1], piernas: [-1, 1], hombros: [-1, 1], cuello: [-1, 1], altura: [1.4, 2.05], anteojos: 'si-no', semilla: 'entero',
  };
  function revisa(F) {
    if (F === null || typeof F !== 'object' || Array.isArray(F)) return ['tem que ser um objeto (ou o nome de um rosto desenhado)'];
    const E = [];
    for (const [k, v] of Object.entries(F)) {
      const o = OPCIONES[k];
      if (!o) E.push(`"${k}" não existe (sim: ${Object.keys(OPCIONES).join(', ')})`);
      else if (o === 'si-no') { if (typeof v !== 'boolean') E.push(`${k}: true ou false`); }
      else if (o === 'entero') { if (!Number.isInteger(v) || v < 0) E.push(`${k}: inteiro de 0 para cima`); }
      else if (typeof o[0] === 'number') { if (typeof v !== 'number' || !(v >= o[0] && v <= o[1])) E.push(`${k}: número de ${o[0]} a ${o[1]}, veio ${JSON.stringify(v)}`); }
      else if (!o.includes(v)) E.push(`${k}: "${v}" não existe (sim: ${o.join(', ')})`);
    }
    if (F.abajo === 'falda' && F.sexo !== 'f') E.push('abajo: "falda" só com sexo "f"');
    if (F.busto !== undefined && F.sexo !== 'f') E.push('busto: só com sexo "f"');
    if (F.barba !== undefined && F.barba !== 'ninguna' && F.sexo !== 'm') E.push('barba: só com sexo "m"');
    return E;
  }
  /* fija: what the case says (OPCIONES, plus edad and nombre). Nothing fixed, the lots run as they always did */
  function crea(semilla, fija = {}) {
    const F = fija, r = azar(semilla * 7919 + 13), uno = (l) => l[Math.floor(r() * l.length) % l.length], entre = (a, b) => a + (b - a) * r(), alguna = (p) => r() < p;
    const normal = () => (r() + r() + r() - 1.5) * 1.15, ya = (k, f) => (F[k] !== undefined ? F[k] : f());
    const sexo = ya('sexo', () => (r() < 0.5 ? 'f' : 'm')), edad = ya('edad', () => Math.round(18 + 70 * Math.pow(r(), 1.15))), f = sexo === 'f';
    const nombre = ya('nombre', () => `${uno(NOMBRES[sexo][edad > 62 ? 0 : edad > 38 ? 1 : 2])} ${'ABCDEFGHILMNOPRSTVZ'[Math.floor(r() * 19)]}.`);
    const altura = ya('altura', () => Math.round((f ? 1.61 : 1.73) * 100 + normal() * 6.5 - Math.max(0, edad - 60) * 0.12) / 100);
    /* the body */
    const peso = ya('peso', () => Math.max(-1, Math.min(1, normal() * 0.55 + (edad > 35 ? 0.15 : -0.05))));
    const cuerpo = { sexo, edad, peso, musculo: ya('musculo', () => Math.max(0, (f ? 0.15 : 0.45) * r() + (edad < 40 && !f && alguna(0.3) ? 0.5 : 0) - Math.max(0, edad - 50) * 0.01)), barriga: ya('barriga', () => (!f && edad > 40 ? Math.max(0, peso * 0.6 + r() * 0.5 - 0.2) : f ? Math.max(0, peso * 0.3) : 0)), busto: f ? ya('busto', () => entre(0.2, 0.85)) : 0, piernas: ya('piernas', () => normal() * 0.6), hombros: ya('hombros', () => normal() * 0.6), cuello: ya('cuello', () => normal() * 0.5) };
    /* the face */
    const tez = ya('tez', () => uno(['medio', 'medio', 'medio', 'claro', 'claro', 'moreno', 'moreno', 'ebano']));
    const canas = edad > 70 ? uno(['blanco', 'canoso']) : edad > 52 ? uno(['canoso', 'entrecano', 'entrecano']) : edad > 42 && alguna(0.35) ? 'entrecano' : null;
    const color = ya('colorPelo', () => canas || (tez === 'ebano' ? 'negro' : uno(tez === 'claro' ? ['castano', 'claro', 'rubio', 'colorado', 'negro', 'castano'] : ['negro', 'castano', 'castano', 'negro', 'claro'])));
    const estilo = ya('pelo', () => (f ? uno(edad > 60 ? ['corto', 'recogido', 'corto', 'rulos'] : ['largo', 'largo', 'recogido', 'rulos', 'corto', 'raya']) : uno(edad > 45 ? ['entradas', 'calvo', 'corto', 'raya', 'entradas'] : tez === 'ebano' ? ['rulos', 'rapado', 'corto'] : ['corto', 'raya', 'rapado', 'rulos', 'corto'])));
    const cara = { sexo, edad, tez, ancho: normal() * 0.7 + peso * 0.4, mandibula: normal() * 0.7, menton: normal() * 0.6, largo: normal() * 0.6, ojo: { y: 42.4 + normal() * 0.6, sep: 11.2 + normal() * 0.5, w: (f ? 4.7 : 4.4) + normal() * 0.25 }, ceja: { g: f ? entre(1, 1.6) : entre(1.6, 2.6), arco: f ? entre(0.5, 1) : entre(0, 0.5) }, nariz: { l: normal() * 0.7, a: normal() * 0.7 }, boca: { a: normal() * 0.6, labio: f ? entre(0.6, 1.4) : entre(0, 0.6) }, pelo: { estilo, color }, barba: f ? null : ((b) => (b === 'ninguna' ? null : b))(ya('barba', () => uno([null, null, 'sombra', 'bigote', 'barba', 'candado', edad > 45 ? 'bigote' : 'sombra']))), anteojos: ya('anteojos', () => alguna(edad > 50 ? 0.45 : 0.15)) };
    /* the clothes: what a person of that age wears to a hospital at night */
    const arriba = ya('arriba', () => (f ? uno(['campera', 'cardigan', 'buzo', 'remera', 'camisa', 'abrigo', 'saco']) : uno(edad > 55 ? ['campera', 'cardigan', 'abrigo', 'camisa', 'chomba', 'buzo'] : ['campera', 'buzo', 'remera', 'chomba', 'camisa', 'campera'])));
    const ropa = {
      arriba, color: ya('color', () => uno(['azul', 'negro', 'bordo', 'verde', 'tierra', 'gris', 'marino', 'celeste', 'crema', 'blanco'])), debajo: uno(['celeste', 'blanco', 'crema', 'gris', 'raya', 'bordo', 'verde', 'tierra']),
      abajo: ya('abajo', () => (f && alguna(0.4) ? 'falda' : 'pantalon')), pant: uno(['jean', 'jean', 'oscuro', 'tierra', 'gris', 'marino']), falda: uno(['negro', 'marino', 'bordo', 'gris', 'tierra']), medias: alguna(0.5) ? 'negro' : null, zap: uno(['zapato', 'zapato', 'negro', 'tierra']),
    };
    return { id: `s${semilla}`, semilla, nombre, sexo, edad, altura, ocupa: uno(OCUPA[sexo]), cuerpo, cara, ropa };
  }
  /* the case's patient. paciente.figura: the name of a drawn face (rostros.js), or what the case fixes for the lots; the number
     of the lots comes from the case's id unless the case gives one, so a case always brings the same person */
  /* what the case sheet fixes about whoever plays the patient: name and age always; the sex of the drawn face it names, or
     every field its figura fixes. The draw fills in only the rest */
  function regla(c) {
    const P = c.paciente, f = P.figura, base = { edad: P.edad, nombre: P.nombre, ...(P.sexo && { sexo: P.sexo }) };
    if (typeof f === 'string') { if (!RB[f]) throw new Error(`paciente.figura: no hay un rostro "${f}"`); return RB[f].sexo ? { sexo: RB[f].sexo, ...base } : base; }
    const { semilla, ...fija } = f || {};
    return { ...fija, ...base };
  }
  /* a drawn face may play the patient if it is what the sheet says: a dog only where the case allows one, a person of its sex */
  const cabe = (k, c) => { const r = RB[k], R = regla(c); return !!r && (r.especie === 'perro' ? c.paciente.especie === 'perro' : !R.sexo || r.sexo === R.sexo); };
  function delCaso(c) {
    const P = c.paciente, f = P.figura, fija = regla(c);
    if (typeof f === 'string') return { id: f, altura: 1.72 };
    const n = f && f.semilla != null ? f.semilla : [...String(c.id)].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7) % 100000;
    return registra({ ...crea(n, fija), id: 'caso' });
  }
  /* what cuerpo.js draws for these clothes: the pieces and how each cloth looks */
  function viste(o, piel, sexo) {
    const T = CUERPO.NUM, D = CUERPO.DIBUJO, est = {}, P = [];
    const capa = { campera: ['campera', D.campera, 'jean'], cardigan: ['campera', D.cardigan, 'lana'], abrigo: ['campera', D.abrigo, 'pano'], saco: ['saco', D.saco, 'lana'] }[o.arriba];
    if (capa) {
      P.push(capa[0], 'camisa', 'cuelloCamisa');
      est.abrigo = { r: T[o.color], d: capa[1], g: capa[2], ...(o.arriba === 'campera' ? { cierre: 's4' } : {}), f: capa[2] === 'lana' ? 0.8 : 1 };
      est.cuelloA = { r: T[o.color], v: 0.2, g: capa[2] };
      est.camisa = { r: T[o.debajo], d: D.camisa, f: 0.7, g: 'lisa' }; est.cuelloC = { r: T[o.debajo], v: 0.35, g: 'lisa' };
    } else if (o.arriba === 'camisa') {
      P.push('camisaSola', 'cuelloCamisa'); est.abrigo = { r: T[o.debajo === 'raya' ? 'celeste' : o.debajo], d: D.camisa, g: 'lisa', f: 0.8 }; est.cuelloC = { r: T[o.debajo === 'raya' ? 'celeste' : o.debajo], v: 0.35, g: 'lisa' };
    } else if (o.arriba === 'chomba') {
      P.push('chomba', 'cuelloCamisa'); est.abrigo = { r: T[o.color], g: 'lisa', f: 0.8, piel }; est.cuelloC = { r: T[o.color], v: 0.4, g: 'lisa' };
    } else if (o.arriba === 'remera') {
      P.push('remera'); est.abrigo = { r: T[o.color], g: 'lisa', f: 0.7 };
    } else {
      P.push('buzo'); est.abrigo = { r: T[o.color], d: D.buzo, g: 'lana', f: 0.8 };
    }
    if (o.abajo === 'falda') { P.push('falda', 'pantalonFino'); est.falda = { r: T[o.falda], d: D.falda, g: 'pano' }; }
    /* on the stretcher a woman keeps a shirt on: the one under the coat, or her own top */
    const tumba = sexo === 'f' ? (capa ? ['camisa', 'cuelloCamisa'] : P.filter((n) => n !== 'falda' && n !== 'pantalonFino')) : undefined;
    return { piel, P, est, ...(tumba ? { tumba } : {}), pant: o.abajo === 'falda' ? o.medias || piel : o.pant, zap: o.zap };
  }
  function registra(p) {
    MOLDES[p.id] = CUERPO.molde(p.cuerpo);
    const cara = CARA.crea({ ...p.cara, t: `${p.nombre}, ${p.edad}` });
    RB[p.id] = cara;
    ROPA[p.id] = viste(p.ropa, cara.piel, p.sexo);
    HEIGHT[p.id] = p.altura;
    return p;
  }
  return { crea, viste, registra, delCaso, regla, cabe, revisa, OPCIONES };
})();
