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
| Id | ruben-iam-inferior | Obrigatório. Nome da pasta em casos/: letras minúsculas, sem espaço (ex.: ruben) |
| Título | Acidez a las dos de la mañana | Obrigatório. Em espanhol, aparece no livro de casos (ex.: Acidez a las dos de la mañana) |
| Diagnóstico verdadeiro | IAM inferior con supradesnivel del ST, Killip I. Diabético e hipertenso que dejó la medicación hace un mes. Tabaquista que dice haber dejado. | Obrigatório. Em espanhol (ex.: IAM inferior con supradesnivel del ST, Killip I) |
| Tema para revisar | Síndrome coronario agudo | Recomendado. O apunte que o aluno revisa no fim |
| Pergunta de abertura | inicio | Obrigatório. Id da pergunta (6.1) que responde "¿Qué lo trae?" |
| Estado inicial | dolor | Obrigatório. bien, dolor, grave ou um estado da 4.1 |
| Revisão |  | rascunho ou revisado. Revisado exige as fontes da 1.1 |
| Hospital | Hospital General de Agudos | Opcional. Padrão: Hospital General de Agudos |
| Consultório | Consultorio 3 | Opcional. Padrão: Consultorio 3 |
| Consultório abreviado |  | Opcional. Padrão: Cons. 3 |
| Número da folha | 0417 | Opcional. Só dígitos; sem ele sai um número tirado do id |
| Nota para quem escreve | Rascunho clínico para mockup. Não é conteúdo conferido: o caso de verdade sai das fontes pela skill de conteúdo. | Opcional. O que o caso ensina, a armadilha, o que falta revisar |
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
| Nome | Rubén A. | Obrigatório. Nome e inicial, como na folha (ex.: Rubén A.) |
| Idade | 58 | Obrigatório. 14 a 110 |
| Sexo | m | Recomendado. m ou f |
| Espécie | perro | Opcional. perro, se o caso aceita um cão no papel |
| Hora da chegada | 01:50 | Obrigatório. HH:MM |
| Rosto | chofer | Recomendado. Um rosto desenhado (chofer, boina, canoso; cães: ovejero, barbudo, mastin) ou o que o sorteio deve respeitar: sexo=m ; tez=medio ; peso=0.3 ; barriga=0.35 ; pelo=corto ; colorPelo=canoso ; barba=bigote ; arriba=campera ; color=azul ; abajo=pantalon ; anteojos=sim ; altura=1.72 ; semilla=12 |
| Modelo 3D | Male_Adult_05 | Opcional. Id na página do elenco (ex.: Male_Adult_05) |
| Roupa de outro modelo |  | Opcional |
| Como chega | caminando, solo | Recomendado. Em espanhol (ex.: caminando, solo) |
| Mão ao entrar | epigastrio | Opcional. epigastrio, pecho, frente ou ninguna. Padrão: epigastrio se chega com dor |
| No bolso | cigarrillos | Opcional. Hoje só cigarrillos tem desenho |
| Aparência ao chegar |  | Recomendado. sudor, palidez, cianosis, ictericia, rubor de 0 a 1, e até 4 lesões tipo@lugar (corte, hematoma, raspon @ frente, ceja_der, ceja_izq, ojo_der, ojo_izq, pomulo_der, pomulo_izq, mejilla_der, mejilla_izq, menton) com grado e tamano. Ex.: sudor=1 ; palidez=0.5 ; corte@ceja_izq grado=0.8 tamano=1.3 |
| Quem é, numa frase (para a IA) | colectivero, en una guardia de Buenos Aires a las dos de la mañana. Dice que tiene acidez. | Recomendado. Em espanhol: responde o que o interrogatório não prevê, no personagem |
| Personalidade (para a IA) | es terco, simpático, un poco asustado | Recomendado. Jeito de falar, o que esconde, o que minimiza |
| Pede licença |  | Opcional. Padrão: Permiso, doctor. |
| Já está deitado | Ya estoy, doctor. | Opcional. Padrão: Ya estoy, doctor. |
| Despedida na alta | Gracias, doctor. Me voy a dormir, entonces. | Opcional. Padrão: Gracias, doctor. |
| Despedida nos outros destinos | Gracias, doctor. | Opcional. Padrão: Gracias, doctor. |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 2.2. A chegada

O médico cumprimenta, pergunta o nome e o que o traz. Na janela só o paciente fala: a fala do médico vai para o registro. A última linha é só a pergunta de abertura, sem resposta (quem responde é a pergunta da 6.1).

- **O médico diz**: em espanhol.
- **O paciente responde**: em espanhol; vazio na última linha.
- **Escreve**: "nombre" no passo em que o médico anota o nome.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| O médico diz | O paciente responde | Escreve | Outros |
|---|---|---|---|
| Buenas noches. ¿Cómo anda? | Acá andamos, doctor. Buenas noches. |  |  |
| ¿Me dice su nombre y su edad? | Rubén, doctor. Cincuenta y ocho años. | nombre |  |
| Cuénteme, Rubén, ¿qué lo trae? |  |  |  |

### 2.3. Frases soltas do paciente

Três ou quatro de cada, para não repetir. Situação: "não entendeu" (a pergunta não fez sentido para ele), "nada mudou" (o remédio não fez nada), "demora" (a espera o incomoda). Sem elas, vale o padrão comum.

- **Situação**: não entendeu, nada mudou ou demora.
- **Frase**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Situação | Frase | Outros |
|---|---|---|
| não entendeu | ¿Cómo dice, doctor? No le entendí. |  |
| não entendeu | Perdón, ¿me lo repite? Con este dolor no me concentro. |  |
| não entendeu | No sé qué decirle, doctor. |  |
| não entendeu | Mire, de eso yo no sé nada. |  |
| nada mudou | Sigo igual, doctor. |  |
| nada mudou | No me hizo nada. |  |
| nada mudou | Acá sigue, no se va. |  |
| nada mudou | Me duele lo mismo. |  |
| demora | ¿Falta mucho, doctor? |  |
| demora | Esto no se me va, doctor. |  |
| demora | ¿Me voy a poder ir a casa, doctor? |  |
| demora | Doctor, sigo con lo mismo. |  |

## 3. Triagem, sinais vitais e enfermagem

O que a enfermagem escreveu antes do médico ver o paciente.

| Campo | Valor | Como preencher |
|---|---|---|
| Cor da triagem | verde | Obrigatório (ex.: Verde) |
| Motivo | Acidez, dolor de estómago | Obrigatório. Como a enfermagem escreveu, em espanhol |
| Nota da enfermagem | Epigastralgia, sudoroso | Recomendado |
| TA | 150/90 | Obrigatório (ex.: 150/90) |
| FC | 98 | Obrigatório |
| FR | 18 | Obrigatório |
| SatO2 | 96% | Obrigatório (ex.: 96%) |
| Temperatura | 36,4 | Obrigatório (ex.: 36,4) |
| Nome da enfermeira | Marta | Opcional. Padrão: Marta |
| Como ela apresenta o paciente | Doctor, tiene uno: Rubén A., 58, dice que acidez. Triage verde. | Opcional. Para o registro |
| Como ela o chama | ¡Rubén A.! | Opcional. Para o registro |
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
| opresivo | Dolor opresivo | sim |  |  |
| irradia | Irradia a mandíbula | sim |  |  |
| diaforesis | Sudoración | sim |  |  |
| reposo | Empezó en reposo | sim |  |  |
| no_cede | No cede con antiácidos | sim |  |  |
| angor_previo | Dolor de esfuerzo previo | sim |  |  |
| disnea | Algo de falta de aire |  |  |  |
| dbt | Diabético |  | sim |  |
| hta | Hipertenso |  | sim |  |
| sin_medicacion | Dejó la medicación hace un mes |  | sim |  |
| tabaco | Fuma |  | sim |  |
| fam_cardio | Padre muerto del corazón a los 60 |  | sim |  |
| colecistectomia | Sin vesícula (operado) |  |  |  |
| contradiccion | Mintió sobre la medicación |  |  |  |
| en_camilla | En la camilla |  |  |  |
| ecg | ECG hecho |  |  |  |
| aas | AAS cargada |  |  |  |
| v4r | Derivaciones derechas |  |  |  |
| via | Vía periférica |  |  |  |

### 5.2. Categorias

Os capítulos do livro de perguntas (ex.: lo que siente, antecedentes, hábitos).

