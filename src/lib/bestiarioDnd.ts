// Bestiário e encontros do D&D 3.5.
// Os monstros são do SRD 3.5 (conteúdo aberto da OGL), com nomes do Livro dos Monstros em português.
// O encontro segue o Livro do Mestre: o Nível de Encontro (NE) de um grupo de monstros sai da soma do
// "poder" de cada um (dois monstros de ND x valem um de ND x+2) e é comparado ao nível médio do grupo.

export const CATEGORIAS_DND = ['Humanoide', 'Animal', 'Morto-vivo', 'Besta mágica', 'Gigante', 'Aberração', 'Limo', 'Inseto', 'Humanoide monstruoso', 'Dragão', 'NPC'] as const;
export type CategoriaDnd = (typeof CATEGORIAS_DND)[number];
export type TamanhoDnd = 'Mínimo' | 'Diminuto' | 'Miúdo' | 'Pequeno' | 'Médio' | 'Grande' | 'Enorme' | 'Imenso' | 'Colossal';

export type MonstroDnd = {
  id: string;
  nome: string;
  nd: number; // Nível de Desafio (frações como 0.25, 0.5)
  categoria: CategoriaDnd | string;
  tamanho: TamanhoDnd;
  dv: string; // dados de vida (ex.: 2d8+2)
  pv: number;
  ca: number;
  iniciativa: number;
  ataque: number;
  arma: string;
  dano: string; // rolagem (ex.: 1d8+2)
  deslocamento: string;
  especiais: string[];
  descricao: string;
};

const m = (
  nome: string, nd: number, categoria: CategoriaDnd, tamanho: TamanhoDnd, dv: string, pv: number, ca: number, iniciativa: number,
  ataque: number, arma: string, dano: string, deslocamento: string, especiais: string[], descricao: string,
): MonstroDnd => ({ id: idDe(nome), nome, nd, categoria, tamanho, dv, pv, ca, iniciativa, ataque, arma, dano, deslocamento, especiais, descricao });

