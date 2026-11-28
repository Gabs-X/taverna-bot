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
