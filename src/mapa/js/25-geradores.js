// ======================================================================
// Geradores do mestre: nome de NPC (por raça), nome de taverna, tesouro
// por ND (valor por encontro do Livro do Mestre 3.5) e encontro aleatório
// por terreno (usa o bestiário). Tudo rola aqui na tela do mestre; o
// resultado pode ir para o chat ou para a área de transferência.
// ======================================================================

/** ["a", "a", "b"] → "2× a, b" */
const agrupar = (l) => Object.entries(l.reduce((m, n) => ((m[n] = (m[n] || 0) + 1), m), {})).map(([n, q]) => (q > 1 ? `${q}× ${n}` : n)).join(', ');
const sortear = (l) => l[Math.floor(Math.random() * l.length)];
const rolarDado = (n, f) => { let t = 0; for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.random() * f); return t; };

const NOMES_NPC = {
  humano: { m: ['Aldric', 'Bram', 'Cedric', 'Doran', 'Edmund', 'Falk', 'Gareth', 'Horst', 'Ivo', 'Jorah', 'Kael', 'Lothar', 'Merek', 'Osric', 'Roderic', 'Tobias', 'Ulric', 'Wendel'],
    f: ['Adela', 'Brienne', 'Celia', 'Dalia', 'Elsbeth', 'Freya', 'Gisela', 'Helena', 'Isolda', 'Joana', 'Liesel', 'Marta', 'Nadia', 'Odila', 'Rosamund', 'Selma', 'Tilda', 'Vera'],
    s: ['Ferreira', 'Moleiro', 'do Vale', 'Corvo', 'Pedregal', 'Barba-Ruiva', 'da Ponte', 'Trigueiro', 'Almeida', 'Lobato', 'Cardoso', 'Salgueiro'] },
  anao: { m: ['Balin', 'Dorgrim', 'Durak', 'Gimrak', 'Harbek', 'Korgan', 'Morgrim', 'Rurik', 'Thordak', 'Ulfgar', 'Vondal', 'Brottor'],
    f: ['Amber', 'Bardryn', 'Dagnal', 'Eldeth', 'Gunnloda', 'Helja', 'Kathra', 'Mardred', 'Riswynn', 'Torbera', 'Vistra', 'Hlin'],
    s: ['Martelo-de-Ferro', 'Barba-de-Pedra', 'Quebra-Rocha', 'Forjafunda', 'Escudo-de-Bronze', 'Punho-de-Ouro', 'Machado-Rubro', 'Pedra-Funda'] },
  elfo: { m: ['Adran', 'Aelar', 'Beiro', 'Carric', 'Erevan', 'Galinndan', 'Ivellios', 'Laucian', 'Mindartis', 'Paelias', 'Quarion', 'Thamior'],
    f: ['Adrie', 'Birel', 'Caelynn', 'Enna', 'Keyleth', 'Lia', 'Meriele', 'Naivara', 'Quelenna', 'Sariel', 'Shava', 'Valanthe'],
    s: ['Folha-de-Prata', 'Brisa-da-Lua', 'Canção-do-Rio', 'Galho-Dourado', 'Estrela-da-Manhã', 'Orvalho', 'Sombra-do-Carvalho', 'Asa-de-Garça'] },
  halfling: { m: ['Alton', 'Cade', 'Corrin', 'Eldon', 'Garret', 'Lyle', 'Merric', 'Milo', 'Osborn', 'Perrin', 'Reed', 'Wellby'],
    f: ['Andry', 'Bree', 'Callie', 'Cora', 'Euphemia', 'Jillian', 'Kithri', 'Lavinia', 'Merla', 'Nedda', 'Seraphina', 'Verna'],
    s: ['Pé-Leve', 'Bom-Barril', 'Folha-Alta', 'Colina-Verde', 'Torta-Quente', 'Ramo-Baixo', 'Fundo-do-Poço', 'Chá-de-Menta'] },
  gnomo: { m: ['Alston', 'Boddynock', 'Brocc', 'Dimble', 'Eldon', 'Fonkin', 'Gimble', 'Glim', 'Jebeddo', 'Orryn', 'Roondar', 'Zook'],
    f: ['Bimpnottin', 'Breena', 'Carlin', 'Donella', 'Ellyjobell', 'Lorilla', 'Nissa', 'Nyx', 'Orla', 'Roywyn', 'Tana', 'Zanna'],
    s: ['Engrenagem', 'Faísca', 'Parafuso-Torto', 'Lente-Fina', 'Gira-Gira', 'Mola-Solta', 'Pavio-Curto', 'Bússola'] },
  meioorc: { m: ['Dench', 'Feng', 'Gell', 'Henk', 'Holg', 'Imsh', 'Keth', 'Krusk', 'Mhurren', 'Ront', 'Shump', 'Thokk'],
    f: ['Baggi', 'Emen', 'Engong', 'Kansif', 'Myev', 'Neega', 'Ovak', 'Ownka', 'Shautha', 'Sutha', 'Vola', 'Yevelda'],
    s: ['Dente-Partido', 'Osso-Duro', 'Queixo-de-Ferro', 'Cicatriz', 'Uivo-Rouco', 'Punho-Pesado'] },
};
const RACAS_NPC = { humano: 'Humano', anao: 'Anão', elfo: 'Elfo', halfling: 'Halfling', gnomo: 'Gnomo', meioorc: 'Meio-orc' };
// [masculino, feminino]
const OFICIOS_NPC = [['ferreiro', 'ferreira'], ['taverneiro', 'taverneira'], ['guarda', 'guarda'], ['mercador', 'mercadora'], ['sacerdote', 'sacerdotisa'], ['caçador', 'caçadora'], ['barqueiro', 'barqueira'], ['alquimista', 'alquimista'], ['mendigo', 'mendiga'], ['nobre falido', 'nobre falida'], ['escriba', 'escriba'], ['curandeiro', 'curandeira'], ['contrabandista', 'contrabandista'], ['bardo itinerante', 'barda itinerante'], ['fazendeiro', 'fazendeira'], ['mercenário aposentado', 'mercenária aposentada']];
const JEITOS_NPC = [['desconfiado', 'desconfiada'], ['falante demais', 'falante demais'], ['muito educado', 'muito educada'], ['mal-humorado', 'mal-humorada'], ['supersticioso', 'supersticiosa'], ['ganancioso', 'gananciosa'], ['medroso', 'medrosa'], ['curioso', 'curiosa'], ['bêbado', 'bêbada'], ['orgulhoso', 'orgulhosa'], ['gentil', 'gentil'], ['cheio de segredos', 'cheia de segredos'], ['esquecido', 'esquecida'], ['nervoso', 'nervosa']];