const idDe = (nome: string) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const BESTIARIO_DND: MonstroDnd[] = [
  m('Kobold', 0.25, 'Humanoide', 'Pequeno', '1d8', 4, 15, 1, 1, 'Lança', '1d6-1', '9 m', ['Visão no escuro 18 m', 'Sensibilidade à luz (−1 sob luz forte)'], 'Pequeno réptil covarde que ataca em bando e arma armadilhas.'),
  m('Goblin', 0.33, 'Humanoide', 'Pequeno', '1d8+1', 5, 15, 1, 2, 'Maça-estrela', '1d6', '9 m', ['Visão no escuro 18 m'], 'Saqueador miúdo e cruel; prefere emboscadas e números.'),
  m('Rato atroz', 0.33, 'Animal', 'Pequeno', '1d8+1', 5, 15, 3, 4, 'Mordida', '1d4', '12 m, escalar 6 m', ['Doença (febre do esgoto, Fort CD 11)', 'Faro'], 'Rato do tamanho de um cão, vive em esgotos e masmorras.'),
  m('Esqueleto humano', 0.33, 'Morto-vivo', 'Médio', '1d12', 6, 15, 5, 1, 'Cimitarra', '1d6+1', '9 m', ['Redução de dano 5/concussão', 'Imunidade a frio', 'Traços de morto-vivo'], 'Ossos animados por magia profana; obedece sem pensar.'),
  m('Orc', 0.5, 'Humanoide', 'Médio', '1d8+1', 5, 13, 0, 4, 'Falchion', '2d4+4', '9 m', ['Visão no escuro 18 m', 'Sensibilidade à luz (−1 sob luz forte)'], 'Guerreiro brutal que vive para a pilhagem.'),
  m('Hobgoblin', 0.5, 'Humanoide', 'Médio', '1d8+2', 6, 15, 1, 2, 'Espada longa', '1d8+1', '9 m', ['Visão no escuro 18 m'], 'Goblinoide disciplinado que luta em formação militar.'),
  m('Zumbi humano', 0.5, 'Morto-vivo', 'Médio', '2d12+3', 16, 11, -1, 2, 'Pancada', '1d6+1', '9 m', ['Redução de dano 5/cortante', 'Só ações simples (uma ação por rodada)', 'Traços de morto-vivo'], 'Cadáver lento e incansável.'),
  m('Bandido', 0.5, 'NPC', 'Médio', '1d8+1', 5, 14, 1, 2, 'Espada curta', '1d6+1', '9 m', ['Combatente 1 (NPC comum)'], 'Salteador de estrada; foge quando a luta vira.'),
  m('Lobo', 1, 'Animal', 'Médio', '2d8+4', 13, 14, 2, 3, 'Mordida', '1d6+1', '15 m', ['Imobilizar (derruba quem morde, sem ataque de oportunidade)', 'Faro'], 'Caça em matilha e cerca a presa.'),
  m('Gnoll', 1, 'Humanoide', 'Médio', '2d8+2', 11, 15, 0, 3, 'Machado de batalha', '1d8+2', '9 m', ['Visão no escuro 18 m'], 'Hiena humanoide que vive de caçadas e saques.'),
  m('Carniçal', 1, 'Morto-vivo', 'Médio', '2d12', 13, 14, 2, 2, 'Mordida', '1d6+1', '9 m', ['Paralisia (1d4+1 rodadas, Fort CD 12; elfos imunes)', 'Garras +0 (1d3)', 'Resistência à expulsão +2'], 'Devorador de cadáveres que espreita cemitérios.'),
  m('Homem-lagarto', 1, 'Humanoide', 'Médio', '2d8+2', 11, 15, 0, 2, 'Garra', '1d4+1', '9 m, nadar 4,5 m', ['Prender a respiração'], 'Caçador dos pântanos, territorial e prático.'),
  m('Aranha monstruosa média', 1, 'Inseto', 'Médio', '2d8+2', 11, 14, 3, 4, 'Mordida', '1d6', '9 m, escalar 6 m', ['Veneno (1d4 For, Fort CD 12)', 'Teia'], 'Aranha do tamanho de um homem que tece armadilhas.'),
  m('Guarda da cidade', 1, 'NPC', 'Médio', '2d8+4', 13, 16, 0, 4, 'Alabarda', '1d10+3', '6 m', ['Combatente 2 (NPC comum)', 'Alcance com a alabarda'], 'Miliciano treinado da guarda local.'),
  m('Bugbear', 2, 'Humanoide', 'Médio', '3d8+3', 16, 17, 1, 5, 'Maça-estrela', '1d8+2', '9 m', ['Visão no escuro 18 m', '+4 em Furtividade'], 'O maior dos goblinoides; ataca de surpresa.'),
  m('Worg', 2, 'Besta mágica', 'Médio', '4d10+8', 30, 14, 2, 7, 'Mordida', '1d6+4', '15 m', ['Imobilizar', 'Fala goblin e worg', 'Faro'], 'Lobo maligno e inteligente, montaria de goblins.'),
  m('Leopardo', 2, 'Animal', 'Médio', '3d8+6', 19, 15, 4, 6, 'Mordida', '1d6+3', '12 m, escalar 6 m', ['Bote (ataque total ao investir)', 'Agarrar aprimorado', 'Rasgar 1d3+1'], 'Felino que salta das árvores sobre a presa.'),
  m('Cultista', 2, 'NPC', 'Médio', '3d6', 10, 12, 1, 1, 'Adaga', '1d4', '9 m', ['Adepto 3: magias (curar ferimentos leves, causar medo, sono)'], 'Devoto de um culto proibido.'),
  m('Ogro', 3, 'Gigante', 'Grande', '4d8+11', 29, 16, -1, 8, 'Clava grande', '2d8+7', '9 m', ['Alcance 3 m', 'Visão no escuro 18 m'], 'Gigante estúpido e faminto.'),
  m('Sombra', 3, 'Morto-vivo', 'Médio', '3d12', 19, 13, 2, 3, 'Toque incorpóreo', '1d6', '9 m, voo 12 m', ['O toque tira 1d6 de Força', 'Incorpóreo (50% de falha contra ataques)', 'Quem morre vira sombra'], 'Silhueta viva que suga a força dos vivos.'),
  m('Monstro da ferrugem', 3, 'Aberração', 'Médio', '5d8+5', 27, 18, 3, 3, 'Toque das antenas', '0', '12 m', ['Ferrugem: metal tocado se desfaz', 'Faro de metal'], 'Devora metal; o terror de quem usa armadura.'),
  m('Cubo gelatinoso', 3, 'Limo', 'Grande', '4d10+32', 54, 3, -5, 1, 'Pancada', '1d6+1d6', '4,5 m', ['Ácido 1d6', 'Engolfar', 'Paralisia (3d6 rodadas, Fort CD 20)', 'Transparente (difícil de ver)'], 'Bloco de geleia que limpa os corredores das masmorras.'),
  m('Ankheg', 3, 'Besta mágica', 'Grande', '3d10+12', 28, 18, 0, 7, 'Mordida', '2d6+7', '9 m, escavar 6 m', ['Ácido 1d4 na mordida', 'Agarrar aprimorado', 'Cuspir ácido (linha de 9 m, 4d4)'], 'Inseto gigante que ataca de baixo da terra.'),
  m('Urso-coruja', 4, 'Besta mágica', 'Grande', '5d10+25', 52, 15, 1, 9, 'Garra', '1d6+5', '9 m', ['Mordida +4 (1d8+2)', 'Agarrar aprimorado', 'Faro'], 'Fera furiosa com corpo de urso e cabeça de coruja.'),
  m('Minotauro', 4, 'Humanoide monstruoso', 'Grande', '6d8+12', 39, 14, 0, 9, 'Machado grande', '3d6+6', '9 m', ['Investida poderosa (chifrada 4d6+6)', 'Rastreamento natural', 'Nunca se perde em labirintos'], 'Guardião brutal dos labirintos.'),
  m('Harpia', 4, 'Humanoide monstruoso', 'Médio', '7d8', 31, 13, 2, 7, 'Maça', '1d6', '6 m, voo 24 m', ['Canto cativante (Von CD 16)', 'Garras +2 (1d3)'], 'Mulher-pássaro que atrai viajantes com o canto.'),
  m('Urso pardo', 4, 'Animal', 'Grande', '6d8+24', 51, 15, 1, 11, 'Garra', '1d8+8', '12 m', ['Mordida +6 (2d6+4)', 'Agarrar aprimorado', 'Faro'], 'Força bruta da floresta.'),
  m('Fera deslocadora', 4, 'Besta mágica', 'Grande', '6d10+18', 51, 16, 2, 9, 'Tentáculo', '1d6+4', '12 m', ['Dois tentáculos e mordida +2 (1d8+2)', 'Deslocamento (50% de falha contra ataques)'], 'Felino de seis patas que parece estar onde não está.'),
  m('Cria vampírica', 4, 'Morto-vivo', 'Médio', '4d12', 26, 15, 6, 5, 'Pancada', '1d6+4', '9 m, escalar 6 m', ['Drenar energia (1 nível negativo)', 'Olhar dominador (Von CD 14)', 'Cura acelerada 2', 'RD 5/prata'], 'Servo de um vampiro, sedento de sangue.'),
  m('Aparição', 5, 'Morto-vivo', 'Médio', '5d12', 32, 15, 7, 5, 'Toque incorpóreo', '1d4', '9 m, voo 18 m', ['Drena 1d6 de Constituição', 'Incorpóreo', 'Impotente sob a luz do sol'], 'Espírito de ódio que odeia tudo o que vive.'),
  m('Basilisco', 5, 'Besta mágica', 'Médio', '6d10+12', 45, 16, -1, 8, 'Mordida', '1d8+3', '6 m', ['Olhar petrificante (Fort CD 13)'], 'Lagarto de oito patas cujo olhar vira pedra.'),
  m('Troll', 5, 'Gigante', 'Grande', '6d8+36', 63, 16, 2, 9, 'Garra', '1d6+6', '9 m', ['Mordida +4 (1d6+3)', 'Rasgar 2d6+9', 'Regeneração 5 (fogo e ácido ferem de verdade)'], 'Monstro esguio que se regenera de quase tudo.'),
  m('Mantícora', 5, 'Besta mágica', 'Grande', '6d10+24', 57, 17, 2, 10, 'Garra', '2d4+5', '9 m, voo 15 m', ['Espinhos da cauda +8 à distância (6 por rodada, 1d8+2)', 'Mordida +8 (1d8+2)'], 'Leão alado com rosto humano e cauda de espinhos.'),
  m('Wyvern', 6, 'Dragão', 'Grande', '7d12+14', 59, 18, 1, 10, 'Ferrão', '1d6+4', '6 m, voo 18 m', ['Veneno (2d6 Con, Fort CD 17)', 'Mordida +8 (2d8+4)', 'Agarrar aprimorado'], 'Primo selvagem dos dragões, com ferrão venenoso.'),
  m('Ettin', 6, 'Gigante', 'Grande', '10d8+20', 65, 18, 3, 12, 'Maça-estrela', '2d6+6', '12 m', ['Duas cabeças: ataca com as duas mãos sem penalidade', 'Difícil de surpreender'], 'Gigante de duas cabeças que vivem brigando.'),
  m('Gigante da colina', 7, 'Gigante', 'Grande', '12d8+48', 102, 20, -1, 16, 'Clava grande', '2d8+10', '12 m', ['Arremessar rochas (2d6+7, 36 m)', 'Apanhar rochas'], 'O mais rude dos gigantes, vive de saquear fazendas.'),
  m('Medusa', 7, 'Humanoide monstruoso', 'Médio', '6d8+6', 33, 15, 2, 8, 'Arco curto', '1d6', '9 m', ['Olhar petrificante (Fort CD 15)', 'Serpentes do cabelo +3 (1d4 + veneno)'], 'Quem cruza o olhar com ela vira estátua.'),
  m('Ogro mago', 8, 'Gigante', 'Grande', '5d8+15', 37, 18, 4, 7, 'Espada grande', '3d6+7', '12 m, voo 12 m', ['Regeneração 5', 'Magias: invisibilidade, escuridão, cone glacial, forma gasosa', 'Mudar de forma'], 'Ogro astuto e mágico, líder de bandos.'),
  m('Gigante de pedra', 8, 'Gigante', 'Grande', '14d8+56', 119, 25, 2, 17, 'Clava grande', '2d8+12', '9 m', ['Arremessar rochas (2d8+12, 54 m)', 'Apanhar rochas', 'Visão no escuro'], 'Habitante solitário das montanhas.'),
  m('Gigante do fogo', 10, 'Gigante', 'Grande', '15d8+75', 142, 23, -1, 20, 'Espada grande', '3d6+15', '9 m', ['Imunidade a fogo', 'Vulnerável a frio', 'Arremessar rochas (2d6+15 + 2d6 de fogo)'], 'Ferreiro e guerreiro dos vulcões.'),
];