- **Id**: nome curto.
- **Nome**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Nome | Outros |
|---|---|---|
| dolor | Lo que siente |  |
| acompanantes | Lo que acompaña |  |
| antecedentes | Antecedentes |  |
| habitos | Hábitos y vida |  |
| examen | Examen (en la camilla) |  |
| estudios | Indicaciones del caso |  |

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
| inicio | dolor | ¿Qué lo trae? | qué le pasa ; motivo ; qué le anda pasando ; qué sucede ; qué le sucede ; qué ocurre ; qué onda ; qué tenés ; cuénteme todo ; cuénteme qué le pasa ; qué le pasó ; por qué vino ; por qué vino a la guardia ; por qué está acá ; en qué lo puedo ayudar ; cuál es el problema ; qué siente ; cómo se siente ; cuénteme ; qué tiene ; cómo está ; cómo le va ; qué tal está ; qué lo trajo ; qué lo trajo hoy |  | cuando ; donde ; como ; comida |  |  |  |  | 1 |  |  |  |
| comida | habitos | ¿Qué comió y a qué hora? | comida ; choripán ; cena ; qué comió ; qué cenó ; comió algo pesado ; cuándo comió por última vez ; hace cuánto comió |  |  | sim |  |  |  | 1 |  | Pista falsa: el paciente se aferra a la comida. |  |
| cuando | dolor | ¿Cuándo empezó? | desde cuándo ; hace cuánto ; aparición ; a qué hora empezó ; hace mucho que le duele ; desde qué hora ; cuánto hace que está así ; hace cuánto empezó el dolor ; cuándo le empezó el dolor ; hace cuánto tiene ese ardor ; hace cuánto tiene la acidez |  | que_hacia | sim |  |  |  | 1 |  |  |  |
| que_hacia | dolor | ¿Qué estaba haciendo cuando empezó? | actividad ; esfuerzo ; reposo ; qué estaba haciendo ; estaba haciendo fuerza ; estaba en reposo ; hizo algún esfuerzo ; empezó de golpe ; levantó algo pesado ; estaba manejando ; empezó mientras manejaba ; empezó manejando | reposo |  | sim |  |  |  | 1 |  |  |  |
| donde | dolor | ¿Dónde le duele exactamente? | localización ; dónde ; dónde le duele ; dónde es el dolor ; señale dónde le duele ; en qué parte ; muéstreme dónde ; le duele el pecho ; le duele el estómago ; le duele la panza ; dolor en el pecho ; le duele en el pecho |  | irradia | sim |  |  |  | 1 |  |  |  |
| irradia | dolor | ¿Se le va hacia algún lado? | irradiación ; se corre ; brazo ; mandíbula ; le duele el brazo ; se le va al brazo ; le duele la mandíbula ; se irradia ; el dolor se mueve ; le baja al brazo izquierdo ; le duele el cuello ; el dolor va a otro lado | irradia |  |  |  |  |  | 1 |  |  |  |
| como | dolor | ¿Cómo es el dolor? | carácter ; tipo de dolor ; cómo es el dolor ; qué tipo de dolor es ; cómo lo describiría ; describa el dolor ; cómo siente el dolor |  | como_aprieta | sim |  |  |  | 1 |  | La respuesta abierta engaña; hay que preguntar de nuevo, distinto. |  |
| como_aprieta | dolor | ¿Le quema o le aprieta? | opresivo ; presión ; peso ; aprieta ; le aprieta el pecho ; siente un peso en el pecho ; siente presión en el pecho ; es opresivo ; le oprime ; siente como un peso ; le quema o le aprieta | opresivo |  | sim |  |  |  | 1 |  |  |  |
| intensidad | dolor | Del 1 al 10, ¿cuánto le duele? | intensidad ; escala ; cuánto le duele ; qué tan fuerte es ; es muy fuerte el dolor ; del uno al diez |  |  |  |  |  |  | 1 |  |  |  |
| calma | dolor | ¿Algo se lo calma? | atenuantes ; antiácido ; mejora ; tomó algo para el dolor ; qué tomó ; se le pasa con algo ; algo lo alivia ; mejora con algo ; los antiácidos le hicieron algo | no_cede |  |  |  |  |  | 1 |  |  |  |
| empeora | dolor | ¿Algo se lo empeora? | agravantes ; caminar ; respirar ; le duele más al caminar ; le duele más al respirar ; empeora con algo ; duele más cuando respira hondo ; cambia con la posición ; se agrava al comer ; empeora cuando se acuesta ; es peor acostado |  |  |  |  |  |  | 1 |  |  |  |
| antes | dolor | ¿Le pasó otras veces? | episodios previos ; antes ; otras veces ; le pasó antes ; alguna vez le dolió así ; es la primera vez ; es la primera vez que le pasa ; ya tuvo este dolor ; le había pasado ; cuándo fue la última vez ; le pasó manejando ; le duele al subir escaleras ; le pasa cuando hace esfuerzo ; le duele cuando maneja | angor_previo | antes_cuando |  |  |  |  | 1 |  |  |  |
| antes_cuando | dolor | ¿Desde hace cuánto le pasa con la escalera? | hace cuánto escalera |  |  | sim | sim |  |  | 1 |  |  |  |
| sudor | acompanantes | ¿Transpiró? | sudor ; sudoración ; está transpirado ; está sudando ; tuvo sudor frío ; suda ; está transpirando | diaforesis |  |  |  |  |  | 1 |  |  |  |
| nauseas | acompanantes | ¿Náuseas o vómitos? | náuseas ; vómitos ; vomitó ; tiene ganas de vomitar ; tiene náuseas ; está descompuesto ; cuántas veces vomitó |  |  |  |  |  |  | 1 |  |  |  |
| aire | acompanantes | ¿Le falta el aire? | disnea ; respirar ; aire ; respira bien ; le cuesta respirar ; se agita ; siente falta de aire | disnea |  |  |  |  |  | 1 |  |  |  |
| palpita | acompanantes | ¿Siente el corazón acelerado? | palpitaciones ; tiene palpitaciones ; le late rápido el corazón ; siente que le salta el corazón ; corazón irregular ; siente el corazón irregular ; arritmia |  |  |  |  |  |  | 1 |  |  |  |
| fiebre | acompanantes | ¿Tuvo fiebre? | fiebre ; temperatura ; escalofríos ; tiene fiebre ; se tomó la temperatura ; tuvo chuchos de frío |  |  |  |  |  |  | 1 |  |  |  |
| materia | acompanantes | ¿La materia fecal es normal? ¿Negra? | melena ; deposiciones ; heces ; negra ; fue al baño normal ; hizo caca negra ; tiene diarrea ; está constipado ; cómo está yendo de cuerpo ; sangre en la materia fecal ; hace cuánto que no va al baño ; evacuó hoy ; cuándo evacuó |  |  |  |  |  |  | 1 |  | Descarta sangrado digestivo alto. |  |
| desmayo | acompanantes | ¿Se mareó o se desmayó? | síncope ; mareo ; desmayo ; perdió el conocimiento ; está mareado ; se mareó ; se desmayó |  |  |  |  |  |  | 1 |  |  |  |
| medicacion | antecedentes | ¿Toma alguna medicación? | remedios ; pastillas ; medicamentos ; toma remedios ; qué medicación toma ; toma pastillas ; toma algo todos los días ; está medicado ; qué remedios toma ; toma medicamentos para la presión ; se olvidó de tomar la pastilla |  |  |  |  |  |  | 1 |  | Miente. La receta sobre el escritorio lo contradice. |  |
| receta | antecedentes | ¿Y esta receta de metformina y enalapril? | receta ; metformina ; enalapril ; y esta receta ; qué es esta receta ; de quién es esta receta ; para qué toma metformina ; para qué toma enalapril ; esta receta dice metformina ; acá dice que toma enalapril ; qué es este papel | dbt ; hta ; sin_medicacion ; contradiccion | por_que_dejo | sim |  | medicacion@receta |  | 1 |  |  |  |
| por_que_dejo | antecedentes | ¿Por qué no fue a buscarlas? | por qué dejó ; por qué dejó la medicación ; por qué dejó de tomarlas ; por qué no las tomó más ; por qué no compró más |  |  | sim | sim |  |  | 1 |  |  |  |
| azucar | antecedentes | ¿Tiene diabetes? | diabetes ; azúcar ; glucosa ; es diabético ; tiene azúcar alta ; tiene el azúcar alta | dbt |  |  |  |  |  | 1 |  | La pregunta específica saca lo que la genérica no. |  |
| presion | antecedentes | ¿Es hipertenso? | presión ; hipertensión ; tiene presión alta ; sufre de la presión ; cómo anda de la presión ; es hipertenso | hta |  |  |  |  |  | 1 |  |  |  |
| cirugias | antecedentes | ¿Lo operaron de algo? | cirugías ; operaciones ; tuvo alguna operación ; lo operaron alguna vez ; tiene alguna cirugía ; tiene vesícula | colecistectomia |  |  |  |  |  | 1 |  | Le quita peso a una causa biliar. |  |
| alergias | antecedentes | ¿Es alérgico a algo? | alergias ; tiene alergias ; es alérgico a algún remedio ; es alérgico a la aspirina ; es alérgico a la penicilina ; es alérgico a algún medicamento ; tiene alergia a algún medicamento ; alérgico a algo |  |  |  |  |  |  | 1 |  | Necesaria antes de dar AAS. |  |
| familia | antecedentes | ¿Alguien en la familia con problemas del corazón? | antecedentes familiares ; familia ; padre ; su papá tuvo problemas del corazón ; hay infartos en la familia ; de qué murió su padre ; de qué murió su papá ; de qué murió su viejo ; sus padres viven ; antecedentes familiares ; enfermedades en la familia | fam_cardio |  |  |  |  |  | 1 |  |  |  |
| fuma | habitos | ¿Fuma? | tabaco ; cigarrillo ; es fumador ; cuánto fuma ; fumó alguna vez ; fuma cigarrillos |  | fuma_ni_uno |  |  |  |  | 1 |  |  |  |
| fuma_ni_uno | habitos | ¿Ni uno? | ni uno ; seguro que no fuma ; nunca más fumó ; ni un cigarrillo ; de verdad dejó de fumar | tabaco |  | sim | sim |  |  | 1 |  |  |  |
| alcohol | habitos | ¿Toma alcohol? | alcohol ; vino ; bebe alcohol ; toma vino ; cuánto toma ; toma mucho alcohol ; tomó alcohol hoy |  |  |  |  |  |  | 1 |  |  |  |
| drogas | habitos | ¿Consume alguna droga? | cocaína ; drogas ; consumió cocaína ; usa drogas ; se droga ; fuma marihuana |  |  |  |  |  |  | 1 |  |  |  |
| trabajo | habitos | ¿De qué trabaja? | trabajo ; ocupación ; a qué se dedica ; en qué trabaja ; cuál es su trabajo ; qué hace de su vida ; es chofer ; maneja colectivo ; cuántas horas maneja ; trabaja de noche ; hace cuánto maneja ; maneja la 60 |  |  |  |  |  |  | 1 |  |  |  |
| vive | habitos | ¿Con quién vive? | familia ; vive solo ; vive solo ; vive con alguien ; vive con su familia |  |  |  |  |  |  | 1 |  |  |  |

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
| a_camilla | examen | Pasar a la camilla | camilla ; acuéstese ; examinar ; revisar ; acuéstese en la camilla ; pase a la camilla ; lo voy a revisar ; lo voy a examinar ; recuéstese | en_camilla |  |  | 1 |  |  |  |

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
| ex_piel | examen | Mirar la piel | mirar la piel ; está pálido | cara |  | en_camilla | diaforesis |  | 1 |  |  |
| ex_cor | examen | Auscultar el corazón | auscultar el corazón ; le voy a escuchar el corazón ; quiero escucharle el corazón | torax | estetoscopio | en_camilla |  |  | 2 |  |  |
| ex_pulmon | examen | Auscultar los pulmones | auscultar los pulmones ; le voy a escuchar los pulmones | torax | estetoscopio | en_camilla |  |  | 2 | Killip I. |  |
| ex_abdomen | examen | Palpar el abdomen | le voy a tocar la panza ; palpar la panza ; le duele si aprieto acá | abdomen |  | en_camilla |  |  | 2 | Un dolor que no cambia al palpar no suena a estómago. |  |
| ex_murphy | examen | Buscar Murphy |  | abdomen |  | en_camilla |  |  | 1 |  |  |
| ex_pulsos | examen | Pulsos y presión en los dos brazos | tomar la presión ; le tomo la presión ; tomarle el pulso | brazo | tensiometro | en_camilla |  |  | 3 | Le quita peso a una disección de aorta. |  |
| ex_yugular | examen | Mirar las yugulares |  | cuello |  | en_camilla |  |  | 1 |  |  |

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
| ecg | estudios | ECG de 12 derivaciones | ecg | electro ; electrocardiograma | ecg | v4r |  | ecg |  | 5 |  |  |  |
| v4r | estudios | Derivaciones derechas (V4R) | derechas |  | v4r |  | sim |  |  | 2 | Le hice las derechas: V4R sin supradesnivel. |  |  |
| hgt | estudios | Glucemia capilar | glucemia | hgt ; glucosa | dbt |  |  |  |  | 1 |  |  |  |
| lab | estudios | Laboratorio con troponina | troponina | análisis ; troponina ; sangre |  |  |  | lab | 40 | 2 |  |  |  |
| rx | estudios | Rx de tórax | rx_torax | placa ; radiografía |  |  |  |  | 25 | 2 |  |  |  |
| hemograma | estudios | Hemograma | hemograma |  |  |  |  | hemograma |  |  |  |  |  |
| amilasa | estudios | Amilasa y lipasa | amilasa |  |  |  |  | amilasa |  |  |  | Normales: le quita peso a una pancreatitis. |  |
| eco | estudios | Ecografía abdominal | eco_abdomen |  |  |  |  | eco |  |  |  | No explica el dolor; mientras tanto, el electro sigue esperando. |  |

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
| via | estudios | Vía periférica | via |  | via |  |  | 2 | Listo, doctor: le puse una vía en el brazo izquierdo. | Uh. Pinchó, pero ya está. |  |  |
| aas | estudios | AAS 300 mg para masticar | aas_300 | aspirina | aas |  |  | 1 | Le di la aspirina para masticar. | Puaj. Qué amarga, doctor. |  |  |
| nitro | estudios | Nitroglicerina | nitroglicerina |  |  | sim |  | 5 | Listo la nitroglicerina. La presión se mantiene. | Baja un poco, doctor. Pero sigue ahí. | Sin mirar el ventrículo derecho antes, Marta no la pasa. |  |
| omeprazol | estudios | Omeprazol 20 mg VO | omeprazol_vo |  |  |  |  | 5 | Listo el omeprazol, doctor. | Sigo igual, doctor. | No hace daño, pero no trata nada. |  |
| clopidogrel | estudios | Clopidogrel | clopidogrel |  |  |  |  | 1 | Listo el clopidogrel, doctor. |  |  |  |
| morfina | estudios | Morfina | morfina |  |  | sim |  | 5 | Le pasé la morfina despacio. Le sigo controlando la presión. | Ahí afloja, doctor. Ya no me aprieta tanto. |  |  |
| tramadol | estudios | Tramadol | tramadol |  |  | sim |  | 5 | Le pasé el tramadol despacio. | Afloja un poco. Pero todavía lo siento. |  |  |
| atenolol | estudios | Atenolol | atenolol |  |  |  |  | 1 | Listo el atenolol, doctor. Le sigo controlando el pulso y la presión. |  |  |  |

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
| ch_hola | Hola, buenas noches | buenas ; buen día ; qué tal ; mucho gusto ; soy el doctor ; soy la doctora | Buenas noches, doctor. Gracias por atenderme. | não | 0 |  |
| ch_gracias | Gracias | muchas gracias ; muy bien ; perfecto ; de acuerdo ; entiendo ; bueno ; ok | De nada, doctor. | não | 0 |  |
| ch_calma | Quédese tranquilo | tranquilo ; no se preocupe ; va a estar bien ; lo vamos a ayudar ; ya lo vamos a atender ; respire tranquilo ; lo veo nervioso | Trato, doctor. Pero esto no me gusta nada. | não | 0 |  |
| ch_nombre | ¿Cómo se llama? | su nombre ; cuál es su nombre ; me dice su nombre ; apellido | Rubén, doctor. Rubén Acosta. | não | 0 |  |
| ch_edad | ¿Cuántos años tiene? | edad ; qué edad tiene ; cuándo nació | Cincuenta y ocho. Cumplo en marzo. | não | 0 |  |
| ch_barrio | ¿Dónde vive? | de qué barrio es ; vive cerca ; dirección ; dónde queda su casa | Acá nomás, a tres cuadras. | não |  |  |
| ch_dni | ¿Tiene documento u obra social? | dni ; documento ; obra social ; prepaga | El documento lo tengo en la billetera. Obra social, la de los colectiveros. | não |  |  |
| ch_como_vino | ¿Cómo vino hasta acá? | vino caminando ; vino solo ; quién lo trajo ; vino en ambulancia ; cómo llegó ; vino alguien con usted | Caminando, solo. Son tres cuadras, pero tuve que parar dos veces. |  |  |  |
| ch_tarde | ¿Por qué no vino antes? | por qué tardó tanto ; por qué esperó tanto ; por qué vino recién ahora | Pensé que se me pasaba. Uno no va a la guardia por una acidez. |  |  |  |
| ch_llamar | ¿Quiere que llame a alguien? | avisamos a su hija ; llamo a su hija ; aviso a su familia ; teléfono de un familiar ; a quién llamamos | A mi hija, Carla. Pero no me la asuste, doctor. | não |  |  |
| ch_hijos | ¿Tiene hijos? | cuántos hijos ; cómo se llama su hija ; tiene familia | Una hija, Carla. Es maestra. | não |  |  |
| ch_pareja | ¿Está casado? | tiene pareja ; tiene esposa ; es viudo ; separado ; estado civil ; su mujer | Separado, hace años. | não |  |  |
| ch_futbol | ¿De qué cuadro es? | qué partido miraba ; cómo salió el partido ; hincha de qué equipo ; fútbol ; vio el partido ; le gusta el fútbol ; river ; boca | No me haga hablar del partido, doctor, que me duele más. | não |  |  |
| ch_miedo | ¿Está asustado? | tiene miedo ; está nervioso ; está preocupado ; qué cree que tiene ; qué piensa que es | Un poco, sí. Yo digo que es el choripán, pero nunca me sentí así. |  |  |  |
| ch_estres | ¿Anda estresado? | tiene ansiedad ; ataques de pánico ; está pasando un mal momento ; discutió con alguien ; problemas en el trabajo ; depresión | Lo de siempre: el tránsito, las cuentas. Nada distinto. |  |  |  |
| ch_dormir | ¿Duerme bien? | cuántas horas duerme ; cuántas almohadas usa ; ronca ; se despierta ahogado ; durmió algo ; pastilla para dormir ; toma algo para dormir | Cinco o seis horas, con una almohada. Ahogado no me despierto. |  |  |  |
| ch_ejercicio | ¿Hace ejercicio? | actividad física ; deporte ; camina ; es sedentario ; va al gimnasio | Subir y bajar del colectivo, doctor. Eso es todo. |  |  |  |
| ch_dieta | ¿Cómo come habitualmente? | dieta ; come sano ; come con sal ; qué suele comer ; alimentación | Lo que encuentro en la terminal. Sándwich, pizza. Con sal, sí. |  |  |  |
| ch_peso | ¿Cuánto pesa? | peso ; altura ; cuánto mide ; subió de peso ; bajó de peso ; perdió peso | Noventa y pico. Siempre lo mismo, no bajé. |  |  |  |
| ch_mate | ¿Toma mate o café? | cuánto café toma ; mate ; café ; energizantes | Mate todo el día, doctor. Como usted, por lo que veo. | não |  |  |
| ch_cardiologo | ¿Fue alguna vez al cardiólogo? | tuvo un infarto ; problemas del corazón ; es cardíaco ; le hicieron un electrocardiograma alguna vez ; tiene stent ; enfermedad cardíaca ; sufre del corazón ; tiene un soplo | Nunca. Del corazón nunca tuve nada, que yo sepa. |  |  |  |
| ch_control | ¿Cuándo fue su último control médico? | va al médico ; se hace chequeos ; tiene médico de cabecera ; último chequeo ; último análisis | Hace unos meses, en el CeSAC. Y antes, ni me acuerdo. |  |  |  |
| ch_colesterol | ¿Tiene el colesterol alto? | colesterol ; triglicéridos ; dislipemia | No sé, doctor. Hace años que no me hago análisis. |  |  |  |
| ch_enfermedades | ¿Tiene alguna enfermedad? | enfermedades previas ; antecedentes ; sufre de algo ; tiene algún problema de salud ; es sano ; alguna enfermedad crónica |  |  |  |  |
| ch_internado | ¿Estuvo internado alguna vez? | internaciones ; lo internaron ; estuvo en terapia | Sólo cuando me operaron de la vesícula. |  |  |  |
| ch_acv | ¿Tuvo un ACV? | derrame cerebral ; embolia ; stroke ; parálisis ; isquemia | No, gracias a Dios. |  |  |  |
| ch_ulcera | ¿Tuvo úlcera o gastritis? | úlcera ; gastritis ; reflujo ; sufre de acidez ; problemas de estómago ; le hicieron una endoscopía ; hernia de hiato | Acidez de vez en cuando, como todos. Úlcera no, nunca. |  |  |  |
| ch_sangrado | ¿Sangró por algún lado? | hemorragia ; sangrado ; vomitó sangre ; sangra fácil ; problemas de coagulación ; vómitos con sangre ; vómito como borra de café ; vomitó como café | No, nada de sangre. |  |  |  |
| ch_anticoag | ¿Toma anticoagulantes? | acenocumarol ; anticoagulado ; toma algo para la sangre ; toma aspirina | No, eso no. |  |  |  |
| ch_viagra | ¿Tomó sildenafil? | viagra ; usa viagra ; usa sildenafil ; pastilla azul ; cialis ; tadalafilo ; algo para la erección | No, doctor, qué pregunta. No. |  |  |  |
| ch_asma | ¿Tiene asma o algún problema de pulmón? | asma ; epoc ; bronquitis ; enfisema ; neumonía ; enfermedad pulmonar | No, de los pulmones nada. |  |  |  |
| ch_rinon | ¿Tiene algún problema del riñón? | insuficiencia renal ; riñones ; cálculos ; piedras en el riñón ; diálisis | No, que yo sepa. |  |  |  |
| ch_higado | ¿Tuvo hepatitis o problemas del hígado? | hepatitis ; hígado ; se puso amarillo ; ictericia | No, nunca. |  |  |  |
| ch_cancer | ¿Tuvo cáncer? | tumor ; cáncer ; quimioterapia | No, por suerte. |  |  |  |
| ch_tos | ¿Tiene tos? | tose ; catarro ; flema ; escupió sangre ; está resfriado ; mocos | No, tos no. |  |  |  |
| ch_espalda | ¿Le duele la espalda? | dolor de espalda ; se le va a la espalda ; dolor desgarrante ; siente que se desgarra ; dolor entre los omóplatos | No, la espalda no. |  |  |  |
| ch_cabeza | ¿Le duele la cabeza? | dolor de cabeza ; cefalea ; ve bien ; ve borroso ; zumbidos | No, la cabeza no. |  |  |  |
| ch_piernas | ¿Se le hinchan las piernas? | hinchazón en los pies ; edemas ; le duele la pierna ; pantorrilla ; trombosis ; várices ; piernas hinchadas | No. A la noche me aprietan un poco las medias, nada más. |  |  |  |
| ch_orina | ¿Orina bien? | hace pis ; arde al orinar ; orina mucho ; se levanta a orinar ; tiene mucha sed ; orina oscura | Voy bastante al baño, sí. Y tomo mucha agua. No arde. |  |  |  |
| ch_gases | ¿Tiene gases o está hinchado? | hinchado ; gases ; eructa ; distensión ; agua en la boca | Un poco pesado, nada más. Quise eructar y no me alivia. |  |  |  |
| ch_tragar | ¿Le duele al tragar? | le cuesta tragar ; se le atora la comida ; duele la garganta ; nudo en la garganta ; le sube a la garganta | No, trago bien. |  |  |  |
| ch_hormigueo | ¿Siente hormigueo o falta de fuerza? | hormigueo ; se le durmió el brazo ; falta de fuerza ; adormecido ; calambres ; hormigueo en el brazo ; hormigueo en la mandíbula | No, fuerza tengo. Cansado, eso sí. |  |  |  |
| ch_cansancio | ¿Está cansado? | cansancio ; debilidad ; agotado ; decaído | Como si hubiera corrido. Y no hice nada. |  |  |  |
| ch_golpe | ¿Se golpeó? | golpe en el pecho ; se cayó ; tuvo un accidente ; traumatismo ; tuvo algún golpe ; tuvo una caída ; golpe o caída | No, ningún golpe. |  |  |  |
| ch_viaje | ¿Viajó hace poco? | viaje ; estuvo de viaje ; dengue ; mosquitos ; salió del país | De Constitución a Tigre, todos los días. Afuera, no. |  |  |  |
| ch_contacto | ¿Hay alguien enfermo en su casa? | contacto con enfermos ; comieron todos lo mismo ; alguien más se descompuso ; covid | No. Mi hija comió lo mismo y está lo más bien. |  |  |  |
| ch_vacunas | ¿Tiene las vacunas al día? | vacunas ; vacunado ; antigripal | Las del trabajo, sí. |  |  |  |
| ch_dolor_ahora | ¿Le sigue doliendo ahora? | todavía le duele ; le duele ahora ; sigue con dolor ; se le pasó ; es constante ; va y viene ; está mejor | Sigue, doctor. No afloja, es todo el tiempo. |  |  |  |
| ch_grave | ¿Qué me quiere preguntar usted? | tiene alguna duda ; tiene alguna pregunta ; quiere agregar algo ; algo más ; me quiere contar algo más | ¿Es grave, doctor? Dígame la verdad. | não |  |  |
| ch_internar | Se va a tener que quedar | lo vamos a internar ; se tiene que quedar internado ; no se puede ir a su casa | ¿Internado? Yo mañana entro a las seis, doctor. | não | 0 |  |
| ch_estudio | Le vamos a hacer unos estudios | le voy a pedir estudios ; vamos a hacer análisis ; lo vamos a estudiar | Haga lo que tenga que hacer, doctor. | não | 0 |  |
| ch_agua | ¿Quiere agua? | necesita algo ; quiere tomar algo ; está cómodo ; tiene frío ; hace frío ; quiere una frazada | No, doctor. Quiero que se me vaya esto. | não | 0 |  |
| ch_apetito | ¿Tiene apetito? | tiene hambre ; ganas de comer ; perdió el apetito | Hasta anoche comía de todo. Ahora no me entra nada. |  |  |  |
| ch_aines | ¿Toma antiinflamatorios? | ibuprofeno ; diclofenac ; ketorolac ; toma algo para el dolor habitualmente ; analgésicos | No. Aguanto, doctor. |  |  |  |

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
| inicio |  | Una acidez acá arriba, doctor. Comí un choripán y me cayó como una piedra. | Refiere acidez |  |  |  |  |  |
| comida |  | Un choripán a las nueve, con el partido. | Choripán a las 21 |  |  |  |  |  |
| cuando |  | Desde las once, más o menos. Estaba mirando el partido. | Desde las 23 |  |  |  |  |  |
| que_hacia |  | Nada, sentado en el sillón. Ni me había movido. |  |  |  |  |  |  |
| donde |  | Acá, en la boca del estómago. | En epigastrio | Apoya el puño cerrado sobre el pecho, no sobre el abdomen. | puno |  |  |  |
| irradia |  | Un poco a la mandíbula. Será de masticar, digo yo. |  |  |  |  |  |  |
| como |  | Como acidez. Me quema. | Quemante |  |  |  |  |  |
| como_aprieta |  | Ahora que lo dice... aprieta. Como si se me sentara alguien encima. |  |  |  |  |  |  |
| intensidad |  | Un siete. Nunca me dolió así. | 7/10, nunca igual |  |  |  |  |  |
| calma |  | Me tomé dos antiácidos y nada. Por eso vine. |  |  |  |  |  |  |
| empeora |  | Caminar hasta acá me costó. Respirar hondo no lo cambia. | Peor al caminar, no al respirar |  |  |  |  |  |
| antes |  | Alguna vez, subiendo la escalera del subte. Me sentaba y se pasaba. |  |  |  |  |  |  |
| antes_cuando |  | Un par de meses. Pensé que era la edad. | Hace dos meses |  |  |  |  |  |
| sudor |  | Estoy empapado, mire. Y no hace calor. |  |  | sudor |  |  |  |
| nauseas |  | Náuseas sí. Vomitar no. | Náuseas, sin vómitos |  |  |  |  |  |
| aire |  | Un poco, sí. Como que no me llena. |  |  |  |  |  |  |
| palpita |  | No, eso no. | Sin palpitaciones |  |  |  |  |  |
| fiebre |  | No. | Sin fiebre |  |  |  |  |  |
| materia |  | Normal, doctor. Nada raro. | Deposiciones normales |  |  |  |  |  |
| desmayo |  | Un mareíto al levantarme del sillón. | Mareo al pararse |  |  |  |  |  |
| medicacion | contradiccion | Ya le dije: la metformina y el enalapril. Hace un mes que no las tomo. | Dejó metformina y enalapril hace un mes |  |  |  |  |  |
| medicacion |  | No, nada. Yo soy sano, no tomo remedios. | Niega remedios |  |  |  |  |  |
| receta |  | Ah, eso... la presión y el azúcar. Se me terminaron hace un mes y no fui a buscar más. |  |  |  |  |  |  |
| por_que_dejo |  | No me daban los turnos del CeSAC con el trabajo. Y me sentía bien. |  |  |  |  |  |  |
| azucar | dbt | Sí, ya le dije. |  |  |  |  |  |  |
| azucar |  | Me dijeron que tenía el azúcar un poco alta. Pero diabetes no, ¿no? |  |  |  |  |  |  |
| presion | hta | Sí, la presión. |  |  |  |  |  |  |
| presion |  | La presión a veces me da alta. Nada grave. |  |  |  |  |  |  |
| cirugias |  | De la vesícula, hace diez años. |  |  |  |  |  |  |
| alergias |  | No que yo sepa. | Sin alergias conocidas |  |  |  |  |  |
| familia |  | Mi viejo murió del corazón. Tenía sesenta. |  |  |  |  |  |  |
| fuma | tabaco | Ya me vio los cigarrillos, doctor. Alguno a la noche. | Fuma alguno a la noche |  |  |  |  |  |
| fuma |  | Dejé hace dos años. | Dice que dejó de fumar |  |  |  |  |  |
| fuma_ni_uno |  | Bueno... alguno a la noche, con el mate. |  |  |  |  |  |  |
| alcohol |  | Un vino los domingos. | Vino los domingos |  |  |  |  |  |
| drogas |  | No, doctor, por favor. | Niega drogas |  |  |  |  |  |
| trabajo |  | Colectivero, en la 60. Doce horas sentado. | Colectivero |  |  |  |  |  |
| vive |  | Con mi hija. Está en casa, no la quise despertar. | Vive con la hija |  |  |  |  |  |
| a_camilla |  | Se levanta despacio, con la mano en el pecho, y se acuesta detrás del biombo. |  |  |  |  |  |  |
| ex_piel |  | Pálido, frío y sudoroso. |  |  | palidez |  |  |  |
| ex_cor |  | Ruidos regulares, R4 audible. Sin soplos. | regular, R4, sin soplos |  |  |  |  |  |
| ex_pulmon |  | Murmullo conservado, sin rales. | sin rales |  |  |  |  |  |
| ex_abdomen |  | Blando, depresible. Palpar el epigastrio no reproduce el dolor. | blando, palpar no reproduce el dolor |  |  |  |  |  |
| ex_murphy |  | Negativo. |  |  |  |  |  |  |
| ex_pulsos |  | Pulsos simétricos. TA 150/90 derecho, 148/88 izquierdo. | simétricos, TA 150/90 y 148/88 |  |  |  |  |  |
| ex_yugular |  | Sin ingurgitación a 45 grados. | sin ingurgitación |  |  |  |  |  |
| ecg |  | Supradesnivel del ST en DII, DIII y aVF. Infradesnivel en aVL. |  |  |  |  |  |  |
| v4r |  | V4R sin supradesnivel. |  |  |  |  |  |  |
| hgt |  | 238 mg/dL. |  |  |  |  |  |  |
| lab |  | Troponina I 0,86 ng/mL (referencia menor de 0,04). |  |  |  |  |  |  |
| rx |  | Silueta cardíaca normal, sin infiltrados ni ensanchamiento del mediastino. |  |  |  |  |  |  |
| hemograma |  | Glóbulos blancos 11.800. Hemoglobina 14,1 g/dL. Plaquetas 238.000. |  |  |  |  |  |  |
| amilasa |  | Amilasa 62 U/L. Lipasa 38 U/L. Las dos normales. |  |  |  |  |  |  |
| eco |  | Vesícula no visualizada (colecistectomía). Vía biliar fina. Hígado, páncreas y riñones sin alteraciones. |  |  |  |  |  |  |
| via |  | La enfermera le coloca una vía en el brazo izquierdo. |  |  |  |  |  |  |
| aas |  | La mastica con cara de asco. |  |  |  |  |  |  |
| nitro |  | El dolor baja un poco. La presión se mantiene. |  |  |  |  |  |  |
| omeprazol |  | El dolor sigue igual. |  |  |  |  |  |  |
| clopidogrel |  | Lo toma con un poco de agua. |  |  |  |  |  |  |
| morfina |  | El dolor afloja. |  |  |  |  |  |  |
| tramadol |  | El dolor afloja un poco. |  |  |  |  |  |  |
| atenolol |  | Indicado, con control de pulso y presión. |  |  |  |  |  |  |
| ch_enfermedades | contradiccion | La presión y el azúcar, ya le dije. |  |  |  |  |  |  |
| ch_enfermedades |  | No, doctor. Yo soy sano. |  |  |  |  |  |  |

