# Guardia acompañada

Jogo de treino para estudantes de medicina. Você atende pacientes na guardia de um hospital público de Buenos Aires: pergunta, examina, pede estudos, trata e carimba para onde cada um vai.

- Jogar: https://jstoreuser.github.io/guardia/
- Pedir ou conferir um caso: https://jstoreuser.github.io/guardia/pedido.html

Os casos do repositório aparecem no menu do jogo (as três linhas no canto). Caso marcado como rascunho ainda não teve a parte clínica revisada.

## Mandar um caso novo

Um caso inteiro é um arquivo JSON. Uma IA escreve, a página confere, e o GitHub coloca no jogo.

1. Abra a [página do pedido](https://jstoreuser.github.io/guardia/pedido.html), seção "Caso completo em um arquivo". Copie o prompt e cole em qualquer IA (ChatGPT, Claude, Gemini). Ela pergunta só a doença; pode responder "tanto faz".
2. Salve a resposta da IA como `<id do caso>.json` (ela diz o nome no fim).
3. Confira na mesma página: escolha o arquivo. Se aparecer erro, clique em "Copiar erros para a IA", cole na mesma conversa e confira de novo o que ela devolver.
4. Jogue antes de mandar: no jogo, menu, "Abrir caso de arquivo".
5. No GitHub, abra a pasta [`casos/novos`](casos/novos), clique em Add file, Upload files, e solte o arquivo. Embaixo, escolha "Create a new branch for this commit and start a pull request", depois Propose changes e Create pull request.
6. A checagem automática confere o caso e escreve o resultado no pull request. Se tiver erro, corrija e suba de novo o arquivo com o mesmo nome, no mesmo pull request.
7. O dono revisa a parte clínica e junta. Alguns minutos depois o caso aparece no menu do jogo.

Sem acesso de escrita ao repositório, faça um fork e abra o pull request a partir dele; o resultado da conferência fica no resumo da checagem.

Uma IA com acesso ao repositório (Claude Code, Codex e outras) faz o mesmo caminho seguindo o [AGENTS.md](AGENTS.md).

## Regras do conteúdo

- Os dados clínicos saem de fonte: apunte, livro de referência, guia vigente. Nada inventado fora do que é comum na doença.
- As falas são em espanhol rioplatense. Nada de emoji.
- Todo caso novo entra como rascunho. Só o dono marca um caso como revisado.

## Para quem programa

Node 22, sem dependências para o que roda no CI.

```bash
node --test casos/*.test.mjs v2/engine.test.mjs v2/pregunta.test.mjs   # testes
node casos/pacote.mjs confere arquivo.json                             # confere um caso
node casos/pacote.mjs novos                                            # confere tudo em casos/novos
node site.mjs                                                          # monta o site em _site/
```

Os testes de navegador (`v3/*.mjs`, `bash v3/todo.sh`) usam Playwright com o Edge, instalado à parte em `v3/node_modules`. O contrato de um caso, campo por campo, está em [`casos/LEIAME.md`](casos/LEIAME.md).

Os modelos e as animações 3D vêm do Microsoft Rocketbox (licença MIT) e o 3D usa three.js (MIT): ver `estaticos/licencas.txt`.
