// ======================================================================
// Regras de equipamento e de ficha do D&D 3.5 (SRD, conteúdo aberto), com os nomes do Livro do Jogador:
// armas (tabela 7-5), penalidade de armadura, falha arcana e peso (7-6), carga (9-1), XP (3-2),
// idiomas e bônus raciais, efeitos dos talentos que mudam números e as habilidades de cada classe por nível.
// ======================================================================

// [id, nome, grupo, uso, dano P, dano M, decisivo, distância (m), peso (kg), tipo]
// uso: leve, uma, duas, distancia, arremesso (corpo a corpo que também se arremessa)
const _A = [
  ['desarmado', 'Ataque desarmado', 'simples', 'leve', '1d2', '1d3', 'x2', 0, 0, 'Concussão (não letal)'],
  ['manopla', 'Manopla', 'simples', 'leve', '1d2', '1d3', 'x2', 0, 0.5, 'Concussão'],
  ['adaga', 'Adaga', 'simples', 'arremesso-leve', '1d3', '1d4', '19-20/x2', 3, 0.5, 'Perfurante ou Cortante'],
  ['adaga-de-soco', 'Adaga de soco', 'simples', 'leve', '1d3', '1d4', 'x3', 0, 0.5, 'Perfurante'],
  ['manopla-com-cravos', 'Manopla com cravos', 'simples', 'leve', '1d3', '1d4', 'x2', 0, 0.5, 'Perfurante'],
  ['maca-leve', 'Maça leve', 'simples', 'leve', '1d4', '1d6', 'x2', 0, 2, 'Concussão'],
  ['foice-curta', 'Foice curta', 'simples', 'leve', '1d4', '1d6', 'x2', 0, 1, 'Cortante'],
  ['clava', 'Clava', 'simples', 'arremesso', '1d4', '1d6', 'x2', 3, 1.5, 'Concussão'],
  ['maca-pesada', 'Maça pesada', 'simples', 'uma', '1d6', '1d8', 'x2', 0, 4, 'Concussão'],
  ['maca-estrela', 'Maça-estrela', 'simples', 'uma', '1d6', '1d8', 'x2', 0, 4, 'Concussão e Perfurante'],
  ['lanca-curta', 'Lança curta', 'simples', 'arremesso', '1d4', '1d6', 'x2', 6, 1.5, 'Perfurante'],
  ['lanca-longa', 'Lança longa', 'simples', 'duas', '1d6', '1d8', 'x3', 0, 4.5, 'Perfurante (alcance)'],
  ['bordao', 'Bordão', 'simples', 'duas', '1d4/1d4', '1d6/1d6', 'x2', 0, 2, 'Concussão (dupla)'],
  ['lanca', 'Lança', 'simples', 'arremesso-duas', '1d6', '1d8', 'x3', 6, 3, 'Perfurante'],
  ['besta-leve', 'Besta leve', 'simples', 'distancia', '1d6', '1d8', '19-20/x2', 24, 2, 'Perfurante'],
  ['besta-pesada', 'Besta pesada', 'simples', 'distancia', '1d8', '1d10', '19-20/x2', 36, 4, 'Perfurante'],
  ['dardo', 'Dardo', 'simples', 'arremesso-dist', '1d3', '1d4', 'x2', 6, 0.25, 'Perfurante'],
  ['azagaia', 'Azagaia', 'simples', 'arremesso-dist', '1d4', '1d6', 'x2', 9, 1, 'Perfurante'],
  ['funda', 'Funda', 'simples', 'funda', '1d3', '1d4', 'x2', 15, 0, 'Concussão'],
  ['machado-de-arremesso', 'Machado de arremesso', 'comum', 'arremesso-leve', '1d4', '1d6', 'x2', 3, 1, 'Cortante'],
  ['martelo-leve', 'Martelo leve', 'comum', 'arremesso-leve', '1d3', '1d4', 'x2', 6, 1, 'Concussão'],
  ['machadinha', 'Machadinha', 'comum', 'leve', '1d4', '1d6', 'x3', 0, 1.5, 'Cortante'],
  ['kukri', 'Kukri', 'comum', 'leve', '1d3', '1d4', '18-20/x2', 0, 1, 'Cortante'],
  ['picareta-leve', 'Picareta leve', 'comum', 'leve', '1d3', '1d4', 'x4', 0, 1.5, 'Perfurante'],
  ['porrete', 'Porrete', 'comum', 'leve', '1d4', '1d6', 'x2', 0, 1, 'Concussão (não letal)'],
  ['espada-curta', 'Espada curta', 'comum', 'leve', '1d4', '1d6', '19-20/x2', 0, 1, 'Perfurante'],
  ['machado-de-batalha', 'Machado de batalha', 'comum', 'uma', '1d6', '1d8', 'x3', 0, 3, 'Cortante'],
  ['mangual', 'Mangual', 'comum', 'uma', '1d6', '1d8', 'x2', 0, 2.5, 'Concussão'],
  ['espada-longa', 'Espada longa', 'comum', 'uma', '1d6', '1d8', '19-20/x2', 0, 2, 'Cortante'],
  ['picareta-pesada', 'Picareta pesada', 'comum', 'uma', '1d4', '1d6', 'x4', 0, 3, 'Perfurante'],
  ['sabre', 'Sabre', 'comum', 'uma', '1d4', '1d6', '18-20/x2', 0, 1, 'Perfurante'],
  ['cimitarra', 'Cimitarra', 'comum', 'uma', '1d4', '1d6', '18-20/x2', 0, 2, 'Cortante'],
  ['tridente', 'Tridente', 'comum', 'arremesso', '1d6', '1d8', 'x2', 3, 2, 'Perfurante'],
  ['martelo-de-guerra', 'Martelo de guerra', 'comum', 'uma', '1d6', '1d8', 'x3', 0, 2.5, 'Concussão'],
  ['falcione', 'Falcione', 'comum', 'duas', '1d6', '2d4', '18-20/x2', 0, 4, 'Cortante'],
  ['glaive', 'Glaive', 'comum', 'duas', '1d8', '1d10', 'x3', 0, 5, 'Cortante (alcance)'],
  ['machado-grande', 'Machado grande', 'comum', 'duas', '1d10', '1d12', 'x3', 0, 6, 'Cortante'],
  ['clava-grande', 'Clava grande', 'comum', 'duas', '1d8', '1d10', 'x2', 0, 4, 'Concussão'],
  ['mangual-pesado', 'Mangual pesado', 'comum', 'duas', '1d8', '1d10', '19-20/x2', 0, 5, 'Concussão'],
  ['espada-larga', 'Espada larga', 'comum', 'duas', '1d10', '2d6', '19-20/x2', 0, 4, 'Cortante'],
  ['guisarme', 'Guisarme', 'comum', 'duas', '1d6', '2d4', 'x3', 0, 6, 'Cortante (alcance)'],
  ['alabarda', 'Alabarda', 'comum', 'duas', '1d8', '1d10', 'x3', 0, 6, 'Perfurante ou Cortante'],
  ['lanca-montada', 'Lança montada', 'comum', 'duas', '1d6', '1d8', 'x3', 0, 5, 'Perfurante (alcance)'],
  ['ranseur', 'Ranseur', 'comum', 'duas', '1d6', '2d4', 'x3', 0, 6, 'Perfurante (alcance)'],
  ['foice-longa', 'Foice longa', 'comum', 'duas', '1d6', '2d4', 'x4', 0, 5, 'Perfurante ou Cortante'],
  ['arco-curto', 'Arco curto', 'comum', 'arco', '1d4', '1d6', 'x3', 18, 1, 'Perfurante'],
  ['arco-curto-composto', 'Arco curto composto', 'comum', 'arco', '1d4', '1d6', 'x3', 21, 1, 'Perfurante'],
  ['arco-longo', 'Arco longo', 'comum', 'arco', '1d6', '1d8', 'x3', 30, 1.5, 'Perfurante'],
  ['arco-longo-composto', 'Arco longo composto', 'comum', 'arco', '1d6', '1d8', 'x3', 33, 1.5, 'Perfurante'],
  ['kama', 'Kama', 'exotica', 'leve', '1d4', '1d6', 'x2', 0, 1, 'Cortante'],
  ['nunchaku', 'Nunchaku', 'exotica', 'leve', '1d4', '1d6', 'x2', 0, 1, 'Concussão'],
  ['sai', 'Sai', 'exotica', 'arremesso-leve', '1d3', '1d4', 'x2', 3, 0.5, 'Concussão'],
  ['siangham', 'Siangham', 'exotica', 'leve', '1d4', '1d6', 'x2', 0, 0.5, 'Perfurante'],
  ['espada-bastarda', 'Espada bastarda', 'exotica', 'uma', '1d8', '1d10', '19-20/x2', 0, 3, 'Cortante'],
  ['machado-de-guerra-anao', 'Machado de guerra anão', 'exotica', 'uma', '1d8', '1d10', 'x3', 0, 4, 'Cortante'],
  ['chicote', 'Chicote', 'exotica', 'uma', '1d2', '1d3', 'x2', 0, 1, 'Cortante (não letal, alcance 4,5 m)'],
  ['machado-orc-duplo', 'Machado orc duplo', 'exotica', 'duas', '1d6/1d6', '1d8/1d8', 'x3', 0, 7.5, 'Cortante (dupla)'],
  ['corrente-com-cravos', 'Corrente com cravos', 'exotica', 'duas', '1d6', '2d4', 'x2', 0, 5, 'Perfurante (alcance)'],
  ['mangual-atroz', 'Mangual atroz', 'exotica', 'duas', '1d6/1d6', '1d8/1d8', 'x2', 0, 5, 'Concussão (dupla)'],
  ['martelo-gnomo-com-gancho', 'Martelo gnomo com gancho', 'exotica', 'duas', '1d6/1d4', '1d8/1d6', 'x3/x4', 0, 3, 'Concussão e Perfurante (dupla)'],
  ['espada-de-duas-laminas', 'Espada de duas lâminas', 'exotica', 'duas', '1d6/1d6', '1d8/1d8', '19-20/x2', 0, 5, 'Cortante (dupla)'],
  ['urgrosh-anao', 'Urgrosh anão', 'exotica', 'duas', '1d6/1d4', '1d8/1d6', 'x3', 0, 6, 'Cortante ou Perfurante (dupla)'],
  ['boleadeira', 'Boleadeira', 'exotica', 'arremesso-dist', '1d3', '1d4', 'x2', 3, 1, 'Concussão (não letal)'],
  ['besta-de-mao', 'Besta de mão', 'exotica', 'distancia', '1d3', '1d4', '19-20/x2', 9, 1, 'Perfurante'],
  ['besta-leve-de-repeticao', 'Besta leve de repetição', 'exotica', 'distancia', '1d6', '1d8', '19-20/x2', 24, 3, 'Perfurante'],
  ['besta-pesada-de-repeticao', 'Besta pesada de repetição', 'exotica', 'distancia', '1d8', '1d10', '19-20/x2', 36, 6, 'Perfurante'],
  ['shuriken', 'Shuriken', 'exotica', 'arremesso-dist', '1', '1d2', 'x2', 3, 0.25, 'Perfurante'],
  ['rede', 'Rede', 'exotica', 'arremesso-dist', '—', '—', '—', 3, 3, 'Enreda'],
];
const ARMAS_DND = _A.map(([id, nome, grupo, uso, danoP, danoM, decisivo, distancia, peso, tipo]) => ({ id, nome, grupo, uso, danoP, danoM, decisivo, distancia, peso, tipo }));
const ARMA_DND = new Map(ARMAS_DND.map((a) => [a.id, a]));
const NOME_GRUPO_ARMA = { simples: 'Simples', comum: 'Comuns', exotica: 'Exóticas' };
/** Armas de corpo a corpo? (as de arremesso também: o ataque usa Força em combate). */
const corpoACorpo = (a) => !/^(distancia|arco|funda|arremesso-dist)$/.test(a.uso);
const armaLeve = (a) => /leve/.test(a.uso) || ['sabre', 'chicote', 'corrente-com-cravos', 'desarmado'].includes(a.id);
const duasMaos = (a) => /duas/.test(a.uso);

