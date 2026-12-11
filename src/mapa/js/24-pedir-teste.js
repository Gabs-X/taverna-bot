// ======================================================================
// Mestre pede teste: "Todos rolem Observar, CD 15". O mestre escolhe o
// teste, a CD (só ele vê) e quem rola. Cada jogador escolhido recebe um
// cartão com o bônus da própria ficha: rola com um clique ou pega o d20
// na mão e chacoalha. O mestre acompanha num placar quem passou.
// ======================================================================

const RESIST_TESTE = [['fort', 'constituicao'], ['ref', 'destreza'], ['von', 'sabedoria']];

/** Bônus do meu personagem para o teste pedido (null se não der para rolar, ex.: perícia só treinada sem graduação). */
function bonusDoTeste(t) {
  const p = minhaPeca();
  if (!p || !p.ficha || !regrasDnd) return { bonus: 0, nota: '' };
  const { calc } = fichaCalculadaDnd(p), md = (a) => modDnd(calc.atr[a] || 10);
  if (t.tipo === 'atributo') return { bonus: md(t.chave), nota: '' };
  if (t.tipo === 'resistencia') { const r = RESIST_TESTE.find(([k]) => k === t.chave); return { bonus: r ? Number(calc[r[0]]) + md(r[1]) : 0, nota: '' }; }
  const pr = regrasDnd.pericias.find((x) => x.id === t.chave), tot = calc.periciasTotais[t.chave];
  if (pr && pr.treinada && tot && !tot.grad) return { bonus: null, nota: 'Só quem é treinado pode tentar.' };
  return { bonus: tot ? tot.total : 0, nota: '' };
}

// ---------- Lado do jogador ----------
async function conferirTeste() {
  if (!estado) return;
  $('pedir-teste').hidden = estado.campanha.sistema !== 'dnd';
  if (estado.campanha.sistema !== 'dnd') return;
  if (estado.voce.mestre) return placarDoTeste(estado.teste);
  const t = estado.teste;
  let cartao = $('cartao-teste');
  if (!t || t.rolou !== null) { if (cartao) cartao.remove(); if (mao.teste && (!t || t.id === mao.teste.id)) sairDoTesteNaMao(); return; }
  try { await carregarRegrasDnd(); } catch { return; }
  if (!cartao) { cartao = el('div', 'vidro'); cartao.id = 'cartao-teste'; $('palco').append(cartao); sinoDaVez(); }
  if (cartao.dataset.teste === String(t.id)) return;
  cartao.dataset.teste = String(t.id);
  const { bonus, nota } = bonusDoTeste(t);
  const rolarJa = el('button', 'btn', `🎲 Rolar ${bonus === null ? '' : sinal(bonus)}`), naMao = el('button', 'btn sec', '🤲 Na mão');
  rolarJa.onclick = () => rolarTeste(t, bonus || 0);
  naMao.onclick = () => entrarNoTesteNaMao(t, bonus || 0);
  if (bonus === null) { rolarJa.disabled = true; naMao.disabled = true; }
  cartao.replaceChildren(el('div', 'ct-titulo', '🎯 O mestre pede um teste'), el('div', 'ct-nome', t.nome), nota ? el('div', 'mudo', nota) : '', el('div', 'linha', ''));
  cartao.lastChild.append(rolarJa, naMao);
}

function rolarTeste(t, bonus) {
  return post('teste/rolar', { id: t.id, bonus }).then((r) => { aviso(`🎯 ${t.nome}: ${r.total}`, 'ok', 2500); $('cartao-teste')?.remove(); }).catch((e) => aviso(e.message, 'erro'));
}

/** Põe um d20 na mão (guarda o que estava lá) e a próxima jogada vale para o teste. */
function entrarNoTesteNaMao(t, bonus) {
  if (!mao.teste) mao.antesDoTeste = { dados: { ...mao.dados }, dualidade: mao.dualidade, modo: prefs.rolagem };
  mao.teste = { id: t.id, bonus, nome: t.nome };
  mao.dados = { 20: 1 }; mao.dualidade = false;
  prefs.rolagem = 'mao'; salvarPrefs(); aplicarModoRolagem();
  abrirAba('chat');
  desenharMao();
}
function sairDoTesteNaMao() {
  const a = mao.antesDoTeste; mao.teste = null; mao.antesDoTeste = null;
  if (a) { mao.dados = a.dados; mao.dualidade = a.dualidade; if (prefs.rolagem !== a.modo) { prefs.rolagem = a.modo; salvarPrefs(); aplicarModoRolagem(); } }
  desenharMao();
}