// ---------- Nível de Encontro (Livro do Mestre) ----------

/** "Poder" de um monstro: dobra a cada 2 ND (dois de ND x = um de ND x+2). Abaixo de ND 1 é proporcional. */
const poder = (nd: number) => (nd >= 1 ? 2 ** (nd / 2) : Math.SQRT2 * Math.max(0, nd));

/** NE de um grupo de monstros (arredondado para meio). */
export function nivelDeEncontro(nds: number[]) {
  const total = nds.reduce((t, n) => t + poder(n), 0);
  if (!total) return 0;
  const ne = total >= Math.SQRT2 ? 2 * Math.log2(total) : total / Math.SQRT2;
  return Math.round(ne * 2) / 2;
}

/** O NE que desafia um grupo: o nível médio, ajustado pelo tamanho (a conta é feita para 4 personagens). */
export const neDoGrupo = (nivelMedio: number, pjs: number) => Math.max(0.5, nivelMedio + 2 * Math.log2(Math.max(1, pjs) / 4));

export type Dificuldade = 'Fácil' | 'Desafiador' | 'Difícil' | 'Muito difícil' | 'Mortal';
/** Rótulo do Livro do Mestre pela diferença entre o NE e o nível do grupo. */
export function dificuldadeDoEncontro(ne: number, alvo: number): Dificuldade {
  const d = ne - alvo;
  if (d < -1) return 'Fácil';
  if (d <= 0.5) return 'Desafiador';
  if (d <= 2.5) return 'Difícil';
  if (d <= 4.5) return 'Muito difícil';
  return 'Mortal';
}