// Proficiência com armas de cada classe (Livro do Jogador, capítulo 3).
const SIMPLES = ARMAS_DND.filter((a) => a.grupo === 'simples').map((a) => a.id);
const PROF_ARMAS = {
  barbaro: 'simples comum', guerreiro: 'simples comum', paladino: 'simples comum', ranger: 'simples comum', clerigo: 'simples', feiticeiro: 'simples',
  bardo: ['simples', 'espada-longa', 'sabre', 'porrete', 'espada-curta', 'arco-curto', 'arco-curto-composto', 'chicote'],
  ladino: ['simples', 'besta-de-mao', 'sabre', 'porrete', 'arco-curto', 'arco-curto-composto', 'espada-curta'],
  druida: ['clava', 'adaga', 'dardo', 'bordao', 'cimitarra', 'foice-curta', 'lanca-curta', 'funda', 'lanca'],
  monge: ['clava', 'besta-leve', 'besta-pesada', 'adaga', 'machadinha', 'azagaia', 'kama', 'nunchaku', 'bordao', 'sai', 'shuriken', 'siangham', 'funda'],
  mago: ['clava', 'adaga', 'besta-pesada', 'besta-leve', 'bordao'],
};
const PROF_RACA = { elfo: ['espada-longa', 'sabre', 'arco-longo', 'arco-longo-composto', 'arco-curto', 'arco-curto-composto'], anao: ['machado-de-guerra-anao', 'urgrosh-anao'], gnomo: ['martelo-gnomo-com-gancho'] };
/**
 * Regra da casa: armas e armaduras não dão penalidade nenhuma. Sem o −4 da arma sem proficiência; armadura e escudo
 * não limitam a Destreza na CA, não tiram das perícias, não dão falha arcana, não reduzem o deslocamento e não
 * pesam na carga (só os itens da mochila pesam). Para voltar à regra do livro, troque para false.
 */
