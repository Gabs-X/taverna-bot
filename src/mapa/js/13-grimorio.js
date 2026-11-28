// ======================================================================
// Grimório do D&D 3.5: magias por dia, preparar (mago, clérigo, druida, paladino, ranger),
// conjurar (sai no chat com o resumo e a página do livro) e recuperar no descanso.
// Bardo e feiticeiro conjuram na hora as que conhecem, gastando os espaços do dia.
// ======================================================================

const ehConjuradorDnd = (f) => {
  if (!f) return false;
  let c = ''; try { c = JSON.parse(f.guia || '{}').classe || ''; } catch {}
  return CONJURADORES_DND.includes(c || chaveClasse(f.classe));
};
let grimorioDe = null, grimorioDados = null;

async function abrirGrimorio(user) {
  grimorioDe = user || estado.voce.id;
  $('modal-magias').hidden = false;
  $('mg-corpo').textContent = 'Abrindo o grimório…';
  try { await carregarRegrasDnd(); } catch { return; }
  await recarregarGrimorio();
}
async function recarregarGrimorio() {
  try { grimorioDados = await pegar('magias/de/' + grimorioDe); } catch (e) { $('mg-corpo').textContent = e.message; return; }
  desenharGrimorio();
}
const acaoMagia = (rota, corpo) => post(rota, { user: grimorioDe, ...corpo }).then(recarregarGrimorio).catch((e) => aviso(e.message, 'erro'));
const rotuloNivel = (m) => (m === 0 ? 'Truques' : m + 'º nível');

/** Cartão de uma magia: nome, resumo e a ficha técnica escondida, com o atalho para a página do livro. */
function cartaoMagia(x, extra, acoes) {
  const d = el('div', 'bes magia');
  const cab = el('div', 'cab'); cab.append(el('b', '', x ? x.nome : '?'));
  if (extra) cab.append(el('span', 'tag', extra));
  const box = el('div', 'acoes'); for (const a of acoes || []) box.append(a); cab.append(box);
  d.append(cab);
  if (!x) return d;
  if (x.resumo) d.append(el('div', 'num', x.resumo));
  const det = el('details'); det.append(el('summary', '', [x.escola, x.alcance && 'alcance ' + x.alcance].filter(Boolean).join(' · ') || 'Detalhes'));
  for (const [r, v] of [['Componentes', x.componentes], ['Tempo de execução', x.tempo], ['Alcance', x.alcance], ['Alvo / área', x.alvo], ['Duração', x.duracao], ['Teste de resistência', x.resistencia], ['Resistência à magia', x.rm]]) if (v) det.append(el('p', '', r + ': ' + v));
  if (x.pagina) {
    const lv = el('button', 'btn sec', '📖 Ler no livro (p. ' + x.pagina + ')'); lv.type = 'button';
    lv.onclick = () => (estado.livro ? abrirLivro(x.pagina) : aviso('O mestre ainda não pôs o livro de regras na mesa.', '', 3000));
    det.append(lv);
  }
  d.append(det);
  return d;
}
const botaoMg = (txt, f, cls = 'btn sec', titulo) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = f; if (titulo) b.title = titulo; return b; };