### 6.8. O que se aponta

O médico aponta com "¿Y esto?" para algo que se vê: a testa (suor) ou o bolso. Papéis se apontam pela pergunta que cruza (6.1, Cruza com).

- **Onde**: frente ou bolsillo.
- **O médico pergunta**: em espanhol.
- **O paciente diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Onde | O médico pergunta | O paciente diz | Outros |
|---|---|---|---|
| receta | receta |  |  |
| paciente:frente | sudor | ¿Y ese sudor? |  |
| paciente:bolsillo | fuma_ni_uno | ¿Y esos cigarrillos? |  |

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
| hoja | Hoja de guardia | motivo=Acidez, dolor de estómago ; triage=Verde ; enfermeria=Epigastralgia, sudoroso |  |  |  |
| receta | Receta del CeSAC N.º 14 | med1=Metformina 850 mg c/12 h ; med2=Enalapril 10 mg c/12 h ; fecha=03/09/2026 | Al sentarse, deja la billetera y un papel arrugado sobre el escritorio. | La deja sobre el escritorio al sentarse, con la billetera. |  |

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
| receta |  | la receta |  |  |  |  |
| ecg | ecg | el electro |  | 98 | II=0.25 ; III=0.35 ; aVF=0.3 ; aVL=-0.2 ; I=-0.05 ; V2=-0.05 |  |
| lab | informe | el laboratorio | Laboratorio central · urgencias |  |  |  |
| hemograma | informe | el hemograma | Laboratorio central · urgencias |  |  |  |
| amilasa | informe | la amilasa y la lipasa | Laboratorio central · urgencias |  |  |  |
| eco | informe | la ecografía | Diagnóstico por imágenes |  |  |  |