const SEM_PENALIDADE_EQUIP = true;
/**
 * Regra da casa: nenhum debuff entra sozinho. A carga não reduz o deslocamento, não limita a Destreza nem tira das
 * perícias; as condições não tiram a Destreza da CA por conta própria (desprevenido só quando quem ataca marca);
 * o 2º ataque natural não vira secundário (−5) sozinho; fatigado não impede investida. Para voltar ao livro: false.
 * (No servidor, a mesma regra está em SEM_DEBUFF_AUTOMATICO de src/lib/combateDnd.ts.)
 */
const SEM_DEBUFF_AUTOMATICO = true;
/** O personagem sabe usar a arma? (classe, raça e os talentos Usar Arma Comum / Exótica.) */
function sabeUsarArma(g, a) {
  if (SEM_PENALIDADE_EQUIP || a.id === 'desarmado') return true;
  const lista = PROF_ARMAS[g.classe] || '';
  const itens = Array.isArray(lista) ? lista : lista.split(' ');
  if (itens.includes(a.id) || itens.includes(a.grupo) || (itens.includes('simples') && SIMPLES.includes(a.id))) return true;
  if ((PROF_RACA[g.raca] || []).includes(a.id)) return true;
  return (g.talentos || []).some((t) => (t.id === 'usar-arma-comum' || t.id === 'usar-armas-exoticas') && t.escolha === a.id);
}

