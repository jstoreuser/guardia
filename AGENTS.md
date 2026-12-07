# Instruções para agentes de IA

Este repositório é o jogo Guardia acompañada e os seus casos clínicos. O trabalho mais comum é criar ou corrigir um caso.

## Criar um caso

- Um caso é um arquivo `casos/novos/<id>.json` no formato `guardia-caso/1`: `{ "formato", "caso", "conducta", "sospechas", "charla" }`. O nome do arquivo é o `caso.id`.
- O pedido completo, com as listas que o jogo aceita (estudos, remédios, manobras de exame, destinos, gestos do paciente) e um exemplo inteiro, está em `casos/PROMPT-CASO.md`. O contrato campo a campo está em `casos/LEIAME.md`.
- Antes de abrir o pull request, confira e corrija até passar:
  ```bash
  node casos/pacote.mjs confere casos/novos/<id>.json
  node casos/pacote.mjs novos
  node site.mjs
  ```
  Só Node 22, sem instalar nada.
- Trabalhe num branch e abra um pull request. Nunca dê push em `main`.

## Regras

- Dados clínicos saem de fonte (apunte, livro de referência, guia vigente). Não invente achado, dose ou conduta.
- Falas do paciente, da enfermeira e do chefe em espanhol rioplatense. Nada de emoji. Nunca nomeie provas ou exames reais de faculdade.
- Não marque `"revision": "revisado"`: só o dono revisa. Um caso novo é rascunho.
- Não mexa em casos existentes (`casos/<pasta>/`), em `casos/comun/` nem no jogo (`v2/`, `v3/`) sem pedido explícito.
- Não edite à mão os arquivos gerados: `casos/PROMPT-CASO.md`, `casos/PROMPT-GPT.md`, `casos/FICHA-CURTA.html`, `casos/FICHA.md`, `casos/ficha-ruben.md`, `v3/src/px/medidas.js`. Mude a fonte e rode o gerador.
- Commits em inglês, no formato conventional commits (`feat:`, `fix:`, `docs:`...).

## Mudanças no jogo

Rode os testes de Node (`node --test casos/*.test.mjs v2/engine.test.mjs v2/pregunta.test.mjs`). Os testes de navegador ficam em `v3/*.mjs` e precisam de Playwright com o Edge (`cd v3 && npm ci`); `bash v3/todo.sh` roda todos. Um personagem novo no elenco (`visual/cine/elenco.js`) precisa do seu `modelos/<id>.glb`; `casos/elenco.test.mjs` cobra.
