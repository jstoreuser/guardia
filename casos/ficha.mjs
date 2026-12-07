// The case sheet (Markdown) and the case (JSON), both ways. A person or an AI fills the sheet; this turns it into casos/<id>/.
//   node casos/ficha.mjs modelo [saida.md]            the empty sheet, with what goes in each column
//   node casos/ficha.mjs para-ficha <id> [saida.md]   a case that exists, written as a sheet (the Rubén is the example)
//   node casos/ficha.mjs para-caso <ficha.md> [--sobrescreve] [--rascunho]
//                                                     the sheet into casos/<id>/*.json, checked first (valida.mjs)
// Every section is a table under a numbered heading; the text around the tables is help and is ignored. A value that does not fit
// its column (a list with ";" inside, a line break) goes whole into the last column, "Outros", as JSON: nothing is lost on the way.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual as igual } from 'node:util';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ehObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const vazio = (o) => !o || Object.keys(o).length === 0;
const sem = (o, ks) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !ks.includes(k)));
/* a key leaves the object only if another table will say it: an empty list or object stays, so it comes back the same */
const cheio = (v) => (Array.isArray(v) ? v.length > 0 : ehObj(v) ? !vazio(v) : v !== undefined);
const semCheio = (o, ks) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !(ks.includes(k) && cheio(v))));
const so = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/* ---------- what of o is not already said by r, and back ---------- */
function tira(o, r) {
  if (igual(o, r)) return undefined;
  if (ehObj(o) && ehObj(r)) {
    const out = {};
    for (const [k, v] of Object.entries(o)) { const s = k in r ? tira(v, r[k]) : v; if (s !== undefined) out[k] = s; }
    return vazio(out) ? undefined : out;
  }
  return o;
}
function junta(r, l) {
  if (l === undefined) return r;
  if (ehObj(r) && ehObj(l)) { const out = { ...r }; for (const [k, v] of Object.entries(l)) out[k] = junta(r[k], v); return out; }
  return l;
}
const pega = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function poe(o, p, v) { const ks = p.split('.'), last = ks.pop(); let x = o; for (const k of ks) { if (!ehObj(x[k])) x[k] = {}; x = x[k]; } x[last] = v; }

/* ---------- how a value is written in a cell ---------- */
const NUM = /^-?\d+(\.\d+)?$/;
const valor = {
  enc: (v) => (v === true ? 'sim' : v === false ? 'não' : typeof v === 'number' ? String(v) : typeof v === 'string' ? v : undefined),
  dec: (s) => (/^(sim|sí)$/i.test(s) ? true : /^(não|nao|no)$/i.test(s) ? false : NUM.test(s) ? Number(s) : s),
};
const C = {
  texto: { enc: (v) => (typeof v === 'string' ? v : undefined), dec: (s) => s },
  num: { enc: (v) => (typeof v === 'number' ? String(v) : undefined), dec: (s) => { const n = Number(s.replace(',', '.')); if (!Number.isFinite(n)) throw new Error(`"${s}" não é número`); return n; } },
  sim: { enc: (v) => (v === true ? 'sim' : undefined), dec: (s) => { if (/^(sim|sí|x)$/i.test(s)) return true; throw new Error(`"${s}": escreva "sim" ou deixe vazio`); } },
  simnao: { enc: (v) => (v === true ? 'sim' : v === false ? 'não' : undefined), dec: (s) => { const v = valor.dec(s); if (typeof v !== 'boolean') throw new Error(`"${s}": "sim" ou "não"`); return v; } },
  lista: { enc: (v) => (Array.isArray(v) && v.length && v.every((x) => typeof x === 'string') ? v.join(' ; ') : undefined), dec: (s) => s.split(/\s*;\s*/).filter(Boolean) },
  mapa: {
    enc: (v) => (ehObj(v) && !vazio(v) && Object.keys(v).every((k) => /^[A-Za-z0-9_]+$/.test(k)) ? Object.entries(v).map(([k, x]) => `${k}=${valor.enc(x)}`).join(' ; ') : undefined),
    dec: (s) => Object.fromEntries(s.split(/\s*;\s*/).filter(Boolean).map((t) => { const i = t.indexOf('='); if (i < 1) throw new Error(`"${t}": escreva chave=valor`); return [t.slice(0, i).trim(), valor.dec(t.slice(i + 1).trim())]; })),
  },
  figura: { enc: (v) => (typeof v === 'string' ? v : C.mapa.enc(v)), dec: (s) => (s.includes('=') ? C.mapa.dec(s) : s) },
  cruce: { enc: (v) => (ehObj(v) && typeof v.frase === 'string' && typeof v.papel === 'string' && Object.keys(v).length === 2 ? `${v.frase}@${v.papel}` : undefined), dec: (s) => { const [frase, papel] = s.split('@').map((x) => x.trim()); if (!papel) throw new Error(`"${s}": escreva fala@papel`); return { frase, papel }; } },
  aspecto: {
    enc: (v) => {
      if (!ehObj(v)) return undefined;
      const { lesiones, ...sinais } = v, t = Object.entries(sinais).map(([k, x]) => `${k}=${valor.enc(x)}`);
      for (const l of lesiones || []) { const { tipo, lugar, ...resto } = l; t.push([`${tipo}@${lugar}`, ...Object.entries(resto).map(([k, x]) => `${k}=${valor.enc(x)}`)].join(' ')); }
      return t.length ? t.join(' ; ') : undefined;
    },
    dec: (s) => {
      const out = {};
      for (const t of s.split(/\s*;\s*/).filter(Boolean)) {
        if (t.includes('@')) { const [cab, ...resto] = t.split(/\s+/), [tipo, lugar] = cab.split('@'); (out.lesiones ||= []).push({ tipo, lugar, ...C.mapa.dec(resto.join(' ; ')) }); continue; }
        Object.assign(out, C.mapa.dec(t));
      }
      return out;
    },
  },
  fonte: {
    enc: (v) => {
      const uma = (f) => (ehObj(f) && typeof f.doc === 'string' && Object.keys(f).every((k) => ['doc', 'linea', 'cita'].includes(k)) ? `${f.doc}${f.linea != null ? `, linha ${f.linea}` : ''}${f.cita != null ? `: "${f.cita}"` : ''}` : undefined);
      if (Array.isArray(v)) { const xs = v.map(uma); return xs.length && xs.every(Boolean) ? xs.map((x, i) => `${i + 1}) ${x}`).join(' ') : undefined; }
      return uma(v);
    },
    dec: (s) => {
      const uma = (t) => { const m = t.trim().match(/^(.*?)(?:, linha (\d+))?(?:: "([\s\S]*)")?$/); return so({ doc: m[1], linea: m[2] ? Number(m[2]) : undefined, cita: m[3] }); };
      return /^1\) /.test(s) ? s.split(/\s*(?:^|\s)\d+\) /).filter(Boolean).map(uma) : uma(s);
    },
  },
  json: { enc: (v) => JSON.stringify(v), dec: (s) => JSON.parse(s) },
};
/* a value goes in a column only if it comes back the same */
function cod(c, v) {
  if (v === undefined) return undefined;
  const s = C[c].enc(v);
  if (s === undefined || s !== s.trim() || !s || /[\r\n]/.test(s)) return undefined;
  try { return igual(C[c].dec(s), v) ? s : undefined; } catch { return undefined; }
}
const celula = (s) => (s || '').replace(/\|/g, '\\|');

