# Ficha de caso clínico: Guardia

Tudo o que o jogo precisa para montar um caso: quem é o paciente, o que ele diz, o exame, os estudos, o tratamento, o médico de plantão e o final. Preencha as tabelas; o texto em volta é ajuda e o conversor ignora. Depois:

    node casos/ficha.mjs para-caso minha-ficha.md

O conversor confere tudo (valida.mjs) e escreve `casos/<id>/`. Se algo não fecha, ele diz a seção e a linha e não escreve nada. Exemplo completo: `casos/ficha-ruben.md` (um IAM inferior que chega dizendo que é acidez).

## Como preencher

- **Língua.** O que o aluno lê ou ouve vai em espanhol rioplatense: falas do paciente, da enfermeira e do médico de plantão, anotações, laudos. Os nomes de campo e as notas para quem escreve ficam em português.
- **Fontes.** Tudo o que é clínico tem fonte: os nossos apuntes, o livro do Rey ou outro livro de referência da matéria, com a linha ou a página (1.1, 8.2, 8.5). Nenhuma prova real se nomeia no caso.
- **Ids.** Nomes curtos sem espaço nem acento (`dolor_pecho`). As tabelas se referem umas às outras por eles: um fato da 5.1 aparece em Revela, Requer e Precisa; um nó da 6.x aparece em Abre e na 6.7.
- **Listas** se separam com `;`. **Pares** se escrevem `chave=valor ; chave=valor`. **Sim** é "sim"; vazio é não.
- **Vazio** é "não tem" ou "o padrão comum" (`casos/comun/padrao.json`: enfermeira, maca, médico de plantão, frases soltas, cumprimentos).
- **Valores fechados.** Onde a ajuda lista os valores, só esses valem. Se o caso precisa de outro (um objeto no bolso, uma lesão, um serviço, um remédio fora do formulário), escreva na seção 12: é desenho ou código novo, feito antes de montar.
- **Obrigatório, Recomendado, Opcional.** Sem o obrigatório o caso não monta. Sem o recomendado monta, mas fica pobre.

## 1. O caso

Quem lê no fim (título, diagnóstico, o que revisar) e onde acontece.

| Campo | Valor | Como preencher |
|---|---|---|
| Id |  | Obrigatório. Nome da pasta em casos/: letras minúsculas, sem espaço (ex.: ruben) |
| Título |  | Obrigatório. Em espanhol, aparece no livro de casos (ex.: Acidez a las dos de la mañana) |
| Diagnóstico verdadeiro |  | Obrigatório. Em espanhol (ex.: IAM inferior con supradesnivel del ST, Killip I) |
| Tema para revisar |  | Recomendado. O apunte que o aluno revisa no fim |
| Pergunta de abertura |  | Obrigatório. Id da pergunta (6.1) que responde "¿Qué lo trae?" |
| Estado inicial |  | Obrigatório. bien, dolor, grave ou um estado da 4.1 |
| Revisão |  | rascunho ou revisado. Revisado exige as fontes da 1.1 |
| Hospital |  | Opcional. Padrão: Hospital General de Agudos |
| Consultório |  | Opcional. Padrão: Consultorio 3 |
| Consultório abreviado |  | Opcional. Padrão: Cons. 3 |
| Número da folha |  | Opcional. Só dígitos; sem ele sai um número tirado do id |
| Nota para quem escreve |  | Opcional. O que o caso ensina, a armadilha, o que falta revisar |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 1.1. Fontes do caso

O que sustenta o caso: os nossos apuntes, o livro do Rey ou outro livro de referência da matéria, com a linha ou a página. Obrigatório para marcar o caso como revisado.

- **Documento**: o caminho do apunte, ou o livro (ex.: Rey) e o capítulo.
- **Linha**: linha do apunte ou página do livro.
- **Trecho**: a frase que sustenta.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Documento | Linha | Trecho | Outros |
|---|---|---|---|
|  |  |  |  |

## 2. O paciente

### 2.1. Quem é o paciente

Nome, idade e sexo valem para todo rosto que fizer esse paciente: o sorteio só oferece quem cabe na ficha.

