// ======================================================================
// Combate do D&D 3.5 na página: efeitos nas peças (Fúria, magias, condições, formas de licantropo),
// a janela de ataque (arma da ficha, ataque total, Ataque Poderoso, flanquear, investida, toque, desprevenido, RD)
// e os botões de Fúria e Expulsar mortos-vivos.
// ======================================================================

const efeitosDaPeca = (pecaId) => ((estado && estado.efeitos) || {})[pecaId] || [];
/** Soma os modificadores dos efeitos (perdeDes e semAcao se algum tiver). Igual ao somarEfeitos do servidor. */
function somarEfeitosDnd(lista) {
  const t = {};
  for (const e of lista) for (const [k, v] of Object.entries(e.mods || {})) {
    if (typeof v === 'boolean') t[k] = t[k] || v; else t[k] = (t[k] || 0) + Number(v);
  }
  return t;
}
const NOMES_MODS = { forca: 'For', destreza: 'Des', constituicao: 'Con', inteligencia: 'Int', sabedoria: 'Sab', carisma: 'Car', ataque: 'ataque', ataqueCorpo: 'ataque corpo a corpo', ataqueDist: 'ataque à distância', dano: 'dano', ca: 'CA', caContraCorpo: 'CA contra corpo a corpo', caContraDist: 'CA contra distância', fort: 'Fort', ref: 'Ref', von: 'Von', resistencias: 'resistências', pericias: 'perícias', desloc: 'm de deslocamento' };
const textoMods = (m) => [...Object.entries(m || {}).filter(([, v]) => typeof v === 'number' && v).map(([k, v]) => `${sinal(v)} ${NOMES_MODS[k] || k}`), m && m.perdeDes ? 'perde a Des na CA' : '', m && m.semAcao ? 'não age' : ''].filter(Boolean).join(', ');
/** "For +16, Des +2, Con +8, CA +7" → { forca: 16, destreza: 2, constituicao: 8, ca: 7 } */
function lerModsEscritos(t) {
  const chave = { for: 'forca', des: 'destreza', con: 'constituicao', int: 'inteligencia', sab: 'sabedoria', car: 'carisma', ca: 'ca', ataque: 'ataque', dano: 'dano', fort: 'fort', ref: 'ref', von: 'von', pericias: 'pericias', 'perícias': 'pericias', desloc: 'desloc' };
  const m = {};
  for (const [, k, v] of String(t).toLowerCase().matchAll(/([a-zà-ú]+)\s*([+-−]\s*\d+)/g)) if (chave[k]) m[chave[k]] = (m[chave[k]] || 0) + Number(v.replace('−', '-').replace(/\s/g, ''));
  return m;
}

