// ======================================================================
// Ficha completa do D&D 3.5 durante a sessão: tudo o que está na ficha oficial, com botões de rolar
// (atributos, resistências, iniciativa, agarrar, ataques, dano e perícias) e mudanças rápidas
// (PV, dano não letal, PV temporários, moedas, XP, itens e notas). Também gera a versão para imprimir.
// ======================================================================

let fichaDndDe = null;
/** Guia e cálculos da ficha de um personagem (fichas feitas à mão usam os números salvos). */
function fichaCalculadaDnd(p) {
  const g = novoGuiaDnd(p), f = p.ficha;
  if (!f.guia) {
    g.base = Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, Number(f[a]) || 10]));
    g.classe = Object.keys(CLASSES_DND).find((k) => chaveClasse(CLASSES_DND[k].nome) === chaveClasse(f.classe)) || null;
    g.raca = Object.keys(RACAS_DND).find((k) => chaveClasse(RACAS_DND[k].nome) === chaveClasse(f.raca)) || null;
    if (g.raca) for (const [a, v] of Object.entries(RACAS_DND[g.raca].aj)) g.base[a] -= v;
    g.armadura = 'nenhuma';
  }
  const calc = calcularDnd(g, somarEfeitosDnd(efeitosDaPeca(p.id)));
  if (!f.guia) Object.assign(calc, { pv_max: Number(f.pv_max), ca: Number(f.ca), bba: Number(f.bba), fort: Number(f.fort), ref: Number(f.ref), von: Number(f.von), ini_extra: Number(f.ini_extra) || 0 });
  return { g, calc };
}

/**
 * A peça como a ficha completa a enxerga. NPC ou inimigo com ficha completa (só o mestre recebe): a ficha é a
 * dele (dono "cr:<id>"), com a vida desta cópia; o resto da página continua vendo os números simples em p.ficha.
 */
const pecaComFichaDnd = (p) => (p && p.fichaDnd ? { ...p, ficha: p.fichaDnd, userId: p.donoFicha, npcComFicha: true } : p);

async function abrirFichaDnd(pecaId) {
  const p = pecaComFichaDnd(estado.pecas.find((q) => q.id === pecaId));
  if (!p || !p.ficha || (!p.userId && !p.npcComFicha)) return aviso('Esse personagem ainda não tem ficha.', '', 2500);
  try { await carregarRegrasDnd(); } catch { return; }
  fichaDndDe = p.id;
  desenharFichaDnd();
  $('modal-ficha-dnd').hidden = false;
}
/** Redesenha se a janela estiver aberta (o estado chegou com a ficha mudada). */
function atualizarFichaDnd() { if (!$('modal-ficha-dnd').hidden && fichaDndDe && !$('modal-ficha-dnd').contains(document.activeElement)) desenharFichaDnd(); }