| Campo | Valor | Como preencher |
|---|---|---|
| Nome |  | Obrigatório. Nome e inicial, como na folha (ex.: Rubén A.) |
| Idade |  | Obrigatório. 14 a 110 |
| Sexo |  | Recomendado. m ou f |
| Espécie |  | Opcional. perro, se o caso aceita um cão no papel |
| Hora da chegada |  | Obrigatório. HH:MM |
| Rosto |  | Recomendado. Um rosto desenhado (chofer, boina, canoso; cães: ovejero, barbudo, mastin) ou o que o sorteio deve respeitar: sexo=m ; tez=medio ; peso=0.3 ; barriga=0.35 ; pelo=corto ; colorPelo=canoso ; barba=bigote ; arriba=campera ; color=azul ; abajo=pantalon ; anteojos=sim ; altura=1.72 ; semilla=12 |
| Modelo 3D |  | Opcional. Id na página do elenco (ex.: Male_Adult_05) |
| Roupa de outro modelo |  | Opcional |
| Como chega |  | Recomendado. Em espanhol (ex.: caminando, solo) |
| Mão ao entrar |  | Opcional. epigastrio, pecho, frente ou ninguna. Padrão: epigastrio se chega com dor |
| No bolso |  | Opcional. Hoje só cigarrillos tem desenho |
| Aparência ao chegar |  | Recomendado. sudor, palidez, cianosis, ictericia, rubor de 0 a 1, e até 4 lesões tipo@lugar (corte, hematoma, raspon @ frente, ceja_der, ceja_izq, ojo_der, ojo_izq, pomulo_der, pomulo_izq, mejilla_der, mejilla_izq, menton) com grado e tamano. Ex.: sudor=1 ; palidez=0.5 ; corte@ceja_izq grado=0.8 tamano=1.3 |
| Quem é, numa frase (para a IA) |  | Recomendado. Em espanhol: responde o que o interrogatório não prevê, no personagem |
| Personalidade (para a IA) |  | Recomendado. Jeito de falar, o que esconde, o que minimiza |
| Pede licença |  | Opcional. Padrão: Permiso, doctor. |
| Já está deitado |  | Opcional. Padrão: Ya estoy, doctor. |
| Despedida na alta |  | Opcional. Padrão: Gracias, doctor. |
| Despedida nos outros destinos |  | Opcional. Padrão: Gracias, doctor. |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 2.2. A chegada

O médico cumprimenta, pergunta o nome e o que o traz. Na janela só o paciente fala: a fala do médico vai para o registro. A última linha é só a pergunta de abertura, sem resposta (quem responde é a pergunta da 6.1).

- **O médico diz**: em espanhol.
- **O paciente responde**: em espanhol; vazio na última linha.
- **Escreve**: "nombre" no passo em que o médico anota o nome.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| O médico diz | O paciente responde | Escreve | Outros |
|---|---|---|---|
|  |  |  |  |

### 2.3. Frases soltas do paciente

Três ou quatro de cada, para não repetir. Situação: "não entendeu" (a pergunta não fez sentido para ele), "nada mudou" (o remédio não fez nada), "demora" (a espera o incomoda). Sem elas, vale o padrão comum.

- **Situação**: não entendeu, nada mudou ou demora.
- **Frase**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Situação | Frase | Outros |
|---|---|---|
|  |  |  |

## 3. Triagem, sinais vitais e enfermagem

O que a enfermagem escreveu antes do médico ver o paciente.

| Campo | Valor | Como preencher |
|---|---|---|
| Cor da triagem |  | Obrigatório (ex.: Verde) |
| Motivo |  | Obrigatório. Como a enfermagem escreveu, em espanhol |
| Nota da enfermagem |  | Recomendado |
| TA |  | Obrigatório (ex.: 150/90) |
| FC |  | Obrigatório |
| FR |  | Obrigatório |
| SatO2 |  | Obrigatório (ex.: 96%) |
| Temperatura |  | Obrigatório (ex.: 36,4) |
| Nome da enfermeira |  | Opcional. Padrão: Marta |
| Como ela apresenta o paciente |  | Opcional. Para o registro |
| Como ela o chama |  | Opcional. Para o registro |
| Outros |  | JSON do que não cabe acima; deixe vazio |

## 4. Como ele está

### 4.1. Estados do paciente

Como ele está, do corredor em diante. bien, dolor e grave já existem; aqui se ajusta um deles ou se cria outro. Vazio = o valor de sempre.

