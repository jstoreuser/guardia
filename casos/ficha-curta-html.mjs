// FICHA-CURTA.md -> FICHA-CURTA.html: the same questions as a page anyone fills on the phone or the computer, or an AI agent fills.
// node casos/ficha-curta-html.mjs
// The questions come from FICHA-CURTA.md; the closed options come from what the game accepts (valida.mjs, comun/formulario.json).
// Cases stay in the browser that fills them (localStorage); nothing is sent anywhere until the person copies or opens WhatsApp.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promptCaso } from './prompt-caso.mjs';
import { motorSrc } from './motor-pagina.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const md = readFileSync(path.join(DIR, 'FICHA-CURTA.md'), 'utf8').replace(/\r\n/g, '\n');
const formulario = JSON.parse(readFileSync(path.join(DIR, 'comun', 'formulario.json'), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

/* ---------- the questions, from the markdown ---------- */
const [cabeca, ...resto] = md.split('\n---\n');
const intro = cabeca.split('\n').filter((l) => l && !l.startsWith('# '))
  .map((l) => l.replace(/^Abaixo de cada pergunta está/, 'Em cada pergunta, "Ver o exemplo do Rubén" mostra'))
  .map((l) => `<p>${inline(l)}</p>`).join('');
const perguntas = [];
let secao = '';
for (const l of resto.join('\n').split('\n')) {
  const h = l.match(/^## (.+)/);
  if (h) { secao = h[1]; continue; }
  const q = l.match(/^\*\*(\d+)\. (✱ )?([^*]+)\*\*\s*(?:\((.+)\))?\s*$/);
  if (q) { perguntas.push({ n: Number(q[1]), essencial: !!q[2], titulo: q[3].trim(), dica: q[4] || '', secao, exemplo: '' }); continue; }
  const ex = l.match(/^> _(.+)_$/);
  if (ex && perguntas.length) perguntas[perguntas.length - 1].exemplo = ex[1];
}
if (perguntas.length < 10) throw new Error(`só ${perguntas.length} perguntas lidas de FICHA-CURTA.md`);

/* ---------- closed options: only values the game already has ---------- */
const op = (pares) => pares.map(([valor, rotulo, grupo]) => (grupo ? { valor, rotulo, grupo } : { valor, rotulo }));
const ESTUDOS = formulario.estudios.flatMap((g) => g.items.map((i) => [i.id, i.nombre, g.grupo]));
const VEREDITOS = op([['bien', 'Certo'], ['con faltas', 'Pela metade'], ['error', 'Erro'], ['error grave', 'Erro grave']]);
const DESTINOS = [['alta', 'Alta'], ['observacion', 'Observação'], ['coronaria', 'Unidade coronária'], ['clinica', 'Clínica médica'], ['cirugia', 'Cirurgia'], ['terapia', 'Terapia intensiva']];
const EXTRA = {
  4: { campos: [{ tipo: 'linha', k: 'nome', rotulo: 'Nome' }, { tipo: 'numero', k: 'idade', rotulo: 'Idade' }, { tipo: 'um', k: 'sexo', rotulo: 'Sexo', ops: op([['m', 'Homem'], ['f', 'Mulher']]) }] },
  6: { campos: [{ tipo: 'texto', principal: true }, { tipo: 'um', k: 'mao', rotulo: 'Ao entrar, a mão dele vai', ops: op([['epigastrio', 'No estômago'], ['pecho', 'No peito'], ['frente', 'Na testa'], ['ninguna', 'Em lugar nenhum']]) }] },
  7: { campos: [{ tipo: 'varios', k: 'sinais', rotulo: 'Marque o que houver', ops: op([['sudor', 'Suado'], ['palidez', 'Pálido'], ['puno', 'Punho fechado sobre o peito'], ['cigarrillos', 'Cigarros no bolso']]) }, { tipo: 'texto', k: 'outro', rotulo: 'Outra coisa que se vê nele ou que ele traz' }] },
  12: { campos: [{ tipo: 'varios', k: 'estudos', rotulo: 'Estudos que importam', ops: op(ESTUDOS) }, { tipo: 'texto', k: 'achados', rotulo: 'O que cada um mostra (ou outro estudo que não está na lista)' }] },
  14: { campos: [{ tipo: 'um', k: 'piora', rotulo: 'Piora?', ops: op([['nao', 'Não'], ['sim', 'Sim']]) }, { tipo: 'texto', k: 'como', rotulo: 'Se piora: em quanto tempo, e o que evita' }] },
  15: {
    dica: 'marque ao menos o destino certo; o que ficar sem marcar se completa depois',
    campos: [...DESTINOS.map(([k, rotulo]) => ({ tipo: 'um', k: 'dest_' + k, rotulo, grade: true, ops: VEREDITOS })), { tipo: 'texto', k: 'outro', rotulo: 'Outro serviço, ou o porquê' }],
  },
};
for (const q of perguntas) {
  const x = EXTRA[q.n] || { campos: [{ tipo: 'texto', principal: true }] };
  if (x.dica && !q.dica) q.dica = x.dica;
  q.campos = x.campos.map((c) => {
    const { k, ...resto } = c;
    return { nome: c.principal ? `q${q.n}` : `q${q.n}_${k}`, ...resto };
  });
}
const ESQUEMA = {
  formulario: 'Pedido de caso clínico para o jogo Guardia',
  repo: 'https://github.com/jstoreuser/guardia/tree/main/casos/novos',
  jogo: process.env.GUARDIA_JOGO || 'https://claude.ai/artifact/8kKcCeuVmSiYtudbDSTi8G', // the site (site.mjs) links its own copy
  instrucoes: 'Preencha só com o que a pessoa disse ou decidiu. O que ela não disse fica em branco: é completado depois a partir dos apuntes e dos livros de referência. Não invente dados clínicos.',
  geral: [{ nome: 'quem', tipo: 'linha', rotulo: 'Quem preenche' }],
  perguntas,
  fim: [{ nome: 'livre', tipo: 'texto', rotulo: 'Livre' }],
  api: {
    preencher: 'fichaGuardia.preencher({ nome: valor }) preenche o caso aberto; aceita o valor ou o rótulo da opção; devolve os nomes que não reconheceu',
    novoCaso: 'fichaGuardia.novoCaso() abre um caso em branco e devolve o id',
    abrir: 'fichaGuardia.abrir(id)',
    casos: 'fichaGuardia.casos() lista os casos guardados',
    texto: 'fichaGuardia.texto() devolve o caso aberto no formato de entrega; fichaGuardia.textoTodos() devolve todos',
    endereco: '#respostas= seguido do objeto em JSON, codificado com encodeURIComponent, abre um caso novo já preenchido',
    importar: 'fichaGuardia.importar(texto) lê uma lista de casos em JSON (a resposta de outra IA, com ou sem bloco de código) e cria um caso para cada item',
    promptCaso: 'fichaGuardia.promptCaso() devolve o prompt que pede um caso completo (formato guardia-caso/1), o que o jogo roda sem reescrever',
    conferirCaso: 'fichaGuardia.conferirCaso(texto) confere um caso completo com as regras do jogo; devolve { erros, avisos, resumo, pedido, mensagem, arquivo }. Sem erros, arquivo traz { nome, texto } para mandar',
  },
};

/* ---------- one case as JSON: the shape an AI returns, and the ready prompt that asks for it ---------- */
const ex = (n) => perguntas.find((q) => q.n === n).exemplo.replace(/^"|"$/g, '');
const RUBEN = {
  q1: ex(1), q2: ex(2), q3: ex(3),
  q4_nome: 'Rubén A.', q4_idade: 58, q4_sexo: 'm',
  q5: ex(5), q6: '01:50, caminhando, sozinho, suado.', q6_mao: 'epigastrio',
  q7_sinais: ['sudor', 'palidez', 'cigarrillos'], q7_outro: 'A receita velha na carteira.',
  q8: ex(8), q9: ex(9), q10: ex(10), q11: ex(11),
  q12_estudos: ['ecg', 'derechas', 'troponina', 'glucemia'], q12_achados: 'ECG: supra de ST em DII, DIII e aVF, infra em aVL. Troponina alta. Glicemia 238. V4R sem supra.',
  q13: ex(13), q14_piora: 'nao',
  q15_dest_coronaria: 'bien', q15_dest_alta: 'error grave', q15_dest_observacion: 'error', q15_dest_terapia: 'con faltas',
  q16: ex(16), livre: 'Fonte: capítulo de infarto com supra de ST do livro de referência de clínica médica e a diretriz atual de síndrome coronária aguda.',
};
const C = Object.fromEntries(perguntas.flatMap((q) => q.campos).map((c) => [c.nome, c]));
const vals = (nome, sep = ', ') => C[nome].ops.map((o) => `"${o.valor}"`).join(sep);
// one line per key, short; the option values come from the schema, so the prompt cannot drift from the page
const CHAVES = [
  ['q1', 'diagnóstico verdadeiro'],
  ['q2', 'o que o estudante aprende, em 1 a 3 frases'],
  ['q3', 'a armadilha: o que leva a errar'],
  ['q4_nome, q4_idade, q4_sexo', `nome com inicial do sobrenome; idade em número; sexo ${vals('q4_sexo', ' ou ')}`],
  ['q5', 'quem é e como fala: ocupação, com quem vive, personalidade, o que minimiza ou esconde'],
  ['q6', 'hora e como chega'],
  ['q6_mao', `onde põe a mão ao entrar: ${vals('q6_mao')}`],
  ['q7_sinais', `lista do que se vê, entre: ${vals('q7_sinais')}`],
  ['q7_outro', 'outra coisa que se vê nele ou que ele traz (um papel, uma lesão, algo no bolso)'],
  ['q8', 'o que ele diz quando perguntam o que o traz'],
  ['q9', 'perguntas que mudam o caso e o que ele responde'],
  ['q10', 'o que ele esconde e como o estudante descobre'],
  ['q11', 'achados de exame que importam (o resto sai normal)'],
  ['q12_estudos', `lista dos estudos que mudam o caso, só entre: ${vals('q12_estudos')}`],
  ['q12_achados', 'o que cada estudo mostra, com valores'],
  ['q13', 'tratamento certo e o que é erro'],
  ['q14_piora, q14_como', `se piora com a demora (${vals('q14_piora', ' ou ')}); em quanto tempo e o que evita`],
  [perguntas.find((q) => q.n === 15).campos.filter((c) => c.grade).map((c) => c.nome).join(', '),
    `nota de cada destino: ${C.q15_dest_alta.ops.map((o) => `"${o.valor}" (${o.rotulo.toLowerCase()})`).join(', ')}; ao menos o certo e o erro grave mais tentador`],
  ['q15_outro', 'outro destino, ou o porquê'],
  ['q16', 'uma fala ou cena marcante do paciente'],
  ['livre', 'livro ou diretriz em que se apoiou (capítulo ou seção) e o que ficou incerto'],
];
const usadas = new Set(CHAVES.flatMap(([k]) => k.split(', ')));
const faltando = Object.keys(C).filter((k) => !usadas.has(k));
if (faltando.length) throw new Error('chaves sem descrição no prompt: ' + faltando.join(', '));
const umaLinha = (o) => '{\n' + Object.entries(o).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}';
const PROMPT = `Você vai criar casos clínicos para o Guardia, um jogo de treino de estudantes de medicina. O estudante atende um paciente na guardia (pronto-socorro) de um hospital público de Buenos Aires: pergunta, examina, pede estudos, trata e decide para onde ele vai. Cada caso tem um diagnóstico verdadeiro e uma armadilha.

Antes de criar, faça só estas duas perguntas, numa mensagem curta:
1. Quer alguma doença ou área específica, ou tanto faz?
2. Quantos casos? (sem resposta, 5)
Se a resposta for "tanto faz", escolha você doenças variadas e comuns numa guardia. Depois disso, crie os casos sem perguntar mais nada.

Regras
- Medicina de livro de referência e diretriz atual. Achados, exames, conduta e destino coerentes com o diagnóstico. Na dúvida sobre um dado, deixe vazio.
- Casos diferentes entre si em diagnóstico, idade, sexo e armadilha. A armadilha é algo que um estudante de verdade erraria: um sintoma enganoso, um paciente que minimiza ou esconde, um dado que só aparece se perguntar ou examinar.
- O paciente é uma pessoa, com vida e jeito de falar. Falas podem ser em português.
- Nas chaves com opções, use só os valores listados.
- Sem emoji. Não cite provas nem concursos reais.

Resposta: só um bloco de código json com uma lista, um objeto por caso. Chaves (a que não tiver resposta pode faltar):
${CHAVES.map(([k, d]) => `- ${k}: ${d}`).join('\n')}

Exemplo de um caso (não repita este diagnóstico):
\`\`\`json
[${umaLinha(RUBEN)}]
\`\`\``;
ESQUEMA.caso_json = Object.fromEntries([...perguntas.flatMap((q) => q.campos), ...ESQUEMA.fim].map((c) => [c.nome, c.ops ? { tipo: c.tipo === 'um' ? 'string' : 'array', valores: c.ops.map((o) => o.valor) } : { tipo: c.tipo === 'numero' ? 'number' : 'string' }]));
ESQUEMA.exemplo = RUBEN;
ESQUEMA.prompt = PROMPT;
writeFileSync(path.join(DIR, 'PROMPT-GPT.md'), `# Prompt para gerar casos em outra IA\n\nGerado por \`ficha-curta-html.mjs\`; não editar à mão. Cole no ChatGPT (ou outra IA): ela pergunta a doença e a quantidade, e devolve os casos em JSON. Cole a resposta em "Importar casos" na página do pedido.\n\n---\n\n${PROMPT}\n`);

/* ---------- a whole case in one file: the ready prompt, and the same check the game runs, both inside the page ---------- */
const PC = promptCaso();
ESQUEMA.prompt_caso = PC.texto;
writeFileSync(path.join(DIR, 'PROMPT-CASO.md'), PC.md);
const MOTOR_SRC = motorSrc();

/* ---------- static markup: everything is in the HTML, not built at run time ---------- */
function campoHtml(q, c) {
  const desc = q.dica ? ` aria-describedby="d${q.n}"` : '';
  if (c.tipo === 'texto') {
    if (c.principal) return `<textarea id="${c.nome}" name="${c.nome}" rows="3" aria-labelledby="t${q.n}"${desc}></textarea>`;
    return `<label class="sub" for="${c.nome}">${esc(c.rotulo)}</label><textarea id="${c.nome}" name="${c.nome}" rows="2"></textarea>`;
  }
  if (c.tipo === 'linha' || c.tipo === 'numero') {
    const tipo = c.tipo === 'numero' ? 'type="number" inputmode="numeric" min="0" max="120"' : 'type="text"';
    return `<div class="campo"><label class="sub" for="${c.nome}">${esc(c.rotulo)}</label><input id="${c.nome}" name="${c.nome}" ${tipo}></div>`;
  }
  const tipo = c.tipo === 'um' ? 'radio' : 'checkbox';
  let grupo = '';
  const chips = c.ops.map((o) => {
    const g = o.grupo && o.grupo !== grupo ? ((grupo = o.grupo), `<span class="og">${esc(o.grupo)}</span>`) : '';
    return `${g}<label class="chip"><input type="${tipo}" name="${c.nome}" value="${esc(o.valor)}"><span>${esc(o.rotulo)}</span></label>`;
  }).join('');
  return `<fieldset class="ops${c.grade ? ' grade' : ''}"><legend class="sub">${esc(c.rotulo)}</legend><div class="chips">${chips}</div></fieldset>`;
}
let sec = '';
const perguntasHtml = perguntas.map((q) => {
  const cab = q.secao !== sec ? `<h2>${esc(q.secao)}</h2>` : '';
  sec = q.secao;
  return `${cab}<fieldset class="q" id="b${q.n}" data-n="${q.n}"><legend><span class="n">${q.n}.</span><span class="qt" id="t${q.n}">${esc(q.titulo)}</span>${q.essencial ? '<span class="tag">essencial</span>' : ''}</legend>`
    + (q.dica ? `<p class="dica" id="d${q.n}">${esc(q.dica)}</p>` : '')
    + (q.exemplo ? `<details class="ex"><summary>Ver o exemplo do Rubén</summary><p>${esc(q.exemplo)}</p></details>` : '')
    + q.campos.map((c) => campoHtml(q, c)).join('') + '</fieldset>';
}).join('\n');

/* ---------- the page's code: plain browser JS, serialized as is ---------- */
function cliente(S, motor) {
  const CHAVE = 'guardia-pedidos-v1', VELHA = 'guardia-pedido-de-caso';
  const $ = (id) => document.getElementById(id);
  const f = $('f');
  const CAMPOS = S.perguntas.flatMap((q) => q.campos.map((c) => Object.assign({ q: q.n }, c))).concat(S.fim);
  const POR_NOME = Object.fromEntries(CAMPOS.map((c) => [c.nome, c]));
  const vazio = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let guardaOk = true;

  function carrega() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (s && Array.isArray(s.casos)) return s;
      const v = JSON.parse(localStorage.getItem(VELHA) || 'null');
      if (!v) return null;
      const d = {};
      for (const k of Object.keys(v)) { const m = k.match(/^r(\d+)$/); if (m && v[k]) d['q' + m[1]] = v[k]; }
      if (v.livre) d.livre = v.livre;
      return { quem: v.quem || '', atual: '', casos: [{ id: novoId(), atualizado: Date.now(), dados: d }] };
    } catch (e) { guardaOk = false; return null; }
  }
  const st = carrega() || { quem: '', atual: '', casos: [] };
  function salva() {
    try { localStorage.setItem(CHAVE, JSON.stringify(st)); guardaOk = true; } catch (e) { guardaOk = false; }
    $('semguarda').hidden = guardaOk;
  }
  const atual = () => st.casos.find((c) => c.id === st.atual);

  /* form <-> data */
  const rotulo = (c, v) => { const o = (c.ops || []).find((x) => x.valor === v); return o ? o.rotulo : v; };
  function le(c) {
    if (c.tipo === 'um') { const i = f.querySelector('input[name="' + c.nome + '"]:checked'); return i ? i.value : ''; }
    if (c.tipo === 'varios') return [...f.querySelectorAll('input[name="' + c.nome + '"]:checked')].map((i) => i.value);
    return f.elements[c.nome].value.trim();
  }
  const dados = () => Object.fromEntries(CAMPOS.map((c) => [c.nome, le(c)]).filter(([, v]) => !vazio(v)));
  const acha = (c, x) => { const s = String(x).trim().toLowerCase(); const o = c.ops.find((o) => o.valor.toLowerCase() === s || o.rotulo.toLowerCase() === s); return o ? o.valor : null; };
  /* returns the option values it could not place */
  function escreve(c, v) {
    if (c.ops) {
      const pedidos = (Array.isArray(v) ? v : vazio(v) ? [] : [v]).map(String), quer = new Set(), recusados = [];
      for (const x of pedidos) { const a = acha(c, x); if (a) quer.add(a); else recusados.push(x); }
      if (c.tipo === 'um' && quer.size > 1) recusados.push(...[...quer].slice(1));
      const fica = c.tipo === 'um' ? new Set([...quer].slice(0, 1)) : quer;
      for (const i of f.querySelectorAll('input[name="' + c.nome + '"]')) i.checked = fica.has(i.value);
      return recusados;
    }
    const el = f.elements[c.nome];
    el.value = vazio(v) ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    cresce(el);
    return [];
  }
  const mostra = (d) => { for (const c of CAMPOS) escreve(c, d[c.nome]); };
  function cresce(t) { if (!t || t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = Math.max(t.rows > 2 ? 78 : 56, t.scrollHeight + 2) + 'px'; }

  /* text that is sent */
  const respondida = (q, d) => q.campos.some((c) => !vazio(d[c.nome]));
  const titulo = (c, i) => { const t = (c.dados.q1 || '').split('\n')[0].trim(); return t ? (t.length > 60 ? t.slice(0, 57) + '...' : t) : 'Caso ' + (i + 1) + ', sem título'; };
  function resposta(q, d) {
    if (q.n === 4) { const p = [d.q4_nome, d.q4_idade, d.q4_sexo && rotulo(POR_NOME.q4_sexo, d.q4_sexo).toLowerCase()].filter((x) => !vazio(x)); return p.join(', '); }
    const linhas = [];
    const grade = q.campos.filter((c) => c.grade && !vazio(d[c.nome]));
    if (grade.length) for (const v of ['bien', 'con faltas', 'error', 'error grave']) {
      const ds = grade.filter((c) => d[c.nome] === v).map((c) => c.rotulo);
      if (ds.length) linhas.push(rotulo(grade[0], v) + ': ' + ds.join(', '));
    }
    for (const c of q.campos) {
      if (c.grade) continue;
      const v = d[c.nome];
      if (vazio(v)) continue;
      const t = Array.isArray(v) ? v.map((x) => rotulo(c, x)).join(', ') : c.ops ? rotulo(c, v) : v;
      linhas.push(c.principal ? t : c.rotulo + ': ' + t);
    }
    return linhas.join('\n');
  }
  function texto(casos) {
    const out = ['Pedido de caso: Guardia', 'Quem preenche: ' + (st.quem || '(sem nome)')];
    casos.forEach((caso) => {
      const i = st.casos.indexOf(caso), d = caso.dados;
      out.push('', '---', '', '# ' + titulo(caso, i));
      let s = '';
      for (const q of S.perguntas) {
        if (q.secao !== s) { s = q.secao; out.push('', '## ' + s); }
        out.push('', '**' + q.n + '. ' + (q.essencial ? '✱ ' : '') + q.titulo + '**', resposta(q, d) || '(em branco)');
      }
      if (d.livre) out.push('', '## Livre', '', d.livre);
    });
    return out.join('\n');
  }

  /* screen */
  function pintaLista() {
    const ul = $('lista');
    ul.textContent = '';
    st.casos.forEach((c, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('span'), m = document.createElement('small');
      b.type = 'button'; b.dataset.id = c.id; b.className = 'caso' + (c.id === st.atual ? ' aberto' : '');
      if (c.id === st.atual) b.setAttribute('aria-current', 'true');
      const ess = S.perguntas.filter((q) => q.essencial), feitas = ess.filter((q) => respondida(q, c.dados)).length;
      t.textContent = titulo(c, i);
      m.textContent = feitas + ' de ' + ess.length + ' essenciais' + (c.enviado && c.enviado >= c.atualizado ? ' · mandado' : '');
      b.append(t, m); li.append(b); ul.append(li);
    });
    $('ntodos').textContent = st.casos.length > 1 ? ' (' + st.casos.length + ')' : '';
    $('watodos').href = 'https://wa.me/?text=' + encodeURIComponent(texto(st.casos));
  }
  function atualiza() {
    const c = atual(), d = c.dados, ess = S.perguntas.filter((q) => q.essencial), feitas = ess.filter((q) => respondida(q, d)).length;
    $('pt').textContent = 'Essenciais: ' + feitas + ' de ' + ess.length;
    $('pt2').textContent = ' · Respondidas: ' + S.perguntas.filter((q) => respondida(q, d)).length + ' de ' + S.perguntas.length;
    $('pm').style.width = (feitas / ess.length * 100) + '%';
    $('pm').classList.toggle('ok', feitas === ess.length);
    for (const q of S.perguntas) $('b' + q.n).classList.toggle('feito', respondida(q, d));
    $('casoNome').textContent = titulo(c, st.casos.indexOf(c));
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(texto([c]));
    pintaLista();
  }
  function sincroniza() {
    const c = atual();
    c.dados = dados(); c.atualizado = Date.now();
    salva(); atualiza();
  }
  function abrir(id) {
    if (!st.casos.some((c) => c.id === id)) return false;
    st.atual = id; mostra(atual().dados); salva(); atualiza(); $('aviso').textContent = '';
    return true;
  }
  function novoCaso(d) {
    const c = { id: novoId(), atualizado: Date.now(), dados: d || {} };
    st.casos.push(c); abrir(c.id);
    return c.id;
  }
  /* returns what it could not use: unknown names, and "name: value" for option values that do not exist */
  function preencher(obj) {
    const nao = [];
    for (const [k, v] of Object.entries(obj || {})) {
      if (k === 'quem') { st.quem = String(v); $('quem').value = st.quem; continue; }
      if (!POR_NOME[k]) { nao.push(k); continue; }
      for (const r of escreve(POR_NOME[k], v)) nao.push(k + ': ' + r);
    }
    sincroniza();
    return nao;
  }
  /* a list of cases in JSON, as another AI answers: with or without a code block, a list or {casos: [...]} */
  function importar(txt) {
    const s = String(txt || ''), ini = s.search(/[[{]/), fim = Math.max(s.lastIndexOf(']'), s.lastIndexOf('}'));
    if (ini < 0 || fim < ini) throw new Error('Não achei JSON no texto colado.');
    let v;
    try { v = JSON.parse(s.slice(ini, fim + 1)); } catch (e) { throw new Error('O JSON colado não fecha: ' + e.message); }
    const lista = Array.isArray(v) ? v : Array.isArray(v.casos) ? v.casos : [v];
    const itens = lista.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
    if (!itens.length) throw new Error('A lista colada não tem nenhum caso.');
    const problemas = [], ids = [];
    itens.forEach((obj, i) => {
      if (i > 0 || Object.keys(atual().dados).length) novoCaso();
      ids.push(st.atual);
      for (const p of preencher(obj)) problemas.push('caso ' + (i + 1) + ', ' + p);
    });
    return { casos: ids.length, ids, problemas };
  }
  const falta = (c) => S.perguntas.filter((q) => q.essencial && !respondida(q, c.dados)).map((q) => q.n);
  const marcaMandado = (casos) => { const t = Date.now(); for (const c of casos) c.enviado = t; salva(); pintaLista(); };
  async function copia(casos, onde) {
    try {
      await navigator.clipboard.writeText(texto(casos));
      marcaMandado(casos);
      onde.textContent = 'Copiado. Cole numa mensagem ou num e-mail e mande.';
    } catch (e) {
      onde.textContent = 'O navegador não deixou copiar. Use o botão do WhatsApp.';
    }
  }

  /* start */
  if (!st.casos.length) st.casos.push({ id: novoId(), atualizado: Date.now(), dados: {} });
  if (!atual()) st.atual = st.casos[st.casos.length - 1].id;
  $('quem').value = st.quem || '';
  mostra(atual().dados); salva(); atualiza();
  function leEndereco() {
    if (!location.hash.startsWith('#respostas=')) return;
    try {
      const obj = JSON.parse(decodeURIComponent(location.hash.slice(11)));
      novoCaso();
      preencher(obj);
      history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { $('aviso').textContent = 'O endereço trazia respostas que não deu para ler.'; }
  }
  leEndereco();
  addEventListener('hashchange', leEndereco);

  f.addEventListener('submit', (e) => e.preventDefault());
  f.addEventListener('input', (e) => { cresce(e.target); sincroniza(); $('aviso').textContent = ''; });
  $('quem').addEventListener('input', () => { st.quem = $('quem').value.trim(); salva(); pintaLista(); atualiza(); });
  /* a marked option is unmarked by touching it again */
  f.addEventListener('pointerdown', (e) => { const l = e.target.closest('.chip'); if (!l) return; const i = l.querySelector('input[type=radio]'); if (i) i.dataset.era = i.checked ? '1' : ''; });
  f.addEventListener('click', (e) => { const i = e.target; if (i.type === 'radio' && i.dataset.era === '1') { i.checked = false; i.dataset.era = ''; sincroniza(); } });
  $('lista').addEventListener('click', (e) => { const b = e.target.closest('button.caso'); if (b) { abrir(b.dataset.id); $('f').scrollIntoView({ behavior: 'smooth' }); } });
  $('novo').addEventListener('click', () => { novoCaso(); $('f').scrollIntoView({ behavior: 'smooth' }); });
  $('copiar').addEventListener('click', () => { const c = atual(), x = falta(c); copia([c], $('aviso')).then(() => { if (x.length) $('aviso').textContent += ' Ainda em branco entre as essenciais: ' + x.join(', ') + '.'; }); });
  $('wa').addEventListener('click', () => { const c = atual(), x = falta(c); marcaMandado([c]); if (x.length) $('aviso').textContent = 'Ainda em branco entre as essenciais: ' + x.join(', ') + '. Dá para mandar assim mesmo.'; });
  $('copiartodos').addEventListener('click', () => copia(st.casos, $('avisotodos')));
  $('watodos').addEventListener('click', () => marcaMandado(st.casos));
  $('apagar').addEventListener('click', () => { if ($('dl').showModal) $('dl').showModal(); });
  $('nao').addEventListener('click', () => $('dl').close());
  $('sim').addEventListener('click', () => {
    st.casos = st.casos.filter((c) => c.id !== st.atual);
    $('dl').close();
    if (!st.casos.length) { novoCaso(); return; }
    abrir(st.casos[st.casos.length - 1].id);
  });

  /* the ready prompt for another AI, and reading its answer back */
  const prompt = () => S.prompt;
  $('gprompt').textContent = S.prompt;
  async function copiaPrompt(depois) {
    try { await navigator.clipboard.writeText(prompt()); $('gaviso').textContent = 'Prompt copiado. ' + depois; } catch (e) { $('gaviso').textContent = 'O navegador não deixou copiar. Abra "Ver o prompt", selecione e copie.'; }
  }
  $('gcopiar').addEventListener('click', () => copiaPrompt('Cole no ChatGPT e mande.'));
  $('gabrir').addEventListener('click', () => copiaPrompt('Cole na conversa que abriu e mande.'));
  $('irgerar').addEventListener('click', (e) => { e.preventDefault(); $('gerar').open = true; $('gerar').scrollIntoView(); $('gerar').querySelector('summary').focus(); });
  $('gimportar').addEventListener('click', () => {
    try {
      const r = importar($('gcola').value);
      $('gcola').value = '';
      $('gaviso').textContent = (r.casos === 1 ? '1 caso importado' : r.casos + ' casos importados') + '. Revise cada um na lista acima antes de mandar.'
        + (r.problemas.length ? ' Ficou de fora: ' + r.problemas.slice(0, 8).join('; ') + (r.problemas.length > 8 ? '; e mais ' + (r.problemas.length - 8) : '') + '.' : '');
    } catch (e) { $('gaviso').textContent = e.message; }
  });
  /* a very long text does not fit in a WhatsApp link */
  const LONGO = 7000;
  for (const [id, aviso] of [['wa', 'aviso'], ['watodos', 'avisotodos']]) {
    $(id).addEventListener('click', (e) => { if ($(id).href.length > LONGO) { e.preventDefault(); e.stopImmediatePropagation(); $(aviso).textContent = 'Ficou longo demais para o WhatsApp. Use Copiar e cole na conversa.'; } }, true);
  }

  /* a whole case in one JSON: the same check the game runs, here in the browser */
  let kit = null;
  const motorPronto = () => kit || (kit = motor());
  function conferirCaso(txt) {
    const k = motorPronto();
    const r = k.confere.confere(String(txt || ''), k.base, k.jogo);
    const id = r.resumo ? r.resumo.id : '';
    let arquivo = null;
    if (!r.erros.length && r.resumo) {
      const P = k.confere.lePacote(txt);
      arquivo = { nome: id + '.json', texto: JSON.stringify(Object.assign({ formato: k.confere.FORMATO }, P), null, 2) + '\n' };
    }
    const mensagem = r.erros.length && !r.pedido
      ? 'O conferidor do jogo achou ' + (r.erros.length === 1 ? '1 problema' : r.erros.length + ' problemas') + (id ? ' no caso "' + id + '"' : '') + '. Corrija cada um e devolva o JSON inteiro, num bloco de código só.\n\n'
        + r.erros.map((e, i) => (i + 1) + '. ' + e).join('\n')
        + (r.avisos.length ? '\n\nAvisos (corrija se fizer sentido para o caso):\n' + r.avisos.map((a) => '- ' + a).join('\n') : '')
      : '';
    return { erros: r.erros, avisos: r.avisos, resumo: r.resumo, pedido: !!r.pedido, mensagem, arquivo };
  }
  let ultimo = null, ultimoTxt = '';
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  function mostraConferencia(txt) {
    ultimoTxt = txt;
    $('caviso').textContent = '';
    try { ultimo = conferirCaso(txt); } catch (e) { ultimo = { erros: ['A conferência falhou: ' + e.message], avisos: [], resumo: null, pedido: false, mensagem: '', arquivo: null }; }
    const r = ultimo, box = $('cres');
    box.replaceChildren();
    if (r.pedido) {
      box.append(el('p', 'Isto é um pedido de caso (as 16 perguntas), não um caso completo. Dá para abrir cada pedido na lista "Seus casos", ou pedir o caso completo com o prompt do passo 1.', 'cpedido'));
    } else if (r.erros.length) {
      box.append(el('p', r.erros.length === 1 ? '1 erro: o jogo não roda o caso assim.' : r.erros.length + ' erros: o jogo não roda o caso assim.', 'cruim'));
      const ol = el('ol', null, 'cerros');
      for (const e of r.erros.slice(0, 60)) ol.append(el('li', e));
      if (r.erros.length > 60) ol.append(el('li', 'e mais ' + (r.erros.length - 60)));
      box.append(ol);
    } else {
      box.append(el('p', 'Nenhum erro. O jogo roda este caso.', 'cbom'));
      const s = r.resumo, dl = el('dl', null, 'cresumo');
      const nos = Object.entries(s.nodos).map(([t, n]) => n + ' ' + t).join(', ');
      for (const [k, v] of [['Caso', s.titulo + ' (' + s.id + ')'], ['Diagnóstico', s.verdad], ['Paciente', s.paciente], ['Nós', s.total + (nos ? ': ' + nos : '')],
        ['Destinos', s.destinos.map((d) => d.destino + ': ' + d.veredicto).join('; ')], ['Hipótese certa', s.hipotese], ['Plano certo', s.plano]]) {
        if (!v) continue;
        dl.append(el('dt', k), el('dd', v));
      }
      const jogar = el('p', 'Para jogar já: baixe o arquivo, abra ', 'dica');
      const link = el('a', 'o jogo');
      link.href = S.jogo; link.target = '_blank'; link.rel = 'noopener';
      const repo = el('a', 'casos/novos no GitHub do jogo');
      repo.href = S.repo; repo.target = '_blank'; repo.rel = 'noopener';
      jogar.append(link, ', e no menu escolha "Abrir caso de arquivo". Para entrar no jogo de todos, suba o arquivo em ', repo, ' (Add file, Upload files) ou mande para o dono. Ele entra como rascunho, e a parte clínica é revisada antes de valer.');
      box.append(dl, jogar);
    }
    if (r.avisos.length) {
      box.append(el('p', 'Avisos', 'sub'));
      const ul = el('ul', null, 'cavisos');
      for (const a of r.avisos) ul.append(el('li', a));
      box.append(ul);
    }
    box.hidden = false;
    $('cbaixar').hidden = !r.arquivo;
    $('ccopiarerros').hidden = !r.mensagem;
    $('cpedido').hidden = !r.pedido;
  }
  $('cprompt').textContent = S.prompt_caso;
  async function copiaPromptCaso(depois) {
    try { await navigator.clipboard.writeText(S.prompt_caso); $('caviso').textContent = 'Prompt copiado. ' + depois; } catch (e) { $('caviso').textContent = 'O navegador não deixou copiar. Abra "Ver o prompt", selecione e copie.'; }
  }
  $('ccopiarprompt').addEventListener('click', () => copiaPromptCaso('Cole no ChatGPT e mande.'));
  $('cabrir').addEventListener('click', () => copiaPromptCaso('Cole na conversa que abriu e mande.'));
  $('cconferir').addEventListener('click', () => {
    if (!$('ccola').value.trim()) { $('caviso').textContent = 'Cole a resposta da IA ou escolha o arquivo.'; return; }
    mostraConferencia($('ccola').value);
  });
  $('cfile').addEventListener('change', async () => {
    const f = $('cfile').files[0];
    $('cfile').value = '';
    if (!f) return;
    if (f.size > 3e6) { $('caviso').textContent = 'Arquivo grande demais para um caso (' + Math.round(f.size / 1e6) + ' MB).'; return; }
    try { mostraConferencia(await f.text()); } catch (e) { $('caviso').textContent = 'Não consegui ler o arquivo: ' + e.message; }
  });
  /* inside Claude the page cannot download by itself: the viewer's save goes through the downloads capability */
  let salvaClaude = null;
  if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then((d) => { salvaClaude = d; }, () => {});
  const ERRO_SALVAR = { declined: 'Download cancelado.', rate_limited: 'Já há um download esperando resposta; tente de novo em instantes.', host_unavailable: 'Este aplicativo não salva arquivos. Abra a página num navegador ou num computador.' };
  $('cbaixar').addEventListener('click', async () => {
    if (!ultimo || !ultimo.arquivo) return;
    if (salvaClaude) {
      try {
        await salvaClaude.save({ filename: ultimo.arquivo.nome, data: ultimo.arquivo.texto });
        $('caviso').textContent = 'Baixado: ' + ultimo.arquivo.nome + '.';
      } catch (e) { $('caviso').textContent = ERRO_SALVAR[e && e.code] || 'Não deu para baixar aqui.'; }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ultimo.arquivo.texto], { type: 'application/json' }));
    a.download = ultimo.arquivo.nome;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('caviso').textContent = 'Baixado: ' + ultimo.arquivo.nome + '.';
  });
  $('ccopiarerros').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(ultimo.mensagem); $('caviso').textContent = 'Copiado. Cole na mesma conversa com a IA; depois confira de novo o que ela devolver.'; } catch (e) { $('caviso').textContent = 'O navegador não deixou copiar.'; }
  });
  $('cpedido').addEventListener('click', () => {
    try {
      const r = importar(ultimoTxt);
      $('caviso').textContent = (r.casos === 1 ? '1 pedido entrou' : r.casos + ' pedidos entraram') + ' na lista "Seus casos".';
      $('cpedido').hidden = true;
    } catch (e) { $('caviso').textContent = e.message; }
  });

  window.fichaGuardia = Object.freeze({
    importar,
    prompt,
    promptCaso: () => S.prompt_caso,
    conferirCaso,
    esquema: S,
    casos: () => st.casos.map((c, i) => ({ id: c.id, titulo: titulo(c, i), dados: Object.assign({}, c.dados), aberto: c.id === st.atual })),
    novoCaso: () => novoCaso(),
    abrir,
    preencher,
    dados: () => Object.assign({}, atual().dados),
    texto: () => texto([atual()]),
    textoTodos: () => texto(st.casos),
  });
}