/** "1/4", "1/2", "3" */
export const ndEmTexto = (nd: number) => (nd >= 1 ? String(nd) : nd >= 0.5 ? '1/2' : nd >= 0.33 ? '1/3' : nd >= 0.25 ? '1/4' : '1/8');

/**
 * Sugere um encontro para o grupo: às vezes um chefe um pouco abaixo do NE e, depois, a tropa de ND menor,
 * até chegar perto do NE pedido (+2 se mais perigoso, −2 se mais fácil).
 */
export function sugerirEncontroDnd(lista: MonstroDnd[], nivelMedio: number, pjs: number, ajuste: -1 | 0 | 1 = 0, sorte: () => number = Math.random) {
  const alvo = neDoGrupo(nivelMedio, pjs) + 2 * ajuste;
  const sorteia = <T,>(l: T[]) => l[Math.floor(sorte() * l.length)];
  const escolhidos: MonstroDnd[] = [];
  const ne = (extra: MonstroDnd[] = []) => nivelDeEncontro([...escolhidos, ...extra].map((a) => a.nd));
  const chefes = lista.filter((a) => a.nd <= alvo && a.nd >= alvo - 2);
  if (chefes.length && sorte() < 0.7) escolhidos.push(sorteia(chefes));
  const tropa = lista.filter((a) => a.nd <= Math.max(0.25, alvo - 2) && a.nd >= alvo - 6);
  const base = tropa.length ? sorteia(tropa) : null;
  for (let guarda = 0; guarda < 12 && ne() < alvo - 0.25; guarda++) {
    // A tropa costuma ser do mesmo tipo; às vezes entra um diferente.
    const opcoes = (base && sorte() < 0.75 ? [base] : tropa.length ? tropa : lista).filter((a) => ne([a]) <= alvo + 0.5);
    if (!opcoes.length) break;
    escolhidos.push(sorteia(opcoes));
  }
  return { escolhidos, ne: ne(), alvo: Math.round(alvo * 2) / 2, dificuldade: dificuldadeDoEncontro(ne(), alvo) };
}