- **Id**: bien, dolor, grave ou um nome novo.
- **Nome**: para o dono, em português.
- **Suor**: 0 a 2.
- **Palidez**: 0 a 2.
- **Dor**: 0 a 3: quanto a dor aparece.
- **Respira**: respirações contra um homem calmo (1).
- **Gestos**: rub (estômago), chest (peito), brow (testa), em ordem de hábito.
- **Aparência**: como em 2.1.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Nome | Suor | Palidez | Dor | Respira | Gestos | Aparência | Outros |
|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |

### 4.2. Evolução com o tempo

Ele muda sozinho com o tempo, salvo se o que a linha diz foi feito antes. O minuto conta da chegada. O relógio não anda sozinho por isso: anda com o que o médico faz.

- **Minuto**: desde a chegada.
- **Estado**: id de 4.1.
- **Salvo se feito**: ids de nós (6.x) que evitam a mudança.
- **O paciente diz**: em espanhol, quando muda.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Minuto | Estado | Salvo se feito | O paciente diz | Outros |
|---|---|---|---|---|
|  |  |  |  |  |

## 5. Fatos e categorias

### 5.1. Fatos

Cada coisa que o aluno pode descobrir tem um nome curto que aparece na folha. Todo fato tem que ser revelado por algum nó (coluna Revela). Marque bandeira vermelha e fator de risco.

- **Id**: nome curto.
- **Fato**: em espanhol, como sai na folha (ex.: Dolor opresivo).
- **Bandeira vermelha**: sim ou vazio.
- **Fator de risco**: sim ou vazio.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Fato | Bandeira vermelha | Fator de risco | Outros |
|---|---|---|---|---|
|  |  |  |  |  |

### 5.2. Categorias

Os capítulos do livro de perguntas (ex.: lo que siente, antecedentes, hábitos).

- **Id**: nome curto.
- **Nome**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Nome | Outros |
|---|---|---|
|  |  |  |

## 6. Interrogatório, exame, estudos e tratamento

### 6.1. Perguntas

Uma linha por pergunta que importa; as que não importam o jogo responde no personagem. As respostas vão na 6.7.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Categoria**: id de uma categoria da 5.2.
- **Pergunta**: como o médico pergunta, em espanhol.
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **Revela**: ids de fatos (5.1) que isto revela.
- **Abre**: ids de nós que passam a aparecer depois disto.
- **Oculto**: "sim" se só aparece quando outro nó o abre.
- **Só depois**: "sim" se só faz sentido depois de outra que a abre.
- **Cruza com**: fala@papel: a resposta verdadeira só vem depois de cruzar a fala com o papel.
- **Requer**: fatos que precisam ser verdade antes (ex.: en_camilla).
- **Min**: minutos que o relógio anda (padrão 1).
- **Estado**: id de um estado (4.1): o paciente passa a ele quando isto faz efeito.
- **Nota**: para quem escreve; o aluno não vê.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Categoria | Pergunta | Outras formas | Revela | Abre | Oculto | Só depois | Cruza com | Requer | Min | Estado | Nota | Outros |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |  |  |  |  |

### 6.2. Ações

Pedir que deite, que tire a camisa... A de deitar (a_camilla) já vem do padrão comum; escreva-a só para mudar a resposta.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Categoria**: id de uma categoria da 5.2.
- **Ação**: em espanhol.
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **Revela**: ids de fatos (5.1) que isto revela.
- **Abre**: ids de nós que passam a aparecer depois disto.
- **Requer**: fatos que precisam ser verdade antes (ex.: en_camilla).
- **Min**: minutos que o relógio anda (padrão 1).
- **Estado**: id de um estado (4.1): o paciente passa a ele quando isto faz efeito.
- **Nota**: para quem escreve; o aluno não vê.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Categoria | Ação | Outras formas | Revela | Abre | Requer | Min | Estado | Nota | Outros |
|---|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |  |

### 6.3. Exame físico

Na maca. Manobras do catálogo: ex_piel, ex_murphy, ex_yugular, ex_cor, ex_pulmon, ex_abdomen, ex_pulsos. Outra manobra precisa de desenho: escreva na seção 9.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Categoria**: id de uma categoria da 5.2.
- **Manobra**: em espanhol.
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **Zona**: cara, cuello, torax, abdomen ou brazo.
- **Instrumento**: estetoscopio ou tensiometro.
- **Requer**: fatos que precisam ser verdade antes (ex.: en_camilla).
- **Revela**: ids de fatos (5.1) que isto revela.
- **Abre**: ids de nós que passam a aparecer depois disto.
- **Min**: minutos que o relógio anda (padrão 1).
- **Nota**: para quem escreve; o aluno não vê.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Categoria | Manobra | Outras formas | Zona | Instrumento | Requer | Revela | Abre | Min | Nota | Outros |
|---|---|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |  |  |