## 8. Conduta e hipóteses

### 8.1. Conduta: quando a enfermeira segura o tratamento

O que ela diz quando o tratamento vem antes da hora. {x} é a suspeita marcada.

| Campo | Valor | Como preencher |
|---|---|---|
| O que se precisa saber antes | ecg | id do fato que libera o tratamento (ex.: ecg_leido) |
| Pediu sem saber o que trata | Todavía no sabemos qué tiene. Dígame primero qué estamos tratando. | em espanhol |
| Marcou suspeita sem nada que a confirme | Usted sospecha {x}, pero en la hoja todavía no hay nada que lo confirme. | em espanhol; {x} = a suspeita |
| O estudo está pronto e não foi lido | El electro ya está hecho y todavía no lo miró. | em espanhol |
| Certo, mas cedo demais | Esta indicación sí va, pero la pediste antes de saber qué estabas tratando. | em espanhol |
| Só depois do achado | aas_300 ; clopidogrel ; atenolol ; morfina ; tramadol | itens do formulário que só vão depois |
| Nota para quem escreve | Conducta para Rubén: lo que Marta no aplica y por qué. "sabe" es el estudio que, anotado, habilita a explicar; antes, la respuesta es siempre "antes", para lo malo y para lo que sí va ("despues"). "salvo" son los datos que levantan el freno. Cada regla lleva su fuente. Rascunho para mockup: falta la revisión de un médico. |  |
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
| ketorolac | Es un antiinflamatorio: traba la cicatrización del infarto y favorece que se rompa la pared. Y el ketorolac no va junto con la aspirina, que es lo que él necesita. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1604: "Corticoides y AINE, que impiden la cicatrización y la fibrosis del infarto" 2) https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=62591551-a644-4b2c-a0de-982e906fabc3: "Avoid the use of ketorolac tromethamine in patients with a recent MI unless the benefits are expected to outweigh the risk" 3) https://cima.aemps.es/cima/dochtml/ft/70103/FT_70103.html: "Ketorolaco, como otros AINEs no debe utilizarse asociado con otros AINEs ni con ácido acetilsalicílico" |  |
| diclofenac | Es un antiinflamatorio: traba la cicatrización del infarto y favorece que se rompa la pared. Además, está contraindicado en la cardiopatía isquémica. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1604: "Corticoides y AINE, que impiden la cicatrización y la fibrosis del infarto" 2) https://cima.aemps.es/cima/dochtml/ft/62161/FT_62161.html: "Insuficiencia cardiaca congestiva establecida (clasificación II-IV de NYHA), cardiopatía isquémica" 3) https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=1aa3d8d6-dd1c-46c7-96f9-2b5c9d72764a: "Avoid the use of diclofenac potassium tablets in patients with a recent MI unless the benefits are expected to outweigh the risk of recurrent CV thrombotic events." |  |
| aas_100 | Los 100 mg son la dosis de todos los días. En el infarto la primera es de 150 a 300 mg, y masticada. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1298: "Aspirina 150 a 300 mg masticada (200 a 325 mg si recibe trombolítico), y luego 75 a 100 mg por día a largo plazo" |  |
| nitroglicerina | Es un infarto inferior y todavía no miramos el ventrículo derecho. Si está tomado, la nitroglicerina le baja la precarga y se le cae la presión. | v4r | 1) materiais/5 ano/med interna/fontes/libros-rey/t07-cardiologia-iam-arritmias/3-agudo-cap06-infarto-ventriculo-derecho.md, linha 121: "disminuyen la precarga del VD, como la nitroglicerina y diuréticos." |  |
| enalapril | Ahora no. El enalapril es contra la remodelación: se empieza más adelante, con la arteria ya abierta, estable y sin hipotensión. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1513: "en los días siguientes, el IECA contra la remodelación" 2) materiais/5 ano/med interna/fontes/libros-rey/t07-cardiologia-iam-arritmias/3-agudo-cap03-tratamiento-infarto-agudo-miocardio.md, linha 252: "comenzar a recibir un IECA (enalapril o derivado) una vez transcurridas las primeras 24 hs de evolución" |  |
| furosemida | No tiene congestión para sacar. Y en un infarto inferior, si está tomado el ventrículo derecho, un diurético le baja la precarga. |  | 1) materiais/5 ano/med interna/fontes/libros-rey/t07-cardiologia-iam-arritmias/3-agudo-cap06-infarto-ventriculo-derecho.md, linha 121: "deben evitarse drogas que habitualmente se utilizan en el manejo del infarto y que disminuyen la precarga del VD, como la nitroglicerina y diuréticos." |  |
| amiodarona | No tiene ninguna arritmia, y en el infarto no se usan antiarrítmicos para prevenir. |  | 1) materiais/5 ano/med interna/fontes/libros-rey/t07-cardiologia-iam-arritmias/3-agudo-cap03-tratamiento-infarto-agudo-miocardio.md, linha 246: "No se usarán antiarritmicos profilácticos de ningún tipo." |  |
| salbutamol | No tiene broncoespasmo. Y con un problema coronario pide cautela: hay casos de isquemia asociada al salbutamol. |  | 1) https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=adb8d669-b91c-46f1-8a86-19f504840eff: "should be used with caution in patients with underlying cardiovascular disorders, especially coronary insufficiency, cardiac arrhythmias, and hypertension." 2) https://cima.aemps.es/cima/dochtml/ft/55147/FT_55147.html: "Hay algunas evidencias obtenidas a partir de datos poscomercialización y publicaciones científicas de isquemia miocárdica asociada a salbutamol." |  |
| hidrocortisona | Un corticoide traba la cicatrización del infarto y favorece que se rompa la pared. Y no tiene nada que un corticoide trate ahora. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1604: "Corticoides y AINE, que impiden la cicatrización y la fibrosis del infarto" 2) https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=65eefd58-b166-4d71-ade6-45c8fdf86922: "an apparent association between use of corticosteroids and left ventricular free wall rupture after a recent myocardial infarction" |  |
| dexametasona | Un corticoide traba la cicatrización del infarto y favorece que se rompa la pared. Y no tiene nada que un corticoide trate ahora. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1604: "Corticoides y AINE, que impiden la cicatrización y la fibrosis del infarto" 2) https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=4fedef4f-ec96-4f36-b2f0-01e243e3b89e: "an apparent association between use of corticosteroids and left ventricular free wall rupture after a recent myocardial infarction" |  |
| adrenalina | Está contraindicada en la insuficiencia coronaria. Y él no tiene una anafilaxia ni está en paro. |  | 1) https://cima.aemps.es/cima/dochtml/ft/68552/FT_68552.html: "insuficiencia coronaria y en la mayoría de los pacientes con arritmias cardíacas" |  |
| haloperidol | Está contraindicado en el infarto reciente: alarga el QT y puede dar arritmias. |  | 1) https://cima.aemps.es/cima/dochtml/ft/58345/FT_58345.html: "Infarto de miocardio reciente." |  |
| sf_vd | Esa expansión es para el infarto de ventrículo derecho con la presión baja. Él tiene 150/90. |  | 1) materiais/5 ano/med interna/fontes/libros-rey/t07-cardiologia-iam-arritmias/3-agudo-cap06-infarto-ventriculo-derecho.md, linha 110: "sobrecarga de volumen inicial de 300-600 ml de solución" |  |
| heparina | En el infarto con supradesnivel la heparina llega después de abrir la arteria. De entrada va en el otro, el que no tiene supradesnivel. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1311: "en el supra ST la heparina llega después del procedimiento, una vez lograda la reperfusión" |  |
| oxigeno | Satura 96%. En el infarto el oxígeno va si está por debajo de 90%. |  | 1) materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1296: "Oxígeno si la saturación es menor del 90 %" |  |