/* =================================================================================================
   The sections. kv: one value per row (Campo | Valor | Como preencher). linhas: one thing per row.
   de(P) reads them from the case; para(P, x) writes them back. P = { caso, conducta, sospechas, charla }.
   ================================================================================================= */
const FRASES = [['desvios', 'não entendeu'], ['igual', 'nada mudou'], ['quejas', 'demora']];
const TIPOS_NO = [['6.1', 'pregunta'], ['6.2', 'accion'], ['6.3', 'examen'], ['6.4', 'estudio'], ['6.5', 'tratamiento']];
const DONOS = ['paciente', 'personaje', 'ia', 'aspecto', 'triage', 'vitales', 'enfermera', 'estados', 'evolucion', 'flags', 'categorias', 'nodos', 'senalar',
  'papeles_iniciales', 'papeles', 'jefe', 'destinos', 'sellos', 'medidas', 'requiere_msg', 'camilla', 'zonas', 'herramientas', 'no_terminal', 'fuentes'];
const PAC_FORA = ['presentacion', 'desvios', 'igual', 'quejas'];
const tipoDe = (n) => n.tipo || 'pregunta';
const mapaDe = (m) => Object.entries(m || {}).map(([id, v]) => ({ '@id': id, ...v }));
const deMapa = (rows) => (rows.length ? Object.fromEntries(rows.map(({ '@id': id, ...v }) => [id, v])) : undefined);
const R = (col, k, c, ajuda) => ({ col, k, c, ajuda });

const ID = R('Id', 'id', 'texto', 'nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele');
const CAT = R('Categoria', 'cat', 'texto', 'id de uma categoria da 5.2');
const ALIAS = R('Outras formas', 'alias', 'lista', 'como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor');
const SET = R('Revela', 'set', 'lista', 'ids de fatos (5.1) que isto revela');
const ABRE = R('Abre', 'abre', 'lista', 'ids de nós que passam a aparecer depois disto');
const REQ = R('Requer', 'requiere', 'lista', 'fatos que precisam ser verdade antes (ex.: en_camilla)');
const MIN = R('Min', 'min', 'num', 'minutos que o relógio anda (padrão 1)');
const ESTADO = R('Estado', 'estado', 'texto', 'id de um estado (4.1): o paciente passa a ele quando isto faz efeito');
const NOTA = R('Nota', 'nota', 'texto', 'para quem escreve; o aluno não vê');
const OCULTO = R('Oculto', 'oculto', 'sim', '"sim" se só aparece quando outro nó o abre');

