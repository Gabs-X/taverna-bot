import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock, test } from 'node:test';
import type { VoiceState } from 'discord.js';

// Banco próprio numa pasta temporária (o db.ts abre dados/taverna.db na pasta atual).
process.chdir(mkdtempSync(join(tmpdir(), 'taverna-tela-')));
const { db } = await import('../db.ts');
const { aoMudarVozTela, TOLERANCIA_SAIDA } = await import('../recursos/tela.ts');

const voz = (canal: string | null) => ({ channelId: canal, guild: { id: 'g1' }, member: { id: 'u1' } }) as unknown as VoiceState;
const abrir = (msg: string, call: string) =>
  db.prepare('INSERT INTO telas (msg_id, guild_id, canal_id, user_id, call_id, titulo, inicio) VALUES (?, ?, ?, ?, ?, ?, ?)').run(msg, 'g1', 'c1', 'u1', call, '', Date.now());
const callDe = (msg: string) => (db.prepare('SELECT call_id FROM telas WHERE msg_id = ?').get(msg) as { call_id: string } | undefined)?.call_id;

test('/tela: cair da call por um instante não encerra; sair de vez encerra depois da tolerância; trocar de call segue a call nova', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    abrir('m1', 'callA');

    // O Discord derruba a voz e reconecta logo: o aviso continua.
    await aoMudarVozTela(voz('callA'), voz(null));
    mock.timers.tick(TOLERANCIA_SAIDA / 3);
    await aoMudarVozTela(voz(null), voz('callA'));
    mock.timers.tick(TOLERANCIA_SAIDA * 2);
    assert.equal(callDe('m1'), 'callA');

    // Trocou de call: o aviso passa a seguir a nova (e sair da antiga não conta mais).
    await aoMudarVozTela(voz('callA'), voz('callB'));
    assert.equal(callDe('m1'), 'callB');

    // Caiu e voltou em outra call: segue a outra.
    await aoMudarVozTela(voz('callB'), voz(null));
    await aoMudarVozTela(voz(null), voz('callC'));
    mock.timers.tick(TOLERANCIA_SAIDA * 2);
    assert.equal(callDe('m1'), 'callC');

    // Saiu de vez: encerra só depois da tolerância.
    await aoMudarVozTela(voz('callC'), voz(null));
    mock.timers.tick(TOLERANCIA_SAIDA - 1000);
    assert.equal(callDe('m1'), 'callC');
    mock.timers.tick(2000);
    await new Promise((r) => setImmediate(r));
    assert.equal(callDe('m1'), undefined);
  } finally {
    mock.timers.reset();
  }
});