/** Seção da ficha completa: efeitos ativos, Fúria, Expulsar, formas e efeitos prontos para pôr. */
function secaoEfeitosDnd(corpo, p, g, calc) {
  const meu = p.meu || estado.voce.mestre, lista = efeitosDaPeca(p.id);
  const s = el('section', 'fd-sec fd-efeitos'); s.append(el('h3', '', 'Efeitos e combate'));
  if (!lista.length) s.append(el('small', 'mudo', 'Nenhum efeito ativo.'));
  for (const e of lista) {
    const l = el('div', 'fd-efeito');
    l.append(el('b', '', `${e.icone} ${e.nome}`), el('small', '', [e.rodadas !== null && e.rodadas !== undefined ? `${e.rodadas} rodada${e.rodadas === 1 ? '' : 's'}` : 'até tirar', textoMods(e.mods)].filter(Boolean).join(' · ')));
    if (e.nota) l.title = e.nota;
    if (meu) { const x = el('button', 'btn sec', '✕'); x.type = 'button'; x.title = 'Tirar o efeito'; x.onclick = () => post('efeito/tirar', { id: e.id }).catch((er) => aviso(er.message, 'erro')); l.append(x); }
    s.append(l);
  }
  if (calc.pvEfeito > 0) s.append(el('small', '', `❤️ +${calc.pvEfeito} PV enquanto a Constituição estiver alta (somem quando o efeito acaba).`));
  if (!meu) { corpo.append(s); return; }
  const linha = el('div', 'fd-linha');
  const usos = g.usos || {};
  if (p.meu && g.classe === 'barbaro') {
    const max = 1 + Math.floor(calc.nivel / 4), feitos = Number(usos.furia) || 0;
    const b = el('button', 'btn', `😡 Fúria (${max - feitos} de ${max})`); b.type = 'button'; b.disabled = feitos >= max || lista.some((e) => /^furia/.test(e.efeito));
    b.onclick = () => post('combate/furia', {}).then((r) => aviso(`😡 Fúria por ${r.rodadas} rodadas!`, 'ok', 2500)).catch((er) => aviso(er.message, 'erro'));
    linha.append(b);
  }
  if (p.meu && (g.classe === 'clerigo' || (g.classe === 'paladino' && calc.nivel >= 4))) {
    const max = 3 + modDnd(calc.atr.carisma || 10) + 4 * temTalento(g, 'expulsao-adicional'), feitos = Number(usos.expulsar) || 0;
    const b = el('button', 'btn', `✝️ Expulsar mortos-vivos (${Math.max(0, max - feitos)} de ${max})`); b.type = 'button'; b.disabled = feitos >= max;
    b.title = 'Afeta os mortos-vivos a até 18 m (12 casas) do seu personagem';
    b.onclick = () => post('combate/expulsar', {}).then((r) => aviso(r.afetados ? `✝️ ${r.afetados} afetado(s).` : '✝️ Nenhum morto-vivo afetado.', 'ok', 3000)).catch((er) => aviso(er.message, 'erro'));
    linha.append(b);
  }
  // Formas (licantropo, forma selvagem): ligar uma troca os atributos e a CA de uma vez.
  for (const f of g.formas || []) {
    const ativa = lista.find((e) => e.nome === 'Forma: ' + f.nome);
    const b = el('button', 'btn ' + (ativa ? '' : 'sec'), (ativa ? '✓ ' : '🐻 ') + f.nome); b.type = 'button'; b.title = textoMods(f.mods) + (f.rd ? ` · RD ${f.rd}` : '');
    b.onclick = () => (ativa ? post('efeito/tirar', { id: ativa.id }) : (async () => {
      for (const e of lista.filter((x) => x.nome.startsWith('Forma: '))) await post('efeito/tirar', { id: e.id });
      await post('efeito/novo', { peca: p.id, nome: 'Forma: ' + f.nome, icone: '🐻', mods: f.mods, nota: f.rd ? 'RD ' + f.rd : '' });
    })()).catch((er) => aviso(er.message, 'erro'));
    linha.append(b);
  }
  s.append(linha);
  // Pôr um efeito pronto
  const pr = el('div', 'linha');
  const sel = el('select'); sel.append(new Option('+ Efeito ou condição…', ''));
  for (const [tipo, rot] of [['condicao', 'Condições'], ['magia', 'Magias'], ['classe', 'Ações e classe']]) {
    const og = document.createElement('optgroup'); og.label = rot;
    for (const e of (regrasDnd.efeitos || []).filter((x) => x.tipo === tipo)) og.append(new Option(`${e.icone} ${e.nome}${textoMods(e.mods) ? ' (' + textoMods(e.mods) + ')' : ''}`, e.id));
    sel.append(og);
  }
  const rod = el('input'); rod.type = 'number'; rod.min = 1; rod.placeholder = 'rodadas'; rod.style.width = '90px'; rod.style.flex = 'none'; rod.title = 'Duração em rodadas (vazio = até tirar). 1 minuto = 10 rodadas.';
  const por = el('button', 'btn sec', 'Pôr'); por.type = 'button';
  por.onclick = () => { if (!sel.value) return; post('efeito/novo', { peca: p.id, efeito: sel.value, rodadas: rod.value ? Number(rod.value) : null }).then(() => { sel.value = ''; rod.value = ''; }).catch((er) => aviso(er.message, 'erro')); };
  pr.append(sel, rod, por); s.append(pr);
  // Efeito escrito à mão e formas
  const det = el('details'); det.append(el('summary', '', '✍️ Efeito personalizado ou nova forma'));
  const nome = el('input'); nome.type = 'text'; nome.maxLength = 30; nome.placeholder = 'Nome (ex.: Híbrido de urso)';
  const mods = el('input'); mods.type = 'text'; mods.maxLength = 120; mods.placeholder = 'For +16, Des +2, Con +8, CA +7';
  const rd = el('input'); rd.type = 'text'; rd.maxLength = 30; rd.placeholder = 'RD (ex.: 5/prata)';
  const comoForma = el('button', 'btn sec', '🐻 Guardar como forma'); comoForma.type = 'button';
  comoForma.onclick = () => { if (!nome.value.trim()) return aviso('Dê um nome à forma.', 'erro'); post('ficha/detalhes', { user: p.userId, campos: { formas: [...(g.formas || []).filter((f) => f.nome !== nome.value.trim()), { nome: nome.value.trim(), mods: lerModsEscritos(mods.value), rd: rd.value.trim() }] } }).then(() => aviso('🐻 Forma guardada na ficha.', 'ok')).catch((er) => aviso(er.message, 'erro')); };
  const agora = el('button', 'btn sec', '✨ Pôr agora'); agora.type = 'button';
  agora.onclick = () => { if (!nome.value.trim()) return aviso('Dê um nome ao efeito.', 'erro'); post('efeito/novo', { peca: p.id, nome: nome.value.trim(), mods: lerModsEscritos(mods.value), rodadas: rod.value ? Number(rod.value) : null, nota: rd.value ? 'RD ' + rd.value : '' }).catch((er) => aviso(er.message, 'erro')); };
  const fl = el('div', 'linha'); fl.append(nome, mods); const fl2 = el('div', 'linha'); fl2.append(rd, comoForma, agora);
  det.append(fl, fl2, el('small', 'mudo', 'Atributos, CA, ataque, dano, Fort/Ref/Von e perícias: escreva como "For +4, CA -2". As formas guardadas viram botões acima.'));
  s.append(det);
  corpo.append(s);
}