const exemploApi = '{ "quem": "Ana", "q1": "Colecistite aguda litiásica", "q4_nome": "Lucía R.", "q4_idade": 47, "q4_sexo": "f", "q7_sinais": ["sudor"], "q12_estudos": ["hemograma", "eco_abdomen"], "q15_dest_cirugia": "bien", "q15_dest_alta": "error grave" }';
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Formulário para pedir um caso clínico novo para o jogo Guardia: 16 perguntas, várias com opções de marcar. Para agentes de IA: o esquema em JSON está em script#ficha-esquema e há uma API em window.fichaGuardia (preencher, importar, prompt, texto).">
<title>Pedido de caso: Guardia</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Archivo+Narrow:wght@600;700&display=swap" rel="stylesheet">
<style>
/* VOICE: calm and practical, a colleague asking for help, nothing to learn before writing.
   IDEA: the hoja de guardia on a clipboard, under the low yellow light of a night guardia.
   PICTURE: the form itself, one column of paper on the green tiled wall of the consultorio.
   COLOUR and TYPE: tile green ground, warm lamp paper, triage orange only for what is essential; Archivo Narrow like a printed form, Atkinson Hyperlegible to read and write.
   LAYOUT: one calm column up to 760px: the list of cases, then the sheet; progress and sending fixed at the bottom. */