const SECOES = [
  { n: '1', t: 'O caso', kv: true,
    ajuda: 'Quem lê no fim (título, diagnóstico, o que revisar) e onde acontece.',
    campos: [
      R('Id', 'id', 'texto', 'Obrigatório. Nome da pasta em casos/: letras minúsculas, sem espaço (ex.: ruben)'),
      R('Título', 'titulo', 'texto', 'Obrigatório. Em espanhol, aparece no livro de casos (ex.: Acidez a las dos de la mañana)'),
      R('Diagnóstico verdadeiro', 'verdad', 'texto', 'Obrigatório. Em espanhol (ex.: IAM inferior con supradesnivel del ST, Killip I)'),
      R('Tema para revisar', 'repasar', 'texto', 'Recomendado. O apunte que o aluno revisa no fim'),
      R('Pergunta de abertura', 'apertura', 'texto', 'Obrigatório. Id da pergunta (6.1) que responde "¿Qué lo trae?"'),
      R('Estado inicial', 'estado', 'texto', 'Obrigatório. bien, dolor, grave ou um estado da 4.1'),
      R('Revisão', 'revision', 'texto', 'rascunho ou revisado. Revisado exige as fontes da 1.1'),
      R('Hospital', 'sede.hospital', 'texto', 'Opcional. Padrão: Hospital General de Agudos'),
      R('Consultório', 'sede.consultorio', 'texto', 'Opcional. Padrão: Consultorio 3'),
      R('Consultório abreviado', 'sede.corto', 'texto', 'Opcional. Padrão: Cons. 3'),
      R('Número da folha', 'sede.hoja', 'texto', 'Opcional. Só dígitos; sem ele sai um número tirado do id'),
      R('Nota para quem escreve', '_nota', 'texto', 'Opcional. O que o caso ensina, a armadilha, o que falta revisar'),
    ],
    de: (P) => semCheio(P.caso, DONOS),
    para: (P, x) => Object.assign(P.caso, x) },
  { n: '1.1', t: 'Fontes do caso',
    ajuda: 'O que sustenta o caso: os nossos apuntes, o livro do Rey ou outro livro de referência da matéria, com a linha ou a página. Obrigatório para marcar o caso como revisado.',
    campos: [R('Documento', 'doc', 'texto', 'o caminho do apunte, ou o livro (ex.: Rey) e o capítulo'), R('Linha', 'linea', 'num', 'linha do apunte ou página do livro'), R('Trecho', 'cita', 'texto', 'a frase que sustenta')],
    de: (P) => P.caso.fuentes || [],
    para: (P, xs) => { if (xs.length) P.caso.fuentes = xs; } },

  { n: '2.1', t: 'Quem é o paciente', kv: true,
    ajuda: 'Nome, idade e sexo valem para todo rosto que fizer esse paciente: o sorteio só oferece quem cabe na ficha.',
    campos: [
      R('Nome', 'paciente.nombre', 'texto', 'Obrigatório. Nome e inicial, como na folha (ex.: Rubén A.)'),
      R('Idade', 'paciente.edad', 'num', 'Obrigatório. 14 a 110'),
      R('Sexo', 'paciente.sexo', 'texto', 'Recomendado. m ou f'),
      R('Espécie', 'paciente.especie', 'texto', 'Opcional. perro, se o caso aceita um cão no papel'),
      R('Hora da chegada', 'paciente.hora', 'texto', 'Obrigatório. HH:MM'),
      R('Rosto', 'paciente.figura', 'figura', 'Recomendado. Um rosto desenhado (chofer, boina, canoso; cães: ovejero, barbudo, mastin) ou o que o sorteio deve respeitar: sexo=m ; tez=medio ; peso=0.3 ; barriga=0.35 ; pelo=corto ; colorPelo=canoso ; barba=bigote ; arriba=campera ; color=azul ; abajo=pantalon ; anteojos=sim ; altura=1.72 ; semilla=12'),
      R('Modelo 3D', 'personaje.modelo', 'texto', 'Opcional. Id na página do elenco (ex.: Male_Adult_05)'),
      R('Roupa de outro modelo', 'personaje.ropa', 'texto', 'Opcional'),
      R('Como chega', 'paciente.llega', 'texto', 'Recomendado. Em espanhol (ex.: caminando, solo)'),
      R('Mão ao entrar', 'paciente.entra', 'texto', 'Opcional. epigastrio, pecho, frente ou ninguna. Padrão: epigastrio se chega com dor'),
      R('No bolso', 'paciente.bolsillo', 'texto', 'Opcional. Hoje só cigarrillos tem desenho'),
      R('Aparência ao chegar', 'aspecto', 'aspecto', 'Recomendado. sudor, palidez, cianosis, ictericia, rubor de 0 a 1, e até 4 lesões tipo@lugar (corte, hematoma, raspon @ frente, ceja_der, ceja_izq, ojo_der, ojo_izq, pomulo_der, pomulo_izq, mejilla_der, mejilla_izq, menton) com grado e tamano. Ex.: sudor=1 ; palidez=0.5 ; corte@ceja_izq grado=0.8 tamano=1.3'),
      R('Quem é, numa frase (para a IA)', 'ia.quien', 'texto', 'Recomendado. Em espanhol: responde o que o interrogatório não prevê, no personagem'),
      R('Personalidade (para a IA)', 'ia.personalidad', 'texto', 'Recomendado. Jeito de falar, o que esconde, o que minimiza'),
      R('Pede licença', 'paciente.permiso', 'texto', 'Opcional. Padrão: Permiso, doctor.'),
      R('Já está deitado', 'paciente.ya', 'texto', 'Opcional. Padrão: Ya estoy, doctor.'),
      R('Despedida na alta', 'paciente.sale.alta', 'texto', 'Opcional. Padrão: Gracias, doctor.'),
      R('Despedida nos outros destinos', 'paciente.sale.otro', 'texto', 'Opcional. Padrão: Gracias, doctor.'),
    ],
    de: (P) => so({ paciente: semCheio(P.caso.paciente, PAC_FORA), personaje: P.caso.personaje, ia: P.caso.ia, aspecto: P.caso.aspecto }),
    para: (P, x) => { P.caso.paciente = { ...(P.caso.paciente || {}), ...(x.paciente || {}) }; for (const k of ['personaje', 'ia', 'aspecto']) if (x[k] !== undefined) P.caso[k] = x[k]; } },
  { n: '2.2', t: 'A chegada',
    ajuda: 'O médico cumprimenta, pergunta o nome e o que o traz. Na janela só o paciente fala: a fala do médico vai para o registro. A última linha é só a pergunta de abertura, sem resposta (quem responde é a pergunta da 6.1).',
    campos: [R('O médico diz', 'dice', 'texto', 'em espanhol'), R('O paciente responde', 'responde', 'texto', 'em espanhol; vazio na última linha'), R('Escreve', 'escribe', 'texto', '"nombre" no passo em que o médico anota o nome')],
    de: (P) => (P.caso.paciente && P.caso.paciente.presentacion) || [],
    para: (P, xs) => { if (xs.length) (P.caso.paciente ||= {}).presentacion = xs; } },
  { n: '2.3', t: 'Frases soltas do paciente',
    ajuda: 'Três ou quatro de cada, para não repetir. Situação: "não entendeu" (a pergunta não fez sentido para ele), "nada mudou" (o remédio não fez nada), "demora" (a espera o incomoda). Sem elas, vale o padrão comum.',
    campos: [R('Situação', 'tipo', 'texto', 'não entendeu, nada mudou ou demora'), R('Frase', 'frase', 'texto', 'em espanhol')],
    de: (P) => FRASES.flatMap(([k, tipo]) => ((P.caso.paciente || {})[k] || []).map((frase) => ({ tipo, frase }))),
    para: (P, xs) => {
      for (const x of xs) if (!FRASES.some(([, t]) => t === x.tipo)) throw new Error(`2.3: situação "${x.tipo}" (sim: ${FRASES.map(([, t]) => t).join(', ')})`);
      for (const [k, tipo] of FRASES) { const fs = xs.filter((x) => x.tipo === tipo).map((x) => x.frase); if (fs.length) (P.caso.paciente ||= {})[k] = fs; }
    } },

  { n: '3', t: 'Triagem, sinais vitais e enfermagem', kv: true,
    ajuda: 'O que a enfermagem escreveu antes do médico ver o paciente.',
    campos: [
      R('Cor da triagem', 'triage.color', 'texto', 'Obrigatório (ex.: Verde)'),
      R('Motivo', 'triage.motivo', 'texto', 'Obrigatório. Como a enfermagem escreveu, em espanhol'),
      R('Nota da enfermagem', 'triage.enfermeria', 'texto', 'Recomendado'),
      R('TA', 'vitales.TA', 'texto', 'Obrigatório (ex.: 150/90)'),
      R('FC', 'vitales.FC', 'num', 'Obrigatório'),
      R('FR', 'vitales.FR', 'num', 'Obrigatório'),
      R('SatO2', 'vitales.SatO2', 'texto', 'Obrigatório (ex.: 96%)'),
      R('Temperatura', 'vitales.T', 'texto', 'Obrigatório (ex.: 36,4)'),
      R('Nome da enfermeira', 'enfermera.nombre', 'texto', 'Opcional. Padrão: Marta'),
      R('Como ela apresenta o paciente', 'enfermera.presenta', 'texto', 'Opcional. Para o registro'),
      R('Como ela o chama', 'enfermera.llama', 'texto', 'Opcional. Para o registro'),
    ],
    de: (P) => so({ triage: P.caso.triage, vitales: P.caso.vitales, enfermera: P.caso.enfermera }),
    para: (P, x) => Object.assign(P.caso, x) },

  { n: '4.1', t: 'Estados do paciente',
    ajuda: 'Como ele está, do corredor em diante. bien, dolor e grave já existem; aqui se ajusta um deles ou se cria outro. Vazio = o valor de sempre.',
    campos: [R('Id', '@id', 'texto', 'bien, dolor, grave ou um nome novo'), R('Nome', 't', 'texto', 'para o dono, em português'), R('Suor', 'suda', 'num', '0 a 2'), R('Palidez', 'palido', 'num', '0 a 2'),
      R('Dor', 'dolor', 'num', '0 a 3: quanto a dor aparece'), R('Respira', 'respira', 'num', 'respirações contra um homem calmo (1)'), R('Gestos', 'gestos', 'lista', 'rub (estômago), chest (peito), brow (testa), em ordem de hábito'),
      R('Aparência', 'aspecto', 'aspecto', 'como em 2.1')],
    de: (P) => mapaDe(P.caso.estados),
    para: (P, xs) => { const m = deMapa(xs); if (m) P.caso.estados = m; } },
  { n: '4.2', t: 'Evolução com o tempo',
    ajuda: 'Ele muda sozinho com o tempo, salvo se o que a linha diz foi feito antes. O minuto conta da chegada. O relógio não anda sozinho por isso: anda com o que o médico faz.',
    campos: [R('Minuto', 'min', 'num', 'desde a chegada'), R('Estado', 'estado', 'texto', 'id de 4.1'), R('Salvo se feito', 'salvo', 'lista', 'ids de nós (6.x) que evitam a mudança'), R('O paciente diz', 'dice', 'texto', 'em espanhol, quando muda')],
    de: (P) => P.caso.evolucion || [],
    para: (P, xs) => { if (xs.length) P.caso.evolucion = xs; } },

  { n: '5.1', t: 'Fatos',
    ajuda: 'Cada coisa que o aluno pode descobrir tem um nome curto que aparece na folha. Todo fato tem que ser revelado por algum nó (coluna Revela). Marque bandeira vermelha e fator de risco.',
    campos: [R('Id', '@id', 'texto', 'nome curto'), R('Fato', 'label', 'texto', 'em espanhol, como sai na folha (ex.: Dolor opresivo)'), R('Bandeira vermelha', 'roja', 'sim', 'sim ou vazio'), R('Fator de risco', 'factor', 'sim', 'sim ou vazio')],
    de: (P) => mapaDe(P.caso.flags),
    para: (P, xs) => { const m = deMapa(xs); if (m) P.caso.flags = m; } },
  { n: '5.2', t: 'Categorias',
    ajuda: 'Os capítulos do livro de perguntas (ex.: lo que siente, antecedentes, hábitos).',
    campos: [R('Id', 'id', 'texto', 'nome curto'), R('Nome', 'label', 'texto', 'em espanhol')],
    de: (P) => P.caso.categorias || [],
    para: (P, xs) => { if (xs.length) P.caso.categorias = xs; } },

  { n: '6.1', t: 'Perguntas', tipo: 'pregunta',
    ajuda: 'Uma linha por pergunta que importa; as que não importam o jogo responde no personagem. As respostas vão na 6.7.',
    campos: [ID, CAT, R('Pergunta', 'q', 'texto', 'como o médico pergunta, em espanhol'), ALIAS, SET, ABRE, OCULTO,
      R('Só depois', 'solo_despues', 'sim', '"sim" se só faz sentido depois de outra que a abre'), R('Cruza com', 'requiere_cruce', 'cruce', 'fala@papel: a resposta verdadeira só vem depois de cruzar a fala com o papel'), REQ, MIN, ESTADO, NOTA] },
  { n: '6.2', t: 'Ações', tipo: 'accion',
    ajuda: 'Pedir que deite, que tire a camisa... A de deitar (a_camilla) já vem do padrão comum; escreva-a só para mudar a resposta.',
    campos: [ID, CAT, R('Ação', 'q', 'texto', 'em espanhol'), ALIAS, SET, ABRE, REQ, MIN, ESTADO, NOTA] },
  { n: '6.3', t: 'Exame físico', tipo: 'examen',
    ajuda: 'Na maca. Manobras do catálogo: ex_piel, ex_murphy, ex_yugular, ex_cor, ex_pulmon, ex_abdomen, ex_pulsos. Outra manobra precisa de desenho: escreva na seção 9.',
    campos: [ID, CAT, R('Manobra', 'q', 'texto', 'em espanhol'), ALIAS, R('Zona', 'zona', 'texto', 'cara, cuello, torax, abdomen ou brazo'), R('Instrumento', 'herramienta', 'texto', 'estetoscopio ou tensiometro'), REQ, SET, ABRE, MIN, NOTA] },
  { n: '6.4', t: 'Estudos', tipo: 'estudio',
    ajuda: 'Do formulário comum: ecg, derechas; glucemia, hemograma, ionograma, renal, hepatograma, amilasa, troponina, coagulograma, gasometria, dimero, orina; rx_torax, rx_abdomen, eco_abdomen. Só os que mudam neste caso; os outros saem "sin alteraciones relevantes". O resultado vai na 6.7.',
    campos: [ID, CAT, R('Estudo', 'q', 'texto', 'em espanhol'), R('Item do formulário', 'item', 'texto', 'id da lista acima'), ALIAS, SET, ABRE, OCULTO,
      R('Papel', 'papel', 'texto', 'id de um papel de resultado (7.2) que sai impresso'), R('Demora', 'demora', 'num', 'minutos até o resultado'), MIN, R('Enfermagem diz', 'enfermera', 'texto', 'em espanhol, quando termina'), NOTA] },
  { n: '6.5', t: 'Tratamentos', tipo: 'tratamiento',
    ajuda: 'Do formulário comum (cada dose já tem fonte): paracetamol, dipirona, ketorolac, diclofenac, tramadol, morfina; omeprazol, antiacido, hioscina, metoclopramida, ondansetron; aas, clopidogrel, nitroglicerina, atenolol, enalapril, furosemida, heparina, amiodarona; salbutamol, ipratropio, oxigeno; hidrocortisona, dexametasona, difenhidramina, adrenalina; diazepam, lorazepam, haloperidol; amoxiclav, ceftriaxona; fisiologica, ringer; via, monitor, sonda. Fora da lista: seção 9.',
    campos: [ID, CAT, R('Tratamento', 'q', 'texto', 'em espanhol'), R('Item do formulário', 'item', 'texto', 'id da apresentação (ex.: aas_300, omeprazol_vo)'), ALIAS, SET,
      R('Alivia', 'alivia', 'sim', '"sim" se calma as queixas'), ESTADO, MIN, R('Enfermagem diz', 'enfermera', 'texto', 'em espanhol'), R('Paciente diz depois', 'paciente', 'texto', 'em espanhol, quando faz efeito'), NOTA] },
  { n: '6.6', t: 'Conversa',
    ajuda: 'O que não é interrogatório: cumprimento, "gracias", "tranquilo", o nome. Não vai para a folha. Sem isto, vale o padrão comum.',
    campos: [ID, R('O médico diz', 'q', 'texto', 'em espanhol'), ALIAS, R('O paciente responde', 't', 'texto', 'em espanhol; se muda conforme o que já se sabe, as versões vão na 6.7'), R('Na folha', 'hoja', 'simnao', 'não, quase sempre'), MIN],
    de: (P) => (P.charla || []).map((x) => (Array.isArray(x.r) && x.r.length ? sem(x, ['r']) : x)),
    para: (P, xs) => { if (xs.length) P.charla = xs; } },
  { n: '6.7', t: 'Respostas',
    ajuda: 'O que sai de cada nó (pergunta, ação, exame, estudo, tratamento) e das falas da conversa (6.6) que mudam. Um nó pode ter várias linhas: vale a primeira cuja condição "Só se" está cumprida; a última costuma não ter condição.',
    campos: [R('Nó', '@no', 'texto', 'id do nó ou da fala da 6.6'), R('Só se', 'si', 'lista', 'fatos que precisam estar descobertos'), R('Resposta', 't', 'texto', 'em espanhol: a fala do paciente, o achado ou o laudo'),
      R('Anota', 'anota', 'texto', 'a anotação curta na folha, em espanhol'), R('Gesto', 'gesto', 'texto', 'o que ele faz enquanto responde, em espanhol'), R('Close', 'close', 'texto', 'puno, sudor ou palidez: a câmera aproxima'),
      R('Reação', 'reaccion', 'mapa', 'emoções de 0 a 1 (alegria, tristeza, dolor, miedo, enojo, asco, cansancio) e mano=frente, garganta, pecho, pecho_izq, epigastrio, hipocondrio_der ou abdomen. Ex.: dolor=0.4 ; mano=epigastrio'),
      R('Aparência', 'aspecto', 'aspecto', 'muda por um momento, como em 2.1')],
    de: (P) => [...(P.caso.nodos || []), ...(P.charla || [])].filter((n) => Array.isArray(n.r) && n.r.length).flatMap((n) => n.r.map((r) => ({ '@no': n.id, ...r }))),
    para: (P, xs) => {
      const por = new Map([...(P.caso.nodos || []), ...(P.charla || [])].map((n) => [n.id, n]));
      for (const { '@no': id, ...r } of xs) { const n = por.get(id); if (!n) throw new Error(`6.7: "${id}" não está em 6.1 a 6.5 nem na 6.6`); (n.r ||= []).push(r); }
    } },

  { n: '6.8', t: 'O que se aponta',
    ajuda: 'O médico aponta com "¿Y esto?" para algo que se vê: a testa (suor) ou o bolso. Papéis se apontam pela pergunta que cruza (6.1, Cruza com).',
    campos: [R('Onde', 'en', 'texto', 'frente ou bolsillo'), R('O médico pergunta', 'pregunta', 'texto', 'em espanhol'), R('O paciente diz', 'dice', 'texto', 'em espanhol')],
    de: (P) => P.caso.senalar || [],
    para: (P, xs) => { if (xs.length) P.caso.senalar = xs; } },

  { n: '7.1', t: 'Papéis na mesa desde o começo',
    ajuda: 'A folha de guardia sempre está. Aqui vai a receita ou outro papel que ele trouxe.',
    campos: [ID, R('Título', 'titulo', 'texto', 'em espanhol'), R('Campos', 'campos', 'mapa', 'linha a linha: med1=Enalapril 10 mg ; med2=Metformina 850 mg ; fecha=12/10'), R('Como chega', 'llega', 'texto', 'o gesto, em espanhol'), R('Nota', 'nota', 'texto', 'para quem escreve')],
    de: (P) => P.caso.papeles_iniciales || [],
    para: (P, xs) => { if (xs.length) P.caso.papeles_iniciales = xs; } },
  { n: '7.2', t: 'Papéis de resultado',
    ajuda: 'Laudos e traçados que um estudo entrega (6.4, coluna Papel). Tipo ecg leva FC e o ST por derivação, em mm (I, II, III, aVR, aVL, aVF, V1 a V6); tipo informe leva cabeçalho, e as linhas são a resposta do estudo.',
    campos: [R('Id', '@id', 'texto', 'nome curto'), R('Tipo', 'tipo', 'texto', 'ecg ou informe'), R('Título', 'titulo', 'texto', 'em espanhol'), R('Cabeçalho', 'encabezado', 'texto', 'em espanhol'), R('FC', 'fc', 'num', 'só ecg'), R('ST', 'st', 'mapa', 'só ecg. Ex.: II=2 ; III=2.5 ; aVF=2 ; aVL=-1')],
    de: (P) => mapaDe(P.caso.papeles),
    para: (P, xs) => { const m = deMapa(xs); if (m) P.caso.papeles = m; } },

  { n: '8.1', t: 'Conduta: quando a enfermeira segura o tratamento', kv: true,
    ajuda: 'O que ela diz quando o tratamento vem antes da hora. {x} é a suspeita marcada.',
    campos: [
      R('O que se precisa saber antes', 'sabe', 'texto', 'id do fato que libera o tratamento (ex.: ecg_leido)'),
      R('Pediu sem saber o que trata', 'antes', 'texto', 'em espanhol'),
      R('Marcou suspeita sem nada que a confirme', 'antes_sospecha', 'texto', 'em espanhol; {x} = a suspeita'),
      R('O estudo está pronto e não foi lido', 'sin_leer', 'texto', 'em espanhol'),
      R('Certo, mas cedo demais', 'temprano', 'texto', 'em espanhol'),
      R('Só depois do achado', 'despues', 'lista', 'itens do formulário que só vão depois'),
      R('Nota para quem escreve', '_nota', 'texto', ''),
    ],
    de: (P) => semCheio(P.conducta, ['frena']),
    para: (P, x) => { if (!vazio(x)) P.conducta = { ...(P.conducta || {}), ...x }; } },
  { n: '8.2', t: 'Conduta: o que é erro',
    ajuda: 'A enfermeira segura o remédio e diz por quê. Obrigatório: o porquê e a fonte.',
    campos: [R('Item', '@id', 'texto', 'id do formulário'), R('Por que não', 'porque', 'texto', 'em espanhol, dito pela enfermeira'), R('Liberado se', 'salvo', 'lista', 'fatos'),
      R('Fonte', 'fuente', 'fonte', 'documento, linha N: "trecho". Várias: 1) ... 2) ...')],
    de: (P) => mapaDe((P.conducta || {}).frena),
    para: (P, xs) => { const m = deMapa(xs); if (m) (P.conducta ||= {}).frena = m; } },

  { n: '8.3', t: 'Suspeitas', kv: true,
    ajuda: 'Para que serve a lista de suspeitas da folha.',
    campos: [R('Motivo', 'motivo', 'texto', 'para quem escreve'), R('Nota para quem escreve', '_nota', 'texto', '')],
    de: (P) => semCheio(P.sospechas, ['sospechas']),
    para: (P, x) => { if (!vazio(x)) P.sospechas = { ...(P.sospechas || {}), ...x }; } },
  { n: '8.4', t: 'Hipóteses que o aluno pode marcar',
    ajuda: 'De 3 a 6 diagnósticos diferenciais. O que sustenta cada um vai na 8.5.',
    campos: [ID, R('Hipótese', 'label', 'texto', 'em espanhol')],
    de: (P) => ((P.sospechas || {}).sospechas || []).map(({ items: _i, ...s }) => s),
    para: (P, xs) => { if (xs.length) (P.sospechas ||= {}).sospechas = xs.map((s) => ({ ...s, items: [] })); } },
  { n: '8.5', t: 'O que sustenta cada hipótese',
    ajuda: 'Cada pergunta, exame, estudo ou remédio que aponta para a hipótese, com o porquê e a fonte. O jogo realça esse caminho quando o aluno marca a hipótese.',
    campos: [R('Hipótese', '@sos', 'texto', 'id da 8.4'), R('Item', 'id', 'texto', 'id de um nó ou de um item do formulário'), R('Tipo', 'tipo', 'texto', 'pregunta, examen, estudio, medicacion...'), R('Por quê', 'por', 'texto', 'em espanhol'), R('Fonte', 'fuente', 'fonte', 'documento, linha N: "trecho"')],
    de: (P) => ((P.sospechas || {}).sospechas || []).flatMap((s) => (s.items || []).map((i) => ({ '@sos': s.id, ...i }))),
    para: (P, xs) => {
      const S = (P.sospechas || {}).sospechas || [];
      for (const { '@sos': id, ...i } of xs) { const s = S.find((x) => x.id === id); if (!s) throw new Error(`8.5: a hipótese "${id}" não está na 8.4`); s.items.push(i); }
    } },

  { n: '9.1', t: 'O médico de plantão', kv: true,
    ajuda: 'Ele ouve o aluno no telefone, dá pistas quando falta algo e aprova ou não.',
    campos: [
      R('Nome', 'nombre', 'texto', 'Opcional. Padrão: Dr. Ibarra'),
      R('Quando o aluno liga', 'entra', 'texto', 'Padrão: A ver, contame.'),
      R('O que o aluno apresenta', 'presentar', 'lista', '2 a 4 itens. Padrão: Lo que tiene ; Lo que pienso ; Lo que quiero hacer'),
      R('Minutos da ligação', 'min', 'num', 'Padrão: 3'),
      R('Aprova', 'aprueba', 'texto', 'Obrigatório'),
      R('Hipótese errada', 'hipotesis_errada', 'texto', 'Recomendado'),
      R('Plano errado', 'plan_errado', 'texto', 'Recomendado'),
    ],
    de: (P) => semCheio(P.caso.jefe, ['pistas', 'intercepta', 'hipotesis', 'planes']),
    para: (P, x) => { P.caso.jefe = { ...(P.caso.jefe || {}), ...x }; } },
  { n: '9.2', t: 'Pistas do médico de plantão',
    ajuda: 'Em ordem: quando falta o fato, ele diz a frase.',
    campos: [R('Falta', 'falta', 'lista', 'fatos'), R('Ele diz', 't', 'texto', 'em espanhol')],
    de: (P) => (P.caso.jefe || {}).pistas || [],
    para: (P, xs) => { if (xs.length) (P.caso.jefe ||= {}).pistas = xs; } },
  { n: '9.3', t: 'Quando ele segura o carimbo',
    ajuda: 'O aluno vai carimbar sem ter feito algo: ele intercepta.',
    campos: [R('Carimbo', 'sello', 'texto', 'alta, observacion ou pase'), R('Falta', 'falta', 'lista', 'fatos'), R('Ele diz', 't', 'texto', 'em espanhol')],
    de: (P) => (P.caso.jefe || {}).intercepta || [],
    para: (P, xs) => { if (xs.length) (P.caso.jefe ||= {}).intercepta = xs; } },
  { n: '9.4', t: 'Hipóteses para apresentar',
    ajuda: 'O que o aluno diz que o paciente tem, no telefone. Uma é a correta.',
    campos: [ID, R('Hipótese', 'label', 'texto', 'em espanhol'), R('Correta', 'correcta', 'simnao', 'sim ou não')],
    de: (P) => (P.caso.jefe || {}).hipotesis || [],
    para: (P, xs) => { if (xs.length) (P.caso.jefe ||= {}).hipotesis = xs; } },
  { n: '9.5', t: 'Planos para apresentar',
    ajuda: 'De 2 a 4 condutas, uma correta.',
    campos: [ID, R('Plano', 'label', 'texto', 'em espanhol'), R('Correto', 'correcta', 'simnao', 'sim ou não')],
    de: (P) => (P.caso.jefe || {}).planes || [],
    para: (P, xs) => { if (xs.length) (P.caso.jefe ||= {}).planes = xs; } },

  { n: '10.1', t: 'Destinos e veredicto',
    ajuda: 'O que acontece com cada carimbo. O id começa por alta, observacion ou pase_<serviço> (ex.: pase_coronaria); uma variante leva um sufixo (pase_coronaria_incompleto) e diz o que precisa. Veredictos: bien, con faltas, error, error grave, rechazado (com rechazado o aluno escolhe outro carimbo).',
    campos: [R('Id', '@id', 'texto', 'alta, observacion, pase_<serviço>[_variante]'), R('Veredicto', 'veredicto', 'texto', 'bien, con faltas, error, error grave, rechazado'), R('Precisa', 'requiere', 'lista', 'fatos feitos antes'), R('Só se', 'si', 'lista', 'fatos'), R('O que acontece', 't', 'texto', 'o texto do final, em espanhol')],
    de: (P) => mapaDe(P.caso.destinos),
    para: (P, xs) => { const m = deMapa(xs); if (m) P.caso.destinos = m; } },
  { n: '10.2', t: 'Carimbos', kv: true,
    ajuda: 'Os carimbos da barra. Os serviços do passe vão na 10.3. Até 7 carimbos ao todo.',
    campos: [R('Alta', 'alta.label', 'texto', 'nome do carimbo'), R('Pautas de alarme da alta', 'alta.pautas', 'lista', 'em espanhol'), R('Observação', 'observacion.label', 'texto', 'nome do carimbo'),
      R('Camas da observação', 'observacion.camas', 'lista', ''), R('Indicações da observação', 'observacion.indicaciones', 'lista', 'em espanhol'), R('Passe', 'pase.label', 'texto', 'nome do carimbo')],
    de: (P) => { const S = P.caso.sellos; if (!S) return {}; return so({ ...S, pase: S.pase ? semCheio(S.pase, ['servicios']) : undefined }); },
    para: (P, x) => { if (vazio(x)) return; P.caso.sellos = junta(P.caso.sellos || {}, x); } },
  { n: '10.3', t: 'Serviços do passe',
    ajuda: 'Os serviços que recebem o passe. Sem esta tabela: unidad coronaria, clínica médica, cirugía, terapia intensiva.',
    campos: [R('Id', 'id', 'texto', 'letras minúsculas, sem _'), R('Nome', 'label', 'texto', 'em espanhol')],
    de: (P) => ((P.caso.sellos || {}).pase || {}).servicios || [],
    para: (P, xs) => { if (xs.length) ((P.caso.sellos ||= {}).pase ||= {}).servicios = xs; } },
  { n: '10.4', t: 'O que se mede no final',
    ajuda: 'Minutos até um fato (id puerta_<fato>, com meta), quantos de uma lista de fatos (coluna Conta), pistas pedidas (id pistas).',
    campos: [ID, R('Medida', 'label', 'texto', 'em espanhol'), R('Meta', 'meta', 'num', 'minutos'), R('Conta', 'de', 'lista', 'fatos')],
    de: (P) => P.caso.medidas || [],
    para: (P, xs) => { if (xs.length) P.caso.medidas = xs; } },

  { n: '11', t: 'Sala e exame (quase nunca muda)', kv: true,
    ajuda: 'Já vem do padrão comum (casos/comun/padrao.json). Preencha só para mudar.',
    campos: [R('Fato de estar deitado', 'camilla.flag', 'texto', 'padrão en_camilla'), R('Ação de deitar', 'camilla.accion', 'texto', 'padrão a_camilla'),
      R('O que ele diz se falta um fato', 'requiere_msg', 'mapa', 'fato=frase. Ex.: en_camilla=¿Me acuesto, doctor?'), R('Zonas do corpo', 'zonas', 'mapa', 'id=nome'), R('Instrumentos', 'herramientas', 'mapa', 'id=nome'),
      R('Veredictos que não encerram', 'no_terminal', 'lista', 'padrão rechazado')],
    de: (P) => so({ camilla: P.caso.camilla, requiere_msg: P.caso.requiere_msg, zonas: P.caso.zonas, herramientas: P.caso.herramientas, no_terminal: P.caso.no_terminal }),
    para: (P, x) => Object.assign(P.caso, x) },
];
for (const [n, tipo] of TIPOS_NO) {
  const s = SECOES.find((x) => x.n === n);
  s.de = (P) => (P.caso.nodos || []).filter((x) => tipoDe(x) === tipo).map((x) => (Array.isArray(x.r) && x.r.length ? sem(x, ['r']) : x)).map((x) => (tipo === 'pregunta' || !x.tipo ? x : sem(x, ['tipo'])));
  s.para = (P, xs) => { (P.caso.nodos ||= []).push(...xs.map((x) => (tipo === 'pregunta' ? x : { ...x, tipo: x.tipo || tipo }))); };
}

