// ======================================================================
// Passos da ficha guiada do D&D 3.5 que vieram depois: armas, talentos (do livro), itens e dinheiro.
// ======================================================================

/** Armas do personagem (no passo de armadura): escolher na tabela 7-5, obra-prima ou mágica +1 a +5. */
function armasDoGuia(p, calc) {
  const g = guiaDnd;
  p.append(el('div', 'rotulo-sec', 'Armas e ataques naturais (até 10)'));
  g.armas.forEach((x, i) => {
    if (x.arma === 'propria') return linhaArmaPropria(p, x, i, calc.ataques.find((y) => y.propria && y.nome === (x.nome || 'Arma própria')));
    const natural = x.arma === 'natural', a = natural ? null : ARMA_DND.get(x.arma); if (!natural && !a) return;
    const atq = calc.ataques[g.classe === 'monge' && !g.armas.some((y) => y.arma === 'desarmado') ? i + 1 : i];
    const linha = el('div', 'arma-linha');
    linha.append(el('b', '', natural ? '🐾 ' + (x.nome || 'Ataque natural') : a.nome), el('small', '', atq ? ` ${atq.sequencia} · ${atq.dano} · ${atq.decisivo}${a && a.distancia ? ' · ' + a.distancia + ' m' : ''}${atq.sabe ? '' : ' · ⚠️ sem proficiência (−4)'}` : ''));
    if (natural) {
      const sec = el('label', 'contador'), ck = el('input'); ck.type = 'checkbox'; ck.checked = !!x.secundaria; ck.title = 'Ataque secundário: −5 no ataque e metade da Força no dano';
      ck.onchange = () => { x.secundaria = ck.checked; desenharGuiaDnd(); };
      sec.append(ck, el('small', '', 'secundário')); linha.append(sec);
    } else {
      const mag = el('select'); mag.title = 'Obra-prima (+1 no ataque) ou mágica (+N no ataque e no dano)';
      for (const [v, t] of [['0', 'comum'], ['op', 'obra-prima'], ['1', '+1'], ['2', '+2'], ['3', '+3'], ['4', '+4'], ['5', '+5']]) mag.append(new Option(t, v));
      mag.value = x.bonus ? String(x.bonus) : x.obra ? 'op' : '0';
      mag.onchange = () => { x.obra = mag.value === 'op'; x.bonus = mag.value === 'op' ? 0 : Number(mag.value); desenharGuiaDnd(); };
      linha.append(mag);
    }
    // Dano extra que não multiplica no crítico: flamejante (1d6 de fogo), elétrica, sagrada...
    const ex = el('input'); ex.type = 'text'; ex.maxLength = 30; ex.placeholder = 'dano extra (1d6 fogo)'; ex.value = x.extra || ''; ex.style.width = '130px';
    ex.title = 'Dano a mais de propriedade mágica (Flamejante: 1d6 fogo). Não multiplica no crítico.';
    ex.onchange = () => { x.extra = ex.value.trim(); desenharGuiaDnd(); };
    // Ajuste fino (regra da casa, item, talento de outro livro): soma no ataque e no dano dessa arma.
    const aj = (campo, dica) => { const n = el('input'); n.type = 'number'; n.min = -20; n.max = 30; n.value = String(Number(x[campo]) || 0); n.title = dica; n.className = 'aj-arma'; n.onchange = () => { x[campo] = Math.max(-20, Math.min(30, Math.round(Number(n.value)) || 0)); desenharGuiaDnd(); }; return n; };
    const ajs = el('span', 'ajs-arma'); ajs.append(el('small', '', 'atq'), aj('atqExtra', 'Ajuste no ataque desta arma (regra da casa, item, talento de outro livro)'), el('small', '', 'dano'), aj('danoExtra', 'Ajuste no dano desta arma'));
    const tirar = el('button', 'btn sec', '✕'); tirar.type = 'button'; linha.append(ajs); tirar.onclick = () => { g.armas.splice(i, 1); desenharGuiaDnd(); };
    linha.append(ex, tirar); p.append(linha);
  });
  if (g.armas.length >= 10) return;
  // Ataque natural (licantropo, forma selvagem, raça monstruosa).
  const nat = el('div', 'linha');
  const nn = el('input'); nn.type = 'text'; nn.maxLength = 30; nn.placeholder = 'Ataque natural (Mordida)';
  const nd = el('input'); nd.type = 'text'; nd.maxLength = 12; nd.placeholder = 'dano (1d6)'; nd.style.width = '90px'; nd.style.flex = 'none';
  const nc = el('select'); nc.style.width = 'auto'; nc.style.flex = 'none'; for (const v of ['x2', '19-20/x2', 'x3']) nc.append(new Option('decisivo ' + v, v));
  const nb = el('button', 'btn sec', '+ 🐾'); nb.type = 'button'; nb.title = 'Adicionar ataque natural';
  nb.onclick = () => {
    if (!nn.value.trim() || !/^\d{1,2}d\d{1,3}([+-]\d+)?$/i.test(nd.value.trim())) return aviso('Escreva o nome e o dano do ataque natural (ex.: Mordida, 1d6).', 'erro', 3000);
    g.armas.push({ arma: 'natural', nome: nn.value.trim(), dano: nd.value.trim().toLowerCase(), decisivo: nc.value, secundaria: !SEM_DEBUFF_AUTOMATICO && g.armas.some((y) => y.arma === 'natural'), bonus: 0, obra: false, extra: '', notas: '' });
    desenharGuiaDnd();
  };
  nat.append(nn, nd, nc, nb); p.append(nat);
  formArmaPropria(p, null);
  const s = el('select'); s.append(new Option('+ Adicionar arma…', ''));
  for (const grupo of ['simples', 'comum', 'exotica']) {
    const og = document.createElement('optgroup'); og.label = 'Armas ' + NOME_GRUPO_ARMA[grupo];
    for (const a of ARMAS_DND.filter((x) => x.grupo === grupo && x.id !== 'desarmado')) og.append(new Option(`${a.nome} (${a.danoM}, ${a.decisivo})${g.classe && !sabeUsarArma(g, a) ? ' ⚠️' : ''}`, a.id));
    s.append(og);
  }
  s.onchange = () => { if (s.value) { g.armas.push({ arma: s.value, bonus: 0, obra: false, nome: '', notas: '' }); desenharGuiaDnd(); } };
  p.append(s);
  if (g.classe && !SEM_PENALIDADE_EQUIP) p.append(el('p', 'ajuda', '⚠️ = sua classe não sabe usar (−4 no ataque). O talento Usar Arma Comum/Exótica resolve.'));
}