### 8.3. Suspeitas

Para que serve a lista de suspeitas da folha.

| Campo | Valor | Como preencher |
|---|---|---|
| Motivo | dolor epigástrico | para quem escreve |
| Nota para quem escreve | Mapa de realce por sospecha para el motivo dolor epigástrico, por la sospecha en general y no por este paciente. Cada item cita el apunte local (materiais/5 ano/...); linea es la del HTML crudo. Lo que no tuvo cita local quedó fuera. |  |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 8.4. Hipóteses que o aluno pode marcar

De 3 a 6 diagnósticos diferenciais. O que sustenta cada um vai na 8.5.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Hipótese**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Hipótese | Outros |
|---|---|---|
| reflujo | Reflujo o gastritis |  |
| biliar | Cólico biliar |  |
| sca | Síndrome coronario agudo |  |
| aorta | Disección de aorta |  |
| pancreas | Pancreatitis |  |
| ansiedad | Ansiedad |  |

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
| reflujo | como | pregunta | Quemazón que nace en el epigastrio: la pirosis. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2158: "sensación incómoda de quemazón detrás del esternón que nace en el epigastrio" |  |
| reflujo | irradia | pregunta | La pirosis puede irradiarse al cuello. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2158: "puede irradiarse al cuello" |  |
| reflujo | comida | pregunta | Aparece dentro de la hora de la ingestión. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2159: "aparece dentro de los 60 minutos de la ingestión" |  |
| reflujo | empeora | pregunta | Empeora con el ejercicio y acostado. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2159: "durante el ejercicio y en decúbito dorsal" |  |
| reflujo | calma | pregunta | Se alivia con agua o un antiácido. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2160: "se alivia con agua o un antiácido" |  |
| reflujo | antes | pregunta | En la úlcera el dolor viene en episodios de días a semanas, con períodos sin síntomas. | materiais/5 ano/med interna/apuntes/04-gastro/ulcera-helicobacter-cancer-gastrico-gist.html, linha 906: "a veces en episodios de días a semanas separados por períodos sin síntomas" |  |
| reflujo | materia | pregunta | Melena o hematemesis delatan la úlcera o la gastritis erosiva sangrante. | materiais/5 ano/med interna/apuntes/04-gastro/ulcera-helicobacter-cancer-gastrico-gist.html, linha 1494: "La hemorragia digestiva alta se reconoce por hematemesis o melena" |  |
| reflujo | medicacion | pregunta | Los AINE son un fármaco clave a investigar. | materiais/5 ano/med interna/apuntes/04-gastro/vomitos-antiemeticos-gastritis-dispepsia.html, linha 1067: "la ingesta de fármacos (sobre todo AINE)" |  |
| reflujo | fuma | pregunta | El cigarrillo prolonga la eliminación del ácido. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2240: "dejar el alcohol y el cigarrillo" |  |
| reflujo | alcohol | pregunta | El alcohol favorece el reflujo. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2240: "dejar el alcohol y el cigarrillo" |  |
| reflujo | ex_abdomen | examen | En la úlcera puede haber molestia a la palpación epigástrica. | materiais/5 ano/med interna/apuntes/04-gastro/ulcera-helicobacter-cancer-gastrico-gist.html, linha 906: "con alguna molestia a la palpación epigástrica" |  |
| reflujo | omeprazol | medicacion | Inhibidor de la bomba de protones: tratamiento de la úlcera y del reflujo persistente. | materiais/5 ano/med interna/apuntes/04-gastro/ulcera-helicobacter-cancer-gastrico-gist.html, linha 1186: "inhibidor de la bomba de protones (omeprazol 40 mg por día)" |  |
| reflujo | antiacido | medicacion | Primer escalón del reflujo leve o esporádico. | materiais/5 ano/med interna/apuntes/04-gastro/boca-esofago-reflujo-acalasia-esofagitis.html, linha 2249: "Antiácidos: hidróxido de aluminio y magnesio" |  |
| biliar | comida | pregunta | Es típico el antecedente de una comida con fritos o grasas. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1185: "Es típico el antecedente de una comida con fritos o grasas y el comienzo nocturno o posprandial" |  |
| biliar | cuando | pregunta | El comienzo es nocturno o posprandial. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1185: "el comienzo nocturno o posprandial" |  |
| biliar | donde | pregunta | Dolor en hipocondrio derecho o epigastrio, de comienzo brusco. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1188: "Dolor en hipocondrio derecho o epigastrio, de comienzo brusco, que dura de 1 a 4" |  |
| biliar | irradia | pregunta | Puede irradiar a la región subescapular y al hombro derecho. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1189: "a la región lumbar o subescapular derecha y al hombro derecho" |  |
| biliar | como | pregunta | Es un dolor constante que sube, hace meseta y baja de a poco. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1192: "es un dolor constante que aumenta, alcanza una meseta y desciende gradualmente" |  |
| biliar | nauseas | pregunta | Náuseas y vómitos acompañan al cólico. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1194: "Náuseas y vómitos" |  |
| biliar | fiebre | pregunta | El cólico cursa sin fiebre; con fiebre ya se piensa en colecistitis. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1198: "Sin fiebre" |  |
| biliar | calma | pregunta | El cólico calma con antiespasmódicos; la colecistitis no. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1301: "Dolor 1 a 4 horas; calma con antiespasmódicos" |  |
| biliar | ex_murphy | examen | Murphy positivo: el dolor corta la inspiración bajo el reborde costal derecho. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1195: "Signo de Murphy positivo" |  |
| biliar | ex_abdomen | examen | En un tercio se palpa la vesícula distendida y dolorosa. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1321: "En un tercio de los pacientes se palpa la vesícula distendida, dolorosa" |  |
| biliar | ex_piel | examen | La ictericia es rara en la colecistitis; si está, pensar en vía biliar. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1321: "Solo el 5 % tiene ictericia" |  |
| biliar | eco_abdomen | estudio | Ecografía de inmediato para ver el cálculo impactado. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1216: "ecografía de inmediato, para ver si hay un cálculo impactado en el bacinete o en la ampolla de Vater" |  |
| biliar | hemograma | estudio | Leucocitosis con neutrofilia habla de colecistitis y no de cólico simple. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1340: "el 75 % tiene leucocitosis con neutrofilia" |  |
| biliar | hepatograma | estudio | Transaminasas y fosfatasa alcalina pueden subir; la bilirrubina sugiere cálculo en el colédoco. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1340: "El 40 % tiene un ligero aumento de las transaminasas y el 15 % una fosfatasa alcalina elevada" |  |
| biliar | amilasa | estudio | Amilasa y lipasa separan la pancreatitis, que es un diferencial. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1420: "Pancreatitis aguda Amilasa y lipasa elevadas" |  |
| biliar | hioscina | medicacion | Anticolinérgico derivado de la atropina para el dolor del cólico. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1212: "anticolinérgicos derivados de la atropina para el dolor" |  |
| biliar | metoclopramida | medicacion | Se da por vía intravenosa si hay vómitos. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1214: "sonda nasogástrica si hay vómitos intensos, y metoclopramida intravenosa" |  |
| biliar | via | medicacion | Vía intravenosa con plan de hidratación. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1210: "vía intravenosa con plan de hidratación, de por lo menos 2,5 litros" |  |
| biliar | fisiologica | medicacion | Hidratación amplia con solución fisiológica. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1446: "plan de hidratación amplio, de 2,5 a 3 litros, con solución fisiológica" |  |
| biliar | ceftriaxona | medicacion | En la colecistitis hay que dar antibiótico que cubra gramnegativos. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1461: "Primera opción, ceftriaxona 1 g cada 12 h" |  |
| sca | irradia | pregunta | El angor típico se va al brazo izquierdo y al cuello; la mandíbula entra en ese mismo patrón. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 966: "opresivo, al brazo izquierdo y al cuello" |  |
| sca | como_aprieta | pregunta | Un dolor que aprieta y que no cambia con la respiración es el carácter del angor, no el de la acidez. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1797: "el angor es opresivo y no cambia con la respiración ni la posición" |  |
| sca | sudor | pregunta | La sudoración acompaña al dolor coronario. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 967: "con sudoración, náuseas, vómitos, disnea o síncope" |  |
| sca | nauseas | pregunta | Náuseas y vómitos son parte del cortejo del infarto, sobre todo el inferior. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 967: "con sudoración, náuseas, vómitos, disnea o síncope" |  |
| sca | aire | pregunta | La disnea acompaña al angor y a veces lo reemplaza. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 967: "con sudoración, náuseas, vómitos, disnea o síncope" |  |
| sca | que_hacia | pregunta | El dolor que empieza en reposo, sin esfuerzo, es un criterio de angor inestable. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 894: "Todo episodio anginoso en reposo." |  |
| sca | antes | pregunta | El angor estable aparece siempre con el mismo esfuerzo y cede con el reposo; el que cambia ya es inestable. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 1331: "aparece siempre con el mismo esfuerzo, dura de 3 a 10 minutos y cede con el reposo o el nitrato" |  |
| sca | antes_cuando | pregunta | Un angor de menos de 3 meses en alguien antes asintomático es angina inestable. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 895: "La angina de reciente comienzo, en los últimos 3 meses, en un paciente antes asintomático" |  |
| sca | familia | pregunta | El antecedente familiar cardiovascular es un factor de riesgo coronario. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 930: "las dislipidemias y los antecedentes familiares de enfermedad cardiovascular" |  |
| sca | presion | pregunta | La hipertensión es el principal factor de riesgo coronario. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 937: "El principal factor de riesgo: 1 de cada 4 eventos coronarios" |  |
| sca | fuma | pregunta | El tabaquismo es un factor de riesgo coronario mayor. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 941: "Triplica la mortalidad coronaria" |  |
| sca | azucar | pregunta | La diabetes es factor de riesgo y además puede borrar el dolor. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 945: "1 de cada 4 infartados es diabético" |  |
| sca | ex_cor | examen | Durante el dolor puede haber galope de tercer o cuarto ruido. | materiais/5 ano/med interna/apuntes/02-cardiologia/angor-factores-riesgo.html, linha 1705: "galope de tercer o cuarto ruido, que desaparece con el angor" |  |
| sca | ex_yugular | examen | Yugulares ingurgitadas con pulmones claros e hipotensión sugieren infarto del ventrículo derecho. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1895: "pero con ingurgitación yugular marcada" |  |
| sca | ecg | estudio | Es el primer estudio de todo dolor epigástrico sospechoso: ECG inmediato y repetido. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 983: "ECG de 12 derivaciones inmediato, repetido cada 30 minutos las primeras 3 horas" |  |
| sca | troponina | estudio | La troponina al ingreso y repetida confirma o descarta la necrosis. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 984: "Troponina al ingreso y a las 3 h, y luego cada 8 h" |  |
| sca | derechas | estudio | En un infarto inferior hay que buscar el compromiso del ventrículo derecho. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1242: "en todo infarto inferior se hacen las precordiales derechas V1R a V4R" |  |
| sca | hemograma | estudio | El hemograma con plaquetas hace parte del laboratorio inicial del síndrome coronario. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 986: "con plaquetas; ionograma, calcio y magnesio; gases en sangre" |  |
| sca | ionograma | estudio | Ionograma, calcio y magnesio forman parte del laboratorio inicial. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 986: "con plaquetas; ionograma, calcio y magnesio; gases en sangre" |  |
| sca | coagulograma | estudio | El KPTT guía la heparina que se indica desde el ingreso. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1027: "para mantener el KPTT entre 50 y 70 segundos" |  |
| sca | aas | medicacion | Aspirina masticada: primera medida antiagregante en la fase aguda. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1298: "Aspirina 150 a 300 mg masticada" |  |
| sca | clopidogrel | medicacion | Se asocia a la aspirina con una carga de 300 mg. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1026: "Clopidogrel junto con la aspirina: 300 mg de carga" |  |
| sca | heparina | medicacion | Se indica desde el ingreso para que no termine en una oclusión total. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1027: "Heparina desde el ingreso, para que la activación de la coagulación no termine en una oclusión total" |  |
| sca | nitroglicerina | medicacion | Nitroglicerina endovenosa si la presión es normal. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1028: "Nitroglicerina endovenosa con microgotero, si la presión es normal" |  |
| sca | atenolol | medicacion | El betabloqueante baja la frecuencia y el consumo de oxígeno. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1029: "Betabloqueante para llevar la frecuencia a 65 por minuto y bajar el consumo de oxígeno" |  |
| sca | morfina | medicacion | Se reserva para el dolor insoportable. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1302: "Si se usa morfina, 5 a 10 mg endovenosa" |  |
| sca | oxigeno | medicacion | Solo si la saturación es baja. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1022: "Oxígeno solo si la saturación es menor del 90 %" |  |
| sca | monitor | medicacion | El monitoreo es la primera de las nueve medidas del síndrome coronario. | materiais/5 ano/med interna/apuntes/02-cardiologia/sindrome-coronario-agudo-complicaciones-iam.html, linha 1013: "monitoreo, oxígeno si hace falta, aspirina, clopidogrel, heparina, nitroglicerina" |  |
| aorta | irradia | pregunta | El dolor de la disección se irradia a la espalda. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1254: "El dolor es desgarrante, lacerante, anterior y posterior, y se irradia a la espalda" |  |
| aorta | como | pregunta | Un dolor desgarrante y no opresivo orienta a disección. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1254: "El dolor es desgarrante, lacerante, anterior y posterior" |  |
| aorta | presion | pregunta | La disección suele llegar con presión normal o alta. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1286: "y un paciente que llega hipertenso" |  |
| aorta | sudor | pregunta | Puede estar pálido y sudoroso como en un shock, pero con la presión normal o alta. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1257: "pálido y sudoroso como en shock, pero con la presión normal o alta" |  |
| aorta | desmayo | pregunta | El síncope aparece si la disección toma los troncos supraaórticos. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1264: "Síncope o ACV si toma los troncos supraaórticos" |  |
| aorta | ex_pulsos | examen | Diferencia de pulso o de presión entre los brazos: signo de disección. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1260: "Diferencia de pulso y de presión entre los brazos" |  |
| aorta | ex_cor | examen | El soplo de insuficiencia aórtica aparece en la mitad de las disecciones proximales. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1262: "Soplo de insuficiencia aórtica en la mitad de las proximales" |  |
| aorta | ex_piel | examen | Palidez y sudor como en un shock con presión conservada. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1257: "pálido y sudoroso como en shock" |  |
| aorta | ecg | estudio | Descarta el infarto, aunque la disección puede tapar una coronaria. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1298: "Descartan el infarto; recordar que la disección puede tapar una coronaria" |  |
| aorta | troponina | estudio | Las enzimas ayudan a separar el infarto de la disección. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1298: "Electrocardiograma y enzimas Descartan el infarto" |  |
| aorta | rx_torax | estudio | Puede mostrar ensanchamiento de la silueta aórtica; normal no la descarta. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1297: "Ensanchamiento de la silueta aórtica en el 81 a 90 %" |  |
| aorta | dimero | estudio | Con baja probabilidad clínica, un valor menor de 500 ng/ml hace improbable la disección. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1299: "un valor menor de 500 ng/ml hace improbable la disección" |  |
| aorta | atenolol | medicacion | Betabloqueante intravenoso primero: baja la frecuencia y la fuerza del impulso sistólico. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1318: "atenolol o esmolol, también propranolol o labetalol" |  |
| aorta | monitor | medicacion | Se pide monitoreo del ritmo y de la diuresis. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1317: "monitoreo del ritmo y la diuresis, vía venosa" |  |
| aorta | via | medicacion | Vía venosa desde el inicio del tratamiento de la sospecha. | materiais/5 ano/med interna/apuntes/02-cardiologia/emergencia-hipertensiva-aorta-tumores.html, linha 1317: "monitoreo del ritmo y la diuresis, vía venosa" |  |
| pancreas | comida | pregunta | Suele venir después de una comilona. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1642: "El paciente típico viene después de una gran comilona, con ingesta excesiva de alcohol y de comida esa noche" |  |
| pancreas | alcohol | pregunta | La ingesta excesiva de alcohol esa noche es un desencadenante típico. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1642: "con ingesta excesiva de alcohol y de comida esa noche" |  |
| pancreas | donde | pregunta | Dolor epigástrico muy intenso. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1646: "Dolor epigástrico muy intenso, que irradia a ambos hipocondrios" |  |
| pancreas | irradia | pregunta | Irradia a ambos hipocondrios, en cinturón, y a veces al dorso. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1646: "que irradia a ambos hipocondrios" |  |
| pancreas | nauseas | pregunta | Náuseas y vómitos casi como regla, en general biliosos. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1649: "casi la regla, en general biliosos" |  |
| pancreas | fiebre | pregunta | Puede haber fiebre o febrícula y taquicardia. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1650: "Fiebre o febrícula y taquicardia" |  |
| pancreas | desmayo | pregunta | El líquido secuestrado en el páncreas lleva a hipotensión ortostática y shock. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1652: "con tendencia a la hipotensión ortostática y al shock" |  |
| pancreas | medicacion | pregunta | Puede aparecer tras la administración de una droga. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1643: "o tras la administración de una droga" |  |
| pancreas | ex_abdomen | examen | Abdomen blando, sin defensa, pese al dolor intenso. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1663: "sin defensa ni signos peritoneales, pese al dolor intenso" |  |
| pancreas | ex_piel | examen | En las formas necrohemorrágicas puede verse el signo de Cullen. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1670: "el signo de Cullen , coloración rojo-azulada periumbilical" |  |
| pancreas | amilasa | estudio | Hay que pedir las dos enzimas; alguna por encima de 3 veces el límite confirma. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1684: "Hay que pedir las dos enzimas, amilasa y lipasa" |  |
| pancreas | hemograma | estudio | Hematocrito elevado por la pérdida de plasma y leucocitosis. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1702: "hematocrito elevado , por la pérdida de plasma al retroperitoneo, y leucocitosis" |  |
| pancreas | hepatograma | estudio | La bilirrubina sube en las primeras horas. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1705: "hiperglucemia y aumento de la bilirrubina en las primeras horas" |  |
| pancreas | eco_abdomen | estudio | Muestra los cálculos de la vesícula y del colédoco, aunque ve poco el páncreas. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1725: "pero muestra los cálculos de la vesícula y del colédoco" |  |
| pancreas | fisiologica | medicacion | Hidratación amplia contra la hipovolemia por el secuestro de líquido. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1849: "plan de hidratación amplio, con buen aporte de sodio y potasio" |  |
| pancreas | ringer | medicacion | El plan de hidratación pide aporte de sodio y de potasio. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1849: "plan de hidratación amplio, con buen aporte de sodio y potasio" |  |
| pancreas | morfina | medicacion | Opiáceos solo si el dolor es muy intenso. | materiais/5 ano/med interna/apuntes/04-gastro/litiasis-colecistitis-pancreatitis.html, linha 1851: "opiáceos solo si el dolor es muy intenso" |  |
| ansiedad | palpita | pregunta | Las palpitaciones son criterio de ataque de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1410: "palpitaciones, sudoración, temblores, sensación de atragantarse, opresión torácica" |  |
| ansiedad | sudor | pregunta | La sudoración es un signo del ataque de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1412: "La sudoración es un signo de ataque de pánico" |  |
| ansiedad | aire | pregunta | El ahogo es un síntoma del ataque de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1412: "lo que el paciente refiere (miedo a morir, ahogo, mareo, despersonalización)" |  |
| ansiedad | como_aprieta | pregunta | La opresión torácica es criterio del ataque de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1410: "opresión torácica" |  |
| ansiedad | nauseas | pregunta | Náuseas o malestar abdominal entran en los criterios. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1410: "náuseas/malestar abdominal" |  |
| ansiedad | desmayo | pregunta | Los mareos son parte del ataque de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1410: "náuseas/malestar abdominal, mareos" |  |
| ansiedad | que_hacia | pregunta | El ataque de pánico aparece de forma inesperada, sin desencadenante claro. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1417: "Ataques de pánico inesperados y recurrentes" |  |
| ansiedad | antes | pregunta | Los ataques son recurrentes en el trastorno de pánico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1417: "Ataques de pánico inesperados y recurrentes" |  |
| ansiedad | ex_piel | examen | Sudoración, temblor, taquicardia y palidez son signos que ve el médico. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1412: "sudoración, temblor, taquicardia, palidez" |  |
| ansiedad | ecg | estudio | En la guardia el pánico es un diagnóstico de exclusión: antes se descarta lo cardíaco con ECG. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 1413: "primero se descarta la patología cardíaca (ECG)" |  |
| ansiedad | diazepam | medicacion | El diazepam figura entre las benzodiacepinas indicadas en ansiedad. | materiais/5 ano/psiquiatria/Apunte_Maestro_Psiquiatria.html, linha 2110: "Diazepam Ansiedad; abstinencia alcohólica; espasmos" |  |