// ---------- Lado do mestre ----------
function abrirPedirTeste() {
  carregarRegrasDnd().then(() => {
    const sel = $('pt-teste');
    sel.replaceChildren();
    const grupo = (rot, itens) => { const g = document.createElement('optgroup'); g.label = rot; for (const [v, n] of itens) { const o = document.createElement('option'); o.value = v; o.textContent = n; g.append(o); } sel.append(g); };
    grupo('Perícias', regrasDnd.pericias.map((pr) => ['pericia:' + pr.id, pr.nome]));
    grupo('Resistências', RESIST_TESTE.map(([k]) => ['resistencia:' + k, NOMES[k]]));
    grupo('Atributos', ATRIBUTOS_DND.map((a) => ['atributo:' + a, NOMES[a]]));
    const obs = regrasDnd.pericias.find((pr) => /observar/i.test(pr.nome)); if (obs) sel.value = 'pericia:' + obs.id;
    const alvos = $('pt-alvos'); alvos.replaceChildren();
    const jogadores = estado.pecas.filter((p) => p.userId && p.tipo === 'jogador');
    if (!jogadores.length) alvos.append(el('span', 'mudo', 'Nenhum jogador no mapa agora.'));
    for (const p of jogadores) {
      const l = el('label', 'escondida'); l.style.color = 'inherit';
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; c.value = p.userId;
      l.append(c, ' ' + p.nome); alvos.append(l);
    }
    $('modal-teste').hidden = false;
  }).catch(() => aviso('Não consegui carregar as regras.', 'erro'));
}
$('pt-ok').onclick = () => {
  const [tipo, chave] = $('pt-teste').value.split(':'), nome = $('pt-teste').selectedOptions[0]?.textContent || chave;
  const alvos = [...$('pt-alvos').querySelectorAll('input:checked')].map((c) => c.value);
  const cd = $('pt-cd').value === '' ? null : Number($('pt-cd').value);
  post('teste/pedir', { tipo, chave, nome, cd, alvos }).then(() => { $('modal-teste').hidden = true; }).catch((e) => aviso(e.message, 'erro'));
};
$('pedir-teste').onclick = abrirPedirTeste;

function placarDoTeste(t) {
  let pl = $('placar-teste');
  if (!t) { if (pl) pl.remove(); return; }
  if (!pl) { pl = el('div', 'vidro'); pl.id = 'placar-teste'; $('palco').append(pl); }
  const linhas = t.alvos.map((u) => {
    const r = t.resultados[u], p = estado.pecas.find((q) => q.userId === u);
    const nome = (r && r.nome) || (p && p.nome) || nomeDeQuem(u) || 'Jogador';
    const passou = r && t.cd !== null ? r.total >= t.cd : null;
    const li = el('div', 'pt-linha' + (passou === true ? ' passou' : passou === false ? ' falhou' : ''));
    li.append(el('span', '', nome), el('b', '', r ? `${r.total}${r.d20 === 20 ? ' ✨' : r.d20 === 1 ? ' 💀' : ''}${passou === true ? ' ✅' : passou === false ? ' ❌' : ''}` : '…'));
    return li;
  });
  const fim = el('button', 'btn sec', Object.keys(t.resultados).length === t.alvos.length ? '✔️ Encerrar' : '✖️ Encerrar');
  fim.title = 'Some o cartão dos jogadores; o resumo fica no chat (só você vê)';
  fim.onclick = () => post('teste/encerrar', {}).catch((e) => aviso(e.message, 'erro'));
  pl.replaceChildren(el('div', 'ct-titulo', `🎯 ${t.nome}${t.cd !== null ? ` · CD ${t.cd}` : ''}`), ...linhas, fim);
}
