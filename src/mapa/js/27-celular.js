// ======================================================================
// Tela do celular: em tela estreita a página vira um app de abas
// (🗺️ Mapa · 🧙 Ficha · 🎲 Dados · 💬 Chat), uma coisa de cada vez em
// tela cheia. Os avisos da vez e dos testes ficam por cima de qualquer
// aba, e o celular vibra quando chega a sua vez.
// ======================================================================

const telaCelular = matchMedia('(max-width: 760px)');
let abaCelular = 'mapa';

function montarAbasCelular() {
  if ($('abas-celular')) return;
  const nav = el('nav', 'vidro'); nav.id = 'abas-celular';
  for (const [k, ico, rot] of [['mapa', '🗺️', 'Mapa'], ['ficha', '🧙', 'Ficha'], ['dados', '🎲', 'Dados'], ['chat', '💬', 'Chat']]) {
    const b = el('button'); b.type = 'button'; b.dataset.tela = k;
    b.append(el('span', 'ico', ico), el('span', 'rot', rot));
    if (k === 'chat') { const n = el('i', 'badge-cel'); n.hidden = true; b.append(n); }
    b.onclick = () => irParaAbaCelular(k);
    nav.append(b);
  }
  document.body.append(nav);
  // As mensagens novas do chat acendem a bolinha da aba Chat.
  new MutationObserver(() => { const n = nav.querySelector('.badge-cel'); n.hidden = abaCelular === 'chat' || $('novas').hidden; n.textContent = $('novas').textContent; })
    .observe($('novas'), { attributes: true, childList: true, characterData: true, subtree: true });
}

function irParaAbaCelular(k) {
  abaCelular = k;
  document.body.dataset.tela = k;
  for (const b of $('abas-celular').querySelectorAll('button')) b.classList.toggle('on', b.dataset.tela === k);
  if (k === 'ficha') { if (gavetaAberta !== 'meu') abrirGaveta('meu'); }
  else if (gavetaAberta === 'meu') fecharGaveta();
  if (k === 'chat') { abrirAba('chat'); $('mensagens').scrollTop = $('mensagens').scrollHeight; $('abas-celular').querySelector('.badge-cel').hidden = true; }
  if (k === 'dados' && prefs.rolagem === 'mao') desenharMao();
  desenhar();
}

function aplicarCelular() {
  const cel = telaCelular.matches;
  document.body.classList.toggle('celular', cel);
  if (cel) { montarAbasCelular(); irParaAbaCelular(abaCelular); }
  else { delete document.body.dataset.tela; }
  desenhar();
}
telaCelular.addEventListener('change', aplicarCelular);
aplicarCelular();
// Fechou a gaveta da ficha pelo ✕: volta para o mapa.
$('gaveta-fechar').addEventListener('click', () => { if (document.body.classList.contains('celular') && abaCelular === 'ficha') irParaAbaCelular('mapa'); });
