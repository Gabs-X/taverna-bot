// ======================================================================
// Ataques favoritos: a combinação de sempre (Machado + Ataque Poderoso −3
// + Fúria) vira um botão. Salva no modal de ataque com ⭐; aparece no
// cartão "Meu personagem" e na barra da sua vez. Clique no alvo e no
// favorito: se pedir Fúria e ela não estiver ativa, entra em Fúria antes
// (com a ficha recalculada) e ataca. Fica guardado neste navegador.
// ======================================================================

const chaveFavoritos = () => 'taverna-fav:' + location.pathname + ':' + (estado && estado.voce.pecaId);
function lerFavoritos() { try { return JSON.parse(localStorage.getItem(chaveFavoritos()) || '[]'); } catch { return []; } }
function gravarFavoritos(l) { localStorage.setItem(chaveFavoritos(), JSON.stringify(l.slice(0, 8))); desenharFavoritos(); }

/** A arma calculada da ficha no formato que o servidor espera no ataque. */
function pedidoDaArma(a) {
  return { nome: a.nome, sequencia: a.seqNumeros, dano: a.dadoDano === '—' ? '' : a.dadoDano + (a.danoMod ? sinal(a.danoMod) : ''), extra: a.extra, decisivo: a.decisivo, distancia: !a.perto };
}

function emFuria(p) { return efeitosDaPeca(p.id).some((e) => /^furia/.test(e.efeito)); }

/** Guarda o que está marcado agora no modal de ataque. */
function salvarFavoritoDoModal(a, c) {
  if (!a) return;
  const f = {
    arma: a.id ?? a.nome, armaNome: a.nome,
    total: c.total.checked, flanqueando: c.flanq.checked, investida: c.inv.checked,
    poderoso: $('ad-poderoso') ? Number($('ad-poderoso').value) || 0 : 0, extra: Number($('ad-extra').value) || 0,
    furia: !!(c.furia && c.furia.checked),
  };
  const partes = [a.nome, f.total && 'total', f.poderoso && `Poderoso −${f.poderoso}`, f.furia && 'Fúria', f.investida && 'Investida', f.flanqueando && 'flanco', f.extra && sinal(f.extra)].filter(Boolean);
  f.nome = partes.join(' + ');
  const lista = lerFavoritos().filter((x) => x.nome !== f.nome);
  gravarFavoritos([f, ...lista]);
  aviso(`⭐ Favorito salvo: ${f.nome}`, 'ok', 2200);
}

async function usarFavorito(f) {
  const eu = minhaPeca(), alvo = estado.pecas.find((q) => q.id === selecionada);
  if (!eu || !eu.ficha) return;
  if (!alvo || alvo.id === eu.id) return aviso('Primeiro clique no mapa em quem você vai atacar.', '', 2800);
  try {
    if (f.furia && !emFuria(eu)) {
      await post('combate/furia', {});
      await carregarAgora(); // a Fúria muda Força e Constituição: recalcula o ataque com ela
    }
    await carregarRegrasDnd();
    const { calc } = fichaCalculadaDnd(minhaPeca());
    const a = calc.ataques.find((x) => (x.id ?? x.nome) === f.arma) || calc.ataques.find((x) => x.nome === f.armaNome);
    if (!a) return aviso(`A arma "${f.armaNome}" não está mais na ficha.`, 'erro', 3000);
    const opcoes = {
      total: f.total && a.seqNumeros.length > 1, flanqueando: f.flanqueando, investida: f.investida, surpreso: false, toque: false, venceRD: false,
      ataquePoderoso: Math.min(f.poderoso, calc.bba), duasMaos: !!a.duasMaos, bonusExtra: f.extra,
    };
    const r = await post('combate/ataque-dnd', { alvo: alvo.id, opcoes, arma: pedidoDaArma(a) });
    abrirAba('chat');
    aviso(r.acertos ? `💥 ${r.acertos} de ${r.ataques} acerto${r.ataques === 1 ? '' : 's'}!` : 'Errou!', r.acertos ? 'ok' : '', 2000);
  } catch (e) { aviso(e.message || String(e), 'erro'); }
}

/** Os botões dos favoritos num lugar (cartão do herói ou barra da vez). */
function botoesFavoritos(comApagar) {
  return lerFavoritos().map((f, i) => {
    const b = el('button', 'btn fav', '⭐ ' + f.nome); b.type = 'button'; b.title = 'Clique no alvo no mapa e depois aqui' + (comApagar ? ' · botão direito apaga' : '');
    b.onclick = () => usarFavorito(f);
    if (comApagar) b.oncontextmenu = (e) => { e.preventDefault(); const l = lerFavoritos(); l.splice(i, 1); gravarFavoritos(l); aviso('Favorito apagado.', '', 1500); };
    return b;
  });
}

function desenharFavoritos() {
  let box = $('meus-favoritos');
  const eu = estado && estado.campanha.sistema === 'dnd' ? minhaPeca() : null;
  if (!eu || !eu.ficha) { if (box) box.hidden = true; return; }
  if (!box) { box = el('div', 'favoritos'); box.id = 'meus-favoritos'; $('meu-stats').after(box); }
  const lista = botoesFavoritos(true);
  box.hidden = !lista.length;
  box.replaceChildren(el('div', 'rotulo-sec', '⭐ Ataques favoritos'), ...lista);
}