### 6.4. Estudos

Do formulário comum: ecg, derechas; glucemia, hemograma, ionograma, renal, hepatograma, amilasa, troponina, coagulograma, gasometria, dimero, orina; rx_torax, rx_abdomen, eco_abdomen. Só os que mudam neste caso; os outros saem "sin alteraciones relevantes". O resultado vai na 6.7.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Categoria**: id de uma categoria da 5.2.
- **Estudo**: em espanhol.
- **Item do formulário**: id da lista acima.
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **Revela**: ids de fatos (5.1) que isto revela.
- **Abre**: ids de nós que passam a aparecer depois disto.
- **Oculto**: "sim" se só aparece quando outro nó o abre.
- **Papel**: id de um papel de resultado (7.2) que sai impresso.
- **Demora**: minutos até o resultado.
- **Min**: minutos que o relógio anda (padrão 1).
- **Enfermagem diz**: em espanhol, quando termina.
- **Nota**: para quem escreve; o aluno não vê.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Categoria | Estudo | Item do formulário | Outras formas | Revela | Abre | Oculto | Papel | Demora | Min | Enfermagem diz | Nota | Outros |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |  |  |  |  |

### 6.5. Tratamentos

Do formulário comum (cada dose já tem fonte): paracetamol, dipirona, ketorolac, diclofenac, tramadol, morfina; omeprazol, antiacido, hioscina, metoclopramida, ondansetron; aas, clopidogrel, nitroglicerina, atenolol, enalapril, furosemida, heparina, amiodarona; salbutamol, ipratropio, oxigeno; hidrocortisona, dexametasona, difenhidramina, adrenalina; diazepam, lorazepam, haloperidol; amoxiclav, ceftriaxona; fisiologica, ringer; via, monitor, sonda. Fora da lista: seção 9.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Categoria**: id de uma categoria da 5.2.
- **Tratamento**: em espanhol.
- **Item do formulário**: id da apresentação (ex.: aas_300, omeprazol_vo).
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **Revela**: ids de fatos (5.1) que isto revela.
- **Alivia**: "sim" se calma as queixas.
- **Estado**: id de um estado (4.1): o paciente passa a ele quando isto faz efeito.
- **Min**: minutos que o relógio anda (padrão 1).
- **Enfermagem diz**: em espanhol.
- **Paciente diz depois**: em espanhol, quando faz efeito.
- **Nota**: para quem escreve; o aluno não vê.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Categoria | Tratamento | Item do formulário | Outras formas | Revela | Alivia | Estado | Min | Enfermagem diz | Paciente diz depois | Nota | Outros |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |  |  |  |

### 6.6. Conversa

O que não é interrogatório: cumprimento, "gracias", "tranquilo", o nome. Não vai para a folha. Sem isto, vale o padrão comum.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **O médico diz**: em espanhol.
- **Outras formas**: como o aluno pode escrever a mesma coisa, separadas por ";". Quanto mais, melhor.
- **O paciente responde**: em espanhol; se muda conforme o que já se sabe, as versões vão na 6.7.
- **Na folha**: não, quase sempre.
- **Min**: minutos que o relógio anda (padrão 1).
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | O médico diz | Outras formas | O paciente responde | Na folha | Min | Outros |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

### 6.7. Respostas

O que sai de cada nó (pergunta, ação, exame, estudo, tratamento) e das falas da conversa (6.6) que mudam. Um nó pode ter várias linhas: vale a primeira cuja condição "Só se" está cumprida; a última costuma não ter condição.