function gerarNpc(raca, sexo) {
  const r = raca === 'qualquer' ? sortear(Object.keys(NOMES_NPC)) : raca, s = sexo === 'qualquer' ? sortear(['m', 'f']) : sexo, n = NOMES_NPC[r];
  return `${sortear(n[s])} ${sortear(n.s)} · ${RACAS_NPC[r]}${s === 'f' ? 'a' : ''}`.replace('Anãoa', 'Anã').replace('Humanoa', 'Humana').replace('Elfoa', 'Elfa').replace('Gnomoa', 'Gnoma').replace('Halflinga', 'Halfling').replace('Meio-orca', 'Meio-orc')
    + `, ${sortear(OFICIOS_NPC)[s === 'f' ? 1 : 0]}, ${sortear(JEITOS_NPC)[s === 'f' ? 1 : 0]}`;
}

const TAV_A = ['O Javali', 'O Dragão', 'A Caneca', 'O Pônei', 'A Sereia', 'O Corvo', 'O Barril', 'A Lanterna', 'O Grifo', 'A Raposa', 'O Machado', 'A Coruja', 'O Cavaleiro', 'A Bruxa', 'O Goblin', 'A Estrela'];
const TAV_B = { o: ['Dourado', 'Bêbado', 'Risonho', 'Manco', 'Adormecido', 'de Prata', 'Sem Cabeça', 'Faminto', 'Vermelho', 'Furioso', 'Dançante', 'Afogado'],
  a: ['Dourada', 'Bêbada', 'Risonha', 'Manca', 'Adormecida', 'de Prata', 'Sem Cabeça', 'Faminta', 'Vermelha', 'Furiosa', 'Dançante', 'Afogada'] };