/* ---------- writing ---------- */
const linhaTab = (cs) => `| ${cs.map(celula).join(' | ')} |`;
function tabela(s, P) {
  const cols = [...s.campos.map((c) => c.col), 'Outros'];
  if (s.kv) {
    const o = P ? s.de(P) : {}, R0 = {}, rows = s.campos.map((c) => { const e = cod(c.c, pega(o, c.k)); if (e !== undefined) poe(R0, c.k, C[c.c].dec(e)); return [c.col, e || '', c.ajuda]; });
    const resto = P ? tira(o, R0) : undefined;
    return [linhaTab(['Campo', 'Valor', 'Como preencher']), '|---|---|---|', ...rows.map(linhaTab), linhaTab(['Outros', resto === undefined ? '' : JSON.stringify(resto), 'JSON do que não cabe acima; deixe vazio'])].join('\n');
  }
  const xs = P ? s.de(P) : [];
  const rows = xs.map((x) => {
    const R0 = {}, cs = s.campos.map((c) => { const e = cod(c.c, x[c.k]); if (e !== undefined) R0[c.k] = C[c.c].dec(e); return e || ''; });
    const resto = tira(x, R0);
    return [...cs, resto === undefined ? '' : JSON.stringify(resto)];
  });
  if (!rows.length) rows.push(cols.map(() => ''));
  return [linhaTab(cols), `|${cols.map(() => '---').join('|')}|`, ...rows.map(linhaTab), ...(P ? [] : [])].join('\n');
}
const colunas = (s) => (s.kv ? '' : `\n${s.campos.map((c) => `- **${c.col}**: ${c.ajuda}.`).join('\n')}\n- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.\n`);