function desenharFichaDnd() {
  const p = pecaComFichaDnd(estado.pecas.find((q) => q.id === fichaDndDe)); if (!p || !p.ficha) return;
  const f = p.ficha, { g, calc } = fichaCalculadaDnd(p), corpo = $('fd-corpo'), dono = p.userId;
  const meu = p.meu || estado.voce.mestre;
  const salvar = (campos) => post('ficha/detalhes', { user: dono, campos }).then(() => aviso('💾 Ficha atualizada.', 'ok', 1500)).catch((e) => aviso(e.message, 'erro'));
  // NPC: as rolagens saem no chat em nome desta peça, e o PV é o desta cópia (não o da ficha).
  const rolar = (txt) => enviar(txt, p.npcComFicha ? p.id : undefined).catch(() => {});
  const mudarPVFicha = (delta) => (p.npcComFicha ? post('peca/pv', { peca: p.id, delta }) : post('ficha/recurso', { user: dono, campo: 'pv_atual', delta })).catch(() => {});
  const md = (a) => modDnd(calc.atr[a] || 10);
  corpo.textContent = '';
  $('fd-titulo').textContent = '📜 ' + f.nome;
  const I = g.identidade;
  $('fd-sub').textContent = [f.raca, `${f.classe} ${f.nivel}`, I.tendencia, I.divindade && 'devoto de ' + I.divindade, I.jogador && 'jogador: ' + I.jogador].filter(Boolean).join(' · ');
  const sec = (titulo, cls) => { const s = el('section', 'fd-sec ' + (cls || '')); s.append(el('h3', '', titulo)); corpo.append(s); return s; };
  secaoEfeitosDnd(corpo, p, g, calc);
  const rolavel = (rot, valor, cmd, extra) => { const b = el('button', 'fd-rol'); b.type = 'button'; b.append(el('span', '', rot), el('b', '', typeof valor === 'number' ? sinal(valor) : valor)); if (extra) b.append(el('small', '', extra)); b.onclick = () => rolar(cmd); return b; };

  // Atributos
  const sA = sec('Atributos', 'fd-atr');
  for (const a of ATRIBUTOS_DND) sA.append(rolavel(NOMES[a] + ' ' + calc.atr[a], md(a), d20(md(a), NOMES[a])));

  // Vida
  const sV = sec('Pontos de vida');
  const pv = el('div', 'fd-pv');
  const caixaPV = (rot, valor, menos, mais) => { const c = el('div', 'contador'); const m = el('button', '', '−'), s = el('button', '', '+'); m.type = s.type = 'button'; m.onclick = menos; s.onclick = mais; m.disabled = s.disabled = !meu; c.append(el('span', '', rot), m, el('b', '', String(valor)), s); return c; };
  pv.append(
    caixaPV(`PV (máx. ${f.pv_max})`, f.pv_atual, () => mudarPVFicha(-1), () => mudarPVFicha(1)),
    caixaPV('Dano não letal', g.naoLetal, () => salvar({ naoLetal: Math.max(0, g.naoLetal - 1) }), () => salvar({ naoLetal: g.naoLetal + 1 })),
    caixaPV('PV temporários', g.pvTemp, () => salvar({ pvTemp: Math.max(0, g.pvTemp - 1) }), () => salvar({ pvTemp: g.pvTemp + 1 })),
  );
  sV.append(pv);
  const estadoPV = Number(f.pv_atual) <= -10 ? '☠️ Morto' : Number(f.pv_atual) < 0 ? '💀 Morrendo (perde 1 PV por rodada até estabilizar)' : Number(f.pv_atual) === 0 ? '😵 Incapacitado' : g.naoLetal >= Number(f.pv_atual) ? '😵 Inconsciente pelo dano não letal' : '';
  if (estadoPV) sV.append(el('p', 'fd-alerta', estadoPV));

  // Defesa
  const sD = sec('Defesa');
  const P = calc.partesCA;
  const partes = [['armadura', P.armadura], ['escudo', P.escudo], ['Des', P.destreza], ['tamanho', P.tamanho], ['natural', P.natural], ['deflexão', P.deflexao], ['monge', P.monge], ['outros', P.outros]].filter(([, v]) => v).map(([n, v]) => `${sinal(v)} ${n}`).join(' ');
  const ca = el('div', 'fd-ca');
  for (const [rot, v] of [['CA', calc.ca], ['Toque', calc.caToque], ['Surpreso', calc.caSurpresa]]) { const c = el('div', 'cx'); c.append(el('b', '', String(v)), el('small', '', rot)); ca.append(c); }
  sD.append(ca, el('small', 'mudo', '10 ' + partes + (temTalento(g, 'esquiva') ? ' · Esquiva: +1 contra um oponente' : '')));
  const linhaD = el('div', 'fd-linha');
  linhaD.append(rolavel('Iniciativa', md('destreza') + calc.ini_extra, d20(md('destreza') + calc.ini_extra, 'Iniciativa')));
  linhaD.append(el('span', 'fd-info', `Deslocamento ${String(calc.desloc).replace('.', ',')} m`));
  if (g.rd) linhaD.append(el('span', 'fd-info', 'RD ' + g.rd));
  const rdBarb = calc.habilidades.find((h) => h.k === 'rd' && g.classe === 'barbaro'); if (rdBarb && !g.rd) linhaD.append(el('span', 'fd-info', rdBarb.t));
  const rm = g.rm || (g.classe === 'monge' && calc.nivel >= 13 ? 10 + calc.nivel : 0); if (rm) linhaD.append(el('span', 'fd-info', 'RM ' + rm));
  sD.append(linhaD);

  // Resistências
  const sR = sec('Testes de resistência', 'fd-atr');
  for (const [k, a] of [['fort', 'constituicao'], ['ref', 'destreza'], ['von', 'sabedoria']]) sR.append(rolavel(NOMES[k], Number(calc[k]) + md(a), d20(Number(calc[k]) + md(a), NOMES[k]), `base ${calc[k]} ${sinal(md(a))}`));

  // Ataques
  const sAt = sec('Ataques');
  const linhaAt = el('div', 'fd-linha');
  linhaAt.append(rolavel('Ataque base', calc.bba, d20(calc.bba, 'Ataque base')), rolavel('Agarrar', calc.agarrar, d20(calc.agarrar, 'Agarrar')));
  sAt.append(linhaAt);
  if (!calc.ataques.length) sAt.append(el('p', 'mudo', 'Nenhuma arma na ficha. Adicione no passo Armadura e armas.'));
  for (const a of calc.ataques) {
    const l = el('div', 'fd-arma');
    l.append(el('b', '', a.nome), el('small', '', [a.perto ? 'corpo a corpo' : 'à distância', a.distancia ? `incremento ${a.distancia} m` : '', a.tipo, `decisivo ${a.decisivo}`, a.sabe ? '' : 'sem proficiência (−4)', a.notas].filter(Boolean).join(' · ')));
    const bt = el('div', 'fd-linha');
    bt.append(rolavel('Ataque', a.sequencia, d20(a.atq, 'Ataque · ' + a.nome)));
    if (a.dadoDano !== '—') bt.append(rolavel('Dano', a.dano, `/r ${a.dadoDano}${a.danoMod ? sinal(a.danoMod) : ''}${/^\d+d\d+/.test(a.extra) ? '+' + /^\d+d\d+/.exec(a.extra)[0] : ''} # Dano · ${a.nome}`));
    if (p.meu && selecionada && selecionada !== p.id) {
      const alvo = estado.pecas.find((q) => q.id === selecionada);
      if (alvo) { const at = el('button', 'btn', '⚔️ Atacar ' + alvo.nome); at.type = 'button'; at.onclick = () => abrirAtaqueDnd(a.id); bt.append(at); }
    }
    l.append(bt); sAt.append(l);
  }

  // Perícias
  const sP = sec('Perícias' + (calc.penalidade ? ` · penalidade de armadura ${calc.penalidade}` : ''));
  const grade = el('div', 'fd-pericias');
  for (const pr of regrasDnd.pericias) {
    const t = calc.periciasTotais[pr.id]; if (!t) continue;
    const classe = ehDeClasse(g, pr.id);
    if (!t.usavel) continue;
    const b = rolavel((classe ? '★ ' : '') + pr.nome, t.total, d20(t.total, pr.nome), t.grad ? `${t.grad} grad.` : '');
    b.classList.add(t.grad ? 'tem' : 'sem');
    grade.append(b);
  }
  sP.append(grade, el('small', 'mudo', '★ perícia de classe · só aparecem as que dá para usar (as "só treinada" precisam de graduação)'));

  // Talentos e habilidades
  const sT = sec('Talentos');
  if (!g.talentos.length) sT.append(el('p', 'mudo', 'Nenhum talento.'));
  for (const x of g.talentos) {
    const t = regrasDnd.talentos.find((y) => y.id === x.id);
    const d = el('details', 'fd-tal'); d.append(el('summary', '', (t ? t.nome : x.id) + (x.escolha ? ` (${nomeDaEscolha(x)})` : '')));
    if (t) { d.append(el('p', '', t.beneficio)); if (t.pagina && estado.livro) { const lv = el('button', 'btn sec', '📖 p. ' + t.pagina); lv.type = 'button'; lv.onclick = () => abrirLivro(t.pagina); d.append(lv); } }
    sT.append(d);
  }
  const sH = sec('Habilidades de classe e raça');
  const ul = el('ul', 'fd-hab');
  for (const h of calc.habilidades) ul.append(el('li', '', `${h.t} (${h.n}º)`));
  if (g.raca) for (const t of RACAS_DND[g.raca].tracos) ul.append(el('li', 'raca', t));
  if (g.classe === 'clerigo' && g.dominios.length) for (const id of g.dominios) { const d = regrasDnd.dominios.find((x) => x.id === id); if (d) ul.append(el('li', '', `Domínio ${d.nome}: ${d.poder.slice(0, 200)}`)); }
  sH.append(ul);
  if (CONJURADORES_DND.includes(g.classe)) {
    const atr = regrasDnd.atributoMagia[g.classe], tb = tabelaMagiasDnd(g.classe, calc.nivel, calc.atr[atr] || 10);
    const cds = tb.porDia.map((v, m) => (v === null ? null : `${m === 0 ? 'T' : m + 'º'}: ${v}/dia, CD ${10 + m + md(atr)}`)).filter(Boolean).join(' · ');
    const sM = sec('Magias');
    sM.append(el('p', '', cds || 'Ainda não conjura.'));
    if (calc.falha) sM.append(el('p', 'fd-alerta', `Falha de magia arcana pela armadura: ${calc.falha}%`));
    if (dono === estado.voce.id || estado.voce.mestre) { const b = el('button', 'btn', '✨ Abrir as magias'); b.type = 'button'; b.onclick = () => abrirGrimorio(dono); sM.append(b); }
  }

  // Equipamento e dinheiro
  const sE = sec(`Equipamento · ${calc.peso} kg (carga ${{ leve: 'leve', media: 'média', pesada: 'pesada', acima: 'acima do limite!' }[calc.carga]}; limites ${calc.limites.join(' / ')} kg)`);
  const arm = ARMADURAS_DND[g.armadura || 'nenhuma'], esc = ESCUDOS_DND[g.escudo || 'nenhum'];
  sE.append(el('p', '', `${arm.nome}${arm.bonus ? ' (+' + arm.bonus + ')' : ''} · ${esc.nome}${esc.bonus ? ' (+' + esc.bonus + ')' : ''}`));
  const itens = el('div', 'itens-lista');
  g.itens.forEach((it, i) => {
    const l = el('div', 'item-linha'); l.append(el('span', '', it.nome), el('small', '', `${(it.qtd * it.peso).toLocaleString('pt-BR')} kg`));
    const m = el('button', 'btn sec', '−'), s = el('button', 'btn sec', '+'); m.type = s.type = 'button'; m.disabled = s.disabled = !meu;
    m.onclick = () => { const lista = g.itens.map((x) => ({ ...x })); lista[i].qtd = Math.max(0, lista[i].qtd - 1); salvar({ itens: lista.filter((x) => x.qtd > 0) }); };
    s.onclick = () => { const lista = g.itens.map((x) => ({ ...x })); lista[i].qtd++; salvar({ itens: lista }); };
    l.append(m, el('b', '', '×' + it.qtd), s); itens.append(l);
  });
  if (meu) {
    const novo = el('div', 'linha'), n = el('input'); n.type = 'text'; n.placeholder = 'Novo item (ex.: Corda 15 m)'; n.maxLength = 60;
    const w = el('input'); w.type = 'number'; w.min = 0; w.step = 0.1; w.placeholder = 'kg'; w.style.width = '70px'; w.style.flex = 'none';
    const ok = el('button', 'btn sec', '+ Pegar'); ok.type = 'button'; ok.onclick = () => { if (n.value.trim()) salvar({ itens: [...g.itens, { nome: n.value.trim(), qtd: 1, peso: Number(w.value) || 0 }] }); };
    novo.append(n, w, ok); itens.append(novo);
  }
  sE.append(itens);
  const sDin = sec('Dinheiro e experiência');
  const din = el('div', 'form-grade');
  for (const [k, r] of [['pc', 'PC'], ['pp', 'PP'], ['po', 'PO'], ['pl', 'PL']]) {
    const c = el('label', 'campo'); c.append(document.createTextNode(r));
    const i = el('input'); i.type = 'number'; i.min = 0; i.value = String(g.moedas[k] || 0); i.disabled = !meu;
    i.onchange = () => salvar({ moedas: { ...g.moedas, [k]: Math.max(0, Math.floor(Number(i.value) || 0)) } });
    c.append(i); din.append(c);
  }
  const cx = el('label', 'campo'); cx.append(document.createTextNode('XP' + (calc.xpProximo ? ` (próximo: ${calc.xpProximo.toLocaleString('pt-BR')})` : '')));
  const ix = el('input'); ix.type = 'number'; ix.min = 0; ix.value = String(g.xp || 0); ix.disabled = !meu; ix.onchange = () => salvar({ xp: Math.max(0, Number(ix.value) || 0) });
  cx.append(ix); din.append(cx);
  sDin.append(din);
  if (calc.xpProximo && g.xp >= calc.xpProximo) sDin.append(el('p', 'fd-alerta', `🎉 XP suficiente para o nível ${calc.nivel + 1}: use ⬆️ Subir de nível.`));

  // Quem é e notas
  const sQ = sec('Quem é');
  sQ.append(el('p', '', [I.idade && I.idade + ' anos', I.sexo, I.altura, I.peso, I.olhos && 'olhos ' + I.olhos, I.cabelo && 'cabelo ' + I.cabelo, I.pele && 'pele ' + I.pele].filter(Boolean).join(' · ') || '—'));
  sQ.append(el('p', '', 'Idiomas: ' + (I.idiomas || (g.raca ? IDIOMAS_RACA[g.raca] : 'Comum'))));
  const ta = el('textarea'); ta.rows = 3; ta.maxLength = 2000; ta.value = g.notas || ''; ta.placeholder = 'Notas, história, outras habilidades'; ta.disabled = !meu;
  ta.onchange = () => salvar({ notas: ta.value });
  sQ.append(ta);
  $('fd-imprimir').onclick = () => imprimirFichaDnd(p);
}

