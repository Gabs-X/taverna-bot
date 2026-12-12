import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PERICIAS, PERICIAS_DE_CLASSE, custoDasGraduacoes, graduacaoMaxima } from './dnd35.ts';
import { grimorioInicial, lerItens, lerMagiasDoLivro, limparNome, magiasAdicionais, magiasConhecidas, magiasPorDia, nivelMaximoDeMagia } from './magiasDnd.ts';

test('magias por dia com as adicionais do atributo', () => {
  // Mago 1 com Int 16 (+3): 3 truques e 1+1 de 1º.
  assert.deepEqual(magiasPorDia('mago', 1, 16).slice(0, 3), [3, 2, null]);
  // Clérigo 3 com Sab 14 (+2): 4 / 2+1 / 1+1.
  assert.deepEqual(magiasPorDia('clerigo', 3, 14).slice(0, 4), [4, 3, 2, null]);
  // Sem atributo 10 + nível, não lança aquele nível.
  assert.equal(magiasPorDia('mago', 5, 12)[3], 0);
  // Paladino só a partir do 4º nível; no 4º, 0 de base (só com Sab alta).
  assert.deepEqual(magiasPorDia('paladino', 3, 14).slice(0, 2), [null, null]);
  assert.deepEqual(magiasPorDia('paladino', 4, 14).slice(0, 3), [null, 1, null]);
  assert.deepEqual(magiasPorDia('paladino', 4, 10).slice(0, 2), [null, 0]);
  assert.deepEqual([magiasAdicionais(12, 1), magiasAdicionais(18, 1), magiasAdicionais(18, 4), magiasAdicionais(18, 5), magiasAdicionais(26, 1)], [1, 1, 1, 0, 2]);
  assert.deepEqual(magiasConhecidas('feiticeiro', 4), [6, 3, 1]);
  assert.deepEqual(magiasConhecidas('bardo', 2), [5, 2]);
  assert.equal(magiasConhecidas('mago', 3), null);
  assert.deepEqual(grimorioInicial(3, 16), { primeiro: 6, porNivel: 4 });
  assert.deepEqual(['mago', 'bardo', 'ranger', 'paladino'].map((c) => nivelMaximoDeMagia(c as 'mago', 7)), [4, 3, 1, 1]);
  assert.equal(nivelMaximoDeMagia('ranger', 2), -1);
});

test('perícias de classe e graduações', () => {
  const ids = new Set(PERICIAS.map((p) => p.id));
  for (const [c, l] of Object.entries(PERICIAS_DE_CLASSE)) for (const id of l) assert.ok(ids.has(id), `${c}: ${id}`);
  assert.ok(PERICIAS_DE_CLASSE.ladino.includes('abrir-fechaduras'));
  assert.equal(graduacaoMaxima(1, true), 4);
  assert.equal(graduacaoMaxima(1, false), 2);
  const g = new Map([['escalar', 4], ['blefar', 2]]);
  assert.equal(custoDasGraduacoes(g, (id) => PERICIAS_DE_CLASSE.guerreiro.includes(id)), 8);
});

test('nomes e itens das listas de magias', () => {
  assert.equal(limparNome('IdentificaçãoM'), 'Identificação');
  assert.equal(limparNome('Augúrio MF'), 'Augúrio MF');
  assert.equal(limparNome('AugúrioMF'), 'Augúrio');
  assert.equal(limparNome('Univ Permanência'), 'Permanência');
  const itens = lerItens('Luz Forte: Um objeto brilha. Riso Bobo de Fulano: O alvo ri sem parar. Proteção Contra o Frio: +2 contra frio.');
  assert.deepEqual(itens.map((i) => i.nome), ['Luz Forte', 'Riso Bobo de Fulano', 'Proteção Contra o Frio']);
  assert.equal(itens[1].resumo, 'O alvo ri sem parar.');
});

