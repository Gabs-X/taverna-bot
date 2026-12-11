// ---------- Cenários: biblioteca do mestre, histórico dos últimos mapas e cenários prontos ----------
let listaCenarios = null;
const ehGavetaCenarios = () => gavetaAberta === 'cenarios';

async function carregarCenarios() {
  if (!estado || !estado.voce.mestre) return;
  try { listaCenarios = await pegar('cenarios'); } catch { return; }
  desenharCenarios();
}

function cartaoCenario(x, padrao) {
  const d = el('div', 'cartao-cenario' + (x.atual ? ' atual' : ''));
  const foto = el('div', 'foto');
  const temMini = padrao || x.mini;
  if (temMini) {
    const img = el('img'); img.loading = 'lazy'; img.alt = '';
    img.src = api('cenario/mini/' + (padrao ? 'padrao-' + x.chave : x.id));
    img.onerror = () => { img.remove(); foto.textContent = '🗺️'; };
    foto.append(img);
  } else foto.textContent = '🗺️';
  if (x.atual) foto.append(el('span', 'na-mesa', 'na mesa'));
  d.append(foto);
  const nome = el('div', 'nome', (padrao ? x.ico + ' ' : '') + x.nome);
  nome.title = x.nome;
  d.append(nome);
  if (!padrao) {
    const casas = x.grade ? `${Math.round(x.largura / x.grade)}×${Math.round(x.altura / x.grade)} casas` : '';
    d.append(el('small', '', casas));
    const acoes = el('div', 'acoes');
    const est = el('button', 'mini-acao', x.salvo ? '★' : '☆');
    est.title = x.salvo ? 'Tirar da biblioteca (volta para o histórico)' : 'Guardar na biblioteca';
    est.onclick = (e) => { e.stopPropagation(); post('cenario/guardar', { id: x.id, salvo: !x.salvo }).then(carregarCenarios).catch(() => {}); };
    const ren = el('button', 'mini-acao', '✏️'); ren.title = 'Renomear';
    ren.onclick = (e) => {
      e.stopPropagation();
      const campo = el('input'); campo.type = 'text'; campo.maxLength = 40; campo.value = x.nome;
      nome.replaceWith(campo); campo.focus(); campo.select();
      const salvar = () => {
        const novo = campo.value.trim();
        if (!novo || novo === x.nome) return desenharCenarios();
        post('cenario/guardar', { id: x.id, nome: novo }).then(carregarCenarios).catch(() => desenharCenarios());
      };
      campo.onclick = (ev) => ev.stopPropagation();
      campo.onkeydown = (ev) => { if (ev.key === 'Enter') salvar(); if (ev.key === 'Escape') desenharCenarios(); };
      campo.onblur = salvar;
    };
    const apagar = el('button', 'mini-acao', '🗑️'); apagar.title = 'Apagar (clique duas vezes)';
    apagar.onclick = (e) => {
      e.stopPropagation();
      if (!apagar.dataset.armado) { apagar.dataset.armado = '1'; apagar.textContent = '❗'; setTimeout(() => { delete apagar.dataset.armado; apagar.textContent = '🗑️'; }, 3000); return; }
      post('cenario/apagar', { id: x.id }).then(carregarCenarios).catch(() => {});
    };
    acoes.append(est, ren, apagar);
    d.append(acoes);
  }
  d.title = x.atual ? 'Este é o mapa da mesa agora' : 'Clique para pôr na mesa';
  if (!x.atual) d.onclick = () => usarCenario(padrao ? { chave: x.chave } : { id: x.id }, x.nome, d);
  return d;
}

async function usarCenario(qual, nome, cartao) {
  if (cartao) cartao.classList.add('carregando');
  aviso(`Abrindo "${nome}"…`, 'dado', 2500);
  try {
    await post(qual.chave ? 'cenario/padrao' : 'cenario/usar', qual.chave ? { chave: qual.chave } : { id: qual.id });
    selecionada = null; ajustou = false;
    aviso(`🏞️ ${nome} na mesa.`, 'ok');
  } catch { /* o erro já apareceu */ }
  if (cartao) cartao.classList.remove('carregando');
  carregarCenarios();
}

function desenharCenarios() {
  const l = listaCenarios; if (!l) return;
  const encher = (id, itens, padrao, vazio) => {
    const caixa = $(id); caixa.textContent = '';
    if (!itens.length) return caixa.append(el('div', 'mudo vazio-cenarios', vazio));
    for (const x of itens) caixa.append(cartaoCenario(x, padrao));
  };
  encher('cen-biblioteca', l.biblioteca, false, 'Nenhum guardado ainda. Clique na ☆ de um mapa do histórico, ou em "Guardar o mapa da mesa".');
  encher('cen-historico', l.historico, false, 'Os mapas que você importar ou usar aparecem aqui (os 12 últimos).');
  encher('cen-padroes', l.padroes, true, '');
  $('cen-guardar-atual').hidden = !l.temMapa || l.atualGuardado;
}

$('cen-guardar-atual').onclick = () => { $('cen-guardar-linha').hidden = false; $('cen-nome').focus(); };
$('cen-guardar-ok').onclick = () => {
  const nome = $('cen-nome').value.trim();
  if (!nome) return mostrarErro('Dê um nome para o cenário.');
  post('cenario/guardar-atual', { nome }).then(() => { $('cen-nome').value = ''; $('cen-guardar-linha').hidden = true; aviso('⭐ Guardado na biblioteca.', 'ok'); carregarCenarios(); }).catch(() => {});
};
$('cen-nome').onkeydown = (e) => { if (e.key === 'Enter') $('cen-guardar-ok').onclick(); };
document.querySelector('#dock [data-k="cenarios"]').addEventListener('click', () => { if (ehGavetaCenarios()) carregarCenarios(); });
$('vazio-cenarios').onclick = () => { if (!ehGavetaCenarios()) abrirGaveta('cenarios'); carregarCenarios(); };

/** Miniatura feita aqui mesmo depois de importar: a biblioteca não precisa baixar o mapa inteiro para mostrar. */
async function mandarMiniatura(id, blob) {
  try {
    const { i, url } = await carregarImagem(blob);
    const largura = 360, c = document.createElement('canvas');
    c.width = largura; c.height = Math.max(1, Math.round((i.naturalHeight / i.naturalWidth) * largura));
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    await post('cenario/miniatura', { id, mini: c.toDataURL('image/jpeg', 0.78) });
    if (ehGavetaCenarios()) carregarCenarios();
  } catch { /* sem miniatura: a biblioteca mostra o ícone */ }
}