// Penalidade de armadura, falha de magia arcana (%), peso (kg) e deslocamento reduzido (Livro do Jogador, tabela 7-6).
const ARMADURA_EXTRA = {
  nenhuma: { pen: 0, falha: 0, peso: 0 }, acolchoada: { pen: 0, falha: 5, peso: 5 }, couro: { pen: 0, falha: 10, peso: 7.5 }, 'couro-batido': { pen: -1, falha: 15, peso: 10 },
  camisao: { pen: -2, falha: 20, peso: 12.5 }, peles: { pen: -3, falha: 20, peso: 12.5 }, brunea: { pen: -4, falha: 25, peso: 15 }, 'cota-malha': { pen: -5, falha: 30, peso: 20 },
  peitoral: { pen: -4, falha: 25, peso: 15 }, talas: { pen: -7, falha: 40, peso: 22.5 }, loriga: { pen: -6, falha: 35, peso: 17.5 }, 'meia-armadura': { pen: -7, falha: 40, peso: 25 }, batalha: { pen: -6, falha: 35, peso: 25 },
};
const ESCUDO_EXTRA = { nenhum: { pen: 0, falha: 0, peso: 0 }, broquel: { pen: -1, falha: 5, peso: 2.5 }, leve: { pen: -1, falha: 5, peso: 3 }, pesado: { pen: -2, falha: 15, peso: 7.5 }, torre: { pen: -10, falha: 50, peso: 22.5 } };
// Perícias que sofrem a penalidade de armadura (Natação em dobro).
const PERICIAS_PENALIDADE = ['acrobacia', 'arte-da-fuga', 'equilibrio', 'escalar', 'esconder-se', 'furtividade', 'prestidigitacao', 'saltar', 'natacao'];

