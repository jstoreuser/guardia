// The ready request for another AI to write a whole case as one JSON file (the "pacote" that pacote.mjs and the request page check).
// Every closed list in it is read from the game's own files, so the prompt cannot drift from what the check accepts.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFERE, JOGO } from './valida.mjs';
import { piezas } from './arma.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const lee = (p) => JSON.parse(readFileSync(path.join(DIR, p), 'utf8'));
const q = (xs) => xs.map((x) => `"${x}"`).join(', ');

/* JSON the way a person reads it: objects open, short lists and small objects on one line */
function compacto(v, ind = '') {
  const curto = JSON.stringify(v);
  if (curto.length <= 90 || v === null || typeof v !== 'object') return curto;
  const ind2 = ind + '  ';
  if (Array.isArray(v)) return `[\n${v.map((x) => ind2 + compacto(x, ind2)).join(',\n')}\n${ind}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${ind2}${JSON.stringify(k)}: ${compacto(x, ind2)}`).join(',\n')}\n${ind}}`;
}

export function promptCaso() {
  const C = CONFERE, F = lee('comun/formulario.json'), EX = lee('comun/examen.json').maniobras, PADRAO = lee('comun/padrao.json');
  const estudos = F.estudios.flatMap((g) => g.items.map((i) => `${i.id} (${i.nombre})`)).join('; ');
  const remedios = F.medicacion.map((g) => `${g.grupo}: ${g.items.map((i) => (i.pres || [{ id: i.id, dosis: '' }]).map((p) => `${p.id}${p.dosis ? ` (${i.nombre} ${p.dosis})` : ` (${i.nombre})`}`).join(', ')).join(', ')}`).join('\n  ');
  const itensRemedio = F.medicacion.flatMap((g) => g.items.map((i) => i.id));
  const exames = Object.entries(EX).map(([id, m]) => `${id} (${m.accion})`).join(', ');
  const emocoes = Object.keys(JOGO.GESTOS.EMOCIONES), maos = Object.keys(JOGO.GESTOS.LUGARES);
  const { SIGNOS, LESIONES, LUGARES } = JOGO.ASPECTO;
  const P = piezas('_prueba', { cru: true });
  const exemplo = structuredClone({ formato: C.FORMATO, caso: P.caso, conducta: P.conducta, sospechas: P.sospechas });
  delete exemplo.caso._nota; delete exemplo.conducta._nota; delete exemplo.sospechas._nota;

  const texto = `Você vai escrever um caso clínico completo para o Guardia, um jogo de treino de estudantes de medicina. O estudante atende um paciente na guardia (pronto-socorro) de um hospital público de Buenos Aires: conversa, examina na maca, pede estudos, trata e carimba o destino. O caso é um arquivo JSON que o jogo lê direto; um programa confere o arquivo e recusa o que não seguir este formato.

Antes de escrever, pergunte só isto, numa mensagem curta: "Que doença ou situação você quer? Pode ser tanto faz, ou colar um pedido de caso." Se for tanto faz, escolha uma doença comum numa guardia, com uma armadilha boa. Depois, escreva um caso por resposta; quando a pessoa disser "outro", escreva o próximo, diferente.

Resposta: só um bloco de código json com um objeto { "formato": "${C.FORMATO}", "caso": {...}, "conducta": {...}, "sospechas": {...}, "charla": [...] }. Depois do bloco, uma linha só: "Salve como <id do caso>.json".

Regras do conteúdo
- Medicina de livro de referência e diretriz atual. Tudo coerente com o diagnóstico verdadeiro. O caso vai ser revisado por um médico contra a fonte antes de entrar no jogo.
- Tudo o que o estudante lê ou ouve em espanhol rioplatense. O paciente trata o médico de "usted" e diz "doctor"; o chefe usa voseo ("contame", "fijate"). Sem emoji, sem palavras em caixa alta para ênfase, sem nomear provas ou concursos reais.
- Uma armadilha realista: um sintoma enganoso, um paciente que minimiza ou mente, um dado que só aparece se perguntar, examinar ou apontar algo.
- Volume: de 30 a 60 nós. Para cada pergunta que importa, de 6 a 12 "alias" (outras formas de perguntar). De 3 a 6 hipóteses (uma correta) e de 2 a 4 planos (um correto).
- Ids curtos, sem espaço nem acento, os mesmos em todo o arquivo. Antes de responder, confira: toda flag de "set" está em "flags" e toda flag em "flags" é ligada por algum nó; todo id em "abre", "requiere", "si", "falta", "salvo", "sabe" e nos itens das suspeitas existe; a pergunta de "apertura" existe.