const TAV_DONO = ['um anão rabugento', 'uma viúva que sabe de tudo', 'dois irmãos que vivem brigando', 'um ex-aventureiro de perna de pau', 'uma halfling que cozinha divinamente', 'um meio-orc gentil', 'um bardo endividado', 'uma elfa de poucas palavras'];
const TAV_ESPECIAL = ['ensopado de cordeiro', 'cerveja escura de cogumelo', 'hidromel com especiarias', 'torta de rim', 'vinho élfico aguado', 'peixe defumado', 'aguardente que queima a garganta', 'pão preto com queijo de cabra'];
function gerarTaverna() {
  const a = sortear(TAV_A), b = sortear(TAV_B[a.startsWith('A ') ? 'a' : 'o']);
  return `🍺 ${a} ${b}: dono(a) ${sortear(TAV_DONO)}; a especialidade é ${sortear(TAV_ESPECIAL)}. Quarto: ${rolarDado(1, 4) + 1} pp a noite.`;
}

// Valor médio de tesouro por encontro (Livro do Mestre 3.5, tabela 3-3), em peças de ouro.
const TESOURO_ND = [0, 300, 600, 900, 1200, 1600, 2000, 2600, 3400, 4500, 5800, 7500, 9800, 13000, 17000, 22000, 28000, 36000, 47000, 61000, 80000];
const GEMAS = [[10, ['ágata', 'quartzo azul', 'hematita', 'obsidiana']], [50, ['jaspe', 'ônix', 'citrino', 'pedra-da-lua']], [100, ['âmbar', 'ametista', 'granada', 'jade', 'pérola']],
  [500, ['água-marinha', 'topázio', 'pérola negra']], [1000, ['esmeralda', 'opala de fogo', 'safira azul']], [5000, ['diamante', 'rubi', 'jacinto']]];
const ARTES = ['cálice de prata com relevos', 'estatueta de marfim', 'tapeçaria bordada a ouro', 'coroa de cobre com pedrinhas', 'adaga cerimonial cravejada', 'pintura de um nobre esquecido', 'bracelete de ouro', 'ídolo de jade', 'caixa de música anã'];
const ITENS_MAGICOS = [[50, 'Poção de Curar Ferimentos Leves'], [150, 'Pergaminho de magia de 1º nível'], [300, 'Poção de Curar Ferimentos Moderados'], [750, 'Óleo de Arma Mágica'],
  [1000, 'Anel de Escalada'], [2000, 'Manto de Resistência +1'], [2000, 'Anel de Proteção +1'], [2300, 'Arma +1 (à escolha)'], [4000, 'Amuleto de Armadura Natural +1'],
  [4000, 'Manopla do Poder do Ogro +2'], [4000, 'Luvas de Destreza +2'], [8000, 'Anel de Proteção +2'], [8300, 'Arma +2 (à escolha)'], [16000, 'Cinto de Força de Gigante +4'], [18000, 'Arma +3 (à escolha)']];