// Onde cada criatura costuma aparecer (pelo nome e pela categoria). O bestiário não traz o ambiente, então é uma
// aproximação: serve para sortear encontros com cara de lugar. Sem bastante opção no terreno, vale a lista toda.
export const TERRENOS_DND: Record<string, { nome: string; nomes: RegExp; categorias: string[] }> = {
  floresta: { nome: '🌲 Floresta', nomes: /lobo|worg|urso|aranha|leopardo|goblin|bugbear|gnoll|ankheg|fera desloc|druida|ent\b|treant|dr[íi]ade|pixie|fada|javali|orc|ettercap|centauro|elfo/i, categorias: ['Animal', 'Fada', 'Planta', 'Inseto'] },
  montanha: { nome: '⛰️ Montanha e colinas', nomes: /gigante|ogro|orc|an[ãa]o|harpia|grifo|wyvern|mant[íi]cora|ettin|minotauro|troll|hobgoblin|worg|urso|basilisco|drag[ãa]o|roca|hipogrifo|cabra/i, categorias: ['Gigante', 'Dragão'] },
  pantano: { nome: '🐊 Pântano e rio', nomes: /lagarto|crocodilo|sapo|r[ãa] |troll|hidra|cobra|serpente|zumbi|bruxa|sanguessuga|limo|lodo|ghoul|carni[çc]al|sahuagin|kobold|mosquito|naga/i, categorias: ['Limo'] },
  masmorra: { nome: '🕯️ Masmorra e cavernas', nomes: /kobold|goblin|rato|esqueleto|zumbi|cubo|gosma|limo|ferrugem|aranha|minotauro|ogro mago|medusa|sombra|apari[çc][ãa]o|vamp|basilisco|troglodita|drow|beholder|otyugh|carni[çc]al|mímico|m[íi]mico|cultista/i, categorias: ['Morto-vivo', 'Aberração', 'Limo'] },
  cripta: { nome: '⚰️ Cripta e cemitério', nomes: /esqueleto|zumbi|carni[çc]al|ghoul|sombra|apari[çc][ãa]o|vamp|m[úu]mia|fantasma|espectro|lich|cultista|rato/i, categorias: ['Morto-vivo'] },
  estrada: { nome: '🛤️ Estrada e cidade', nomes: /bandido|guarda|cultista|ladr[ãa]o|rato|lobo|orc|gnoll|hobgoblin|ogro|mercen|assassino|nobre|cão|c[ãa]o|worg|bugbear|goblin/i, categorias: ['NPC', 'Humanoide'] },
  deserto: { nome: '🏜️ Deserto e planície', nomes: /escorpi|gnoll|lagarto|chacal|hiena|m[úu]mia|centauro|ankheg|verme|lamia|esfinge|basilisco|leão|le[ãa]o|grifo|wyvern|cobra|orc/i, categorias: [] },
};