// Capacidade de carga (Livro do Jogador, tabela 9-1), em kg: [leve, média, pesada] para Força 1 a 29.
const CARGA_LB = [[3, 6, 10], [6, 13, 20], [10, 20, 30], [13, 26, 40], [16, 33, 50], [20, 40, 60], [23, 46, 70], [26, 53, 80], [30, 60, 90], [33, 66, 100], [38, 76, 115], [43, 86, 130], [50, 100, 150], [58, 116, 175], [66, 133, 200], [76, 153, 230], [86, 173, 260], [100, 200, 300], [116, 233, 350], [133, 266, 400], [153, 306, 460], [173, 346, 520], [200, 400, 600], [233, 466, 700], [266, 533, 800], [306, 613, 920], [346, 693, 1040], [400, 800, 1200], [466, 933, 1400]];
/** Limites de carga em kg para a Força (acima de 29: ×4 a cada 10 pontos) e o tamanho (Pequeno: ¾). */
function limitesDeCarga(forca, pequeno) {
  let f = Math.max(1, Number(forca) || 10), mult = 1;
  while (f > 29) { f -= 10; mult *= 4; }
  return CARGA_LB[f - 1].map((lb) => Math.round((lb / 2) * mult * (pequeno ? 0.75 : 1) * 10) / 10);
}
const xpDoNivel = (n) => 1000 * ((n - 1) * n) / 2;

const IDIOMAS_RACA = { humano: 'Comum', anao: 'Comum, Anão', elfo: 'Comum, Élfico', gnomo: 'Comum, Gnomo', meioelfo: 'Comum, Élfico', meioorc: 'Comum, Orc', halfling: 'Comum, Halfling' };
const BONUS_PERICIA_RACA = {
  elfo: { observar: 2, ouvir: 2, procurar: 2 }, meioelfo: { observar: 1, ouvir: 1, procurar: 1, diplomacia: 2, 'obter-informacao': 2 },
  gnomo: { ouvir: 2 }, halfling: { escalar: 2, saltar: 2, ouvir: 2, furtividade: 2 },
};
const TENDENCIAS = ['Leal e Bom', 'Neutro e Bom', 'Caótico e Bom', 'Leal e Neutro', 'Neutro', 'Caótico e Neutro', 'Leal e Mau', 'Neutro e Mau', 'Caótico e Mau'];
const OURO_INICIAL = { barbaro: '4d4 × 10', bardo: '4d4 × 10', clerigo: '5d4 × 10', druida: '2d4 × 10', feiticeiro: '3d4 × 10', guerreiro: '6d4 × 10', ladino: '5d4 × 10', mago: '3d4 × 10', monge: '5d4', paladino: '6d4 × 10', ranger: '6d4 × 10' };

// Talentos que mudam números na ficha. pericias: +2 em duas perícias; escolha: o talento pede uma arma, perícia ou escola.
const PERICIAS_DO_TALENTO = {
  acrobatico: ['saltar', 'acrobacia'], 'afinidade-com-animais': ['adestrar-animais', 'cavalgar'], agil: ['equilibrio', 'arte-da-fuga'], 'aptidao-magica': ['identificar-magia', 'usar-instrumento-magico'],
  atletico: ['escalar', 'natacao'], 'auto-suficiente': ['cura', 'sobrevivencia'], 'dedos-lepidos': ['operar-mecanismo', 'abrir-fechaduras'], diligente: ['avaliacao', 'decifrar-escrita'],
  fraudulento: ['disfarces', 'falsificacao'], investigador: ['obter-informacao', 'procurar'], 'maos-leves': ['prestidigitacao', 'usar-cordas'], negociador: ['diplomacia', 'sentir-motivacao'],
  persuasivo: ['blefar', 'intimidacao'], prontidao: ['ouvir', 'observar'], sorrateiro: ['esconder-se', 'furtividade'],
};
const ESCOLHA_DO_TALENTO = {
  'foco-em-arma': 'arma', 'foco-em-arma-maior': 'arma', 'especializacao-em-arma': 'arma', 'especializacao-em-arma-maior': 'arma', 'sucesso-decisivo-aprimorado': 'arma',
  'usar-arma-comum': 'arma', 'usar-armas-exoticas': 'arma', 'foco-em-pericia': 'pericia', 'foco-em-magia': 'escola', 'foco-em-magia-maior': 'escola',
};
const ESCOLAS_MAGIA = ['Abjuração', 'Adivinhação', 'Conjuração', 'Encantamento', 'Evocação', 'Ilusão', 'Necromancia', 'Transmutação'];

