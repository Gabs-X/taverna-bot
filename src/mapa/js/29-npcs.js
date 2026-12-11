// ======================================================================
// NPCs e inimigos do mestre: o tipo de cada um (aliado, comerciante, chefe...), a ficha completa de D&D
// (igual à de um jogador, feita no mesmo criador guiado), a "Minha biblioteca" que vale em todas as
// campanhas do mestre e os NPCs prontos, que já chegam com ficha.
// ======================================================================

const CATEGORIAS_NPC = {
  npc: [['aliado', '🤝 Aliado'], ['comerciante', '💰 Comerciante'], ['informante', '🕵️ Informante'], ['autoridade', '👑 Autoridade'], ['religioso', '⛪ Religioso'], ['arcano', '🔮 Arcano'], ['plebeu', '🧑‍🌾 Plebeu'], ['misterioso', '❓ Misterioso']],
  inimigo: [['capanga', '🗡️ Capanga'], ['soldado', '🛡️ Soldado'], ['elite', '⚔️ Elite'], ['chefe', '💀 Chefe'], ['monstro', '🐉 Monstro'], ['morto-vivo', '🧟 Morto-vivo'], ['conjurador', '🔥 Conjurador']],
};
const ROTULO_CATEGORIA = new Map([...CATEGORIAS_NPC.npc, ...CATEGORIAS_NPC.inimigo]);
function rotuloCategoria(k) { return ROTULO_CATEGORIA.get(k) || ''; }

/** No editor: a lista de tipos acompanha o NPC/Inimigo escolhido. */
function ligarCategoria(form) {
  const t = form.elements.tipo, s = form.elements.categoria; if (!t || !s) return;
  const encher = () => {
    const atual = s.value; s.textContent = '';
    s.append(new Option('— sem tipo —', ''));
    for (const [v, n] of CATEGORIAS_NPC[t.value === 'inimigo' ? 'inimigo' : 'npc']) s.append(new Option(n, v));
    s.value = [...s.options].some((o) => o.value === atual) ? atual : '';
  };
  t.addEventListener('change', encher); encher();
}

// ---------- Ficha completa no editor da biblioteca ----------

/** Campos que, com ficha completa, vêm dela (o servidor recalcula ao salvar a ficha). */
const CAMPOS_DA_FICHA = ['pv_max', 'defesa', 'ataque', 'dano', 'iniciativa'];
function desenharFichaDoEditor() {
  const caixa = $('mc-ficha'), cr = criaturaEditada, form = $('mc-form');
  const dnd = estado.campanha.sistema === 'dnd';
  caixa.textContent = '';
  const f = cr && cr.fichaDnd;
  for (const k of CAMPOS_DA_FICHA) { const i = form.elements[k]; if (i) { i.disabled = !!f; i.title = f ? 'Vem da ficha completa' : ''; } }
  if (dnd) {
    if (f) caixa.append(el('p', '', `📜 Ficha completa: ${f.raca ? f.raca + ' · ' : ''}${f.classe} ${f.nivel} · PV ${f.pv_max} · CA ${f.ca}. PV, CA, ataque, dano e iniciativa vêm dela.`));
    else caixa.append(el('p', 'mudo', 'Sem ficha completa: usa só os números acima. Com ficha, ele fica igual a um jogador (atributos, perícias, armas, magias) e ataca com as armas da ficha.'));
    const linha = el('div', 'linha');
    const abrir = el('button', 'btn', f ? '📜 Editar a ficha completa' : '📜 Criar ficha completa'); abrir.type = 'button';
    abrir.onclick = () => abrirFichaDaCriatura().catch((e) => aviso(e.message || String(e), 'erro'));
    linha.append(abrir);
    if (f) {
      const tirar = el('button', 'btn sec', 'Tirar a ficha'); tirar.type = 'button';
      tirar.onclick = () => {
        if (!tirar.dataset.armado) { tirar.dataset.armado = '1'; tirar.textContent = 'Clique de novo para tirar'; setTimeout(() => { delete tirar.dataset.armado; tirar.textContent = 'Tirar a ficha'; }, 4000); return; }
        post('criatura/ficha/tirar', { id: cr.id }).then(() => { cr.fichaDnd = null; desenharFichaDoEditor(); aviso('A ficha completa saiu; ficam os números simples.', 'ok'); }).catch(() => {});
      };
      linha.append(tirar);
    }
    caixa.append(linha);
  }
  if (cr) {
    const g = el('div', 'linha');
    const guardar = el('button', 'btn sec', '📚 Guardar na minha biblioteca'); guardar.type = 'button';
    guardar.title = 'Leva este personagem (com ficha e imagem) para usar em qualquer campanha sua';
    guardar.onclick = () => post('npcs/guardar', { id: cr.id }).then((r) => aviso(r.atualizado ? `📚 ${cr.nome} foi atualizado na sua biblioteca.` : `📚 ${cr.nome} está na sua biblioteca.`, 'ok')).catch(() => {});
    g.append(guardar); caixa.append(g);
  }
  caixa.hidden = !caixa.children.length;
}

