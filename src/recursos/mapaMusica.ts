// Trilhas da campanha: as prontas (AMBIENTES) mais as que o mestre monta com um nome e um link. Servem à gaveta de
// música, às cenas (trilha que toca ao abrir), ao roteiro e ao combate (trilha que toca quando começa).
import { db } from '../db.ts';
import { ehAmbiente, trilhaPronta, TRILHAS_PRONTAS, type Trilha } from '../lib/ambientes.ts';

export const MAX_TRILHAS = 40;
type TrilhaSalva = { id: number; nome: string; busca: string; loop: number };

/** As trilhas que o mestre montou nesta campanha (id "t" + número). */
export function trilhasDaCampanha(campanhaId: number): Trilha[] {
  return (db.prepare('SELECT id, nome, busca, loop FROM campanha_trilhas WHERE campanha_id = ? ORDER BY nome COLLATE NOCASE').all(campanhaId) as TrilhaSalva[])
    .map((t) => ({ id: `t${t.id}`, nome: t.nome, busca: t.busca, loop: !!t.loop }));
}

/** Todas as trilhas que a mesa pode tocar: as prontas e as da campanha. */
export const todasAsTrilhas = (campanhaId: number) => [...TRILHAS_PRONTAS, ...trilhasDaCampanha(campanhaId)];

/** A trilha pelo id (pronta ou da campanha), ou undefined se não existe (ou foi apagada). */
export function acharTrilha(campanhaId: number, id: unknown): Trilha | undefined {
  if (ehAmbiente(id)) return trilhaPronta(id);
  const m = typeof id === 'string' ? /^t(\d{1,9})$/.exec(id) : null;
  if (!m) return undefined;
  const t = db.prepare('SELECT id, nome, busca, loop FROM campanha_trilhas WHERE id = ? AND campanha_id = ?').get(Number(m[1]), campanhaId) as TrilhaSalva | undefined;
  return t ? { id: `t${t.id}`, nome: t.nome, busca: t.busca, loop: !!t.loop } : undefined;
}

/** Salva (nova ou editada) uma trilha da campanha; devolve o id ou o erro. */
export function salvarTrilha(campanhaId: number, v: { id?: unknown; nome: string; busca: string; loop: boolean }): string | { id: string } {
  const editar = typeof v.id === 'string' ? /^t(\d{1,9})$/.exec(v.id) : null;
  const mesmoNome = db.prepare('SELECT id FROM campanha_trilhas WHERE campanha_id = ? AND nome = ? COLLATE NOCASE').get(campanhaId, v.nome) as { id: number } | undefined;
  if (mesmoNome && mesmoNome.id !== Number(editar?.[1])) return 'Já tem uma trilha com esse nome.';
  if (editar) {
    const r = db.prepare('UPDATE campanha_trilhas SET nome = ?, busca = ?, loop = ? WHERE id = ? AND campanha_id = ?').run(v.nome, v.busca, v.loop ? 1 : 0, Number(editar[1]), campanhaId);
    return r.changes ? { id: v.id as string } : 'Essa trilha não existe mais.';
  }
  const n = (db.prepare('SELECT COUNT(*) AS n FROM campanha_trilhas WHERE campanha_id = ?').get(campanhaId) as { n: number }).n;
  if (n >= MAX_TRILHAS) return `A campanha já tem ${MAX_TRILHAS} trilhas. Apague alguma antes.`;
  const r = db.prepare('INSERT INTO campanha_trilhas (campanha_id, nome, busca, loop, criada_em) VALUES (?, ?, ?, ?, ?)').run(campanhaId, v.nome, v.busca, v.loop ? 1 : 0, Date.now());
  return { id: `t${r.lastInsertRowid}` };
}

/** Apaga a trilha e tira ela das cenas, do roteiro e do combate que a usavam. */
export function apagarTrilha(campanhaId: number, id: unknown): boolean {
  const m = typeof id === 'string' ? /^t(\d{1,9})$/.exec(id) : null;
  if (!m) return false;
  const r = db.prepare('DELETE FROM campanha_trilhas WHERE id = ? AND campanha_id = ?').run(Number(m[1]), campanhaId);
  if (!r.changes) return false;
  db.prepare('UPDATE mapa_cenas SET ambiente = NULL WHERE campanha_id = ? AND ambiente = ?').run(campanhaId, id as string);
  db.prepare('UPDATE campanha_roteiro SET ambiente = NULL WHERE campanha_id = ? AND ambiente = ?').run(campanhaId, id as string);
  db.prepare('UPDATE mapas SET musica_combate = NULL WHERE campanha_id = ? AND musica_combate = ?').run(campanhaId, id as string);
  return true;
}

/** Apaga as trilhas da campanha (quando ela é apagada). */
export const esquecerTrilhas = (campanhaId: number) => db.prepare('DELETE FROM campanha_trilhas WHERE campanha_id = ?').run(campanhaId);