- **Nó**: id do nó ou da fala da 6.6.
- **Só se**: fatos que precisam estar descobertos.
- **Resposta**: em espanhol: a fala do paciente, o achado ou o laudo.
- **Anota**: a anotação curta na folha, em espanhol.
- **Gesto**: o que ele faz enquanto responde, em espanhol.
- **Close**: puno, sudor ou palidez: a câmera aproxima.
- **Reação**: emoções de 0 a 1 (alegria, tristeza, dolor, miedo, enojo, asco, cansancio) e mano=frente, garganta, pecho, pecho_izq, epigastrio, hipocondrio_der ou abdomen. Ex.: dolor=0.4 ; mano=epigastrio.
- **Aparência**: muda por um momento, como em 2.1.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Nó | Só se | Resposta | Anota | Gesto | Close | Reação | Aparência | Outros |
|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |

### 6.8. O que se aponta

O médico aponta com "¿Y esto?" para algo que se vê: a testa (suor) ou o bolso. Papéis se apontam pela pergunta que cruza (6.1, Cruza com).

- **Onde**: frente ou bolsillo.
- **O médico pergunta**: em espanhol.
- **O paciente diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Onde | O médico pergunta | O paciente diz | Outros |
|---|---|---|---|
|  |  |  |  |

## 7. Papéis

### 7.1. Papéis na mesa desde o começo

A folha de guardia sempre está. Aqui vai a receita ou outro papel que ele trouxe.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Título**: em espanhol.
- **Campos**: linha a linha: med1=Enalapril 10 mg ; med2=Metformina 850 mg ; fecha=12/10.
- **Como chega**: o gesto, em espanhol.
- **Nota**: para quem escreve.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Título | Campos | Como chega | Nota | Outros |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

### 7.2. Papéis de resultado

Laudos e traçados que um estudo entrega (6.4, coluna Papel). Tipo ecg leva FC e o ST por derivação, em mm (I, II, III, aVR, aVL, aVF, V1 a V6); tipo informe leva cabeçalho, e as linhas são a resposta do estudo.

- **Id**: nome curto.
- **Tipo**: ecg ou informe.
- **Título**: em espanhol.
- **Cabeçalho**: em espanhol.
- **FC**: só ecg.
- **ST**: só ecg. Ex.: II=2 ; III=2.5 ; aVF=2 ; aVL=-1.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Tipo | Título | Cabeçalho | FC | ST | Outros |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

## 8. Conduta e hipóteses

### 8.1. Conduta: quando a enfermeira segura o tratamento

O que ela diz quando o tratamento vem antes da hora. {x} é a suspeita marcada.

| Campo | Valor | Como preencher |
|---|---|---|
| O que se precisa saber antes |  | id do fato que libera o tratamento (ex.: ecg_leido) |
| Pediu sem saber o que trata |  | em espanhol |
| Marcou suspeita sem nada que a confirme |  | em espanhol; {x} = a suspeita |
| O estudo está pronto e não foi lido |  | em espanhol |
| Certo, mas cedo demais |  | em espanhol |
| Só depois do achado |  | itens do formulário que só vão depois |
| Nota para quem escreve |  |  |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 8.2. Conduta: o que é erro

A enfermeira segura o remédio e diz por quê. Obrigatório: o porquê e a fonte.

- **Item**: id do formulário.
- **Por que não**: em espanhol, dito pela enfermeira.
- **Liberado se**: fatos.
- **Fonte**: documento, linha N: "trecho". Várias: 1) ... 2) ....
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Item | Por que não | Liberado se | Fonte | Outros |
|---|---|---|---|---|
|  |  |  |  |  |

### 8.3. Suspeitas

Para que serve a lista de suspeitas da folha.

| Campo | Valor | Como preencher |
|---|---|---|
| Motivo |  | para quem escreve |
| Nota para quem escreve |  |  |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 8.4. Hipóteses que o aluno pode marcar

De 3 a 6 diagnósticos diferenciais. O que sustenta cada um vai na 8.5.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Hipótese**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Hipótese | Outros |
|---|---|---|
|  |  |  |

### 8.5. O que sustenta cada hipótese

Cada pergunta, exame, estudo ou remédio que aponta para a hipótese, com o porquê e a fonte. O jogo realça esse caminho quando o aluno marca a hipótese.

- **Hipótese**: id da 8.4.
- **Item**: id de um nó ou de um item do formulário.
- **Tipo**: pregunta, examen, estudio, medicacion....
- **Por quê**: em espanhol.
- **Fonte**: documento, linha N: "trecho".
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Hipótese | Item | Tipo | Por quê | Fonte | Outros |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## 9. O médico de plantão

### 9.1. O médico de plantão