// ---------- Armas próprias ----------
/** Linha de uma arma criada pelo jogador, com editar e tirar. */
function linhaArmaPropria(p, x, i, atq) {
  const g = guiaDnd, linha = el('div', 'arma-linha');
  linha.append(el('b', '', '⚒️ ' + (x.nome || 'Arma própria')), el('small', '', atq ? ` ${atq.sequencia} · ${atq.dano} · ${atq.decisivo}${x.distancia ? ' · ' + x.distancia + ' m' : ''}${x.tipoDano ? ' · ' + x.tipoDano : ''}` : ''));
  if (x.notas) linha.append(el('small', 'mudo', ' · ' + x.notas));
  const ed = el('button', 'btn sec', '✏️'); ed.type = 'button'; ed.title = 'Editar esta arma'; ed.onclick = () => { g._editArma = i; desenharGuiaDnd(); };
  const tirar = el('button', 'btn sec', '✕'); tirar.type = 'button'; tirar.onclick = () => { g.armas.splice(i, 1); g._editArma = null; desenharGuiaDnd(); };
  linha.append(ed, tirar); p.append(linha);
  if (g._editArma === i) formArmaPropria(p, i);
}
/** Formulário de arma própria: nome, descrição, acerto, dano, decisivo, alcance, tipo e o atributo que soma. i: editando a arma i. */
function formArmaPropria(p, i) {
  const g = guiaDnd, x = i === null ? {} : g.armas[i];
  if (i === null && (g.armas.length >= 10 || g._editArma !== undefined && g._editArma !== null)) return;
  const box = el(i === null ? 'details' : 'div', 'arma-propria');
  if (i === null) box.append(el('summary', '', '⚒️ Criar arma própria (nome, descrição, acerto, dano…)'));
  const campo = (rot, inp) => { const l = el('label', 'campo-arma'); l.append(el('small', '', rot), inp); box.append(l); return inp; };
  const txt = (v, max, ph) => { const n = el('input'); n.type = 'text'; n.maxLength = max; n.placeholder = ph; n.value = v || ''; return n; };
  const numero = (v, min, max) => { const n = el('input'); n.type = 'number'; n.min = min; n.max = max; n.value = String(Number(v) || 0); return n; };
  const sel = (op, v) => { const s = el('select'); for (const [k, t] of Object.entries(op)) s.append(new Option(t, k)); s.value = v; return s; };
  const nome = campo('Nome', txt(x.nome, 40, 'Lâmina do Crepúsculo'));
  const desc = campo('Descrição', txt(x.notas, 200, 'Forjada nas montanhas, brilha perto de mortos-vivos'));
  const tipo = campo('Tipo de dano', txt(x.tipoDano, 30, 'Cortante, fogo…'));
  const dist = campo('Alcance (m, 0 = corpo a corpo)', numero(x.distancia, 0, 300));
  const atr = campo('Soma no acerto', sel(ATR_ARMA_PROPRIA, x.atr || 'forca'));
  const acerto = campo('Bônus de acerto', numero(x.atqExtra, -20, 30));
  const dano = campo('Dano (dados)', txt(x.dano, 20, '1d8 ou 2d6'));
  const atrDano = campo('Soma no dano', sel(DANO_ARMA_PROPRIA, x.atrDano || 'forca'));
  const bDano = campo('Bônus de dano', numero(x.danoExtra, -20, 30));
  const dec = campo('Decisivo', txt(x.decisivo || 'x2', 12, 'x2, 19-20/x2'));
  const extra = campo('Dano extra (não multiplica)', txt(x.extra, 30, '1d6 fogo'));
  dist.onchange = () => { if (Number(dist.value) > 0 && atr.value === 'forca' && i === null) { atr.value = 'destreza'; atrDano.value = 'nenhum'; } };
  const ok = el('button', 'btn', i === null ? '+ Adicionar arma' : '💾 Salvar arma'); ok.type = 'button';
  ok.onclick = () => {
    const d = dano.value.replace(/\s/g, '').toLowerCase(), dc = dec.value.trim().toLowerCase();
    if (!nome.value.trim()) return aviso('Dê um nome à arma.', 'erro', 2500);
    if (!/^(\d{1,2}d\d{1,3}|\d{1,3})([+-](\d{1,2}d\d{1,3}|\d{1,3}))*$/.test(d)) return aviso('Dano inválido: use algo como 1d8, 2d6 ou 1d10+1d4.', 'erro', 3000);
    if (!/^(\d{1,2}-20\/)?x\d$/.test(dc)) return aviso('Decisivo inválido: use x2, x3 ou 19-20/x2.', 'erro', 3000);
    const lim = (n) => Math.max(-20, Math.min(30, Math.round(Number(n.value)) || 0));
    const nova = { arma: 'propria', nome: nome.value.trim(), notas: desc.value.trim(), tipoDano: tipo.value.trim(), distancia: Math.max(0, Math.min(300, Math.round(Number(dist.value)) || 0)), atr: atr.value, atqExtra: lim(acerto), dano: d, atrDano: atrDano.value, danoExtra: lim(bDano), decisivo: dc, extra: extra.value.trim(), bonus: 0, obra: false };
    if (i === null) g.armas.push(nova); else g.armas[i] = nova;
    g._editArma = null; desenharGuiaDnd();
  };
  box.append(ok);
  if (i !== null) { const c = el('button', 'btn sec', 'Cancelar'); c.type = 'button'; c.onclick = () => { g._editArma = null; desenharGuiaDnd(); }; box.append(c); }
  p.append(box);
}