const CABECA = `# Ficha de caso clínico: Guardia

Tudo o que o jogo precisa para montar um caso: quem é o paciente, o que ele diz, o exame, os estudos, o tratamento, o médico de plantão e o final. Preencha as tabelas; o texto em volta é ajuda e o conversor ignora. Depois:

    node casos/ficha.mjs para-caso minha-ficha.md

O conversor confere tudo (valida.mjs) e escreve \`casos/<id>/\`. Se algo não fecha, ele diz a seção e a linha e não escreve nada. Exemplo completo: \`casos/ficha-ruben.md\` (um IAM inferior que chega dizendo que é acidez).

## Como preencher

- **Língua.** O que o aluno lê ou ouve vai em espanhol rioplatense: falas do paciente, da enfermeira e do médico de plantão, anotações, laudos. Os nomes de campo e as notas para quem escreve ficam em português.
- **Fontes.** Tudo o que é clínico tem fonte: os nossos apuntes, o livro do Rey ou outro livro de referência da matéria, com a linha ou a página (1.1, 8.2, 8.5). Nenhuma prova real se nomeia no caso.
- **Ids.** Nomes curtos sem espaço nem acento (\`dolor_pecho\`). As tabelas se referem umas às outras por eles: um fato da 5.1 aparece em Revela, Requer e Precisa; um nó da 6.x aparece em Abre e na 6.7.
- **Listas** se separam com \`;\`. **Pares** se escrevem \`chave=valor ; chave=valor\`. **Sim** é "sim"; vazio é não.
- **Vazio** é "não tem" ou "o padrão comum" (\`casos/comun/padrao.json\`: enfermeira, maca, médico de plantão, frases soltas, cumprimentos).
- **Valores fechados.** Onde a ajuda lista os valores, só esses valem. Se o caso precisa de outro (um objeto no bolso, uma lesão, um serviço, um remédio fora do formulário), escreva na seção 12: é desenho ou código novo, feito antes de montar.
- **Obrigatório, Recomendado, Opcional.** Sem o obrigatório o caso não monta. Sem o recomendado monta, mas fica pobre.
`;
const PEDIDOS = `
## 12. O que este caso precisa e o jogo ainda não tem

Texto livre: um objeto no bolso, um quadro de close, uma manobra, um remédio, um serviço, uma lesão. O conversor ignora esta seção.

-
`;
const TITULO_GRUPO = { 1: 'O caso', 2: 'O paciente', 3: 'Triagem', 4: 'Como ele está', 5: 'Fatos e categorias', 6: 'Interrogatório, exame, estudos e tratamento', 7: 'Papéis', 8: 'Conduta e hipóteses', 9: 'O médico de plantão', 10: 'O final', 11: 'Sala' };