/** Abre o criador guiado para a criatura do editor; uma criatura nova é salva antes. */
async function abrirFichaDaCriatura() {
  let cr = criaturaEditada;
  if (!cr) {
    const dados = lerCampos($('mc-form'), camposCriatura());
    if (!dados.nome) return aviso('Dê um nome antes de criar a ficha.', 'erro', 3000);
    const r = await post('criatura', dados);
    if (imagemCriatura) await post('criatura/imagem?id=' + r.id, undefined, { headers: { 'Content-Type': 'application/octet-stream' }, body: imagemCriatura });
    cr = { id: r.id, nome: dados.nome, tipo: dados.tipo, avatar: null, fichaDnd: null };
  }
  $('modal-criatura').hidden = true;
  await abrirFichaGuiadaDnd(false, cr);
}

// ---------- NPCs prontos (D&D 3.5) ----------
// Atributos já com a raça e os aumentos de nível (como na ficha de papel). O sistema só tem as classes de
// jogador, então os NPCs usam guerreiro, ladino, clérigo...

const NPCS_PRONTOS = [
  { nome: 'Guarda da cidade', tipo: 'npc', categoria: 'autoridade', raca: 'humano', classe: 'guerreiro', nivel: 1, tendencia: 'Leal e Neutro',
    atr: [15, 13, 14, 10, 12, 8], armadura: 'cota-malha', escudo: 'pesado', armas: [['espada-longa'], ['besta-leve']],
    talentos: [['foco-em-arma', 'espada-longa'], ['prontidao'], ['vitalidade']], pericias: { escalar: 4, intimidacao: 4, observar: 2 }, po: 8,
    notas: 'Vigia portões e ruas. Pede documentos, aceita uma moeda para olhar para o outro lado (às vezes).' },
  { nome: 'Capitão da guarda', tipo: 'npc', categoria: 'autoridade', raca: 'humano', classe: 'guerreiro', nivel: 6, tendencia: 'Leal e Neutro',
    atr: [16, 12, 14, 10, 12, 13], armadura: 'meia-armadura', escudo: 'pesado', armas: [['espada-longa', 1], ['besta-pesada']],
    talentos: [['foco-em-arma', 'espada-longa'], ['especializacao-em-arma', 'espada-longa'], ['ataque-poderoso'], ['trespassar'], ['iniciativa-aprimorada'], ['reflexos-de-combate'], ['lideranca'], ['vontade-de-ferro']],
    pericias: { intimidacao: 9, escalar: 6, cavalgar: 6, saltar: 6 }, po: 60, notas: 'Comanda a guarnição. Honesto, mas cansado da política da cidade.' },
  { nome: 'Bandido', tipo: 'inimigo', categoria: 'capanga', raca: 'humano', classe: 'ladino', nivel: 1, tendencia: 'Caótico e Neutro',
    atr: [12, 15, 12, 10, 10, 8], armadura: 'couro-batido', armas: [['espada-curta'], ['arco-curto']],
    talentos: [['iniciativa-aprimorada'], ['esquiva']], pericias: { 'esconder-se': 4, furtividade: 4, observar: 4, ouvir: 4, 'abrir-fechaduras': 4, blefar: 4, intimidacao: 4, escalar: 4, acrobacia: 4 }, po: 6,
    notas: 'Ataca em bando na estrada. Foge quando metade do grupo cai.' },
  { nome: 'Líder bandido', tipo: 'inimigo', categoria: 'elite', raca: 'humano', classe: 'guerreiro', nivel: 4, tendencia: 'Neutro e Mau',
    atr: [16, 14, 14, 10, 10, 12], armadura: 'camisao', escudo: 'leve', armas: [['cimitarra'], ['arco-curto']],
    talentos: [['foco-em-arma', 'cimitarra'], ['especializacao-em-arma', 'cimitarra'], ['ataque-poderoso'], ['trespassar'], ['iniciativa-aprimorada'], ['esquiva']],
    pericias: { intimidacao: 7, escalar: 7, cavalgar: 7 }, po: 90, notas: 'Manda nos bandidos pelo medo. Negocia se estiver perdendo.' },
  { nome: 'Sacerdote do templo', tipo: 'npc', categoria: 'religioso', raca: 'humano', classe: 'clerigo', nivel: 3, tendencia: 'Neutro e Bom',
    atr: [12, 8, 12, 10, 16, 13], armadura: 'cota-malha', escudo: 'pesado', armas: [['maca-pesada']], dominios: ['bem', 'cura'],
    talentos: [['vontade-de-ferro'], ['magias-em-combate'], ['expulsao-adicional']], pericias: { concentracao: 6, cura: 6, 'conhecimento-religiao': 6 }, po: 25,
    itens: [['Símbolo sagrado de prata'], ['Poção de curar ferimentos leves', 2]], notas: 'Cura por doação ao templo. Sabe os boatos de quem se confessa.' },
  { nome: 'Mago da corte', tipo: 'npc', categoria: 'arcano', raca: 'humano', classe: 'mago', nivel: 5, tendencia: 'Leal e Neutro',
    atr: [8, 14, 12, 17, 12, 10], armadura: 'nenhuma', armas: [['bordao'], ['besta-leve']],
    talentos: [['foco-em-magia', 'Evocação'], ['magias-em-combate'], ['iniciativa-aprimorada'], ['criar-varinha']],
    pericias: { concentracao: 8, 'conhecimento-arcano': 8, 'identificar-magia': 8, 'decifrar-escrita': 8, 'conhecimento-historia': 8, 'conhecimento-nobreza-e-realeza': 8 },
    conhecidas: ['misseis-magicos', 'escudo-arcano', 'armadura-arcana', 'sono', 'maos-flamejantes', 'identificacao', 'raio-ardente', 'invisibilidade', 'teia', 'nublar', 'bola-de-fogo', 'relampago', 'dissipar-magia', 'lentidao'],
    po: 150, notas: 'Conselheiro do senhor local. Paga bem por livros e componentes raros.' },
  { nome: 'Assassino', tipo: 'inimigo', categoria: 'elite', raca: 'humano', classe: 'ladino', nivel: 5, tendencia: 'Neutro e Mau',
    atr: [12, 18, 12, 14, 10, 10], armadura: 'couro-batido', armas: [['espada-curta', 1], ['besta-leve'], ['adaga']],
    talentos: [['acuidade-com-arma'], ['iniciativa-aprimorada'], ['esquiva']],
    pericias: { 'esconder-se': 8, furtividade: 8, observar: 8, ouvir: 8, 'abrir-fechaduras': 8, 'operar-mecanismo': 8, procurar: 8, acrobacia: 8, blefar: 8, disfarces: 8, escalar: 8 }, po: 120,
    notas: 'Ataque furtivo +3d6. Prefere atacar desprevenidos e sumir nas sombras.' },
  { nome: 'Cultista', tipo: 'inimigo', categoria: 'conjurador', raca: 'humano', classe: 'clerigo', nivel: 2, tendencia: 'Caótico e Mau',
    atr: [10, 12, 12, 10, 15, 12], armadura: 'brunea', escudo: 'leve', armas: [['maca-leve'], ['adaga']], dominios: ['mal', 'morte'],
    talentos: [['magias-em-combate'], ['vontade-de-ferro']], pericias: { concentracao: 5, 'conhecimento-religiao': 5, blefar: 2, cura: 1 }, po: 15,
    notas: 'Serve a um deus sombrio. Em grupo, um puxa a magia enquanto os outros protegem.' },
  { nome: 'Guerreiro meio-orc', tipo: 'inimigo', categoria: 'soldado', raca: 'meioorc', classe: 'barbaro', nivel: 2, tendencia: 'Caótico e Neutro',
    atr: [17, 13, 14, 6, 10, 6], armadura: 'peles', armas: [['machado-grande'], ['azagaia']],
    talentos: [['ataque-poderoso']], pericias: { intimidacao: 5, sobrevivencia: 5 }, po: 10, notas: 'Entra em Fúria no primeiro golpe. Não recua.' },
  { nome: 'Comerciante', tipo: 'npc', categoria: 'comerciante', raca: 'humano', classe: 'ladino', nivel: 2, tendencia: 'Neutro',
    atr: [10, 12, 10, 14, 12, 14], armadura: 'nenhuma', armas: [['adaga']],
    talentos: [['negociador'], ['persuasivo']],
    pericias: { avaliacao: 5, blefar: 5, diplomacia: 5, 'sentir-motivacao': 5, 'obter-informacao': 5, falsificacao: 5, 'decifrar-escrita': 5, observar: 5, ouvir: 5, procurar: 5, oficios: 5 }, po: 120,
    notas: 'Compra barato e vende caro. Tem um primo para tudo.' },
  { nome: 'Campeão anão', tipo: 'inimigo', categoria: 'chefe', raca: 'anao', classe: 'guerreiro', nivel: 8, tendencia: 'Leal e Mau',
    atr: [18, 12, 18, 10, 12, 6], armadura: 'meia-armadura', escudo: 'pesado', armas: [['machado-de-guerra-anao', 1], ['machado-de-arremesso']],
    talentos: [['foco-em-arma', 'machado-de-guerra-anao'], ['especializacao-em-arma', 'machado-de-guerra-anao'], ['foco-em-arma-maior', 'machado-de-guerra-anao'], ['ataque-poderoso'], ['trespassar'], ['vitalidade'], ['duro-de-matar'], ['reflexos-de-combate']],
    pericias: { intimidacao: 11, escalar: 11 }, po: 400, notas: 'Senhor de guerra de um clã exilado. Desafia o mais forte do grupo para um duelo.' },
];