/** Só as criaturas do terreno (com folga: menos de 4, vale a lista toda). */
export function filtrarPorTerreno(lista: MonstroDnd[], terreno?: string) {
  const t = terreno ? TERRENOS_DND[terreno] : undefined;
  if (!t) return lista;
  const daqui = lista.filter((a) => t.nomes.test(a.nome) || t.categorias.includes(String(a.categoria)));
  return daqui.length >= 4 ? daqui : lista;
}

/** Texto para as notas da biblioteca do mestre. */
export function notasDoMonstro(a: MonstroDnd) {
  return [
    `ND ${ndEmTexto(a.nd)} · ${a.categoria} ${a.tamanho} · DV ${a.dv} · Desloc. ${a.deslocamento}`,
    // O ataque de toque e o alvo desprevenido leem estas duas CAs daqui.
    `CA ${a.ca}${(a as { toque?: number | null }).toque ? ` (toque ${(a as { toque?: number }).toque}, surpresa ${(a as { surpresa?: number }).surpresa ?? a.ca})` : ''}`,
    `${a.arma} ${a.ataque >= 0 ? '+' : ''}${a.ataque} (${a.dano})`,
    ...([['ataqueTotal', 'Ataque total: '], ['resistencias', 'Resistências: '], ['habilidades', 'Atributos: '], ['rd', 'RD '], ['talentos', 'Talentos: ']] as const)
      .map(([k, rot]) => ((a as Record<string, unknown>)[k] ? rot + String((a as Record<string, unknown>)[k]) : '')).filter(Boolean),
    ...a.especiais.map((e) => '• ' + e),
    (a as { pagina?: number }).pagina ? `Livro dos Monstros p. ${(a as { pagina?: number }).pagina}` : '',
    a.descricao,
  ].join('\n').slice(0, 1000);
}

/** Tamanho da peça no mapa (em casas). */
export const casasDoTamanho = (t: TamanhoDnd) => ({ Mínimo: 0.5, Diminuto: 0.5, Miúdo: 0.5, Pequeno: 1, Médio: 1, Grande: 2, Enorme: 3, Imenso: 4, Colossal: 6 })[t] ?? 1;

// ---------- Limpeza do Livro dos Monstros lido do PDF escaneado ----------