## 9. O médico de plantão

### 9.1. O médico de plantão

Ele ouve o aluno no telefone, dá pistas quando falta algo e aprova ou não.

| Campo | Valor | Como preencher |
|---|---|---|
| Nome | Dr. Ibarra | Opcional. Padrão: Dr. Ibarra |
| Quando o aluno liga | A ver, contame. | Padrão: A ver, contame. |
| O que o aluno apresenta | Lo que tiene ; Lo que pienso ; Lo que quiero hacer | 2 a 4 itens. Padrão: Lo que tiene ; Lo que pienso ; Lo que quiero hacer |
| Minutos da ligação | 3 | Padrão: 3 |
| Aprova | Bien presentado. Está todo: hacé el pase y no lo dejes solo. | Obrigatório |
| Hipótese errada | Con todo lo que me contaste, ¿de verdad pensás eso? Volvé a leer tu hoja. | Recomendado |
| Plano errado | Lo que tiene está bien visto. Ahora, eso que querés hacer, ¿lo trata? | Recomendado |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 9.2. Pistas do médico de plantão

Em ordem: quando falta o fato, ele diz a frase.

- **Falta**: fatos.
- **Ele diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Falta | Ele diz | Outros |
|---|---|---|
| ecg | ¿Y el electro? Dolor arriba del ombligo en un hombre de 58: electro antes que nada. |  |
| opresivo | Te dijo acidez y le creíste. ¿Le preguntaste de verdad cómo es ese dolor? |  |
| contradiccion | Mirá bien lo que dejó arriba de tu escritorio. |  |
| diaforesis | Miralo. ¿Así está alguien con acidez? |  |
| aas | Ya sabés lo que tiene. ¿Qué le diste mientras tanto? |  |
| v4r | Es un inferior. Antes de cualquier nitrato, mirá el ventrículo derecho. |  |

