# Como uma IA preenche a ficha de um caso

## O caminho curto: o dono pede, o Claude completa

O dono preenche `FICHA-CURTA.md` (16 perguntas, em português, do jeito dele) e pede para completar. O Claude:

1. Lê o pedido e escolhe a fonte: os nossos apuntes, o livro do Rey ou outro livro de referência da matéria. O dono não precisa indicar fonte.
2. Preenche a `FICHA.md` inteira com as regras abaixo. O que o dono escreveu vale; o resto sai da fonte. Falas que o dono deu em português passam para o espanhol do paciente sem mudar o sentido.
3. Escreve na Nota da seção 1 o que propôs por conta própria (fatos, achados, falas-chave, destinos), para o dono revisar.
4. Roda `node casos/ficha.mjs para-caso`, corrige até passar, joga o caso (um caminho certo e um errado) e entrega a ficha completa com o caso como rascunho.

## O caminho do arquivo: outra IA escreve o caso inteiro

O prompt `PROMPT-CASO.md` (também na página do pedido, "Caso completo em um arquivo") pede a outra IA um caso no formato `guardia-caso/1`: um JSON só, que o jogo roda. A IA pergunta a doença ou recebe um pedido de 16 perguntas, e devolve o arquivo. A página confere com as regras do jogo e devolve os erros prontos para colar de volta na IA; sem erros, baixa o arquivo. O Claude roda `node casos/pacote.mjs instala arquivo.json`, que escreve o caso como rascunho, joga um caminho certo e um errado e confere a parte clínica contra a fonte antes de marcar revisado.

## O caminho longo: outra IA preenche a ficha toda

Para quem vai pedir a uma IA (Claude ou outra) que monte um caso da Guardia. O dono escolhe o caso: a doença, a armadilha, o paciente. A IA não inventa caso por conta própria; ela preenche a ficha a partir das fontes que o pedido indica.

## O pedido

Cole isto, trocando o que está entre colchetes, e anexe `casos/FICHA.md`, `casos/ficha-ruben.md` e o apunte ou o capítulo do livro:

```
Preencha a ficha de caso clínico em anexo (FICHA.md) para este caso:
- Diagnóstico verdadeiro: [ex.: colecistitis aguda litiásica]
- A armadilha: [ex.: chega dizendo que é uma indigestão depois de um asado]
- Paciente: [ex.: mulher de 47 anos, cozinheira, ansiosa, fala muito]
- Fonte: [o apunte, ou o capítulo do livro do Rey ou de outro livro de referência]

Siga as regras de PARA-IA.md. Devolva só a ficha preenchida, no mesmo formato, sem mudar títulos, colunas nem a ordem das seções.
Use ficha-ruben.md como exemplo do nível de detalhe esperado.
```

## Regras

1. **Fonte primeiro.** Todo dado clínico (sintoma, achado, valor de laboratório, traçado, dose, conduta, o que é erro) sai dos nossos apuntes, do livro do Rey ou de outro livro de referência da matéria, com a linha ou a página na 1.1, na 8.2 e na 8.5. O que a fonte não sustenta fica fora, e vai para a Nota da seção 1 como dúvida.
2. **Espanhol rioplatense** em tudo o que o aluno lê ou ouve: falas, anotações, laudos, títulos. Voseo com o médico de plantão ("contame", "fijate"), "usted" do paciente para o médico ("doctor", "¿me dice?"). Nada de emoji, nada de CAIXA ALTA para dar ênfase.
3. **Nenhuma prova real se nomeia**, nem no caso nem nas notas.
4. **Valores fechados.** Onde a ajuda da coluna lista os valores (estados, lesões, mãos, closes, manobras, itens do formulário, serviços, veredictos), só esses valem. Se o caso precisa de outro, escreva na seção 12 e use o mais próximo que existe.
5. **Ids** curtos, sem espaço nem acento, e os mesmos em toda a ficha. Antes de entregar, confira cada referência: todo fato da 5.1 é revelado por algum nó (coluna Revela); todo id em Abre, Requer, Só se, Salvo se, Precisa e Falta existe; todo nó de 6.1 a 6.5 tem ao menos uma resposta na 6.7; a pergunta de abertura existe na 6.1.
6. **A pessoa do paciente.** Nome com inicial, idade e sexo coerentes em toda a ficha. A personalidade aparece nas falas: quem minimiza, minimiza em todas; quem mente sobre a medicação, mente até ser confrontado (6.1, Cruza com). As respostas que mudam depois de uma descoberta levam "Só se".
7. **Volume.** Um caso jogável tem perto de 30 a 60 nós. Para cada pergunta que importa, de 6 a 12 Outras formas de perguntar. Três ou quatro frases soltas de cada situação (2.3). De 3 a 6 hipóteses (8.4 e 9.4), uma correta; de 2 a 4 planos, um correto.
8. **O final.** Todo carimbo tem destino na 10.1: alta, observação e o passe a cada serviço da 10.3. O caminho certo tem veredicto bien; o certo feito pela metade, con faltas; o perigoso, error grave.
9. **Rascunho.** Revisão = rascunho. Só uma pessoa marca revisado.
10. **Não preencha "Outros".** Se um valor não cabe na coluna, reescreva para caber.

## Depois

```
node casos/ficha.mjs para-caso ficha-preenchida.md
```

O conversor confere a ficha inteira. Se algo não fecha, ele diz a seção, a linha e a coluna; devolva a mensagem à IA e peça a correção. Quando passar, jogue o caso (`CASO=<id> node v3/build.mjs`) por um caminho certo e um errado antes de revisar.
