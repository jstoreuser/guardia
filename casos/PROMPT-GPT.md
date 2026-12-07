# Prompt para gerar casos em outra IA

Gerado por `ficha-curta-html.mjs`; não editar à mão. Cole no ChatGPT (ou outra IA): ela pergunta a doença e a quantidade, e devolve os casos em JSON. Cole a resposta em "Importar casos" na página do pedido.

---

Você vai criar casos clínicos para o Guardia, um jogo de treino de estudantes de medicina. O estudante atende um paciente na guardia (pronto-socorro) de um hospital público de Buenos Aires: pergunta, examina, pede estudos, trata e decide para onde ele vai. Cada caso tem um diagnóstico verdadeiro e uma armadilha.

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
- q1: diagnóstico verdadeiro
- q2: o que o estudante aprende, em 1 a 3 frases
- q3: a armadilha: o que leva a errar
- q4_nome, q4_idade, q4_sexo: nome com inicial do sobrenome; idade em número; sexo "m" ou "f"
- q5: quem é e como fala: ocupação, com quem vive, personalidade, o que minimiza ou esconde
- q6: hora e como chega
- q6_mao: onde põe a mão ao entrar: "epigastrio", "pecho", "frente", "ninguna"
- q7_sinais: lista do que se vê, entre: "sudor", "palidez", "puno", "cigarrillos"
- q7_outro: outra coisa que se vê nele ou que ele traz (um papel, uma lesão, algo no bolso)
- q8: o que ele diz quando perguntam o que o traz
- q9: perguntas que mudam o caso e o que ele responde
- q10: o que ele esconde e como o estudante descobre
- q11: achados de exame que importam (o resto sai normal)
- q12_estudos: lista dos estudos que mudam o caso, só entre: "ecg", "derechas", "glucemia", "hemograma", "ionograma", "renal", "hepatograma", "amilasa", "troponina", "coagulograma", "gasometria", "dimero", "orina", "rx_torax", "rx_abdomen", "eco_abdomen"
- q12_achados: o que cada estudo mostra, com valores
- q13: tratamento certo e o que é erro
- q14_piora, q14_como: se piora com a demora ("nao" ou "sim"); em quanto tempo e o que evita
- q15_dest_alta, q15_dest_observacion, q15_dest_coronaria, q15_dest_clinica, q15_dest_cirugia, q15_dest_terapia: nota de cada destino: "bien" (certo), "con faltas" (pela metade), "error" (erro), "error grave" (erro grave); ao menos o certo e o erro grave mais tentador
- q15_outro: outro destino, ou o porquê
- q16: uma fala ou cena marcante do paciente
- livre: livro ou diretriz em que se apoiou (capítulo ou seção) e o que ficou incerto

Exemplo de um caso (não repita este diagnóstico):
```json
[{
  "q1": "IAM inferior com supra de ST. Diabético e hipertenso que largou a medicação há um mês. Fuma e diz que parou.",
  "q2": "Dor epigástrica num diabético pode ser coronária. O ECG vem antes do antiácido.",
  "q3": "Ele diz que é acidez depois de um choripán e traz receita de remédio para a pressão e o açúcar que não toma.",
  "q4_nome": "Rubén A.",
  "q4_idade": 58,
  "q4_sexo": "m",
  "q5": "Colectivero, vive sozinho. Teimoso, simpático, um pouco assustado. Minimiza tudo e diz \"doctor\" toda hora.",
  "q6": "01:50, caminhando, sozinho, suado.",
  "q6_mao": "epigastrio",
  "q7_sinais": ["sudor","palidez","cigarrillos"],
  "q7_outro": "A receita velha na carteira.",
  "q8": "Uma acidez aqui em cima. Comi um choripán e caiu como uma pedra.",
  "q9": "Dor opressiva, irradia para a mandíbula, começou em repouso, não passou com antiácido, já teve dor no esforço. Pai morreu do coração aos 60. Operado da vesícula.",
  "q10": "Diz que não toma nada: a receita mostra metformina e enalapril. Diz que parou de fumar: os cigarros no bolso.",
  "q11": "Pálido, frio e suado. B4. Abdome sem dor à palpação.",
  "q12_estudos": ["ecg","derechas","troponina","glucemia"],
  "q12_achados": "ECG: supra de ST em DII, DIII e aVF, infra em aVL. Troponina alta. Glicemia 238. V4R sem supra.",
  "q13": "Certo: AAS, via, ECG em menos de 10 minutos. Erro: AINE, nitroglicerina antes de ver V4R, alta.",
  "q14_piora": "nao",
  "q15_dest_coronaria": "bien",
  "q15_dest_alta": "error grave",
  "q15_dest_observacion": "error",
  "q15_dest_terapia": "con faltas",
  "q16": "Quando apontam o suor: \"Estoy empapado, mire. Y no hace calor.",
  "livre": "Fonte: capítulo de infarto com supra de ST do livro de referência de clínica médica e a diretriz atual de síndrome coronária aguda."
}]
```