function desenharGrimorio() {
  const G = grimorioDados, R = regrasDnd, corpo = $('mg-corpo'); corpo.textContent = '';
  const p = estado.pecas.find((q) => q.userId === grimorioDe);
  $('mg-titulo').textContent = '✨ Magias' + (p ? ' · ' + p.nome : '');
  const nomeClasse = { bardo: 'Bardo', clerigo: 'Clérigo', druida: 'Druida', feiticeiro: 'Feiticeiro', mago: 'Mago', paladino: 'Paladino', ranger: 'Ranger' }[G.classe];
  $('mg-sub').textContent = `${nomeClasse} ${G.nivel} · ${NOMES[G.atributo]} ${G.valorAtributo} · ` + (G.espontaneo ? 'conjura na hora as que conhece' : 'prepara as magias depois de descansar');
  if (!R.temMagias) { corpo.append(el('p', 'mudo', 'O catálogo de magias do livro ainda não está no servidor (dados/magias/dnd.json).')); return; }
  if (G.nivelMaximo < 0) { corpo.append(el('p', 'mudo', 'Seu personagem começa a conjurar no 4º nível.')); return; }
  const q = chaveClasse($('mg-busca').value), passa = (x) => !q || chaveClasse(x.nome + ' ' + x.resumo).includes(q);
  const mg = (id) => R.magiaPorId.get(id);
  const doDominio = (x) => G.dominios.map((d) => x.dominios[d]).filter((n) => n !== undefined);
  for (let m = 0; m <= G.nivelMaximo; m++) {
    const porDia = G.porDia[m]; if (porDia === null) continue;
    const sec = el('section', 'mg-nivel');
    const usadas = G.espontaneo ? G.linhas.filter((l) => l.tipo === 'gasta' && l.nivel === m).length : G.linhas.filter((l) => l.tipo === 'preparada' && l.nivel === m && l.usada).length;
    const cab = el('div', 'mg-cab'); cab.append(el('h3', '', rotuloNivel(m)));
    const pips = el('span', 'pips'); for (let i = 0; i < porDia; i++) pips.append(el('span', 'pip' + (i < usadas ? ' gasto' : '')));
    cab.append(pips, el('small', '', `${porDia - usadas} de ${porDia} por dia` + (porDia === 0 ? ' (precisa de ' + NOMES[G.atributo] + ' ' + (10 + m) + ' ou mais)' : '')));
    sec.append(cab);
    if (G.espontaneo) {
      const conhecidas = G.linhas.filter((l) => l.tipo === 'conhecida' && l.nivel === m);
      if (!conhecidas.length) sec.append(el('div', 'mudo', 'Nenhuma magia conhecida deste nível. Escolha na ficha (✏️ Ficha e foto → Magias).'));
      for (const l of conhecidas) { const x = mg(l.magia); if (x && !passa(x)) continue; sec.append(cartaoMagia(x, '', [botaoMg('✨ Conjurar', () => acaoMagia('magias/conjurar', { magia: l.magia, nivel: m }), 'btn', 'Gasta um espaço de ' + rotuloNivel(m))])); }
    } else {
      for (const l of G.linhas.filter((x) => x.tipo === 'preparada' && x.nivel === m)) {
        const x = mg(l.magia);
        const acoes = l.usada ? [el('span', 'tag', 'lançada')] : [botaoMg('✨ Conjurar', () => acaoMagia('magias/conjurar', { id: l.id }), 'btn')];
        acoes.push(botaoMg('✕', () => acaoMagia('magias/tirar', { id: l.id }), 'btn sec', 'Tirar do espaço'));
        sec.append(cartaoMagia(x, x && x.classes[G.classe] !== m ? `de ${rotuloNivel(x.classes[G.classe])}` : '', acoes));
      }
      const livres = porDia - G.linhas.filter((x) => x.tipo === 'preparada' && x.nivel === m).length;
      if (livres > 0) {
        // Mago: só o que está no grimório (truques todos); os outros: a lista inteira da classe.
        const noGrimorio = new Set(G.linhas.filter((l) => l.tipo === 'conhecida').map((l) => l.magia));
        const opcoes = R.magias.filter((x) => x.classes[G.classe] !== undefined && x.classes[G.classe] <= m && (G.classe !== 'mago' || x.classes.mago === 0 || noGrimorio.has(x.id)));
        sec.append(seletorMagia(`Preparar (${livres} espaço${livres === 1 ? '' : 's'} livre${livres === 1 ? '' : 's'})`, opcoes, (id) => acaoMagia('magias/preparar', { magia: id, nivel: m })));
      }
      if (G.classe === 'clerigo' && m >= 1) {
        const dom = G.linhas.find((x) => x.tipo === 'dominio' && x.nivel === m);
        if (dom) {
          const x = mg(dom.magia), acoes = dom.usada ? [el('span', 'tag', 'lançada')] : [botaoMg('✨ Conjurar', () => acaoMagia('magias/conjurar', { id: dom.id }), 'btn')];
          acoes.push(botaoMg('✕', () => acaoMagia('magias/tirar', { id: dom.id }), 'btn sec'));
          sec.append(cartaoMagia(x, '⛪ domínio', acoes));
        } else if (G.dominios.length) {
          const opcoes = R.magias.filter((x) => doDominio(x).some((n) => n <= m));
          sec.append(seletorMagia('⛪ Espaço de domínio', opcoes, (id) => acaoMagia('magias/preparar', { magia: id, nivel: m, dominio: true })));
        } else sec.append(el('div', 'mudo', 'Escolha os 2 domínios na ficha para usar o espaço extra.'));
      }
    }
    if (q && !sec.querySelector('.magia') && !sec.querySelector('select')) continue;
    corpo.append(sec);
  }
  if (G.classe === 'mago') {
    const n = G.linhas.filter((l) => l.tipo === 'conhecida').length;
    corpo.append(el('p', 'mudo', `📕 ${n} magias no grimório (além dos truques). Para escrever mais, abra a ficha → Magias.`));
  }
}
/** Uma lista para escolher magia (com busca pelo nome), mais o botão de preparar. */
function seletorMagia(rotulo, opcoes, escolher) {
  const linha = el('div', 'linha mg-preparar');
  const s = el('select'); s.append(new Option(rotulo + '…', ''));
  const R = regrasDnd, nivelDe = (x) => x.classes[grimorioDados.classe] ?? Math.min(...grimorioDados.dominios.map((d) => x.dominios[d]).filter((n) => n !== undefined));
  for (const x of [...opcoes].sort((a, b) => nivelDe(b) - nivelDe(a) || a.nome.localeCompare(b.nome))) s.append(new Option(`${x.nome} (${nivelDe(x) === 0 ? 'truque' : nivelDe(x) + 'º'})`, x.id));
  const ver = el('div');
  s.onchange = () => { ver.textContent = ''; const x = R.magiaPorId.get(s.value); if (x) ver.append(cartaoMagia(x, '', [botaoMg('📌 Preparar', () => escolher(x.id), 'btn')])); };
  linha.append(s); const caixa = el('div'); caixa.append(linha, ver);
  return caixa;
}
$('mg-busca').addEventListener('input', () => { if (grimorioDados) desenharGrimorio(); });
$('mg-recuperar').onclick = () => acaoMagia('magias/recuperar', {}).then(() => aviso('🌙 Magias do dia recuperadas.', 'ok', 2500));
