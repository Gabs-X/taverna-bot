// ---------- Música da mesa ----------
// Quem toca são os bardos, na call do Discord (no PC de casa, pela ponte). Aqui ficam: o chip "tocando agora" do topo
// (todo mundo vê), a gaveta 🎵 do mestre (trilhas prontas e da campanha, fila, controles, música do combate) e o que o
// jogador vê na gaveta 🎶 Pedir música. Os pedidos dos jogadores estão no 09-mesa.js.

let trilhaEditando = null; // id da trilha da campanha aberta no formulário (null = nova)
let musicaRecebida = 0; // quando o estado com a música chegou (a barra anda a partir daí)

const tempoMusica = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
function musicaTocando() { return (estado && estado.musica && estado.musica.tocando) || null; }
function acaoMusica(corpo) { return post('musica', corpo).then((r) => { if (r.msg) aviso(r.msg, 'ok', 2500); return r; }); }

/** Onde a faixa está agora (os bardos contam de tempos em tempos; entre uma e outra, a página anda sozinha). */
function posicaoMusica(t) {
  if (!t || !t.duracaoMs) return 0;
  const passou = t.pausado ? 0 : Math.max(0, Date.now() - (t.em || musicaRecebida));
  const pos = (t.posicaoMs || 0) + passou;
  return t.trilha ? pos % t.duracaoMs : Math.min(pos, t.duracaoMs); // trilha repete
}

/** Cartão "tocando agora": capa, título, de onde vem e a barra do andamento. */
function cartaoMusica(box, t) {
  box.textContent = ''; box.hidden = !t; if (!t) return;
  const capa = el('div', 'capa');
  if (t.miniatura) { const img = el('img'); img.src = t.miniatura; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.onerror = () => img.remove(); capa.append(img); }
  capa.append(el('span', 'eq' + (t.pausado ? ' parado' : ''), '')); for (let i = 0; i < 3; i++) capa.lastChild.append(el('i'));
  const info = el('div', 'info');
  const titulo = t.url ? el('a', 'titulo', t.titulo) : el('b', 'titulo', t.titulo);
  if (t.url) { titulo.href = t.url; titulo.target = '_blank'; titulo.rel = 'noopener'; titulo.title = 'Abrir no YouTube'; }
  const origem = t.trilhaNome ? `Trilha ${t.trilhaNome}` : (t.autor || 'Música pedida');
  const sub = el('small', '', `${t.pausado ? '⏸️ pausado · ' : ''}${origem} · ${t.bardo}`);
  info.append(titulo, sub);
  if (t.voltaPara) info.append(el('small', 'volta', `↩️ Depois volta a trilha ${t.voltaPara}`));
  if (t.duracaoMs) {
    const barra = el('div', 'andamento'); const cheio = el('i'); barra.append(cheio);
    const tempo = el('small', 'tempo'); info.append(barra, tempo);
    box._andamento = { cheio, tempo };
  } else box._andamento = null;
  box.append(capa, info);
  andarMusica();
}

/** Lista das próximas da fila (o mestre tira uma ou limpa tudo). */
function listaProximas(box, t, mestre) {
  box.textContent = '';
  const lista = (t && t.proximas) || [];
  if (!lista.length) return;
  const topo = el('div', 'rotulo-sec', `A seguir (${t.restantes || lista.length})`);
  if (mestre) { const limpar = el('button', 'btn-redondo', '🧹'); limpar.title = 'Limpar a fila'; limpar.onclick = () => acaoMusica({ acao: 'limpar' }).catch(() => {}); topo.append(limpar); }
  box.append(topo);
  lista.forEach((nome, i) => {
    const d = el('div', 'passo-rot proxima'); const info = el('div', 'info'); info.append(el('b', '', `${i + 1}. ${nome}`)); d.append(info);
    if (mestre) { const x = el('button', 'btn sec', '✕'); x.title = 'Tirar da fila'; x.onclick = () => acaoMusica({ acao: 'remover', indice: i }).catch(() => {}); d.append(x); }
    box.append(d);
  });
  if ((t.restantes || 0) > lista.length) box.append(el('div', 'mudo', `…e mais ${t.restantes - lista.length}.`));
}