/** Nomes que o OCR estragou (o resto do texto do livro fica como veio). */
const NOMES_OCR: Record<string, string> = {
  'Ab Omina Çã O': 'Abominação', 'Abocanhaoor Matraqueante': 'Abocanhador Matraqueante', Acha1erai: 'Achaierai', 'An:io': 'Anjo, Deva Astral',
  'Anio, Planetario': 'Anjo, Planetário', 'Anio, Solar': 'Anjo, Solar', 'Anoro- Esfinge': 'Andro-Esfinge', 'Aranha Lnterplanar': 'Aranha Interplanar',
  'Armmho Atroz': 'Arminho Atroz', Behtr: 'Behir', Bralanl: 'Bralani', 'Bruxado Mar': 'Bruxa do Mar', 'C:io Teleporiador': 'Cão Teleportador',
  'Carcaju Atro1': 'Carcaju Atroz', 'Colem de Pedro': 'Golem de Pedra', 'Combatente Elfo de 1° N Ível': 'Combatente Elfo de 1º Nível',
  'Crio· Esfinge': 'Crio-Esfinge', Desrrachan: 'Destrachan', Doppclgangcr: 'Doppelganger', Dragonado: 'Dragonne', Dreich: 'Dretch',
  'Elemenral da Água': 'Elemental da Água', Erimyes: 'Erínia', 'Esqueleto de Urso-Coruia': 'Esqueleto de Urso-Coruja', Etiin: 'Ettin',
  'Gigante das Colmas': 'Gigante da colina', Ogromago: 'Ogro mago', 'Aranha Média': 'Aranha monstruosa média', 'Homúnculo': 'Homúnculo', 'Golem de Sarro': 'Golem de Barro', Grtg: 'Grig', L1ch: 'Lich', 'Limo Ci Nze Nto': 'Limo Cinzento',
  'Lngario Elerrico': 'Lagarto Elétrico', Locarhah: 'Locathah', Loboa1roz: 'Lobo Atroz', 'Masrim das Sombras': 'Mastim das Sombras',
  'Mepbir da Terra': 'Mephit da Terra', 'Mepbir do Sal': 'Mephit do Sal', 'Mepbit da Água': 'Mephit da Água', 'Mephir do Fogo': 'Mephit do Fogo',
  'Mephit da Poein': 'Mephit da Poeira', Mohig: 'Mohrg', 'Obieto Animado Médio': 'Objeto Animado Médio', Oerro: 'Derro', Orider: 'Drider',
  Oryugh: 'Otyugh', Povolagano: 'Povo Lagarto', 'Rasteiante Noturno': 'Rastejante Noturno', 'Saqueador .etéreo': 'Saqueador Etéreo', Sattro: 'Sátiro',
  'Slaad da .mor1e': 'Slaad da Morte', Srirge: 'Stirge', 'Tanaruga-Dragão': 'Tartaruga-Dragão', 'Tiefu Ng': 'Tiefling', 'Toianida Ancião': 'Tojanida Anciã',
  'Toianida Jovem': 'Tojanida Jovem', 'Tricer:í1ops': 'Tricerátops', Troglodira: 'Troglodita', 'Venne da Carniça': 'Verme da Carniça',
  Vugouille: 'Vargouille', Yrihak: 'Yrthak', 'Aguia Gigante': 'Águia Gigante',
};

/** "4dl 0+4" → "4d10+4", "l4d8+84" → "14d8+84", "Sd8+23" → "5d8+23". Se não der para salvar, devolve como veio. */
export function limparDadosDeVida(dv: string) {
  const t = String(dv ?? '').replace(/\s+/g, '').replace(/[lI|!]/g, '1').replace(/[oO]/g, '0').replace(/S/g, '5').replace(/[~–—]/g, '-');
  return /^\d+d\d+([+-]\d+)?$/.test(t) ? t : String(dv ?? '');
}

/** "d1stãncia" → "distância", "azagaıa" → "azagaia": dígito 1 ou i sem pingo no meio de uma palavra é um i. */
const limparTexto = (s: unknown) => (typeof s === 'string' ? s.replace(/ı/g, 'i').replace(/(?<=\p{L})1(?=\p{L})/gu, 'i') : s);

const chaveNome = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Junta o Livro dos Monstros (lido do PDF) com o SRD: corrige nomes e dados de vida do OCR e, quando o monstro
 * está nos dois, os números de combate vêm do SRD (conferidos) e o texto do livro (descrição, página, habilidades) fica.
 */
export function juntarBestiarioDnd(livro: MonstroDnd[], srd: MonstroDnd[] = BESTIARIO_DND): MonstroDnd[] {
  const porNome = new Map<string, MonstroDnd>();
  for (const bruto of livro) {
    const a = Object.fromEntries(Object.entries(bruto).map(([k, v]) => [k, Array.isArray(v) ? v.map(limparTexto) : limparTexto(v)])) as MonstroDnd;
    a.nome = NOMES_OCR[bruto.nome] ?? a.nome;
    a.dv = limparDadosDeVida(a.dv);
    porNome.set(chaveNome(a.nome), a);
  }
  for (const s of srd) {
    const k = chaveNome(s.nome), l = porNome.get(k);
    if (!l) { porNome.set(k, s); continue; }
    porNome.set(k, { ...l, id: s.id, nome: s.nome, nd: s.nd, categoria: s.categoria, tamanho: s.tamanho, dv: s.dv, pv: s.pv, ca: s.ca, iniciativa: s.iniciativa, ataque: s.ataque, arma: s.arma, dano: s.dano, deslocamento: s.deslocamento, especiais: l.especiais?.length ? l.especiais : s.especiais, descricao: l.descricao || s.descricao });
  }
  return [...porNome.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