export function fichaDe(P) {
  const out = [CABECA];
  let grupo = '';
  for (const s of SECOES) {
    const g = s.n.split('.')[0];
    if (s.n.includes('.') && g !== grupo) out.push(`## ${g}. ${TITULO_GRUPO[g]}\n`);
    grupo = g;
    out.push(`${s.n.includes('.') ? '###' : '##'} ${s.n}. ${s.t}\n\n${s.ajuda}\n${colunas(s)}\n${tabela(s, P)}\n`);
  }
  out.push(PEDIDOS);
  return out.join('\n');
}

/* ---------- reading ---------- */
function tabelas(md) {
  const T = new Map(); let n = null, atual = null;
  for (const linha of md.replace(/\r\n/g, '\n').split('\n')) {
    const h = linha.match(/^#{2,3}\s+(\d+(?:\.\d+)?)\.?\s/);
    if (h) { n = h[1]; atual = null; continue; }
    if (!/^\s*\|/.test(linha)) { if (atual) n = null; atual = null; continue; }
    if (!n) continue;
    if (!atual) { if (T.has(n)) continue; atual = []; T.set(n, atual); }
    const cs = linha.trim().replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
    if (cs.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    atual.push(cs);
  }
  return T;
}
function lerSecao(s, linhas) {
  const [cab, ...corpo] = linhas, onde = (i) => `seção ${s.n} (${s.t}), linha ${i + 1}`;
  const dec = (c, v, i) => { if (!v) return undefined; try { return C[c.c].dec(v); } catch (e) { throw new Error(`${onde(i)}, ${c.col}: ${e.message}`); } };
  const outros = (v, i) => { if (!v) return undefined; try { return JSON.parse(v); } catch { throw new Error(`${onde(i)}, Outros: não é JSON`); } };
  if (s.kv) {
    const o = {};
    corpo.forEach((cs, i) => {
      const [rot, v] = cs;
      if (rot === 'Outros') { Object.assign(o, junta(o, outros(v, i))); return; }
      const c = s.campos.find((x) => x.col === rot);
      if (!c) throw new Error(`${onde(i)}: campo "${rot}" não existe (sim: ${s.campos.map((x) => x.col).join(', ')})`);
      const x = dec(c, v, i); if (x !== undefined) poe(o, c.k, junta(pega(o, c.k), x));
    });
    return o;
  }
  const idx = cab.map((col) => s.campos.find((c) => c.col === col) || (col === 'Outros' ? 'Outros' : null));
  cab.forEach((col, i) => { if (!idx[i]) throw new Error(`seção ${s.n}: coluna "${col}" não existe (sim: ${s.campos.map((c) => c.col).join(', ')}, Outros)`); });
  return corpo.filter((cs) => cs.some(Boolean)).map((cs, i) => {
    let o = {};
    cs.forEach((v, j) => { const c = idx[j]; if (!c) return; if (c === 'Outros') o = junta(o, outros(v, i)); else { const x = dec(c, v, i); if (x !== undefined) o[c.k] = junta(o[c.k], x); } });
    return o;
  });
}
export function casoDe(md) {
  const T = tabelas(md), P = { caso: {}, conducta: undefined, sospechas: undefined, charla: undefined };
  for (const s of SECOES) { const t = T.get(s.n); if (!t) throw new Error(`falta a seção ${s.n} (${s.t}) ou a tabela dela`); s.para(P, lerSecao(s, t)); }
  if (P.conducta === undefined) P.conducta = null;
  return P;
}

/* ---------- the case as it is on disk ---------- */
const le = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : undefined);
export function cru(id) {
  const d = path.join(DIR, id);
  if (!existsSync(path.join(d, 'caso.json'))) throw new Error(`não existe o caso "${id}"`);
  const ch = le(path.join(d, 'charla.json'));
  return { caso: le(path.join(d, 'caso.json')), conducta: le(path.join(d, 'conducta.json')) ?? null, sospechas: le(path.join(d, 'sospechas.json')), charla: ch && ch.charla };
}

/* ---------- the command line ---------- */
async function main() {
  const [cmd, a, b] = process.argv.slice(2), flags = new Set(process.argv.slice(2).filter((x) => x.startsWith('--')));
  const grava = (f, s) => { if (f) { writeFileSync(f, s); console.log(`escrito ${f}`); } else process.stdout.write(s); };
  if (cmd === 'modelo') return grava(a, fichaDe(null));
  if (cmd === 'para-ficha') return grava(b, fichaDe(cru(a)));
  if (cmd === 'para-caso') {
    const P = casoDe(readFileSync(a, 'utf8')), id = P.caso.id;
    if (!id || !/^[a-z0-9_-]+$/.test(id)) throw new Error('seção 1: o Id do caso falta ou tem caractere que não vale (letras minúsculas, números, _ e -)');
    const d = path.join(DIR, id);
    if (existsSync(d) && !flags.has('--sobrescreve')) throw new Error(`casos/${id}/ já existe: use --sobrescreve para trocar`);
    const { completa } = await import('./arma.mjs'), { valida } = await import('./valida.mjs');
    const ler = (p) => JSON.parse(readFileSync(path.join(DIR, p), 'utf8'));
    const j = completa(P.caso, P.charla || []);
    const erros = valida({ id, caso: j.caso, conducta: P.conducta, sospechas: P.sospechas || { sospechas: [] }, charla: j.charla, formulario: ler('comun/formulario.json'), fuentes: ler('comun/fuentes-formulario.json'), examen: ler('comun/examen.json') });
    if (erros.length) {
      console.error(`${erros.length} problema(s):\n- ${erros.join('\n- ')}`);
      if (!flags.has('--rascunho')) { console.error('nada foi escrito (--rascunho escreve assim mesmo, para continuar depois)'); process.exitCode = 1; return; }
    }
    mkdirSync(d, { recursive: true });
    const js = (o) => `${JSON.stringify(o, null, 2)}\n`;
    writeFileSync(path.join(d, 'caso.json'), js(P.caso));
    if (P.conducta) writeFileSync(path.join(d, 'conducta.json'), js(P.conducta));
    if (P.sospechas) writeFileSync(path.join(d, 'sospechas.json'), js(P.sospechas));
    if (P.charla) writeFileSync(path.join(d, 'charla.json'), js({ charla: P.charla }));
    console.log(`casos/${id}/ escrito${erros.length ? ' como rascunho, com problemas' : ' e conferido'}. Para jogar: cd v3 && CASO=${id} node build.mjs`);
    return;
  }
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 6).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