/** A ficha guiada de um NPC pronto (o mesmo formato que o criador guiado monta). */
function guiaDoPronto(n) {
  const g = novoGuiaDnd(null);
  Object.assign(g, {
    raca: n.raca, classe: n.classe, metodo: 'valores', base: Object.fromEntries(ATRIBUTOS_DND.map((a, i) => [a, n.atr[i]])),
    armadura: n.armadura, escudo: n.escudo || 'nenhum', nome: n.nome, nivel: n.nivel, pericias: { ...n.pericias },
    talentos: n.talentos.map(([id, escolha]) => ({ id, escolha: escolha || '' })),
    armas: n.armas.map(([arma, bonus]) => ({ arma, bonus: bonus || 0, obra: false, nome: '', notas: '' })),
    itens: (n.itens || []).map(([nome, qtd]) => ({ nome, qtd: qtd || 1, peso: 0 })),
    dominios: n.dominios || [], conhecidas: n.conhecidas || [], notas: n.notas || '',
  });
  g.moedas.po = n.po || 0;
  g.identidade.tendencia = n.tendencia || '';
  return g;
}

/** Põe um NPC pronto na biblioteca da campanha, já com a ficha completa. */
async function trazerPronto(n) {
  await carregarRegrasDnd();
  const g = guiaDoPronto(n), calc = calcularDnd(g);
  const r = await post('criatura', { tipo: n.tipo, categoria: n.categoria, nome: n.nome, tamanho: 1, pv_max: calc.pv_max, defesa: calc.ca, iniciativa: calc.ini_extra, notas: n.notas || '' });
  await salvarFichaDeNpc(r.id, g, calc);
  return { nome: n.nome };
}