// ---------- Talentos ----------

/** Pré-requisitos que dá para conferir: atributo mínimo, bônus base de ataque e outros talentos. */
function prereqDnd(g, calc, t) {
  const falta = [];
  const txt = t.prerequisitos || '';
  const abrev = { for: 'forca', des: 'destreza', con: 'constituicao', int: 'inteligencia', sab: 'sabedoria', car: 'carisma' };
  for (const m of txt.matchAll(/\b(For|Des|Con|Int|Sab|Car)\s+(\d+)/g)) if ((calc.atr[abrev[m[1].toLowerCase()]] || 0) < Number(m[2])) falta.push(m[0]);
  const bba = /b[ôo]nus base de ataque \+(\d+)/i.exec(txt);
  if (bba && (calc.bba ?? 0) < Number(bba[1])) falta.push('ataque base +' + bba[1]);
  const nivel = /(\d+)[º°o]? n[íi]vel/i.exec(txt);
  if (nivel && /guerreiro/i.test(txt) && !(g.classe === 'guerreiro' && calc.nivel >= Number(nivel[1]))) falta.push(`guerreiro ${nivel[1]}º`);
  for (const outro of regrasDnd.talentos) {
    if (outro.id === t.id || outro.nome.length <= 5 || temTalento(g, outro.id)) continue;
    const nome = outro.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('(?<!\\p{L})' + nome + '(?!\\p{L})', 'iu').test(txt)) falta.push(outro.nome);
  }
  return falta;
}
function passoTalentosDnd(p, calc) {
  const g = guiaDnd, R = regrasDnd;
  tituloPasso(p, `Talentos: ${g.talentos.length} de ${calc.talentos}`, 'Um talento no 1º nível e mais um a cada 3 níveis' + (g.raca === 'humano' ? ', +1 por ser humano' : '') + (g.classe === 'guerreiro' ? ', mais os adicionais de guerreiro (marcados com ⚔️)' : g.classe === 'monge' ? ', mais os adicionais de monge' : g.classe === 'mago' ? ', mais os adicionais de mago (5º, 10º…)' : '') + '. Os que mudam números (Iniciativa Aprimorada, Foco em Arma, Vitalidade, os de +2 em perícias…) já entram na ficha.');
  if (!R.talentos.length) { p.append(el('p', 'ajuda', 'Os talentos do livro ainda não estão no servidor (dados/livro-dnd.json).')); return; }
  // Os escolhidos
  const meus = el('div', 'chips-magia');
  g.talentos.forEach((x, i) => {
    const t = R.talentos.find((y) => y.id === x.id), b = el('button', 'chip-magia sel', (t ? t.nome : x.id) + (x.escolha ? ` (${nomeDaEscolha(x)})` : '') + ' ✕'); b.type = 'button';
    b.title = t ? t.beneficio : ''; b.onclick = () => { g.talentos.splice(i, 1); desenharGuiaDnd(); };
    meus.append(b);
  });
  if (!g.talentos.length) meus.append(el('small', 'mudo', 'Nenhum talento escolhido ainda.'));
  p.append(meus);
  // Filtros
  const filtros = el('div', 'linha');
  const busca = el('input'); busca.type = 'search'; busca.placeholder = 'Buscar talento'; busca.value = g._buscaTal || '';
  busca.oninput = () => { g._buscaTal = busca.value; clearTimeout(busca._t); busca._t = setTimeout(() => { desenharGuiaDnd(); const b = document.querySelector('#mf-guia input[type=search]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, 250); };
  const tipo = el('select'); tipo.append(new Option('Todos os tipos', ''));
  for (const t of [...new Set(R.talentos.map((x) => x.tipo))].sort()) tipo.append(new Option(t, t));
  tipo.value = g._tipoTal || ''; tipo.onchange = () => { g._tipoTal = tipo.value; desenharGuiaDnd(); };
  const so = el('label', 'contador'), ck = el('input'); ck.type = 'checkbox'; ck.checked = !!g._soPossiveis; ck.onchange = () => { g._soPossiveis = ck.checked; desenharGuiaDnd(); };
  so.append(ck, el('span', '', 'Só os que posso pegar'));
  filtros.append(busca, tipo, so); p.append(filtros);
  const q = chaveClasse(g._buscaTal || '');
  const op = el('div', 'opcoes');
  for (const t of R.talentos) {
    if (g._tipoTal && t.tipo !== g._tipoTal) continue;
    if (q && !chaveClasse(t.nome + ' ' + t.beneficio).includes(q)) continue;
    const falta = prereqDnd(g, calc, t), ja = temTalento(g, t.id) > 0;
    if (g._soPossiveis && (falta.length || (ja && !t.varias))) continue;
    const b = el('button', 'opcao' + (ja ? ' sel' : '') + (falta.length ? ' bloqueada' : '')); b.type = 'button';
    b.append(el('b', '', t.nome + (t.guerreiro ? ' ⚔️' : '')), el('small', '', t.tipo + (t.prerequisitos ? ' · requer ' + t.prerequisitos : '')), el('small', '', t.beneficio.slice(0, 170) + (t.beneficio.length > 170 ? '…' : '')));
    if (falta.length) b.append(el('small', 'motivo-op', 'Falta: ' + falta.join(', ')));
    if (t.pagina && estado.livro) { const lv = el('small', '', '📖 livro p. ' + t.pagina); lv.style.textDecoration = 'underline'; lv.onclick = (e) => { e.stopPropagation(); abrirLivro(t.pagina); }; b.append(lv); }
    b.onclick = () => {
      if (ja && !t.varias) { g.talentos = g.talentos.filter((x) => x.id !== t.id); return desenharGuiaDnd(); }
      if (g.talentos.length >= calc.talentos) return aviso(`Você já tem os ${calc.talentos} talentos do nível. Tire um antes.`, '', 3000);
      if (falta.length) aviso('Atenção: falta ' + falta.join(', ') + ' (o mestre pode liberar).', '', 3500);
      const tipoEscolha = ESCOLHA_DO_TALENTO[t.id];
      if (tipoEscolha) return escolherParaTalento(t, tipoEscolha);
      g.talentos.push({ id: t.id, escolha: '' }); desenharGuiaDnd();
    };
    op.append(b);
  }
  p.append(op);
}
const nomeDaEscolha = (x) => {
  const tipo = ESCOLHA_DO_TALENTO[x.id];
  if (tipo === 'arma') return (ARMA_DND.get(x.escolha) || {}).nome || x.escolha;
  if (tipo === 'pericia') return ((regrasDnd.pericias.find((p) => p.id === x.escolha)) || {}).nome || x.escolha;
  return x.escolha;
};
/** Talentos que pedem uma arma, perícia ou escola: uma janelinha para escolher. */
function escolherParaTalento(t, tipo) {
  const g = guiaDnd, caixa = el('div', 'escolha-talento');
  const s = el('select');
  if (tipo === 'arma') {
    const lista = t.id === 'usar-armas-exoticas' ? ARMAS_DND.filter((a) => a.grupo === 'exotica') : t.id === 'usar-arma-comum' ? ARMAS_DND.filter((a) => a.grupo === 'comum') : [...(g.armas || []).map((x) => ARMA_DND.get(x.arma)).filter(Boolean), ...ARMAS_DND];
    for (const a of [...new Map(lista.map((a) => [a.id, a])).values()]) s.append(new Option(a.nome, a.id));
  } else if (tipo === 'pericia') for (const pr of regrasDnd.pericias) s.append(new Option(pr.nome, pr.id));
  else for (const e of ESCOLAS_MAGIA) s.append(new Option(e, e));
  const ok = el('button', 'btn', 'Pegar ' + t.nome); ok.type = 'button';
  ok.onclick = () => {
    if (temTalento(g, t.id, s.value)) return aviso('Você já tem esse talento para essa escolha.', '', 2500);
    g.talentos.push({ id: t.id, escolha: s.value }); desenharGuiaDnd();
  };
  const cancelar = el('button', 'btn sec', 'Cancelar'); cancelar.type = 'button'; cancelar.onclick = () => desenharGuiaDnd();
  caixa.append(el('b', '', `${t.nome}: escolha ${tipo === 'arma' ? 'a arma' : tipo === 'pericia' ? 'a perícia' : 'a escola'}`), s, ok, cancelar);
  const alvo = document.querySelector('#mf-guia .guia-passo h3');
  alvo.after(caixa); s.focus();
}

// ---------- Itens e dinheiro ----------

function passoItensDnd(p, calc) {
  const g = guiaDnd;
  tituloPasso(p, 'Itens e dinheiro', `${SEM_PENALIDADE_EQUIP ? "Armas e armadura não pesam (regra da mesa). " : ""}O peso entra na carga (Força ${calc.atr.forca || 10}): até ${calc.limites[0]} kg é leve, até ${calc.limites[1]} kg média, até ${calc.limites[2]} kg pesada. ${SEM_DEBUFF_AUTOMATICO ? 'Regra da mesa: a carga não reduz o deslocamento nem dá penalidade.' : 'Carga média e pesada reduzem o deslocamento, limitam a Destreza na CA e dão penalidade nas perícias.'}`);
  // Moedas
  p.append(el('div', 'rotulo-sec', 'Moedas' + (g.classe && OURO_INICIAL[g.classe] ? ` · ouro inicial do ${CLASSES_DND[g.classe].nome.toLowerCase()}: ${OURO_INICIAL[g.classe]} PO` : '')));
  const mo = el('div', 'form-grade');
  for (const [k, r] of [['pc', 'Cobre (PC)'], ['pp', 'Prata (PP)'], ['po', 'Ouro (PO)'], ['pl', 'Platina (PL)']]) {
    const c = el('label', 'campo'); c.append(document.createTextNode(r));
    const i = el('input'); i.type = 'number'; i.min = 0; i.value = String(g.moedas[k] || 0); i.onchange = () => { g.moedas[k] = Math.max(0, Math.floor(Number(i.value) || 0)); };
    c.append(i); mo.append(c);
  }
  p.append(mo);
  // Itens
  p.append(el('div', 'rotulo-sec', `Itens · ${calc.peso} kg no total (carga ${{ leve: 'leve', media: 'média', pesada: 'pesada', acima: 'ACIMA DO LIMITE' }[calc.carga]})`));
  const lista = el('div', 'itens-lista');
  g.itens.forEach((it, i) => {
    const l = el('div', 'item-linha');
    const n = el('input'); n.type = 'text'; n.maxLength = 60; n.value = it.nome; n.onchange = () => { it.nome = n.value; };
    const q = el('input'); q.type = 'number'; q.min = 0; q.value = String(it.qtd); q.title = 'Quantidade'; q.onchange = () => { it.qtd = Math.max(0, Number(q.value) || 0); desenharGuiaDnd(); };
    const w = el('input'); w.type = 'number'; w.min = 0; w.step = 0.1; w.value = String(it.peso); w.title = 'Peso de cada um (kg)'; w.onchange = () => { it.peso = Math.max(0, Number(w.value) || 0); desenharGuiaDnd(); };
    const x = el('button', 'btn sec', '✕'); x.type = 'button'; x.onclick = () => { g.itens.splice(i, 1); desenharGuiaDnd(); };
    l.append(n, q, w, el('small', '', 'kg'), x); lista.append(l);
  });
  p.append(lista);
  const novo = el('div', 'linha');
  const sug = el('select'); sug.append(new Option('+ Item comum…', ''));
  for (const [nome, peso] of [['Mochila', 1], ['Saco de dormir', 2.5], ['Pederneira', 0], ['Tocha', 0.5], ['Ração de viagem (1 dia)', 0.5], ['Odre', 2], ['Corda de cânhamo (15 m)', 5], ['Corda de seda (15 m)', 2.5], ['Pé de cabra', 2.5], ['Lanterna coberta', 1], ['Óleo (frasco)', 0.5], ['Kit de primeiros socorros', 0.5], ['Ferramentas de ladrão', 0.5], ['Kit de escalada', 2.5], ['Algibeira de componentes', 1], ['Símbolo sagrado de madeira', 0], ['Grimório', 1.5], ['Flechas (20)', 1.5], ['Virotes de besta (10)', 0.5], ['Balas de funda (10)', 2.5], ['Poção de curar ferimentos leves', 0], ['Água benta (frasco)', 0.5]]) sug.append(new Option(nome, nome + '|' + peso));
  sug.onchange = () => { if (!sug.value) return; const [nome, peso] = sug.value.split('|'); const ja = g.itens.find((i) => i.nome === nome); if (ja) ja.qtd++; else g.itens.push({ nome, qtd: 1, peso: Number(peso) }); desenharGuiaDnd(); };
  const livre = el('button', 'btn sec', '+ Outro item'); livre.type = 'button'; livre.onclick = () => { g.itens.push({ nome: 'Item', qtd: 1, peso: 0 }); desenharGuiaDnd(); };
  novo.append(sug, livre); p.append(novo);
}