function painelMusica() {
  const m = estado.musica, mestre = estado.voce.mestre, t = musicaTocando();
  musicaRecebida = Date.now();

  // Chip do topo: todo mundo vê o que toca na call; clicar abre a gaveta da música (mestre) ou a de pedir (jogador).
  const chip = $('tocando');
  chip.hidden = !t;
  if (t) {
    $('tocando-txt').textContent = t.trilhaNome || t.titulo;
    chip.classList.toggle('parado', !!t.pausado);
    chip.title = `${t.pausado ? 'Pausado: ' : 'Tocando na call: '}${t.titulo}${t.trilhaNome ? ` (trilha ${t.trilhaNome})` : ''} · ${t.bardo}`;
  }

  // Jogador: o que toca e o que vem depois, junto do "Pedir música".
  if (!mestre) {
    cartaoMusica($('pedir-agora'), t);
    listaProximas($('pedir-proximas'), t, false);
  }

  $('painel-musica').hidden = !mestre || !m || !m.trilhas;
  if ($('painel-musica').hidden) return;
  $('musica-status').textContent = !m.ponte ? '🔌 Os bardos estão sem ligação com o mapa (o PC da música está desligado?).'
    : !m.temCall ? '🔇 A mesa ainda não tem call: abra a sessão com /sessao iniciar.'
    : t ? '' : '🎶 Nada tocando na call da mesa. Escolha uma trilha ou peça uma música.';
  $('musica-status').hidden = !$('musica-status').textContent;
  cartaoMusica($('musica-agora'), t);
  $('musica-controles').hidden = !t;
  if (t) {
    $('musica-pausa').textContent = t.pausado ? '▶️' : '⏸️';
    $('musica-pausa').title = t.pausado ? 'Continuar' : 'Pausar';
    if (m.volume !== null && document.activeElement !== $('musica-volume')) $('musica-volume').value = m.volume;
  }

  // Trilhas: as prontas e as da campanha (as da campanha têm ✏️ para editar ou apagar).
  const box = $('musica-trilhas'); box.textContent = '';
  for (const tr of m.trilhas) {
    const b = el('button', 'trilha' + (t && t.trilha === tr.id ? ' on' : '') + (tr.minha ? ' minha' : ''), tr.nome);
    b.title = tr.minha ? `${tr.busca}\n${tr.loop ? '🔁 Repete sem parar' : 'Toca uma vez'}` : 'Trilha pronta (busca no YouTube)';
    b.onclick = () => acaoMusica({ acao: 'trilha', id: tr.id }).catch(() => {});
    if (!tr.minha) { box.append(b); continue; }
    const lapis = el('button', 'lapis', '✏️'); lapis.title = 'Editar ou apagar ' + tr.nome; lapis.onclick = () => editarTrilha(tr);
    const grupo = el('div', 'grupo-trilha'); grupo.append(b, lapis); box.append(grupo);
  }

  listaProximas($('musica-proximas'), t, true);

  // Música do combate.
  const sel = $('musica-combate');
  if (document.activeElement !== sel) {
    sel.textContent = '';
    sel.append(new Option('Nenhuma (a música não muda)', ''));
    for (const tr of m.trilhas) sel.append(new Option(tr.nome, tr.id));
    sel.value = m.combate || '';
  }
}

/** A barra de andamento anda a cada segundo (sem pedir nada ao servidor). */
function andarMusica() {
  const t = musicaTocando(); if (!t) return;
  for (const id of ['musica-agora', 'pedir-agora']) {
    const a = $(id)._andamento; if (!a || $(id).hidden) continue;
    const pos = posicaoMusica(t);
    a.cheio.style.width = (t.duracaoMs ? Math.min(100, (pos / t.duracaoMs) * 100) : 0) + '%';
    a.tempo.textContent = `${tempoMusica(pos)} / ${tempoMusica(t.duracaoMs)}`;
  }
}
setInterval(andarMusica, 1000);

$('tocando').onclick = () => {
  if (estado.voce.mestre) { if (gavetaAberta !== 'musica') abrirGaveta('musica'); }
  else if (estado.voce.jogador && gavetaAberta !== 'pedir') abrirGaveta('pedir');
};

// Controles.
$('musica-pausa').onclick = () => { const t = musicaTocando(); acaoMusica({ acao: t && t.pausado ? 'continuar' : 'pausar' }).catch(() => {}); };
for (const b of document.querySelectorAll('[data-musica]')) b.onclick = () => acaoMusica({ acao: b.dataset.musica }).catch(() => {});
$('musica-volume').onchange = (e) => acaoMusica({ acao: 'volume', volume: Number(e.target.value) }).catch(() => {});
function tocarBusca(agora) {
  const v = $('musica-busca').value.trim();
  if (!v) return mostrarErro('Escreva o nome da música ou cole o link.');
  $('musica-fila').disabled = $('musica-tocar').disabled = true;
  buscaSeq++; $('musica-resultados').hidden = true;
  acaoMusica({ acao: 'tocar', busca: v, agora }).then(() => ($('musica-busca').value = '')).catch(() => {})
    .finally(() => { $('musica-fila').disabled = $('musica-tocar').disabled = false; });
}
$('musica-fila').onclick = () => tocarBusca(false);
$('musica-tocar').onclick = () => tocarBusca(true);
$('musica-busca').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tocarBusca(false); } });
$('musica-combate').onchange = (e) => post('musica/combate', { trilha: e.target.value }).then(() => aviso(e.target.value ? '⚔️ Essa trilha toca quando o combate começar.' : 'A música não muda mais no combate.', 'ok', 2500)).catch(() => {});