### 9.3. Quando ele segura o carimbo

O aluno vai carimbar sem ter feito algo: ele intercepta.

- **Carimbo**: alta, observacion ou pase.
- **Falta**: fatos.
- **Ele diz**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Carimbo | Falta | Ele diz | Outros |
|---|---|---|---|
| alta | ecg | Pará, no firmes todavía. ¿Y el electro? |  |
| observacion | ecg | No lo mandes a esperar a una cama sin electro. |  |

### 9.4. Hipóteses para apresentar

O que o aluno diz que o paciente tem, no telefone. Uma é a correta.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Hipótese**: em espanhol.
- **Correta**: sim ou não.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Hipótese | Correta | Outros |
|---|---|---|---|
| reflujo | Reflujo o gastritis |  |  |
| biliar | Cólico biliar |  |  |
| sca | Síndrome coronario agudo | sim |  |
| aorta | Disección de aorta |  |  |
| pancreas | Pancreatitis |  |  |
| ansiedad | Ansiedad |  |  |

### 9.5. Planos para apresentar

De 2 a 4 condutas, uma correta.

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Plano**: em espanhol.
- **Correto**: sim ou não.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Plano | Correto | Outros |
|---|---|---|---|
| alta | Alta con antiácido |  |  |
| obs | Dejarlo en observación |  |  |
| esperar | Esperar los estudios y después ver |  |  |
| coronaria | Pase a unidad coronaria, con AAS y vía | sim |  |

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
| alta | error grave |  | ecg | Le diste el alta con un supradesnivel en la mano. |  |
| alta_sin_ecg | error grave |  |  | Volvió a las 04:10 en ambulancia, con el ECG que no le hiciste. |  |
| observacion | error |  |  | Una cama de observación no trata un infarto. Lo encontraron pálido a las 03:20. |  |
| pase_clinica | rechazado |  |  | Clínica médica no recibe un supradesnivel: te devuelven el pase. |  |
| pase_coronaria | bien | ecg ; aas ; via |  | Unidad coronaria y hemodinamia: va directo a que le abran la arteria. |  |
| pase_coronaria_incompleto | con faltas |  |  | La coronaria lo acepta, pero llegó con cosas sin hacer. |  |
| pase_cirugia | rechazado |  |  | Cirugía no tiene nada que operar en un supradesnivel: te devuelven el pase. |  |
| pase_terapia | con faltas |  |  | Terapia intensiva lo recibe, pero un supradesnivel va a la unidad coronaria con hemodinamia. Se perdió media hora. |  |

