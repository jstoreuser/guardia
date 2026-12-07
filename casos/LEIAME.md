# Casos da Guardia: o contrato técnico

O dono pede um caso em `FICHA-CURTA.md` (16 perguntas) e o Claude completa a ficha técnica, `FICHA.md` (`PARA-IA.md`); `node casos/ficha.mjs para-caso <ficha.md>` a transforma em `casos/<id>/` e confere. Este arquivo explica o JSON e como o jogo lê o caso. Exemplo completo: `ruben/` e a mesma coisa como ficha, `ficha-ruben.md`. Caso sintético mínimo: `_prueba/`.

## Pastas

```
casos/
  comun/                  igual para todos os casos
    formulario.json       estudos e remédios da guardia (cada dose com fonte)
    fuentes-formulario.json
    examen.json           catálogo das manobras do exame (rótulo, ponto na camilla, lâmina)
    padrao.json           o que todo caso herda se não disser nada (enfermeira, maca, médico de plantão, frases soltas)
  <id>/                   um caso
    caso.json             obrigatório
    conducta.json         o que a enfermeira segura e quando (opcional)
    sospechas.json        hipóteses da folha com o que sustenta cada uma (opcional)
    charla.json           falas soltas: cumprimento, agradecimento (opcional)
  FICHA.md                a ficha vazia (gerada: node casos/ficha.mjs modelo FICHA.md)
  ficha-ruben.md          o Rubén como ficha (gerada: node casos/ficha.mjs para-ficha ruben ficha-ruben.md)
  FICHA-CURTA.md          o pedido do dono: o essencial, em português
  ficha-curta-html.mjs    FICHA-CURTA.md -> FICHA-CURTA.html, o mesmo pedido como página (opções de marcar, vários casos guardados no navegador, API para agentes de IA, e a conferência de um caso completo); escreve também PROMPT-GPT.md e PROMPT-CASO.md
  ficha-curta-docx.py     FICHA-CURTA.md -> FICHA-CURTA.docx
  PARA-IA.md              como o Claude (ou outra IA) completa a ficha
  ficha.mjs               ficha ⇄ caso, nos dois sentidos
  arma.mjs                armaCaso(id) → o objeto CASO do jogo (com o padrão comum por baixo)
  valida.mjs              valida(peças) → lista de erros em português (carrega o jogo e chama confere.js)
  confere.js              as regras de um caso, sem import: as mesmas no Node e na página do pedido
  pacote.mjs              um caso inteiro num arquivo só (formato guardia-caso/1): confere, instala, exporta
  motor-pagina.mjs        as regras e os dados comuns como código de navegador, para a página do pedido e o jogo
  prompt-caso.mjs         o prompt que pede um caso completo a outra IA, montado das listas vivas do jogo (PROMPT-CASO.md)
  *.test.mjs              node --test casos/
```

Uma pasta que começa com `_` não entra em `casos()` (a lista do jogo), mas ainda se monta pelo id.

## Comandos

```bash
node --test casos/*.test.mjs               # validador, motor, padrão comum, a ida e volta da ficha e o pacote
node casos/ficha.mjs para-caso f.md        # ficha → casos/<id>/ (confere antes; --rascunho escreve mesmo com problema)
node casos/ficha.mjs para-ficha <id> f.md  # caso → ficha, para editar um caso que já existe
CASO=<id> node v3/build.mjs                # monta v3/prototipo.html com esse caso (padrão: ruben)
CASO=_prueba node v3/build.mjs && node v3/caso2.mjs   # joga o caso sintético inteiro pelo navegador
bash v3/todo.sh                            # todas as checagens do Rubén
node casos/pacote.mjs confere caso.json    # confere um caso completo vindo de outra IA
node casos/pacote.mjs instala caso.json    # escreve casos/<id>/ como rascunho (--sobrescreve para trocar um que existe)
node casos/pacote.mjs exporta <id> [saida] # um caso que já existe como arquivo único
node casos/pacote.mjs prompt               # reescreve PROMPT-CASO.md
```

