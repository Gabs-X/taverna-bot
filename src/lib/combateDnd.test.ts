import assert from 'node:assert/strict';
import { test } from 'node:test';
import { danoComRD, dvMaximoDaExpulsao, lerDecisivo, lerRD, multiplicarDano, resolverAtaqueDnd, resolverExpulsao, rodadasDeFuria, somarEfeitos, EFEITO_DND, limparMods } from './combateDnd.ts';

test('decisivo, confirmação e dano do crítico no 3.5', () => {
  assert.deepEqual(lerDecisivo('19-20/x2'), { de: 19, mult: 2 });
  assert.deepEqual(lerDecisivo('x3'), { de: 20, mult: 3 });
  assert.deepEqual(lerDecisivo('18–20/x2'), { de: 18, mult: 2 });
  assert.deepEqual(lerDecisivo(''), { de: 20, mult: 2 });
  // 19 natural com espada longa: ameaça; confirmação acerta a CA: crítico.
  assert.deepEqual(resolverAtaqueDnd({ natural: 19, total: 24, ca: 18, ameacaDe: 19, confirmacao: { natural: 8, total: 13 } }), { acertou: true, decidido: true, ameaca: true, critico: false });
  assert.equal(resolverAtaqueDnd({ natural: 19, total: 24, ca: 18, ameacaDe: 19, confirmacao: { natural: 14, total: 19 } }).critico, true);
  // 20 natural sempre acerta; 1 natural sempre erra; ameaça que não acerta não é ameaça.
  assert.equal(resolverAtaqueDnd({ natural: 20, total: 21, ca: 40, ameacaDe: 20 }).acertou, true);
  assert.equal(resolverAtaqueDnd({ natural: 1, total: 30, ca: 10, ameacaDe: 19 }).acertou, false);
  assert.equal(resolverAtaqueDnd({ natural: 19, total: 20, ca: 25, ameacaDe: 19 }).ameaca, false);
  // Sem CA conhecida: só o 20 e o 1 decidem.
  assert.equal(resolverAtaqueDnd({ natural: 12, total: 20, ca: null, ameacaDe: 20 }).decidido, false);
  assert.equal(multiplicarDano('1d12+8', 3), '3d12+24');
  assert.equal(multiplicarDano('2d6-1', 2), '4d6-2');
  assert.equal(multiplicarDano('1d8', 1), '1d8');
});

test('redução de dano, efeitos e expulsão', () => {
  assert.deepEqual(lerRD('5/prata'), { valor: 5, vence: 'prata' });
  assert.deepEqual(lerRD('Redução de Dano 10/–'), { valor: 10, vence: '-' });
  assert.equal(lerRD(''), null);
  assert.equal(danoComRD(12, { valor: 5 }, false), 7);
  assert.equal(danoComRD(3, { valor: 5 }, false), 0);
  assert.equal(danoComRD(12, { valor: 5 }, true), 12);
  const m = somarEfeitos([EFEITO_DND.get('furia')!.mods, EFEITO_DND.get('bencao')!.mods, EFEITO_DND.get('cego')!.mods]);
  assert.deepEqual(m, { forca: 4, constituicao: 4, von: 2, ca: -4, ataque: 1, perdeDes: true });
  assert.deepEqual(limparMods({ forca: '16', ca: 2.4, lixo: 9, perdeDes: 1 }), { forca: 16, ca: 2, perdeDes: true });
  assert.equal(rodadasDeFuria(20), 3 + 7); // Con 20 vira 24 na fúria: +7
  assert.equal(dvMaximoDaExpulsao(11, 5), 5);
  assert.equal(dvMaximoDaExpulsao(22, 5), 9);
  assert.equal(dvMaximoDaExpulsao(0, 5), 1);
  const r = resolverExpulsao([{ id: 1, nome: 'Zumbi', dv: 2, distancia: 3 }, { id: 2, nome: 'Esqueleto', dv: 1, distancia: 1 }, { id: 3, nome: 'Aparição', dv: 5, distancia: 2 }, { id: 4, nome: 'Carniçal', dv: 2, distancia: 9 }], 4, 6, 5);
  assert.deepEqual(r.afetados.map((a) => [a.nome, a.destruido]), [['Esqueleto', true], ['Zumbi', true], ['Carniçal', true]]);
  assert.equal(r.sobra, 1);
});