function gerarTesouro(nd) {
  const total = TESOURO_ND[Math.max(1, Math.min(20, nd))] * (0.5 + Math.random()); // ± metade, como na tabela rolada
  const partes = [];
  let resto = total;
  // Moedas: mais ou menos metade do valor.
  const moedas = Math.round(total * (0.35 + Math.random() * 0.3));
  resto -= moedas;
  const po = Math.floor(moedas), pp = rolarDado(2, 10) * Math.max(1, nd) * 10;
  partes.push(`💰 ${po.toLocaleString('pt-BR')} po e ${pp} pp`);
  // Gemas e objetos de arte com parte do resto.
  const brilhos = [];
  let paraGemas = resto * (0.3 + Math.random() * 0.4);
  for (let g = 0; g < 8 && paraGemas > 10; g++) {
    if (Math.random() < 0.65) { const faixa = [...GEMAS].reverse().find(([v]) => v <= paraGemas) || GEMAS[0]; const v = Math.round(faixa[0] * (0.8 + Math.random() * 0.8)); brilhos.push(`${sortear(faixa[1])} (${v} po)`); paraGemas -= v; resto -= v; }
    else { const v = Math.min(Math.round(paraGemas), rolarDado(2, 6) * 10 * Math.max(1, Math.round(nd / 2))); brilhos.push(`${sortear(ARTES)} (${v} po)`); paraGemas -= v; resto -= v; }
  }
  if (brilhos.length) partes.push('💎 ' + brilhos.join(', '));
  // Itens mágicos com o que sobrou.
  const itens = [];
  for (let g = 0; g < 4 && resto >= 50; g++) {
    const cabem = ITENS_MAGICOS.filter(([v]) => v <= resto);
    if (!cabem.length) break;
    const [v, nome] = sortear(cabem.slice(-6)); itens.push(nome); resto -= v;
  }
  if (itens.length) partes.push('✨ ' + agrupar(itens));
  return { texto: partes.join(' · '), valor: Math.round(total) };
}

// ---------- Painel ----------
function mostrarGerado(texto, cabecalho) {
  const caixa = $('ger-saida');
  const item = el('div', 'ger-item');
  const t = el('div', 'ger-texto', texto);
  const copiar = el('button', 'mini', '📋'); copiar.title = 'Copiar';
  copiar.onclick = () => navigator.clipboard.writeText(texto).then(() => aviso('Copiado.', 'ok', 1200)).catch(() => {});
  const chat = el('button', 'mini', '💬'); chat.title = 'Mandar para o chat da mesa';
  chat.onclick = () => enviar((cabecalho ? cabecalho + ' ' : '') + texto).catch((e) => aviso(e.message, 'erro'));
  item.append(t, copiar, chat);
  caixa.prepend(item);
  while (caixa.children.length > 12) caixa.lastChild.remove();
}
$('ger-npc').onclick = () => { const n = Number($('ger-npc-qtd').value) || 1; for (let i = 0; i < n; i++) mostrarGerado(gerarNpc($('ger-raca').value, $('ger-sexo').value), '🎭'); };
$('ger-taverna').onclick = () => mostrarGerado(gerarTaverna());
$('ger-tesouro').onclick = () => { const nd = Number($('ger-nd').value) || 1, t = gerarTesouro(nd); mostrarGerado(`${t.texto} (≈ ${t.valor.toLocaleString('pt-BR')} po, ND ${nd})`, '🪙 Tesouro:'); };
$('ger-encontro').onclick = () => {
  const pjs = estado.pecas.filter((p) => p.userId && p.tipo === 'jogador').length || 4;
  const niveis = estado.pecas.filter((p) => p.userId && p.ficha).map((p) => Number(p.ficha.nivel) || 1);
  const nivel = niveis.length ? Math.round(niveis.reduce((a, b) => a + b, 0) / niveis.length) : 1;
  post('bestiario/encontro', { pjs, nivel, terreno: $('ger-terreno').value, nomes: true })
    .then((r) => {
      const nomes = agrupar(r.nomes || []);
      mostrarGerado(`⚔️ ${$('ger-terreno').selectedOptions[0].textContent}: ${nomes || 'nada encontrado'} (NE ${r.ne < 1 ? '1/' + Math.round(1 / r.ne) : String(r.ne).replace('.', ',')}, ${r.dificuldade} para ${r.pjs} PJs de nível ${r.nivel})`);
      ultimoEncontroGerado = r.ids || [];
      $('ger-por').hidden = !ultimoEncontroGerado.length;
    }).catch((e) => aviso(e.message, 'erro'));
};
let ultimoEncontroGerado = [];
$('ger-por').onclick = () => {
  const c = centroDaTela();
  post('bestiario/colocar-encontro', { ids: ultimoEncontroGerado, x: c.x, y: c.y }).then(() => aviso('Encontro no mapa.', 'ok', 2000)).catch((e) => aviso(e.message, 'erro'));
};
