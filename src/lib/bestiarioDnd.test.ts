import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BESTIARIO_DND, dificuldadeDoEncontro, neDoGrupo, nivelDeEncontro, ndEmTexto, notasDoMonstro, sugerirEncontroDnd } from './bestiarioDnd.ts';
import { validarCriatura } from './fichaMapa.ts';

test('Nível de Encontro como no Livro do Mestre', () => {
  assert.equal(nivelDeEncontro([3]), 3);
  assert.equal(nivelDeEncontro([3, 3]), 5); // dois de ND x = NE x+2
  assert.equal(nivelDeEncontro([1, 1, 1, 1]), 5); // quatro de ND 1 = NE 5
  assert.equal(nivelDeEncontro([0.5, 0.5]), 1); // dois de ND 1/2 = NE 1
  assert.equal(nivelDeEncontro([]), 0);
  assert.equal(neDoGrupo(4, 4), 4);
  assert.equal(neDoGrupo(4, 8), 6);
  assert.equal(dificuldadeDoEncontro(2, 4), 'Fácil');
  assert.equal(dificuldadeDoEncontro(4, 4), 'Desafiador');
  assert.equal(dificuldadeDoEncontro(6, 4), 'Difícil');
  assert.equal(dificuldadeDoEncontro(10, 4), 'Mortal');
  assert.deepEqual([0.25, 0.33, 0.5, 2].map(ndEmTexto), ['1/4', '1/3', '1/2', '2']);
});

test('bestiário de D&D: ids únicos e todo monstro vira criatura válida da biblioteca', () => {
  const ids = BESTIARIO_DND.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of BESTIARIO_DND) {
    const r = validarCriatura({ tipo: 'inimigo', nome: a.nome, pv_max: a.pv, defesa: a.ca, ataque: a.ataque, dano: a.dano, iniciativa: a.iniciativa, notas: notasDoMonstro(a) });
    assert.ok(r.ok, `${a.nome}: ${!r.ok && r.erro}`);
  }
});

test('encontro sugerido fica perto do NE do grupo', () => {
  let semente = 1;
  const sorte = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  for (const nivel of [1, 3, 5, 8]) {
    for (let i = 0; i < 20; i++) {
      const s = sugerirEncontroDnd(BESTIARIO_DND, nivel, 4, 0, sorte);
      assert.ok(s.escolhidos.length > 0, `nível ${nivel} sem monstros`);
      assert.ok(s.ne <= s.alvo + 0.5, `nível ${nivel}: NE ${s.ne} passou de ${s.alvo}`);
      assert.ok(s.ne >= s.alvo - 2, `nível ${nivel}: NE ${s.ne} longe de ${s.alvo}`);
    }
  }
});