// Trilhas da campanha: nova, editar, apagar.
/** Abre o formulário com a trilha (ou vazio, para uma nova). */
function editarTrilha(tr, abrir = true) {
  trilhaEditando = tr ? tr.id : null;
  $('trilha-nome').value = tr ? tr.nome : ''; $('trilha-busca').value = tr ? tr.busca : ''; $('trilha-loop').checked = tr ? tr.loop : true;
  $('trilha-nova-titulo').textContent = tr ? `✏️ Editando: ${tr.nome}` : '＋ Nova trilha da campanha';
  $('trilha-cancelar').hidden = !tr;
  $('trilha-cancelar').textContent = '🗑 Apagar';
  $('trilha-nova').open = abrir;
  if (tr) $('trilha-nome').focus();
}
$('trilha-salvar').onclick = () => {
  post('musica/trilha/salvar', { id: trilhaEditando || undefined, nome: $('trilha-nome').value, busca: $('trilha-busca').value, loop: $('trilha-loop').checked })
    .then(() => { aviso(trilhaEditando ? '🎵 Trilha salva.' : '🎵 Trilha nova na campanha: já aparece nas cenas, no roteiro e no combate.', 'ok', 3500); editarTrilha(null, false); })
    .catch(() => {});
};
$('trilha-cancelar').onclick = () => {
  const b = $('trilha-cancelar');
  if (!trilhaEditando) return;
  if (!b.dataset.armado) { b.dataset.armado = '1'; b.textContent = '❗ Confirmar'; setTimeout(() => { delete b.dataset.armado; b.textContent = '🗑 Apagar'; }, 3000); return; }
  delete b.dataset.armado;
  post('musica/trilha/apagar', { id: trilhaEditando }).then(() => { aviso('Trilha apagada (e tirada das cenas e do roteiro).', 'ok'); editarTrilha(null, false); }).catch(() => {});
};
// Fechou o formulário no meio de uma edição: a próxima vez abre para uma trilha nova.
$('trilha-nova').addEventListener('toggle', () => { if (!$('trilha-nova').open && trilhaEditando) editarTrilha(null, false); });

/**
 * Uma música numa linha: capa, título e "canal · duração" (o que o YouTube achou), ou só o texto enquanto procura.
 * achada: undefined = procurando; null = não achou; objeto = achou.
 */
function linhaMusica(achada, texto, rodape) {
  const d = el('div', 'passo-rot musica-linha');
  const capa = el('div', 'mini-capa');
  if (achada && achada.miniatura) { const img = el('img'); img.src = achada.miniatura; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.onerror = () => img.remove(); capa.append(img); }
  else capa.textContent = '🎶';
  const info = el('div', 'info');
  info.append(el('b', '', achada ? achada.titulo : texto));
  const detalhe = achada ? [achada.autor, achada.duracao].filter(Boolean).join(' · ') : achada === null ? 'não achei no YouTube: vai pela busca' : 'procurando no YouTube…';
  info.append(el('small', '', detalhe + (rodape ? ' · ' + rodape : '')));
  d.append(capa, info);
  return d;
}

// ---------- Busca no YouTube enquanto o mestre digita ----------
// Os bardos procuram (no PC de casa). Link colado não busca: Enter ou os botões tocam o link direto.
let buscaSeq = 0, buscaTimer = null;
async function buscarNoYoutube(texto) {
  const seq = ++buscaSeq, box = $('musica-resultados');
  box.hidden = false; box.replaceChildren(el('div', 'mudo', '🔎 Procurando no YouTube…'));
  try {
    const r = await fetch(api('musica/buscar'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ busca: texto }) });
    const j = await r.json().catch(() => ({}));
    if (seq !== buscaSeq) return; // chegou uma busca mais nova
    box.textContent = '';
    if (!r.ok) { box.append(el('div', 'mudo', '⚠️ ' + (j.erro || 'A busca não respondeu.'))); return; }
    if (!j.resultados.length) { box.append(el('div', 'mudo', 'Nada no YouTube com esse nome.')); return; }
    for (const x of j.resultados) {
      const d = linhaMusica(x, x.titulo);
      d.title = x.url;
      const tocar = (agora) => {
        box.hidden = true; $('musica-busca').value = ''; buscaSeq++;
        acaoMusica({ acao: 'tocar', busca: x.url, agora }).catch(() => {});
      };
      const ja = el('button', 'btn', '▶️'); ja.title = 'Tocar agora'; ja.onclick = () => tocar(true);
      const fila = el('button', 'btn sec', '＋'); fila.title = 'Pôr na fila'; fila.onclick = () => tocar(false);
      d.append(ja, fila); box.append(d);
    }
  } catch {
    if (seq === buscaSeq) box.replaceChildren(el('div', 'mudo', '⚠️ A busca não respondeu.'));
  }
}
$('musica-busca').addEventListener('input', () => {
  clearTimeout(buscaTimer);
  const v = $('musica-busca').value.trim();
  if (v.length < 3 || /^https?:\/\//i.test(v)) { buscaSeq++; $('musica-resultados').hidden = true; return; }
  buscaTimer = setTimeout(() => buscarNoYoutube(v), 450);
});
$('musica-busca').addEventListener('keydown', (e) => { if (e.key === 'Escape') { buscaSeq++; $('musica-resultados').hidden = true; } });