// Habilidades de classe por nível: [nível, chave, texto]. A mesma chave num nível maior substitui a anterior (Fúria 1/dia → 2/dia...).
const H = (lista) => lista.map(([n, k, t]) => ({ n, k, t }));
const HABILIDADES_DND = {
  barbaro: H([[1, 'mov', 'Movimento rápido: +3 m de deslocamento (sem armadura pesada)'], [1, 'analf', 'Analfabetismo: não sabe ler nem escrever até gastar 2 pontos de perícia'], [1, 'furia', 'Fúria 1/dia: +4 For, +4 Con, +2 Vontade, −2 CA por 3 + Con rodadas'],
    [2, 'esq', 'Esquiva sobrenatural: não é surpreendido (mantém a Des na CA)'], [3, 'arm', 'Sentir armadilhas +1 (Reflexos e CA contra armadilhas)'], [4, 'furia', 'Fúria 2/dia'], [5, 'esq', 'Esquiva sobrenatural aprimorada: não pode ser flanqueado'],
    [6, 'arm', 'Sentir armadilhas +2'], [7, 'rd', 'Redução de dano 1/–'], [8, 'furia', 'Fúria 3/dia'], [9, 'arm', 'Sentir armadilhas +3'], [10, 'rd', 'Redução de dano 2/–'], [11, 'maior', 'Fúria maior: +6 For, +6 Con, +3 Vontade'],
    [12, 'furia', 'Fúria 4/dia'], [12, 'arm', 'Sentir armadilhas +4'], [13, 'rd', 'Redução de dano 3/–'], [14, 'vont', 'Vontade inabalável: +4 contra encantamentos em fúria'], [15, 'arm', 'Sentir armadilhas +5'],
    [16, 'rd', 'Redução de dano 4/–'], [16, 'furia', 'Fúria 5/dia'], [17, 'canso', 'Fúria incansável: não fica fatigado depois da fúria'], [18, 'arm', 'Sentir armadilhas +6'], [19, 'rd', 'Redução de dano 5/–'],
    [20, 'maior', 'Fúria poderosa: +8 For, +8 Con, +4 Vontade'], [20, 'furia', 'Fúria 6/dia']]),
  bardo: H([[1, 'musica', 'Música de bardo: usos por dia = nível de bardo'], [1, 'conh', 'Conhecimento de bardo: d20 + nível + Int para saber lendas'], [1, 'contra', 'Contramelodia (protege contra efeitos sônicos)'], [1, 'fasc', 'Fascinar'],
    [1, 'cor', 'Inspirar coragem +1 (ataque, dano e contra medo)'], [3, 'comp', 'Inspirar competência (+2 num teste de perícia)'], [6, 'sug', 'Sugestão (em quem está fascinado)'], [8, 'cor', 'Inspirar coragem +2'], [9, 'grand', 'Inspirar grandeza (+2d10 PV temporários, +2 ataque)'],
    [12, 'lib', 'Canção da libertação (como cancelar encantamento)'], [14, 'cor', 'Inspirar coragem +3'], [15, 'hero', 'Inspirar heroísmo (+4 moral em resistências e CA)'], [18, 'msug', 'Sugestão em massa'], [20, 'cor', 'Inspirar coragem +4']]),
  clerigo: H([[1, 'exp', 'Expulsar ou fascinar mortos-vivos: 3 + Car vezes por dia'], [1, 'dom', 'Domínios: 2 poderes concedidos e 1 magia de domínio por nível de magia'], [1, 'esp', 'Conversão espontânea: troca magia preparada por curar (bom) ou infligir (mau)']]),
  druida: H([[1, 'comp', 'Companheiro animal'], [1, 'senso', 'Senso da natureza: +2 em Conhecimento (natureza) e Sobrevivência'], [1, 'emp', 'Empatia com a natureza'], [2, 'cam', 'Caminho da floresta (anda pela mata sem atraso)'], [3, 'rastro', 'Rastro invisível'],
    [4, 'tent', 'Resistir à tentação da natureza (+4 contra fadas)'], [5, 'forma', 'Forma selvagem 1/dia (animal Pequeno a Médio)'], [6, 'forma', 'Forma selvagem 2/dia'], [7, 'forma', 'Forma selvagem 3/dia'], [8, 'formag', 'Forma selvagem: animais Grandes'],
    [9, 'ven', 'Imunidade a venenos'], [10, 'forma', 'Forma selvagem 4/dia'], [11, 'formam', 'Forma selvagem: animais Miúdos'], [12, 'formap', 'Forma selvagem: plantas'], [13, 'faces', 'Mil faces (muda a aparência)'], [14, 'forma', 'Forma selvagem 5/dia'],
    [15, 'corpo', 'Corpo atemporal (não sofre penalidades da idade)'], [15, 'formag', 'Forma selvagem: animais Enormes'], [16, 'elem', 'Forma selvagem: elemental 1/dia'], [18, 'forma', 'Forma selvagem 6/dia'], [18, 'elem', 'Forma selvagem: elemental 2/dia'], [20, 'elem', 'Forma selvagem: elemental 3/dia (até Enorme)']]),
  feiticeiro: H([[1, 'fam', 'Invocar familiar']]),
  guerreiro: H([[1, 'tal', 'Talentos adicionais de guerreiro no 1º, 2º e a cada nível par']]),
  ladino: H([[1, 'furt', 'Ataque furtivo +1d6'], [1, 'arm', 'Encontrar armadilhas (CD acima de 20)'], [2, 'evas', 'Evasão'], [3, 'furt', 'Ataque furtivo +2d6'], [3, 'sent', 'Sentir armadilhas +1'], [4, 'esq', 'Esquiva sobrenatural'], [5, 'furt', 'Ataque furtivo +3d6'],
    [6, 'sent', 'Sentir armadilhas +2'], [7, 'furt', 'Ataque furtivo +4d6'], [8, 'esq', 'Esquiva sobrenatural aprimorada'], [9, 'furt', 'Ataque furtivo +5d6'], [9, 'sent', 'Sentir armadilhas +3'], [10, 'esp1', 'Habilidade especial (rolamento defensivo, evasão aprimorada, mente escorregadia…)'],
    [11, 'furt', 'Ataque furtivo +6d6'], [12, 'sent', 'Sentir armadilhas +4'], [13, 'furt', 'Ataque furtivo +7d6'], [13, 'esp2', 'Habilidade especial'], [15, 'furt', 'Ataque furtivo +8d6'], [15, 'sent', 'Sentir armadilhas +5'], [16, 'esp3', 'Habilidade especial'],
    [17, 'furt', 'Ataque furtivo +9d6'], [18, 'sent', 'Sentir armadilhas +6'], [19, 'furt', 'Ataque furtivo +10d6'], [19, 'esp4', 'Habilidade especial']]),
  mago: H([[1, 'fam', 'Invocar familiar'], [1, 'perg', 'Escrever Pergaminho (talento)'], [5, 'tal', 'Talento adicional de mago (metamágico, criação de item ou Dominar Magia) no 5º, 10º, 15º e 20º']]),
  monge: H([[1, 'rajada', 'Rajada de golpes: um ataque a mais com −2 em todos'], [1, 'desarm', 'Ataque desarmado aprimorado (dano de monge)'], [1, 'ca', 'Bônus na CA: Sabedoria (+1 a cada 5 níveis) sem armadura'], [1, 'tal', 'Talento adicional (Agarrar Aprimorado ou Ataque Atordoante)'],
    [2, 'evas', 'Evasão'], [2, 'tal2', 'Talento adicional (Reflexos de Combate ou Desviar Objetos)'], [3, 'mov', 'Movimento rápido (+3 m a cada 3 níveis)'], [3, 'mente', 'Mente tranquila: +2 contra encantamentos'], [4, 'ki', 'Golpe ki (mágico)'], [4, 'queda', 'Queda lenta (6 m)'],
    [5, 'pureza', 'Pureza corporal: imune a doenças'], [6, 'tal3', 'Talento adicional (Derrubar Aprimorado ou Desarme Aprimorado)'], [6, 'queda', 'Queda lenta (9 m)'], [7, 'integ', 'Integridade corporal: cura 2 × nível PV por dia'], [8, 'queda', 'Queda lenta (12 m)'],
    [9, 'evas', 'Evasão aprimorada'], [10, 'ki', 'Golpe ki (leal)'], [11, 'diam', 'Corpo de diamante: imune a venenos'], [11, 'rajada', 'Rajada de golpes maior (dois ataques a mais)'], [12, 'passo', 'Passo abundante (porta dimensional 1/dia)'],
    [13, 'alma', 'Alma de diamante: RM = 10 + nível'], [15, 'palma', 'Palma vibratória'], [16, 'ki', 'Golpe ki (adamante)'], [17, 'corpo', 'Corpo atemporal, língua do sol e da lua'], [19, 'vazio', 'Corpo vazio (etéreo)'], [20, 'perf', 'Auto perfeição: RD 10/mágica, vira extra-planar']]),
  paladino: H([[1, 'aura', 'Aura do bem'], [1, 'detectar', 'Detectar o mal à vontade'], [1, 'destruir', 'Destruir o mal 1/dia (+Car no ataque, +nível no dano)'], [2, 'graca', 'Graça divina: +Car em todas as resistências'], [2, 'maos', 'Cura pelas mãos: nível × Car PV por dia'],
    [3, 'coragem', 'Aura de coragem: imune a medo, aliados +4'], [3, 'saude', 'Saúde divina: imune a doenças'], [4, 'exp', 'Expulsar mortos-vivos (como clérigo 3 níveis abaixo)'], [5, 'destruir', 'Destruir o mal 2/dia'], [5, 'mont', 'Montaria especial'],
    [6, 'doenca', 'Remover doença 1/semana'], [9, 'doenca', 'Remover doença 2/semana'], [10, 'destruir', 'Destruir o mal 3/dia'], [12, 'doenca', 'Remover doença 3/semana'], [15, 'doenca', 'Remover doença 4/semana'], [15, 'destruir', 'Destruir o mal 4/dia'],
    [18, 'doenca', 'Remover doença 5/semana'], [20, 'destruir', 'Destruir o mal 5/dia']]),
  ranger: H([[1, 'ini', '1º inimigo predileto (+2 em perícias e dano contra ele)'], [1, 'rastrear', 'Rastrear (talento)'], [1, 'emp', 'Empatia com a natureza'], [2, 'estilo', 'Estilo de combate: arquearia ou duas armas'], [3, 'tol', 'Tolerância (talento)'],
    [4, 'comp', 'Companheiro animal'], [5, 'ini', '2º inimigo predileto'], [6, 'estilo', 'Estilo de combate aprimorado'], [7, 'cam', 'Caminho da floresta'], [8, 'rast', 'Rastreador eficaz'], [9, 'evas', 'Evasão'], [10, 'ini', '3º inimigo predileto'],
    [11, 'estilo', 'Domínio do estilo de combate'], [13, 'camu', 'Camuflagem'], [15, 'ini', '4º inimigo predileto'], [17, 'mim', 'Mimetismo'], [20, 'ini', '5º inimigo predileto']]),
};
/** As habilidades de classe que valem no nível (a mais alta de cada chave). */
function habilidadesNoNivel(classe, nivel) {
  const por = new Map();
  for (const h of HABILIDADES_DND[classe] || []) if (h.n <= nivel) por.set(h.k, h);
  return [...por.values()].sort((a, b) => a.n - b.n);
}
/** Dano desarmado do monge por nível (Médio; Pequeno na segunda coluna). */
const danoMonge = (n, pequeno) => (pequeno ? ['1d4', '1d6', '1d8', '1d10', '2d6', '2d8'] : ['1d6', '1d8', '1d10', '2d6', '2d8', '2d10'])[n >= 20 ? 5 : n >= 16 ? 4 : n >= 12 ? 3 : n >= 8 ? 2 : n >= 4 ? 1 : 0];