// ---------- Janela "Biblioteca de NPCs": os guardados do mestre e os prontos ----------

let abaNpcs = 'meus';
async function abrirBibliotecaNpcs(aba) {
  if (aba) abaNpcs = aba;
  if (estado.campanha.sistema !== 'dnd' && abaNpcs === 'prontos') abaNpcs = 'meus';
  $('modal-npcs').hidden = false;
  await desenharBibliotecaNpcs();
}
for (const b of $('npcs-abas').children) b.onclick = () => abrirBibliotecaNpcs(b.dataset.a);

async function desenharBibliotecaNpcs() {
  const dnd = estado.campanha.sistema === 'dnd';
  for (const b of $('npcs-abas').children) { b.classList.toggle('on', b.dataset.a === abaNpcs); b.hidden = b.dataset.a === 'prontos' && !dnd; }
  const caixa = $('npcs-lista'); caixa.textContent = '';
  const item = (nome, tipo, categoria, resumo, avatar, botoes) => {
    const d = el('div', 'lib-item'); d.style.cursor = 'default';
    const av = el('div', 'avatar'); pintarAvatar(av, nome, avatar, tipo === 'inimigo' ? '#d63c4f' : null);
    const info = el('div', 'info'), nm = el('div', 'nome', nome);
    nm.append(el('span', 'tag' + (tipo === 'inimigo' ? ' inimigo' : ''), tipo === 'inimigo' ? 'inimigo' : 'NPC'));
    if (categoria) nm.append(el('span', 'tag cat', rotuloCategoria(categoria)));
    info.append(nm, el('small', '', resumo)); d.append(av, info, ...botoes); caixa.append(d);
  };
  const botao = (texto, titulo, acao, cls = 'btn sec') => {
    const b = el('button', cls, texto); b.type = 'button'; b.title = titulo;
    b.onclick = async () => { b.disabled = true; try { await acao(); } catch (e) { aviso(e.message || String(e), 'erro'); } finally { b.disabled = false; } };
    return b;
  };
  if (abaNpcs === 'prontos') {
    caixa.append(el('p', 'mudo', 'Prontos para usar, com ficha completa de D&D 3.5 (atributos, armas, perícias, talentos e magias). Ao trazer, ele entra na biblioteca desta campanha e você pode mudar o que quiser.'));
    for (const n of NPCS_PRONTOS) {
      const resumo = `${RACAS_DND[n.raca].nome} · ${CLASSES_DND[n.classe].nome} ${n.nivel} · ${n.notas}`;
      item(n.nome, n.tipo, n.categoria, resumo, null, [botao('+ Trazer', 'Pôr na biblioteca desta campanha, com a ficha', async () => { const r = await trazerPronto(n); aviso(`📜 ${r.nome} está na biblioteca, com ficha completa.`, 'ok'); })]);
    }
    return;
  }
  let lista = [];
  try { lista = (await pegar('npcs/biblioteca')).lista; } catch { return; }
  if (!lista.length) {
    caixa.append(el('p', 'mudo', 'Vazia. No ✏️ de um NPC ou inimigo da campanha, use 📚 Guardar na minha biblioteca: ele fica disponível em todas as suas campanhas' + (dnd ? ', com a ficha completa.' : '.')));
    return;
  }
  caixa.append(el('p', 'mudo', 'Os seus NPCs e inimigos, de todas as campanhas deste sistema.'));
  for (const g of lista) {
    const apagar = botao('🗑️', 'Apagar da sua biblioteca (a campanha não muda)', async () => {
      if (!apagar.dataset.armado) { apagar.dataset.armado = '1'; apagar.textContent = 'Apagar?'; setTimeout(() => { delete apagar.dataset.armado; apagar.textContent = '🗑️'; }, 4000); return; }
      await post('npcs/apagar', { id: g.id }); await desenharBibliotecaNpcs();
    });
    item(g.nome, g.tipo, g.categoria, (g.temFicha ? '📜 ' : '') + (g.resumo || 'sem números'), g.avatar, [
      botao('+ Trazer', 'Pôr na biblioteca desta campanha', async () => { const r = await post('npcs/trazer', { id: g.id }); aviso(`${r.nome} está na biblioteca da campanha.`, 'ok'); }),
      apagar,
    ]);
  }
}
$('abrir-npcs').onclick = () => abrirBibliotecaNpcs();