## Um caso inteiro num arquivo

`{ "formato": "guardia-caso/1", "caso": {...}, "conducta": {...}, "sospechas": {...}, "charla": [...] }`: o mesmo caso.json, conducta.json, sospechas.json e charla.json, num objeto. O que é comum a todos os casos (`comun/padrao.json`) não vai no arquivo. `papeles_iniciales` e `medidas` podem faltar: saem do triage, do ECG e das flags. A conferência é a do jogo e mais três regras da casa: id que vira nome de pasta, nada de emoji, um destino com veredicto bien. Ela avisa (sem barrar) caso curto, falta de conducta e carimbo de passe sem destino.

O jogo também abre o arquivo direto: menu, "Abrir caso de arquivo" (`v3/src/arquivo.js`). Ele confere com as mesmas regras (`CONFERE.jogavel`, o mesmo objeto que `armaCaso` monta), guarda no navegador e joga como rascunho; o caso do jogo volta pelo mesmo menu. `casos/motor-pagina.mjs` leva as regras e os dados comuns para a página do pedido e para o jogo.

Quem não roda Node usa a página do pedido (`FICHA-CURTA.html`, seção "Caso completo em um arquivo"): ela copia o prompt, recebe o arquivo ou a resposta colada, roda a mesma conferência e baixa o arquivo pronto. Um caso instalado entra como rascunho; a parte clínica se confere contra a fonte antes de virar revisado.

Um caso com problema não monta: `armaCaso` lança um erro com a lista do que está quebrado e onde (`nodos.ecg.item: "x" não está no formulario`).

## caso.json, campo por campo