Ele ouve o aluno no telefone, dá pistas quando falta algo e aprova ou não.

| Campo | Valor | Como preencher |
|---|---|---|
| Nome |  | Opcional. Padrão: Dr. Ibarra |
| Quando o aluno liga |  | Padrão: A ver, contame. |
| O que o aluno apresenta |  | 2 a 4 itens. Padrão: Lo que tiene ; Lo que pienso ; Lo que quiero hacer |
| Minutos da ligação |  | Padrão: 3 |
| Aprova |  | Obrigatório |
| Hipótese errada |  | Recomendado |
| Plano errado |  | Recomendado |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 9.2. Pistas do médico de plantão

Em ordem: quando falta o fato, ele diz a frase.

- **Falta**: fatos.
- **Ele diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Falta | Ele diz | Outros |
|---|---|---|
|  |  |  |

### 9.3. Quando ele segura o carimbo

O aluno vai carimbar sem ter feito algo: ele intercepta.

- **Carimbo**: alta, observacion ou pase.
- **Falta**: fatos.
- **Ele diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Carimbo | Falta | Ele diz | Outros |
|---|---|---|---|
|  |  |  |  |

### 9.4. Hipóteses para apresentar

O que o aluno diz que o paciente tem, no telefone. Uma é a correta.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Hipótese**: em espanhol.
- **Correta**: sim ou não.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Hipótese | Correta | Outros |
|---|---|---|---|
|  |  |  |  |

### 9.5. Planos para apresentar

De 2 a 4 condutas, uma correta.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Plano**: em espanhol.
- **Correto**: sim ou não.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Plano | Correto | Outros |
|---|---|---|---|
|  |  |  |  |

## 10. O final

### 10.1. Destinos e veredicto

O que acontece com cada carimbo. O id começa por alta, observacion ou pase_<serviço> (ex.: pase_coronaria); uma variante leva um sufixo (pase_coronaria_incompleto) e diz o que precisa. Veredictos: bien, con faltas, error, error grave, rechazado (com rechazado o aluno escolhe outro carimbo).

- **Id**: alta, observacion, pase_<serviço>[_variante].
- **Veredicto**: bien, con faltas, error, error grave, rechazado.
- **Precisa**: fatos feitos antes.
- **Só se**: fatos.
- **O que acontece**: o texto do final, em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Veredicto | Precisa | Só se | O que acontece | Outros |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

### 10.2. Carimbos

Os carimbos da barra. Os serviços do passe vão na 10.3. Até 7 carimbos ao todo.

| Campo | Valor | Como preencher |
|---|---|---|
| Alta |  | nome do carimbo |
| Pautas de alarme da alta |  | em espanhol |
| Observação |  | nome do carimbo |
| Camas da observação |  |  |
| Indicações da observação |  | em espanhol |
| Passe |  | nome do carimbo |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 10.3. Serviços do passe

Os serviços que recebem o passe. Sem esta tabela: unidad coronaria, clínica médica, cirugía, terapia intensiva.

- **Id**: letras minúsculas, sem _.
- **Nome**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Nome | Outros |
|---|---|---|
|  |  |  |

### 10.4. O que se mede no final

Minutos até um fato (id puerta_<fato>, com meta), quantos de uma lista de fatos (coluna Conta), pistas pedidas (id pistas).

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Medida**: em espanhol.
- **Meta**: minutos.
- **Conta**: fatos.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Medida | Meta | Conta | Outros |
|---|---|---|---|---|
|  |  |  |  |  |

## 11. Sala e exame (quase nunca muda)

Já vem do padrão comum (casos/comun/padrao.json). Preencha só para mudar.

| Campo | Valor | Como preencher |
|---|---|---|
| Fato de estar deitado |  | padrão en_camilla |
| Ação de deitar |  | padrão a_camilla |
| O que ele diz se falta um fato |  | fato=frase. Ex.: en_camilla=¿Me acuesto, doctor? |
| Zonas do corpo |  | id=nome |
| Instrumentos |  | id=nome |
| Veredictos que não encerram |  | padrão rechazado |
| Outros |  | JSON do que não cabe acima; deixe vazio |


## 12. O que este caso precisa e o jogo ainda não tem

Texto livre: um objeto no bolso, um quadro de close, uma manobra, um remédio, um serviço, uma lesão. O conversor ignora esta seção.

-