caso
- id: letras minúsculas, números e hífen (vira o nome da pasta). titulo. verdad: o diagnóstico verdadeiro numa frase. apertura: id da pergunta que abre ("¿Qué lo trae?"). estado: "bien", "dolor" ou "grave".
- paciente: nombre (com inicial do sobrenome), edad (inteiro), sexo ("m" ou "f"), hora ("HH:MM"), llega, entra (onde põe a mão ao entrar: ${q(C.ENTRADAS)}), bolsillo (opcional: ${q(C.BOLSILLOS)}), presentacion (passos { dice, responde } da chegada; o último só tem "dice", a pergunta que o estudante faz e que a "apertura" responde; um passo pode ter "escribe": "nombre"), sale { alta, otro } (a despedida).
- ia: { quien, personalidad } (quem ele é e como fala, para a IA que improvisa respostas fora do roteiro).
- triage: { color ("rojo", "amarillo" ou "verde"), motivo, enfermeria }. vitales: { TA, FC, FR, SatO2, T }.
- categorias: os grupos das perguntas, [{ id, label }], por exemplo lo que siente, antecedentes, hábitos, examen, estudios.
- flags: { id: { label, roja?: true (dado de alarme), factor?: true (fator de risco) } }. "en_camilla" já existe, não declare.
- nodos: a lista do que o estudante pode fazer. Campos de todo nó: id, q (como aparece), tipo (${q(C.TIPOS)}; sem tipo é pregunta), cat (obrigatória na pregunta), alias, min (minutos que gasta), r (respostas), set (flags que liga), abre (nós que revela), oculto (true: só aparece quando outro nó o abre), requiere (flags necessárias antes), estado (para onde o paciente vai ao fazer isto), nota (para o revisor).
  - r: [{ t (o que ele diz, ou o resultado), si? (flags: esta resposta vale só se todas estiverem ligadas), anota? (o que vai para a folha), close? (${q(C.CLOSES)}), reaccion? ({ ${emocoes.join(', ')}: 0 a 1, mano: { lugar: ${q(maos)} } }), aspecto? ({ ${SIGNOS.join(', ')}: 0 a 1 }) }]. Com mais de uma resposta, a última não tem "si" (é a padrão).
  - examen: só estes ids, com "requiere": ["en_camilla"] e "cat": "examen": ${exames}. O que não for dito sai normal.
  - estudio: "item" da lista de estudos, e "papel" quando gera um papel: ${estudos}.
  - tratamiento: "item" de uma apresentação da lista de remédios, "enfermera" (o que ela diz ao fazer) e "paciente" (opcional):
  ${remedios}
  - accion: outras ações; "a_camilla" (passar à maca) já existe.
- papeles: os papéis que os estudos geram. ECG: { tipo: "ecg", titulo, fc, st: { derivação: desnível em mV (0.1 = 1 mm; positivo supra, negativo infra) } }, derivações ${q(C.DERIVACIONES)}. Informe: { tipo: "informe", titulo, encabezado }; o texto do resultado vai no "t" do nó.
- senalar (o que se aponta): [{ en: "paciente:frente", "paciente:bolsillo" ou um papel inicial, pregunta: id do nó, dice }].
- aspecto (opcional, como ele se vê): { ${SIGNOS.join(', ')}: 0 a 1, lesiones: [{ tipo: ${q(LESIONES)}, lugar: ${q(LUGARES)} }] }.
- estados (opcional) e evolucion (opcional, piora com o tempo): [{ min, estado, salvo: [ids de nós que evitam], dice }].
- jefe: hipotesis [{ id, label, correcta? }], planes [{ id, label, correcta? }], pistas [{ falta: [flags], t }] (o que ele diz se o estudante apresentar sem aquilo), intercepta [{ sello: ${q(C.SELLOS)}, falta: [flags], t }] (para o carimbo errado antes da hora). entra, aprueba e nome já existem; mude só se quiser.
- destinos: um por carimbo: "alta", "observacion" e "pase_<serviço>" para cada serviço (${q(C.SERVICIOS)}). Cada um { t (o que acontece depois), veredicto (${q(C.VEREDICTOS)}), si? ou requiere? (flags) }. Variantes do mesmo destino levam sufixo ("pase_coronaria_incompleto", "alta_sin_ecg"): vale a primeira cujas flags estão todas ligadas; se nenhuma, a primeira sem condição. Pelo menos um destino "bien"; o serviço que não recebe esse paciente responde "rechazado".
- papeles_iniciales e medidas podem faltar: saem do triage e das flags.

conducta (a enfermeira só aplica o que faz sentido)
- sabe: id do estudo que confirma o diagnóstico. antes, antes_sospecha (com {x} no lugar da suspeita), sin_leer, temprano: as falas dela.
- despues: ids de remédios que vão depois de saber. frena: { id do remédio: { porque, fuente: { doc, cita }, salvo?: [flags] } } para o que é perigoso neste caso.

sospechas
- { motivo, sospechas: [{ id (o mesmo de jefe.hipotesis), label, items: [{ id, tipo ("pregunta", "examen", "estudio", "medicacion"), por, fuente: { doc, cita } }] }] }. Uma entrada para cada hipótese do chefe. Em pregunta e examen o id é de um nó; em estudio e medicacion é da lista (${itensRemedio.length} remédios: ${q(itensRemedio)}).
- fuente: doc é o livro com edição e capítulo, ou a diretriz com seção; cita é a frase que sustenta. Se não tiver certeza da frase, escreva o que a fonte diz e comece com "conferir:".

charla (opcional): conversa solta sem valor clínico, [{ id ("ch_..."), q, alias, t, hoja: false, min: 0 }]. Cumprimentar, agradecer e acalmar já existem.

O que o jogo já dá a todo caso, sem precisar escrever: a enfermeira ${PADRAO.enfermera.nombre}, a maca, o chefe ${PADRAO.jefe.nombre} e as falas dele de entrada e aprovação, as falas neutras do paciente para o que não entende.

Exemplo da forma (os textos são marcadores e o tamanho é mínimo; um caso real tem falas de verdade e de 30 a 60 nós):
\`\`\`json
${compacto(exemplo)}
\`\`\``;
  return { texto, md: `# Prompt para outra IA escrever um caso completo\n\nGerado por \`node casos/pacote.mjs prompt\` a partir das listas do jogo; não editar à mão. A IA pergunta a doença e devolve um caso em JSON por resposta. Confira o arquivo na página do pedido ("Conferir um caso completo") ou com \`node casos/pacote.mjs confere arquivo.json\`; para instalar, \`node casos/pacote.mjs instala arquivo.json\`.\n\n---\n\n${texto}\n` };
}