/** A ficha inteira numa página para imprimir ou salvar em PDF. */
function imprimirFichaDnd(p) {
  const f = p.ficha, { g, calc } = fichaCalculadaDnd(p), w = open('', '_blank');
  if (!w) return aviso('O navegador bloqueou a janela: libere os pop-ups deste site.', 'erro');
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const md = (a) => modDnd(calc.atr[a] || 10), I = g.identidade;
  const linhaTab = (cols) => '<tr>' + cols.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>';
  const pericias = regrasDnd.pericias.map((pr) => { const t = calc.periciasTotais[pr.id]; return linhaTab([(ehDeClasse(g, pr.id) ? '★ ' : '') + pr.nome + (pr.treinada ? ' •' : ''), NOMES[pr.atributo].slice(0, 3), t.grad || '', sinal(t.total)]); }).join('');
  const ataques = calc.ataques.map((a) => linhaTab([a.nome, a.sequencia, a.dano, a.decisivo, a.distancia ? a.distancia + ' m' : '—', a.tipo])).join('');
  const talentos = g.talentos.map((x) => { const t = regrasDnd.talentos.find((y) => y.id === x.id); return `<li><b>${esc(t ? t.nome : x.id)}${x.escolha ? ' (' + esc(nomeDaEscolha(x)) + ')' : ''}</b>${t ? ' — ' + esc(t.beneficio.slice(0, 140)) : ''}</li>`; }).join('');
  const habilidades = [...calc.habilidades.map((h) => h.t), ...(g.raca ? RACAS_DND[g.raca].tracos : [])].map((t) => `<li>${esc(t)}</li>`).join('');
  const itens = g.itens.map((i) => linhaTab([i.nome, i.qtd, (i.qtd * i.peso).toLocaleString('pt-BR') + ' kg'])).join('');
  const P = calc.partesCA;
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(f.nome)}</title><style>
  @page { size: A4; margin: 12mm; } body { font-family: Georgia, serif; color: #2b1a08; background: #fbf4e2; margin: 0; padding: 20px; font-size: 12.5px; }
  h1 { margin: 0; font-size: 26px; } .sub { color: #7a5218; font-style: italic; margin: 2px 0 10px; }
  h2 { font-size: 12.5px; text-transform: uppercase; letter-spacing: .1em; border-bottom: 2px solid #b8862f; margin: 10px 0 5px; padding-bottom: 2px; }
  .g { display: grid; gap: 8px; } .g6 { grid-template-columns: repeat(6, 1fr); } .g3 { grid-template-columns: repeat(3, 1fr); } .g2 { grid-template-columns: 1fr 1fr; }
  .bx { border: 2px solid #b8862f; border-radius: 8px; text-align: center; padding: 5px; } .bx b { display: block; font-size: 20px; } .bx span { font-size: 10px; text-transform: uppercase; }
  table { border-collapse: collapse; width: 100%; } td { border-bottom: 1px solid #e0cfa8; padding: 2px 4px; } ul { margin: 0; padding-left: 16px; }
  .cols { columns: 2; column-gap: 14px; } .nao-imprime { position: fixed; top: 10px; right: 10px; padding: 8px 14px; font: 700 13px Georgia; background: #d9a441; border: 1px solid #7a5218; border-radius: 8px; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } .nao-imprime { display: none; } }
</style></head><body><button class="nao-imprime" onclick="print()">🖨️ Imprimir / salvar PDF</button>
<h1>${esc(f.nome)}</h1><div class="sub">${esc([f.raca, f.classe + ' ' + f.nivel, I.tendencia, I.divindade, I.jogador && 'Jogador: ' + I.jogador].filter(Boolean).join(' · '))}<br>${esc([I.idade && I.idade + ' anos', I.sexo, I.altura, I.peso, I.olhos && 'olhos ' + I.olhos, I.cabelo && 'cabelo ' + I.cabelo, I.pele && 'pele ' + I.pele].filter(Boolean).join(' · '))}</div>
<div class="g g6">${ATRIBUTOS_DND.map((a) => `<div class="bx"><b>${calc.atr[a]} (${sinal(md(a))})</b><span>${NOMES[a]}</span></div>`).join('')}</div>
<div class="g g2"><div><h2>Combate</h2><div class="g g3">
  <div class="bx"><b>${esc(f.pv_atual)} / ${esc(f.pv_max)}</b><span>PV</span></div><div class="bx"><b>${calc.ca}</b><span>CA</span></div><div class="bx"><b>${calc.caToque} / ${calc.caSurpresa}</b><span>Toque / Surpreso</span></div>
  <div class="bx"><b>${sinal(md('destreza') + calc.ini_extra)}</b><span>Iniciativa</span></div><div class="bx"><b>${sinal(calc.bba)}</b><span>Ataque base</span></div><div class="bx"><b>${sinal(calc.agarrar)}</b><span>Agarrar</span></div></div>
  <p>CA: 10 ${esc([['arm.', P.armadura], ['esc.', P.escudo], ['Des', P.destreza], ['tam.', P.tamanho], ['nat.', P.natural], ['defl.', P.deflexao], ['monge', P.monge], ['outros', P.outros]].filter(([, v]) => v).map(([n, v]) => sinal(v) + ' ' + n).join(' '))}
  · Deslocamento ${String(calc.desloc).replace('.', ',')} m${g.rd ? ' · RD ' + esc(g.rd) : ''}${g.rm ? ' · RM ' + g.rm : ''} · Dano não letal: ${g.naoLetal}</p>
  <h2>Resistências</h2><div class="g g3">${[['fort', 'constituicao'], ['ref', 'destreza'], ['von', 'sabedoria']].map(([k, a]) => `<div class="bx"><b>${sinal(Number(calc[k]) + md(a))}</b><span>${NOMES[k]}</span></div>`).join('')}</div>
  <h2>Ataques</h2><table>${ataques || '<tr><td>—</td></tr>'}</table>
  <h2>Talentos</h2><ul>${talentos || '<li>—</li>'}</ul>
  <h2>Habilidades</h2><ul>${habilidades || '<li>—</li>'}</ul></div>
<div><h2>Perícias${calc.penalidade ? ' (penalidade de armadura ' + calc.penalidade + ')' : ''}</h2><table>${pericias}</table><small>★ de classe · • só treinada</small></div></div>
<h2>Equipamento · ${calc.peso} kg (carga ${calc.carga}; leve até ${calc.limites[0]} kg)</h2>
<p>${esc(ARMADURAS_DND[g.armadura || 'nenhuma'].nome)} · ${esc(ESCUDOS_DND[g.escudo || 'nenhum'].nome)}${calc.falha ? ' · falha arcana ' + calc.falha + '%' : ''}</p><table class="cols">${itens}</table>
<p><b>Moedas:</b> ${g.moedas.pl} PL · ${g.moedas.po} PO · ${g.moedas.pp} PP · ${g.moedas.pc} PC · <b>XP:</b> ${g.xp}${calc.xpProximo ? ' (próximo nível: ' + calc.xpProximo + ')' : ''} · <b>Idiomas:</b> ${esc(I.idiomas || (g.raca ? IDIOMAS_RACA[g.raca] : 'Comum'))}</p>
${g.notas ? `<h2>Notas</h2><p>${esc(g.notas).replace(/\n/g, '<br>')}</p>` : ''}
<p style="text-align:center;color:#9a7a4a;font-size:10px">${esc(estado.campanha.nome)} · D&D 3.5 · tirada do mapa da Taverna em ${new Date().toLocaleDateString('pt-BR')}</p></body></html>`);
  w.document.close();
}