| Campo | O que é | Da ficha |
|---|---|---|
| `id`, `titulo`, `verdad`, `repasar` | identificação, diagnóstico verdadeiro, tema do apunte para revisar | 1 |
| `revision` | `rascunho` ou `revisado`; revisado exige a lista de fontes (`fuentes[]`) | 1, 1.1 |
| `paciente` | `nombre`, `edad`, `llega`, `hora`, `bolsillo`, `presentacion[]` (`dice` do médico → `responde` do paciente; o último passo só tem `dice`) | 2.1, 2.2, 2.3 |
| `paciente.figura` | a figura pixel. Um nome de rosto desenhado (`chofer`, `boina`…, `px/rostros.js`) ou um objeto com o que o sorteio deve respeitar: `sexo`, `tez` (`claro`, `medio`, `moreno`, `ebano`), `peso`, `musculo`, `barriga`, `busto`, `altura`, `pelo`, `colorPelo`, `barba`, `anteojos`, `arriba`, `color`, `abajo`, `semilla`. Idade e nome vêm de `paciente`. Sem `figura`, tudo sorteado. O mesmo caso traz sempre a mesma pessoa (o número do sorteio sai do `id`, ou de `semilla`). Validado por `SORTEO.revisa` | 2.1 |
| `personaje` | `{ modelo, ropa? }`, modelo do elenco 3D (`visual/cine/elenco.js`) | 2.1 |
| `aspecto` | sinais visíveis 0..1 (`sudor`, `palidez`, `cianosis`, `ictericia`, `rubor`) e lesões; validado por `ASPECTO.normaliza` | 2.1 |
| `ia` | `{ quien, personalidad }` para a persona do paciente quando a pergunta não bate em nenhum nó | 2.1 |
| `estado` | `bien`, `dolor`, `grave` ou um de `estados` | 1 |
| `estados.<id>.aspecto` | o aspecto que o estado acrescenta (o `grave` pode trazer `cianosis`) | 4.1 |
| `triage`, `vitales` | cor, motivo, nota da enfermagem; TA, FC, FR, SatO2, T | 3 |
| `sede` | `{ hospital, consultorio, corto, hoja }`: onde acontece e o número da folha (padrão: Hospital General de Agudos, Consultorio 3, número tirado do id) | 1 |
| `evolucion` | `[{ min, estado, salvo?, dice? }]`: aos `min` minutos da chegada ele passa a `estado`, salvo se um dos nós de `salvo` já foi feito | 4.2 |
| `enfermera` | nome, como ela apresenta o caso e como chama o paciente | 3 |
| `papeles_iniciales` | papéis que já estão na mesa (`hoja`, `receta`…) | 7.1 |
| `papeles` | papéis que os nós entregam: `tipo: "ecg"` (fc, st por derivação em mm) ou `tipo: "informe"` | 7.2 |
| `senalar` | o que o aluno pode apontar: `en` (`receta`, `paciente:frente`, `paciente:bolsillo`), `pregunta` (id do nó), `dice` | 6.8 |
| `flags` | os fatos que o caso revela: `{ label, roja? }`; toda flag precisa ser ligada por algum nó | 5.1 |
| `categorias` | capítulos do interrogatório; o livro mostra os que têm pergunta | 5.2 |
| `apertura` | id do nó de "¿Qué lo trae?" | 1 |
| `nodos[]` | perguntas, ações, exames, estudos e tratamentos (abaixo) | 6.1 a 6.5, respostas na 6.7 |
| `camilla` | `{ flag, accion }`: a flag de estar deitado e o nó que deita | 11 |
| `requiere_msg` | o que o paciente diz quando falta um requisito (`en_camilla`) | 11 |
| `zonas`, `herramientas` | rótulos do exame | 11 |
| `jefe` | `nombre` (padrão Dr. Ibarra), `presentar`, `pistas[{falta, t}]`, `intercepta`, `aprueba`, `hipotesis_errada`, `plan_errado`, `hipotesis[]` (uma `correcta`), `planes[]` | 9.1 a 9.5 |
| `destinos` | chave `alta`, `observacion` ou `pase_<servicio>` com sufixo livre; `{ t, veredicto, si?, requiere? }` | 10.1 |
| `sellos` | `alta{label,pautas}`, `observacion{label,camas,indicaciones}`, `pase{label,servicios[{id,label}]}`: os carimbos da barra saem daqui (até 7) | 10.2, 10.3 |
| `no_terminal` | veredictos que devolvem o carimbo (`["rechazado"]`) | 11 |
| `medidas` | `puerta_<flag>` (minutos até a flag, com `meta`) ou `{ de: [flags] }` (quantas de N) | 10.4 |

Campos do `paciente` além dos de cima: `sexo` (`m`/`f`; vale para o sorteio do rosto e para os textos com gênero), `entra` (a mão ao entrar: `epigastrio`, `pecho`, `frente`, `ninguna`), `sale: { alta, otro }` (a despedida), `permiso`, `ya`, `desvios`, `igual`, `quejas`.

Serviços: os de `sellos.pase.servicios`; sem eles, `coronaria`, `clinica`, `cirugia`, `terapia`. Veredictos: `bien`, `con faltas`, `error`, `error grave`, `rechazado`.

O que todo caso herda está em `comun/padrao.json`: o caso vale por cima, campo a campo; um nó (`a_camilla`) ou uma fala de `charla` do padrão só entra se o caso não tiver um com o mesmo id.

### Um nó

```json
{ "id": "ecg", "cat": "estudios", "tipo": "estudio", "item": "ecg", "q": "ECG de 12 derivaciones",
  "alias": ["electro"], "min": 5, "papel": "ecg",
  "r": [{ "t": "Supradesnivel del ST en DII, DIII y aVF.", "anota": "...", "reaccion": { "dolor": 0.4, "mano": "epigastrio" }, "close": "sudor" }],
  "set": ["ecg"], "abre": ["v4r"] }
```

