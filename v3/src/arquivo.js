/* ================= a case that came as one file (casos/pacote.mjs, format guardia-caso/1) =================
   Checked here with the same rules as the build (casos/confere.js, put in by build.mjs), kept in this browser, and played in
   place of the built-in case: this runs before base.js reads #caso. A file case is always a draft (not clinically reviewed).
   The repository's other cases come built in (#casos-repo) and are chosen the same way, as "repo:<id>". */
const ARQUIVO = (() => {
  const CHAVE = 'guardia-casos-arquivo-v1';
  const motor = MOTOR_CASO;
  let kit = null;
  const K = () => kit || (kit = motor());
  const le = () => { try { const s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return s && Array.isArray(s.casos) ? s : { atual: '', casos: [] }; } catch (e) { return { atual: '', casos: [] }; } };
  const grava = (s) => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); return true; } catch (e) { return false; } };
  const confere = (txt) => K().confere.jogavel(txt, K().base, K().jogo);
  const resume = (c) => ({ id: c.id, titulo: c.titulo || c.id, paciente: c.paciente && c.paciente.nombre, rascunho: c.revision !== 'revisado' });
  const embutido = (() => { try { return resume(JSON.parse(document.getElementById('caso').textContent)); } catch (e) { return { id: '', titulo: '' }; } })();
  /* the repository's other cases, built in (build.mjs): chosen as "repo:<id>" */
  const REPO = (() => { try { return JSON.parse(document.getElementById('casos-repo').textContent) || {}; } catch (e) { return {}; } })();
  let aviso = '', atual = '';
  const poe = (c) => {
    document.getElementById('caso').textContent = JSON.stringify(c);
    document.title = 'Guardia: ' + ((c.paciente && c.paciente.nombre) || c.titulo);
  };

  /* boot: the chosen case goes in before the game reads it; one that no longer passes falls back, with a word in the menu */
  const s0 = le();
  const escolhido = s0.atual && s0.casos.find((c) => c.id === s0.atual);
  if (s0.atual && s0.atual.startsWith('repo:')) {
    const c = REPO[s0.atual.slice(5)];
    if (c) { poe(c); atual = s0.atual; } else aviso = 'O caso escolhido não está mais no jogo: voltou o caso inicial.';
  } else if (escolhido) {
    try {
      const r = confere(escolhido.texto);
      if (r.caso) { poe(r.caso); atual = r.caso.id; } else aviso = `"${escolhido.titulo}" não passa mais na conferência (${r.erros.length} erro(s)): voltou o caso do jogo.`;
    } catch (e) { aviso = `"${escolhido.titulo}" não abriu: ${e.message}`; }
  }

  function abre(txt) {
    let r;
    try { r = confere(txt); } catch (e) { aviso = 'A conferência falhou: ' + e.message; return false; }
    if (r.pedido) { aviso = 'Isto é um pedido de caso (as 16 perguntas), não um caso completo.'; return false; }
    if (!r.caso) {
      aviso = (r.erros.length === 1 ? '1 erro' : r.erros.length + ' erros') + ', o caso não entrou: ' + r.erros.slice(0, 3).join('; ') + (r.erros.length > 3 ? '; e mais ' + (r.erros.length - 3) + '. A lista inteira está na página do pedido.' : '.');
      return false;
    }
    const s = le(), id = r.caso.id;
    if (id === embutido.id || REPO[id]) { aviso = `"${id}" já está no jogo: escolha na lista.`; return false; }
    s.casos = s.casos.filter((c) => c.id !== id).concat({ id, titulo: r.caso.titulo || id, texto: typeof txt === 'string' ? txt : JSON.stringify(txt) });
    s.atual = id;
    if (!grava(s)) { aviso = 'Este navegador não guardou o caso (sem espaço ou bloqueado).'; return false; }
    location.reload();
    return true;
  }
  function escolhe(id) { const s = le(); s.atual = id; grava(s); location.reload(); }
  function tira(id) {
    const s = le();
    s.casos = s.casos.filter((c) => c.id !== id);
    const recarrega = id === atual;
    if (s.atual === id) s.atual = '';
    grava(s);
    if (recarrega) location.reload();
  }
  return {
    embutido,
    get atual() { return atual; },
    get aviso() { return aviso; },
    calaAviso() { aviso = ''; },
    lista: () => le().casos.map(({ id, titulo }) => ({ id, titulo })),
    repo: () => Object.values(REPO).map((c) => Object.assign(resume(c), { id: 'repo:' + c.id })),
    abre, escolhe, tira,
  };
})();