test('lê monstros do Livro dos Monstros escaneado (bloco com rótulos e tabela)', async () => {
  const { lerMonstrosDoLivro, limparOcr, categoriaOficial } = await import('./monstrosDnd.ts');
  assert.equal(limparOcr('ld6+S, +O, 1O m, lld8'), '1d6+5, +0, 10 m, 11d8');
  assert.equal(categoriaOficial('Besta M;igica'), 'Besta Mágica');
  assert.equal(categoriaOficial('Kobold Combatente de 1° Nível Humanóide'), 'Humanoide');
  const livro = [
    'BICHO TESTE',
    'Besta Mágica (Grande) Dados de Vida: 5d10+15 (42 PV) Iniciativa: +7',
    'Deslocamento: 12 m (8 quadrados) Cla s e de Armadura: 15 (-1 tamanho, +3 Des, +3 natural), toque 12. surpresa 12 Ataque Base/Agarrar: +5/+12',
    'Ataque: Corpo a corpo: mordida +7 (dano: ld6+4 mais veneno) Ataque Total: Corpo a corpo: mordida +7 (dano: 1d6+4) Espaço/Alcance: 3 m/1,5 m',
    'Ataques Especiais: Veneno Qualidades Especiais: Visão no escuro 18 m, Redução de Dano 5/prata Testes de Resistência: Fort +7, Ref +7, Von +2',
    'Habilidades: For 17, Des 17, Con 16, lnt 7, Sab 13, Car 10 Pericias: Escalar +11 Talentos: Iniciativa Aprimorada Ambiente: Colinas quentes',
    'Organização: Solitário Nível de Desafio: S Tesouro: Nenhum Tendência: Sempre Neutro Progressão: 6-8 DV Ajuste de Nível: -',
    '\fOutro texto.',
    'Troll Teste Gigante (Grande) 6d8+36 (63 PV) +2 9 m (6 quadrados) 16 (-1 tamanho, +2 Des, +S natural), toque 11, surpresa 14',
    '+4/+14 Corpo a corpo: garra +9 (dano: 1d6+6)',
    'Corpo a corpo: 2 garras +9 (dano: 1d6+6) e mordida +4 (dano: 1d6+3)',
    '3 m/3 m Dilacerar 2d6+9 Visão no escuro 27 m, regeneração 5',
    'Montanhas frias Solitário 5 Padrão Geralmente Caótico e Mau',
  ].join('\n');
  const l = lerMonstrosDoLivro(livro);
  const bicho = l.find((m) => m.id === 'bicho-teste')!;
  assert.deepEqual([bicho.nd, bicho.categoria, bicho.tamanho, bicho.dv, bicho.pv, bicho.ca, bicho.toque, bicho.surpresa, bicho.iniciativa], [5, 'Besta Mágica', 'Grande', '5d10+15', 42, 15, 12, 12, 7]);
  assert.deepEqual([bicho.arma, bicho.ataque, bicho.dano, bicho.rd, bicho.pagina], ['mordida', 7, '1d6+4', '5/prata', 1]);
  const troll = l.find((m) => m.id === 'troll-teste')!;
  assert.deepEqual([troll.nd, troll.categoria, troll.pv, troll.ca, troll.toque, troll.arma, troll.ataque, troll.dano, troll.agarrar, troll.pagina], [5, 'Gigante', 63, 16, 11, 'garra', 9, '1d6+6', '+4/+14', 2]);
});

test('Livro dos Monstros lido do PDF: nomes e dados de vida corrigidos, números do SRD quando o monstro está nos dois', async () => {
  const { juntarBestiarioDnd, limparDadosDeVida } = await import('./bestiarioDnd.ts');
  assert.equal(limparDadosDeVida('4dl 0+4'), '4d10+4');
  assert.equal(limparDadosDeVida('l 4d8+84'), '14d8+84');
  assert.equal(limparDadosDeVida('Sd8+23'), '5d8+23');
  assert.equal(limparDadosDeVida('sem dados'), 'sem dados');
  const goblinSrd = BESTIARIO_DND.find((a) => a.id === 'goblin')!;
  const livro = [
    { ...goblinSrd, tamanho: 'Médio' as const, iniciativa: 0, descricao: 'Do livro.', pagina: 149 },
    { ...goblinSrd, id: 'l1ch', nome: 'L1ch', dv: '11dl2', ataqueTexto: 'à d1stãncia', descricao: '' },
  ] as never[];
  const lista = juntarBestiarioDnd(livro);
  const goblin = lista.find((a) => a.nome === 'Goblin')!;
  assert.equal(goblin.tamanho, goblinSrd.tamanho);
  assert.equal(goblin.iniciativa, goblinSrd.iniciativa);
  assert.equal(goblin.descricao, 'Do livro.');
  const lich = lista.find((a) => a.nome === 'Lich') as unknown as { dv: string; ataqueTexto: string };
  assert.equal(lich.dv, '11d12');
  assert.equal(lich.ataqueTexto, 'à distãncia');
  assert.equal(lista.filter((a) => a.nome === 'Goblin').length, 1);
});

test('filtrarPorTerreno: só as criaturas do lugar, ou a lista toda quando há poucas', async () => {
  const { filtrarPorTerreno, BESTIARIO_DND } = await import('./bestiarioDnd.ts');
  const cripta = filtrarPorTerreno(BESTIARIO_DND, 'cripta');
  assert.ok(cripta.length >= 4 && cripta.length < BESTIARIO_DND.length);
  assert.ok(cripta.every((a) => a.categoria === 'Morto-vivo' || /esqueleto|zumbi|carni|sombra|apari|vamp|cultista|rato/i.test(a.nome)));
  assert.equal(filtrarPorTerreno(BESTIARIO_DND, 'nao-existe').length, BESTIARIO_DND.length);
});