- `tipo`: `pregunta` (padrão), `accion`, `examen`, `estudio`, `tratamiento`.
- `r[]`: respostas em ordem; a primeira cujo `si` (lista de flags, todas precisam estar ligadas) bate é a usada. `anota` é a linha curta da folha.
- `reaccion`: emoções 0..1 (`alegria`, `tristeza`, `dolor`, `miedo`, `enojo`, `asco`, `cansancio`) e `mano`; validado por `GESTOS.normaliza`. `aspecto` na resposta também vale.
- `close`: `puno`, `sudor` ou `palidez` (quadros desenhados).
- `set`: flags que a resposta liga. `abre`: repreguntas que aparecem depois. `oculto`: só aparece quando aberto.
- `requiere`: flags necessárias antes (o exame exige a flag da camilla). `requiere_cruce`: só responde depois de cruzar com um papel.
- `item`: estudo ou remédio do `formulario.json`. `papel`: id em `papeles`. `min`: minutos no relógio. `demora`: minutos até o resultado.
- `estado`: o paciente passa a esse estado quando o nó faz efeito (um tratamento, quando o efeito chega; o resto, quando termina).
- Um nó `examen` tem id do catálogo `comun/examen.json` (`ex_cor`, `ex_pulmon`…).

## conducta.json

- `sabe`: o que a enfermeira já sabe fazer sem ordem.
- `antes`, `antes_sospecha`, `sin_leer`, `temprano`: frases quando o aluno indica algo antes da hora.
- `despues`: itens que só se liberam depois de uma flag (no Rubén, tudo depois de ler o ECG).
- `frena.<item>`: `{ porque, fuente, salvo? }`. A enfermeira segura o remédio e diz `porque`. Sem `fuente` o caso não monta.

## sospechas.json

`sospechas[]`, uma por hipótese do jefe (as duas listas têm os mesmos ids). Cada uma tem `items[]`: `{ id, tipo, por, fuente: { doc, cita } }`. `tipo` pregunta/examen aponta para nós; estudio/medicacion aponta para o formulário. O jogo usa isso para realçar o caminho da suspeita marcada.

## O que o jogo recebe

`armaCaso` tira `_nota` e as fontes, e acrescenta:

- `formulario` (o comum), `conducta` sem as fontes, `sospechas` como `{ id, label, nodos, items }`, `charla`;
- `examen`: só as manobras com nó no caso, na ordem do catálogo;
- `personaje`: o modelo resolvido no elenco (`{ id, tipo, sexo, viste, escote, guantes, ropa? }`).

## Da ficha para o JSON

1. A ficha vem preenchida (por uma pessoa ou por uma IA com `PARA-IA.md`). O que é clínico sai dos nossos apuntes, do livro do Rey ou de outro livro de referência, não da memória.
2. `node casos/ficha.mjs para-caso ficha.md`. Se algo não fecha, ele diz a seção, a linha e a coluna, e não escreve nada.
3. `CASO=<id> node v3/build.mjs`, abrir `v3/prototipo.html` e jogar o caso inteiro, um caminho certo e um errado.
4. Deixar `revision: rascunho` até a revisão.

Para mudar um caso que já existe: `node casos/ficha.mjs para-ficha <id> f.md`, editar, `para-caso f.md --sobrescreve`. A ida e volta é exata (`ficha.test.mjs`).

## O que ainda é do Rubén

- **A figura pixel.** Sai de `paciente.figura` (o rosto desenhado ou o sorteio de `px/sorteo.js`) e mostra o `aspecto` do caso, do estado e da resposta do momento: suor, palidez, icterícia (nos olhos e na pele), cianose (lábios; marcada, o rosto todo), rubor e lesões, cada um com a cor certa para cada tom de pele. As lesões e o rubor nos rostos desenhados ficam num lugar médio; nos sorteados, no lugar exato. `reaccion` ainda só chega à janela 3D.
- **Os carimbos.** Saem do caso; um carimbo sem destino no caso responde "Nadie recibe ese pase.", por isso `no_terminal` vem do padrão.
- **Falas da noite.** Algumas falas genéricas pressupõem madrugada.
- **Acompanhante que fala** ainda não existe no motor. A piora com o tempo existe (`evolucion`).
- **Pautas, camas e indicações** dos carimbos se validam, mas o jogo ainda não as mostra.