### 10.2. Carimbos

Os carimbos da barra. Os serviços do passe vão na 10.3. Até 7 carimbos ao todo.

| Campo | Valor | Como preencher |
|---|---|---|
| Alta | Alta | nome do carimbo |
| Pautas de alarme da alta | Dolor de pecho que vuelve o no cede ; Falta de aire ; Desmayo o mareo fuerte ; Sudor frío ; Vómitos que no paran | em espanhol |
| Observação | Observación | nome do carimbo |
| Camas da observação | Cama 1 ; Cama 2 ; Cama 4 ; Cama 6 |  |
| Indicações da observação | Signos vitales cada hora ; Repetir ECG en 30 minutos ; Troponina seriada ; Ayuno ; Omeprazol | em espanhol |
| Passe | Pase a sala | nome do carimbo |
| Outros |  | JSON do que não cabe acima; deixe vazio |

### 10.3. Serviços do passe

Os serviços que recebem o passe. Sem esta tabela: unidad coronaria, clínica médica, cirugía, terapia intensiva.

- **Id**: letras minúsculas, sem _.
- **Nome**: em espanhol.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Nome | Outros |
|---|---|---|
| clinica | Clínica médica |  |
| cirugia | Cirugía |  |
| coronaria | Unidad coronaria |  |
| terapia | Terapia intensiva |  |

### 10.4. O que se mede no final

Minutos até um fato (id puerta_<fato>, com meta), quantos de uma lista de fatos (coluna Conta), pistas pedidas (id pistas).

- **Id**: nome curto, sem espaço nem acento (ex.: dolor_pecho); é como as outras tabelas se referem a ele.
- **Medida**: em espanhol.
- **Meta**: minutos.
- **Conta**: fatos.
- **Outros**: deixe vazio. O conversor põe aqui, em JSON, o que não coube nas colunas.

| Id | Medida | Meta | Conta | Outros |
|---|---|---|---|---|
| puerta_ecg | Minutos de la puerta al ECG | 10 |  |  |
| rojas | Banderas rojas encontradas |  | opresivo ; irradia ; diaforesis ; reposo ; no_cede ; angor_previo |  |
| factores | Factores de riesgo encontrados |  | dbt ; hta ; tabaco ; fam_cardio ; sin_medicacion |  |
| pistas | Pistas pedidas al jefe |  |  |  |

## 11. Sala e exame (quase nunca muda)

Já vem do padrão comum (casos/comun/padrao.json). Preencha só para mudar.

| Campo | Valor | Como preencher |
|---|---|---|
| Fato de estar deitado | en_camilla | padrão en_camilla |
| Ação de deitar | a_camilla | padrão a_camilla |
| O que ele diz se falta um fato | en_camilla=¿Acá sentado, doctor? ¿No me tengo que acostar? | fato=frase. Ex.: en_camilla=¿Me acuesto, doctor? |
| Zonas do corpo | cara=Cara y piel ; cuello=Cuello ; torax=Tórax ; abdomen=Abdomen ; brazo=Brazos | id=nome |
| Instrumentos | estetoscopio=Estetoscopio ; tensiometro=Tensiómetro | id=nome |
| Veredictos que não encerram | rechazado | padrão rechazado |
| Outros |  | JSON do que não cabe acima; deixe vazio |


## 12. O que este caso precisa e o jogo ainda não tem

Texto livre: um objeto no bolso, um quadro de close, uma manobra, um remédio, um serviço, uma lesão. O conversor ignora esta seção.

-