test('lê listas, domínios e fichas de um livro de mentira', () => {
  const livro = [
    'MAGIAS DE BARDO',
    'MAGIAS DE NÍVEL 0 DE BARDO (Truques)',
    'Faísca Teste: Solta uma faísca. Eco Teste: Repete um som.',
    'MAGIAS DE 1 NÍVEL DE BARDO',
    'Sono Teste: Faz dormir.',
    'MAGIAS DE CLÉRIGO',
    'MAGIAS DE 1 NÍVEL DE CLÉRIGO',
    'Sono Teste: Faz dormir.',
    'DOMÍNIOS DE CLÉRIGO',
    'DOMÍNIO DOS ANIMAIS',
    'Deuses: Fulana. Poderes Concedidos: Fala com bichos.',
    'Magias do Domínio dos Animais',
    '1 Sono Teste: Faz dormir. 2 Eco Teste: Repete.',
    'MAGIAS DE FEITICEIRO E MAGO',
    'MAGIAS DE NÍVEL 0 DE FEITICEIRO E MAGO',
    'Faísca Teste: Solta uma faísca.',
    'Eco Teste',
    'Ilusão (Sensação)',
    'Nível: Brd 0, Animal 2 Componentes: V Tempo de Execução: 1 ação padrão Alcance: Curto Duração: 1 rodada',
    'Texto da magia.',
    '\fFaísca Teste',
    'Evocação [Fogo]',
    '',
    'Nível: Brd 0, Fet/Mag 0 Componentes: V, G Tempo de Execução: 1 ação padrão Alcance: Toque Alvo: Uma criatura Duração: Instantânea Teste de Resistência: Reflexos anula Resistência à Magia: Sim',
    'Texto.',
    'Sono Teste',
    'Encantamento (Compulsão) [Ação Mental]',
    'Nível: Brd 1, Clr 1, Animal 1 Componentes: V Duração: 1 minuto/nível',
  ].join('\n');
  const r = lerMagiasDoLivro(livro);
  const faisca = r.magias.find((m) => m.id === 'faisca-teste')!;
  assert.deepEqual(faisca.classes, { bardo: 0, feiticeiro: 0, mago: 0 });
  assert.equal(faisca.resumo, 'Solta uma faísca.');
  assert.equal(faisca.escola, 'Evocação [Fogo]');
  assert.equal(faisca.alcance, 'Toque');
  assert.equal(faisca.resistencia, 'Reflexos anula');
  assert.equal(faisca.pagina, 2);
  const sono = r.magias.find((m) => m.id === 'sono-teste')!;
  assert.deepEqual(sono.classes, { bardo: 1, clerigo: 1 });
  assert.deepEqual(sono.dominios, { animal: 1 });
  assert.equal(r.magias.find((m) => m.id === 'eco-teste')!.dominios.animal, 2);
  assert.deepEqual(r.dominios[0].magias, { 1: 'sono-teste', 2: 'eco-teste' });
  assert.equal(r.dominios[0].deuses, 'Fulana');
});

test('talentos lidos do livro e detalhes da ficha limpos', async () => {
  const { lerTalentosDoLivro } = await import('./talentosDnd.ts');
  const { validarDetalhes } = await import('./fichaMapa.ts');
  const livro = [
    'NOME DO TALENTO [Tipo do Talento]',
    'Descrição genérica.',
    'GOLPE TESTE [Geral]',
    'O personagem bate forte. Pré-requisitos: For 13, Ataque Base Teste. Benefício: +2 no dano. Normal: sem bônus.',
    'Especial: Um guerreiro pode escolher Golpe Teste como um de seus talentos adicionais.',
    '\f',
    'FOCO TESTE [Geral]',
    'Benefício: +1 no ataque com a arma escolhida. Especial: O personagem pode adquirir esse talento diversas vezes.',
  ].join('\n');
  const t = lerTalentosDoLivro(livro);
  assert.deepEqual(t.map((x) => x.nome), ['Foco Teste', 'Golpe Teste']);
  const golpe = t.find((x) => x.id === 'golpe-teste')!;
  assert.equal(golpe.prerequisitos, 'For 13, Ataque Base Teste');
  assert.equal(golpe.beneficio, '+2 no dano.');
  assert.ok(golpe.guerreiro);
  assert.ok(t.find((x) => x.id === 'foco-teste')!.varias);
  assert.equal(t.find((x) => x.id === 'foco-teste')!.pagina, 2);

  const d = JSON.parse(validarDetalhes({
    xp: 1500.7, moedas: { po: 30, pp: -4 }, identidade: { tendencia: 'Leal e Bom', idiomas: 'Comum, Anão', lixo: 'x' },
    armas: [{ arma: 'espada-longa', bonus: 9, obra: 1 }, { nome: 'sem id' }], talentos: [{ id: 'foco-em-arma', escolha: 'espada-longa' }],
    itens: [{ nome: 'Corda', qtd: 2, peso: 5 }], naoLetal: 3, campoEstranho: 1,
  }));
  assert.equal(d.xp, 1501);
  assert.deepEqual(d.moedas, { pc: 0, pp: 0, po: 30, pl: 0 });
  assert.equal(d.identidade.tendencia, 'Leal e Bom');
  assert.equal(d.identidade.lixo, undefined);
  assert.deepEqual(d.armas, [{ arma: 'espada-longa', nome: '', bonus: 5, obra: true, notas: '', atqExtra: 0, danoExtra: 0, dano: '', decisivo: '', extra: '', secundaria: false }]);
  // Arma própria: guarda nome, descrição, acerto, dano, alcance, tipo e os atributos que somam.
  const propria = JSON.parse(validarDetalhes({ armas: [{ arma: 'propria', nome: 'Lâmina do Crepúsculo', notas: 'Brilha perto de mortos-vivos', atqExtra: 3, danoExtra: 99, dano: '2d6', decisivo: '19-20/x2', distancia: 12, tipoDano: 'Cortante', atr: 'destreza', atrDano: 'hack' }] })).armas[0];
  assert.deepEqual([propria.nome, propria.notas, propria.atqExtra, propria.danoExtra, propria.dano, propria.decisivo, propria.distancia, propria.tipoDano, propria.atr, propria.atrDano],
    ['Lâmina do Crepúsculo', 'Brilha perto de mortos-vivos', 3, 30, '2d6', '19-20/x2', 12, 'Cortante', 'destreza', 'forca']);
  assert.equal(d.itens[0].peso, 5);
  assert.equal(d.campoEstranho, undefined);
  assert.throws(() => validarDetalhes('{quebrado'));
});