:root{color-scheme:light dark;
  --bg:light-dark(#2e4a42,#15211e);--tile:light-dark(#34544b,#1a2925);
  --paper:light-dark(#f6efd9,#262b26);--paper2:light-dark(#efe5c6,#2e342e);--line:light-dark(#d9cba1,#3d453d);
  --ink:light-dark(#2a2a22,#ece6d2);--soft:light-dark(#6e6650,#a9a28b);--on:#f3ecd6;--mute:light-dark(#c9d8cf,#9fb3aa);
  --tri:#e07b2a;--tri-ink:light-dark(#a44f0c,#f2a25e);--ok:light-dark(#2f6b4f,#7fc6a0);--focus:#f2b84b;
  --sel:light-dark(#2f5b4c,#cfe3d6);--sel-ink:light-dark(#fff,#13201b);--bad:light-dark(#a33b2b,#e88a78)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;color:var(--ink);font:17px/1.55 "Atkinson Hyperlegible",system-ui,sans-serif;overflow-x:clip;
  background-color:var(--bg);background-image:repeating-linear-gradient(0deg,transparent 0 47px,var(--tile) 47px 48px),repeating-linear-gradient(90deg,transparent 0 47px,var(--tile) 47px 48px)}
.wrap{max-width:760px;margin:0 auto;padding:clamp(24px,5vw,48px) 16px 150px}
header{color:var(--on);margin-bottom:22px}
h1{font:700 clamp(34px,6vw,48px)/1.05 "Archivo Narrow",sans-serif;margin:0 0 14px;text-wrap:balance}
header p{margin:0 0 10px;max-width:64ch;color:var(--mute)}
header p b{color:var(--on)}
.sheet,.casos{background:var(--paper);border-radius:6px;box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 18px 40px rgba(0,0,0,.35);padding:clamp(18px,4vw,36px);position:relative}
.sheet::before{content:"";position:absolute;top:-14px;left:50%;width:150px;height:28px;margin-left:-75px;border-radius:6px;background:linear-gradient(#b9bcb4,#80847c);box-shadow:0 3px 6px rgba(0,0,0,.35)}
.casos{margin-bottom:34px;padding-top:20px;padding-bottom:20px}
.casos h2{margin:0 0 10px}
#lista{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:8px}
.caso{width:100%;text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:0;padding:8px 12px;background:var(--paper2);color:var(--ink);border:1px solid var(--line)}
.caso small{font-weight:400;font-size:14px;color:var(--soft)}
.caso.aberto{border:2px solid var(--tri)}
.acoes{display:flex;flex-wrap:wrap;gap:8px}
.acoes button,.acoes .btn{background:var(--paper2);color:var(--ink);border:1px solid var(--line)}
.acoes .btn.wa{background:#2f7a55;color:#fff;border:0}
.gerar{margin-top:16px;border-top:2px solid var(--line);padding-top:6px}
.gerar > summary{cursor:pointer;font:700 20px "Archivo Narrow",sans-serif;min-height:44px;display:flex;align-items:center}
.gerar > summary::before{content:"+";width:1.2em;color:var(--tri-ink)}
.gerar[open] > summary::before{content:"−"}
.gerar ol{margin:0;padding-left:1.4em;display:grid;gap:14px}
.gerar li::marker{font:700 18px "Archivo Narrow",sans-serif;color:var(--soft)}
.gerar .acoes{margin-top:8px}
.gerar .btn{background:#2f7a55;color:#fff;border:0}
[hidden]{display:none!important}
.arquivo{display:block;font:700 15px "Archivo Narrow",sans-serif;color:var(--soft);margin:12px 0 6px}
#cfile{font:inherit;font-size:16px;max-width:100%;color:var(--soft)}
#cfile::file-selector-button{font:700 16px "Atkinson Hyperlegible",sans-serif;min-height:44px;padding:0 16px;margin-right:12px;border-radius:6px;background:var(--paper2);color:var(--ink);border:1px solid var(--line);cursor:pointer}
.cres{margin-top:14px;padding:12px 14px;background:var(--paper2);border:1px solid var(--line);border-radius:4px;overflow-wrap:anywhere}
.cres p{margin:0 0 8px}
.cres ol,.cres ul{margin:0 0 8px;padding-left:1.4em;display:grid;gap:4px}
.cbom{font-weight:700;color:#2f7a55}
.cruim{font-weight:700;color:var(--bad)}
.cresumo{display:grid;grid-template-columns:max-content 1fr;gap:4px 12px;margin:0 0 10px}
.cresumo dt{font:700 15px "Archivo Narrow",sans-serif;color:var(--soft)}
.cresumo dd{margin:0}
@media (max-width:520px){.cresumo{grid-template-columns:1fr}.cresumo dd{margin-bottom:6px}}
.ver summary{cursor:pointer;font-size:15px;color:var(--soft);padding:8px 0}
.ver pre{font:13px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;background:var(--paper2);border:1px solid var(--line);padding:10px;border-radius:4px;margin:0}
.semguarda{color:var(--bad);font-weight:700;margin:0 0 10px}
.quem{display:grid;gap:6px;margin-bottom:12px}
.titulo-caso{font:700 15px "Archivo Narrow",sans-serif;color:var(--soft);margin:0 0 4px}
#casoNome{font:700 26px/1.1 "Archivo Narrow",sans-serif;color:var(--ink);margin:0 0 6px;padding-bottom:16px;border-bottom:2px solid var(--line)}
label.top,.sub{font:700 15px "Archivo Narrow",sans-serif;color:var(--soft)}
.sub{display:block;margin:12px 0 6px;padding:0}
input[type=text],input[type=number],textarea{width:100%;font:inherit;font-size:17px;line-height:1.5;color:var(--ink);background:var(--paper2);border:1px solid var(--line);border-radius:4px;padding:11px 12px}
input:focus-visible,textarea:focus,button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
h2{font:700 24px/1.1 "Archivo Narrow",sans-serif;margin:30px 0 4px;color:var(--ink)}
fieldset{border:0;margin:0;padding:0;min-width:0}
.q{padding:16px 0;border-bottom:1px dashed var(--line)}
.q > legend{float:left;width:100%;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:0 0 4px;padding:0}
.q > legend + *{clear:both}
.qt{font-weight:700;font-size:18px}
.n{font:700 18px "Archivo Narrow",sans-serif;color:var(--soft);flex:none;width:1.6em}
.tag{font-size:13px;font-weight:700;color:var(--tri-ink);border:1.5px solid var(--tri);border-radius:999px;padding:0 9px;white-space:nowrap}
.dica{margin:0 0 8px 2.1em;color:var(--soft);font-size:15px}
.ex{margin:0 0 10px 2.1em;font-size:14px;color:var(--soft)}
.ex summary{cursor:pointer;width:max-content;max-width:100%;padding:6px 0}
.ex p{margin:4px 0 0;font-style:italic}
textarea{min-height:78px;resize:vertical;display:block}
textarea[rows="2"]{min-height:56px}
.q.feito .n{color:var(--ok)}
.campo{max-width:340px}
.campo input[type=number]{max-width:120px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.og{flex-basis:100%;font-size:14px;color:var(--soft);margin-top:4px}
.chip{position:relative;display:inline-flex;cursor:pointer}
.chip input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.chip span{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:var(--paper2);font-size:16px;line-height:1.2}
.chip input:checked + span{background:var(--sel);color:var(--sel-ink);border-color:var(--sel);font-weight:700}
.chip input:checked + span::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor;margin-right:8px}
.chip input[value="error grave"]:checked + span,.chip input[value="error"]:checked + span{background:#a33b2b;border-color:#a33b2b;color:#fff}
.chip input:focus-visible + span{outline:3px solid var(--focus);outline-offset:2px}
.grade{display:grid;grid-template-columns:10em 1fr;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)}
.grade .sub{float:left;margin:0;font:700 16px "Atkinson Hyperlegible",sans-serif;color:var(--ink)}
.grade .chip span{min-height:40px;padding:0 12px;font-size:15px}
.livre textarea{min-height:120px}
.apagar{margin-top:22px;background:transparent;color:var(--bad);border:1px solid var(--line)}
.ia{margin-top:34px;color:var(--mute);font-size:15px}
.ia summary{cursor:pointer;color:var(--on);font-weight:700;min-height:44px;display:flex;align-items:center}
.ia a{color:var(--focus)}
.ia code,.ia pre{font:14px/1.5 ui-monospace,Consolas,monospace;color:var(--on)}
.ia pre{white-space:pre-wrap;overflow-wrap:anywhere;background:rgba(0,0,0,.25);padding:10px;border-radius:4px}
.bar{position:fixed;left:0;right:0;bottom:0;background:light-dark(rgba(26,42,37,.96),rgba(10,16,14,.96));color:var(--on);padding:10px 16px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(0,0,0,.3)}
.bar .in{max-width:760px;margin:0 auto;display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap}
.prog{flex:1 1 200px;font-size:15px}
.meter{height:8px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;margin-top:5px}
.meter i{display:block;height:100%;width:0;background:var(--tri);transition:width .3s}
.meter i.ok{background:#7fc6a0}
button,.btn{font:700 16px "Atkinson Hyperlegible",sans-serif;min-height:44px;padding:0 16px;border-radius:6px;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.bar button.main{background:var(--focus);color:#2a2214}
.bar .btn{background:#2f7a55;color:#fff}
.aviso{font-size:14px;color:var(--mute);flex-basis:100%;min-height:1.2em;margin:0}
.casos .aviso{color:var(--soft);margin-top:6px}
dialog{border:0;border-radius:8px;background:var(--paper);color:var(--ink);max-width:420px;padding:22px}
dialog::backdrop{background:rgba(0,0,0,.5)}
dialog .row{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}
dialog .row button{background:var(--paper2);color:var(--ink);border:1px solid var(--line)}
dialog .row .perigo{background:#a33b2b;color:#fff;border:0}
@media(max-width:600px){.dica,.ex{margin-left:0}.grade{grid-template-columns:1fr;gap:4px}.grade .chips{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.grade .chip span{width:100%;justify-content:center;text-align:center;padding:0 4px;font-size:14px;border-radius:10px}.grade .chip input:checked + span::before{display:none}.bar .in{gap:8px}.prog{flex-basis:100%}.bar button,.bar .btn{flex:1 1 0;padding:0 8px}.longo,#pt2{display:none}.wrap{padding-bottom:130px}}
@media(prefers-reduced-motion:reduce){.meter i{transition:none}}
</style>
</head>
<body>
<div class="wrap">
<header>
<h1>Pedido de caso clínico</h1>
${intro}
<p>Dá para fazer vários casos. Cada um fica guardado neste navegador, e dá para fechar e voltar depois. Quando quiser, mande um caso pela barra de baixo, ou todos de uma vez pela lista <b>Seus casos</b>.</p>
</header>

<section class="casos" aria-labelledby="hcasos">
<h2 id="hcasos">Seus casos</h2>
<p class="semguarda" id="semguarda" hidden>Este navegador não está guardando as respostas: mande antes de fechar a página.</p>
<div class="quem"><label class="top" for="quem">Quem preenche</label><input id="quem" name="quem" type="text" placeholder="Seu nome" autocomplete="name"></div>
<ul id="lista" aria-label="Casos guardados"></ul>
<div class="acoes">
<button type="button" id="novo">Novo caso</button>
<button type="button" id="copiartodos">Copiar todos<span id="ntodos"></span></button>
<a class="btn wa" id="watodos" href="https://wa.me/" target="_blank" rel="noopener">Todos no WhatsApp</a>
</div>
<p class="aviso" id="avisotodos" role="status" aria-live="polite"></p>
<details class="gerar" id="gerar">
<summary>Gerar vários casos com outra IA</summary>
<p>Um prompt pronto para o ChatGPT (ou outra IA). Ela pergunta se você quer alguma doença e quantos casos, e devolve os casos num formato que esta página lê. Depois você revisa cada um aqui e manda.</p>
<ol>
<li><span class="sub">Mande o prompt e responda às duas perguntas dela</span><div class="acoes"><button type="button" id="gcopiar">Copiar prompt</button><a class="btn" id="gabrir" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir no ChatGPT</a></div>
<details class="ver"><summary>Ver o prompt</summary><pre id="gprompt"></pre></details></li>
<li><label class="sub" for="gcola">Cole aqui a resposta da IA</label><textarea id="gcola" rows="3" placeholder="A resposta inteira, com o bloco de código"></textarea>
<div class="acoes"><button type="button" id="gimportar">Importar casos</button></div></li>
</ol>
<p class="aviso" id="gaviso" role="status" aria-live="polite"></p>
</details>
<details class="gerar" id="conferir">
<summary>Caso completo em um arquivo</summary>
<p>Um caso completo é um arquivo JSON que o jogo roda como está: a conversa, o exame, os estudos, os tratamentos e para onde o paciente vai. Esta página confere o arquivo com as mesmas regras do jogo antes de você mandar.</p>
<ol>
<li><span class="sub">Peça o caso a uma IA com este prompt</span><div class="acoes"><button type="button" id="ccopiarprompt">Copiar prompt</button><a class="btn" id="cabrir" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir no ChatGPT</a></div>
<details class="ver"><summary>Ver o prompt</summary><pre id="cprompt"></pre></details></li>
<li><span class="sub">Confira o que ela devolveu</span><label class="arquivo" for="cfile">Escolher o arquivo .json</label><input type="file" id="cfile" accept=".json,.txt,application/json,text/plain">
<label class="sub" for="ccola">ou cole a resposta inteira</label><textarea id="ccola" rows="3" placeholder="A resposta da IA, com o bloco de código"></textarea>
<div class="acoes"><button type="button" id="cconferir">Conferir</button></div></li>
</ol>
<div class="cres" id="cres" hidden></div>
<div class="acoes"><button type="button" class="main" id="cbaixar" hidden>Baixar o arquivo</button><button type="button" id="ccopiarerros" hidden>Copiar erros para a IA</button><button type="button" id="cpedido" hidden>Abrir como pedido</button></div>
<p class="aviso" id="caviso" role="status" aria-live="polite"></p>
</details>
</section>

<form class="sheet" id="f" autocomplete="off" aria-labelledby="casoNome">
<p class="titulo-caso">Caso aberto</p>
<p id="casoNome"></p>
${perguntasHtml}
<fieldset class="q livre"><legend><span class="qt" id="tlivre">Livre</span></legend><p class="dica" id="dlivre">Qualquer coisa que não coube acima.</p><textarea id="livre" name="livre" rows="3" aria-labelledby="tlivre" aria-describedby="dlivre"></textarea></fieldset>
<button type="button" class="apagar" id="apagar">Apagar este caso</button>
</form>

<details class="ia" id="para-agentes">
<summary>Nota técnica para IAs que usam esta página (não é o prompt)</summary>
<p><b>Procurando o prompt para o ChatGPT?</b> Ele fica no alto, em <a href="#gerar" id="irgerar">Gerar vários casos com outra IA</a>. Esta nota é para uma IA que controla esta página num navegador.</p>
<p>Esta página é um formulário comum. Cada pergunta é um <code>fieldset</code> com <code>legend</code>, e cada campo tem um <code>name</code> estável: <code>q1</code> a <code>q16</code> para o texto, <code>q4_sexo</code>, <code>q7_sinais</code>, <code>q12_estudos</code>, <code>q15_dest_alta</code> e os outros para as opções, <code>quem</code> e <code>livre</code>. O esquema inteiro, com o tipo de cada campo e os valores de cada opção, está em JSON no elemento <code>script#ficha-esquema</code>.</p>
<p>Preencha só com o que a pessoa disse ou decidiu. O que ela não disse fica em branco: é completado depois a partir dos apuntes e dos livros de referência. Não invente dados clínicos.</p>
<p>Com JavaScript: <code>fichaGuardia.preencher(objeto)</code> preenche o caso aberto (aceita o valor ou o rótulo da opção) e devolve os nomes que não reconheceu; <code>fichaGuardia.novoCaso()</code> abre outro caso; <code>fichaGuardia.texto()</code> e <code>fichaGuardia.textoTodos()</code> devolvem o texto que se manda. Pelo endereço: <code>#respostas=</code> seguido do mesmo objeto em JSON, codificado com <code>encodeURIComponent</code>, abre um caso novo já preenchido.</p>
<pre>${esc(exemploApi)}</pre>
<p>Para criar vários casos de uma vez: <code>fichaGuardia.prompt()</code> devolve o pedido pronto (o mesmo de "Gerar vários casos com outra IA": a IA pergunta a doença e a quantidade, depois devolve os casos em JSON, com o formato de cada chave e um exemplo inteiro), e <code>fichaGuardia.importar(texto)</code> lê a resposta, uma lista de casos em JSON, e cria um caso para cada item. Ele devolve o que não conseguiu usar. O formato de cada chave também está em <code>caso_json</code> no esquema.</p>
<p>Caso completo, o que o jogo roda sem reescrever: <code>fichaGuardia.promptCaso()</code> devolve o prompt (formato <code>guardia-caso/1</code>, um objeto com <code>caso</code>, <code>conducta</code>, <code>sospechas</code> e <code>charla</code>), e <code>fichaGuardia.conferirCaso(texto)</code> confere o JSON com as regras do jogo. Ele devolve <code>{ erros, avisos, resumo, pedido, mensagem, arquivo }</code>: com erros, <code>mensagem</code> é o pedido de correção para a IA; sem erros, <code>arquivo</code> traz o nome e o texto para mandar. O jogo abre o mesmo arquivo pelo menu, "Abrir caso de arquivo".</p>
<p>Sem navegador: devolva o texto no formato de <code>textoTodos()</code>: cada pergunta em negrito com o número, a resposta na linha de baixo, e "(em branco)" no que não houver.</p>
</details>
</div>

<div class="bar"><div class="in">
<div class="prog"><span id="pt">Essenciais</span><span id="pt2"></span><div class="meter"><i id="pm"></i></div></div>
<button type="button" class="main" id="copiar">Copiar<span class="longo">&nbsp;este caso</span></button>
<a class="btn" id="wa" href="https://wa.me/" target="_blank" rel="noopener"><span class="longo">Mandar no&nbsp;</span>WhatsApp</a>
<p class="aviso" id="aviso" role="status" aria-live="polite"></p>
</div></div>
<dialog id="dl"><p>Apagar este caso? As respostas dele somem deste navegador.</p><div class="row"><button type="button" id="nao">Voltar</button><button type="button" class="perigo" id="sim">Apagar</button></div></dialog>
<script type="application/json" id="ficha-esquema">${JSON.stringify(ESQUEMA).replace(/</g, '\\u003c')}</script>
<script>(${cliente.toString()})(JSON.parse(document.getElementById('ficha-esquema').textContent), ${MOTOR_SRC});</script>
</body>
</html>
`;
writeFileSync(process.env.FICHA_SAIDA || path.join(DIR, 'FICHA-CURTA.html'), html);
console.log(`escrito FICHA-CURTA.html (${perguntas.length} perguntas, ${perguntas.reduce((n, q) => n + q.campos.length, 0)} campos)`);