// ---------- Janela de ataque ----------

let ataqueDnd_ = null;
/** Abre a janela de ataque contra a peça escolhida no mapa (o mestre ataca pelo NPC escolhido no painel). */
async function abrirAtaqueDnd(armaId) {
  const alvo = estado.pecas.find((q) => q.id === selecionada);
  if (!alvo) return aviso('Escolha no mapa quem vai ser atacado.', '', 2500);
  try { await carregarRegrasDnd(); } catch { return; }
  ataqueDnd_ = { alvo: alvo.id, armaId };
  desenharAtaqueDnd();
  $('modal-ataque-dnd').hidden = false;
}
function desenharAtaqueDnd() {
  const alvo = estado.pecas.find((q) => q.id === ataqueDnd_.alvo), corpo = $('ad-corpo'); corpo.textContent = '';
  if (!alvo) { $('modal-ataque-dnd').hidden = true; return; }
  const mestre = estado.voce.mestre, eu = minhaPeca();
  $('ad-titulo').textContent = `⚔️ Atacar ${alvo.nome}`;
  const efAlvo = efeitosDaPeca(alvo.id);
  $('ad-sub').textContent = efAlvo.length ? 'O alvo está: ' + efAlvo.map((e) => e.icone + ' ' + e.nome).join(', ') : '';
  let ataques = [], g = null, calc = null;
  if (!mestre) {
    if (!eu || !eu.ficha) { corpo.append(el('p', 'mudo', 'Crie o seu personagem antes de atacar.')); return; }
    ({ g, calc } = fichaCalculadaDnd(eu));
    ataques = calc.ataques;
    if (!ataques.length) { corpo.append(el('p', 'mudo', 'Sua ficha não tem armas. Adicione no passo Armadura e armas.')); return; }
  }
  // Mestre: escolhe aqui por quem ataca. NPC ou inimigo com ficha completa ataca com as armas da ficha dele.
  let npcF = null;
  if (mestre) {
    const como = el('select'); como.id = 'ad-como';
    for (const o of $('ataque-como').options) como.append(new Option(o.textContent, o.value));
    como.value = $('ataque-como').value;
    como.onchange = () => { $('ataque-como').value = como.value; desenharAtaqueDnd(); };
    const lc = el('label', 'campo largo'); lc.append(document.createTextNode('Quem ataca'), como); corpo.append(lc);
    const quem = pecaComFichaDnd(estado.pecas.find((q) => q.id === Number(como.value)));
    if (quem && quem.npcComFicha) {
      ({ g, calc } = fichaCalculadaDnd(quem));
      if (calc.ataques.length) { npcF = quem; ataques = calc.ataques; }
    }
  }
  const usaFicha = !mestre || !!npcF; // armas calculadas pela ficha (do jogador ou do NPC)
  const sel = el('select'); sel.id = 'ad-arma';
  if (!usaFicha) sel.append(new Option('Ataque da biblioteca do NPC', ''));
  else ataques.forEach((a, i) => sel.append(new Option(`${a.nome}: ${a.sequencia} · ${a.dano} · ${a.decisivo}`, String(i))));
  if (!mestre && ataqueDnd_.armaId !== undefined) { const i = ataques.findIndex((a) => a.id === ataqueDnd_.armaId); if (i >= 0) sel.value = String(i); }
  corpo.append(sel);
  const opc = el('div', 'ad-opcoes');
  const ck = (id, rot, dica, marcado) => { const l = el('label', 'contador'), c = el('input'); c.type = 'checkbox'; c.id = id; c.checked = !!marcado; l.append(c, el('span', '', rot)); if (dica) l.title = dica; opc.append(l); return c; };
  const arma = () => (usaFicha ? ataques[Number(sel.value)] : null);
  const total = ck('ad-total', 'Ataque total', 'Todos os ataques do bônus base alto (+6/+1...). Precisa da ação de rodada completa.');
  const flanq = ck('ad-flanq', 'Flanqueando (+2)', 'Um aliado do outro lado do alvo');
  const fatigado = !SEM_DEBUFF_AUTOMATICO && eu && efeitosDaPeca(eu.id).some((e) => e.efeito === 'fatigado' || e.efeito === 'exausto');
  const inv = ck('ad-invest', SEM_DEBUFF_AUTOMATICO ? 'Investida (+2)' : 'Investida (+2, −2 CA)', 'Corre até o dobro do deslocamento em linha reta; só um ataque'); if (fatigado) { inv.disabled = true; inv.parentElement.title = 'Fatigado não faz investida'; }
  inv.onchange = () => { if (inv.checked) total.checked = false; };
  const surp = ck('ad-surpreso', 'Alvo desprevenido', 'O alvo perde a Destreza na CA (ainda não agiu, foi surpreendido...)');
  const toque = ck('ad-toque', 'Ataque de toque', 'Contra a CA de toque (magias de toque, rede...)');
  const venceRd = ck('ad-rd', 'Minha arma vence a RD do alvo', 'Arma de prata contra lobisomem, mágica contra RD/mágica...');
  let furia = null;
  if (!mestre && g.classe === 'barbaro') { const fu = furia = ck('ad-furia', '😡 Com Fúria', 'Entra em Fúria antes de atacar (se ainda não estiver)', emFuria(eu)); if (emFuria(eu)) fu.disabled = true; }
  corpo.append(opc);
  const linha = el('div', 'linha');
  if (usaFicha && temTalento(g, 'ataque-poderoso')) {
    const l = el('label', 'contador'); l.append(el('span', '', '💪 Ataque Poderoso'));
    const n = el('input'); n.type = 'number'; n.id = 'ad-poderoso'; n.min = 0; n.max = calc.bba; n.value = '0'; n.style.width = '60px';
    l.title = `Tira até ${calc.bba} do ataque e soma no dano (o dobro com arma de duas mãos)`; l.append(n); linha.append(l);
  }
  const bx = el('label', 'contador'); bx.append(el('span', '', 'Bônus extra'));
  const bi = el('input'); bi.type = 'number'; bi.id = 'ad-extra'; bi.value = '0'; bi.style.width = '60px'; bi.title = 'Circunstância: terreno elevado +1, cobertura do alvo −4...';
  bx.append(bi); linha.append(bx);
  if (!usaFicha) {
    const db_ = el('input'); db_.type = 'text'; db_.id = 'ad-dano'; db_.placeholder = 'dano (vazio = da biblioteca)'; db_.style.width = '170px';
    const dc = el('select'); dc.id = 'ad-decisivo'; for (const v of ['x2', '19-20/x2', 'x3', '18-20/x2', 'x4']) dc.append(new Option('decisivo ' + v, v));
    const dist = el('label', 'contador'), dck = el('input'); dck.type = 'checkbox'; dck.id = 'ad-dist'; dist.append(dck, el('span', '', 'à distância'));
    linha.append(db_, dc, dist);
  }
  corpo.append(linha);
  const resumo = el('p', 'mudo');
  const atualizar = () => {
    const a = arma();
    if (a) { total.disabled = a.seqNumeros.length < 2; if (total.disabled) total.checked = false; }
    resumo.textContent = a ? `${a.perto ? 'Corpo a corpo' : 'À distância'} · ${total.checked ? a.sequencia : sinal(a.atq)} · dano ${a.dano} · decisivo ${a.decisivo}` : mestre ? 'Usa o ataque e o dano da biblioteca (ou o que você escrever acima).' : '';
  };
  sel.onchange = atualizar; total.onchange = atualizar; atualizar();
  corpo.append(resumo);
  const ir = el('button', 'btn', '⚔️ Atacar'); ir.type = 'button';
  ir.onclick = () => {
    const a = arma(), poderoso = $('ad-poderoso') ? Number($('ad-poderoso').value) || 0 : 0;
    const opcoes = {
      total: total.checked, flanqueando: flanq.checked, investida: inv.checked, surpreso: surp.checked, toque: toque.checked,
      venceRD: venceRd.checked, ataquePoderoso: poderoso, duasMaos: !!(a && a.duasMaos), bonusExtra: Number($('ad-extra').value) || 0,
    };
    const corpoReq = { alvo: ataqueDnd_.alvo, opcoes };
    if (mestre) {
      corpoReq.como = Number($('ataque-como').value);
      if (!corpoReq.como) return aviso('Escolha por qual NPC o mestre ataca.', 'erro', 3000);
      if (npcF) corpoReq.arma = pedidoDaArma(a);
      else { opcoes.dano = $('ad-dano').value.trim(); opcoes.decisivo = $('ad-decisivo').value; opcoes.distancia = $('ad-dist').checked; }
    } else corpoReq.arma = pedidoDaArma(a);
    ir.disabled = true;
    // Fúria marcada e ainda não ativa: o ataque vai pelo favorito, que entra em Fúria e recalcula a ficha antes.
    if (!mestre && furia && furia.checked && !emFuria(eu)) {
      $('modal-ataque-dnd').hidden = true;
      return usarFavorito({ arma: a.id ?? a.nome, armaNome: a.nome, total: opcoes.total, flanqueando: opcoes.flanqueando, investida: opcoes.investida, poderoso: opcoes.ataquePoderoso, extra: opcoes.bonusExtra, furia: true }).finally(() => { ir.disabled = false; });
    }
    post('combate/ataque-dnd', corpoReq).then((r) => {
      $('modal-ataque-dnd').hidden = true;
      if (!prefs.painel) alternar('painel'); abrirAba('chat');
      aviso(r.acertos ? `💥 ${r.acertos} de ${r.ataques} acerto${r.ataques === 1 ? '' : 's'}!` : 'Errou!', r.acertos ? 'ok' : '', 2000);
    }).catch((e) => aviso(e.message, 'erro')).finally(() => { ir.disabled = false; });
  };
  const linhaIr = el('div', 'linha'); linhaIr.append(ir);
  if (!mestre) { const fav = el('button', 'btn sec', '⭐ Salvar como favorito'); fav.type = 'button'; fav.title = 'Guarda esta combinação num botão (cartão do personagem e barra da sua vez)'; fav.onclick = () => salvarFavoritoDoModal(arma(), { total, flanq, inv, furia }); linhaIr.append(fav); }
  corpo.append(linhaIr);
}

/** No painel da peça escolhida: os efeitos dela. */
function painelEfeitosDnd() {
  let box = $('efeitos-peca');
  if (!box) { box = el('div', 'efeitos-peca'); box.id = 'efeitos-peca'; $('ficha').after(box); }
  box.textContent = '';
  if (!estado || estado.campanha.sistema !== 'dnd' || !selecionada) return;
  for (const e of efeitosDaPeca(selecionada)) {
    const t = el('span', 'tag-efeito', `${e.icone} ${e.nome}${e.rodadas !== null && e.rodadas !== undefined ? ' · ' + e.rodadas : ''}`);
    t.title = [textoMods(e.mods), e.nota].filter(Boolean).join(' · ');
    box.append(t);
  }
}
