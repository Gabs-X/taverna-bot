// Biblioteca de NPCs e inimigos do mestre: guarda uma criatura de uma campanha (com a ficha completa e a imagem) e
// traz de volta em qualquer outra campanha dele, do mesmo sistema. Os NPCs prontos (com ficha) são montados na página.
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { db } from '../db.ts';
import type { Criatura } from '../lib/fichaMapa.ts';
import { PASTA, servirImagem } from './mapaArquivos.ts';

type Resposta = { status: number; corpo: unknown };
const ok = (corpo: Record<string, unknown> = {}): Resposta => ({ status: 200, corpo: { ok: true, ...corpo } });
const erro = (status: number, msg: string): Resposta => ({ status, corpo: { erro: msg } });

export const MAX_NPCS_DO_MESTRE = 200;
const CAMPOS_CRIATURA = ['tipo', 'categoria', 'nome', 'tamanho', 'pv_max', 'defesa', 'ataque', 'dano', 'limiar_maior', 'limiar_grave', 'notas', 'iniciativa'] as const;

type Guardada = { id: number; dono_id: string; sistema: string; tipo: string; categoria: string; nome: string; dados: string; ficha: string | null; imagem: string | null; criada_em: number };

export type CtxNpcs = {
  c: { id: number; guild_id: string; mestre_id: string; sistema: string };
  criatura: (id: number) => (Record<string, unknown> & { id: number; imagem: string | null }) | undefined;
  criarCriatura: (v: Criatura) => number;
  avisar: () => void;
};

/** Cópia da imagem com outro nome: a biblioteca e a campanha apagam cada uma a sua sem estragar a outra. */
function copiarImagem(arquivo: string | null, prefixo: string) {
  if (!arquivo || /[\\/]/.test(arquivo) || !existsSync(`${PASTA}/${arquivo}`)) return null;
  const novo = `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${arquivo.slice(arquivo.lastIndexOf('.'))}`;
  copyFileSync(`${PASTA}/${arquivo}`, `${PASTA}/${novo}`);
  return novo;
}

const colunasFicha = () => (db.prepare('PRAGMA table_info(fichas)').all() as { name: string }[]).map((x) => x.name);

function resumoDe(g: Guardada) {
  const d = JSON.parse(g.dados) as Record<string, unknown>;
  const f = g.ficha ? (JSON.parse(g.ficha) as Record<string, unknown>) : null;
  const partes = f ? [`${f.raca ? `${f.raca} ` : ''}${f.classe} ${f.nivel}`, `PV ${f.pv_max}`, `CA ${f.ca}`] : [d.pv_max ? `PV ${d.pv_max}` : '', d.defesa !== null && d.defesa !== undefined ? `Def ${d.defesa}` : '', d.dano ? `dano ${d.dano}` : ''];
  return partes.filter(Boolean).join(' · ');
}

export function listaNpcsDoMestre(ctx: CtxNpcs) {
  const linhas = db.prepare('SELECT * FROM mestre_criaturas WHERE dono_id = ? AND sistema = ? ORDER BY tipo, nome COLLATE NOCASE').all(ctx.c.mestre_id, ctx.c.sistema) as Guardada[];
  return {
    lista: linhas.map((g) => ({
      id: g.id, nome: g.nome, tipo: g.tipo, categoria: g.categoria, temFicha: !!g.ficha, resumo: resumoDe(g),
      avatar: g.imagem ? `/api/m/${ctx.c.id}/npcs/imagem/${g.id}` : null,
    })),
  };
}

export function servirImagemNpc(ctx: CtxNpcs, res: ServerResponse, id: string) {
  const g = db.prepare('SELECT imagem FROM mestre_criaturas WHERE id = ? AND dono_id = ?').get(Number(id), ctx.c.mestre_id) as { imagem: string | null } | undefined;
  return servirImagem(res, g?.imagem);
}

export function tratarNpcs(ctx: CtxNpcs, acao: string, b: Record<string, unknown>): Resposta | undefined {
  const { c } = ctx, dono = c.mestre_id;

  // Guarda a criatura desta campanha (com ficha e imagem) na biblioteca do mestre; o mesmo nome é atualizado.
  if (acao === 'npcs/guardar') {
    const cr = ctx.criatura(Number(b.id));
    if (!cr) return erro(404, 'Personagem da biblioteca não encontrado.');
    const dados = JSON.stringify(Object.fromEntries(CAMPOS_CRIATURA.map((k) => [k, cr[k] ?? null])));
    const f = db.prepare('SELECT * FROM fichas WHERE guild_id = ? AND user_id = ?').get(c.guild_id, `cr:${cr.id}`) as Record<string, unknown> | undefined;
    let ficha: string | null = null;
    if (f && c.sistema === 'dnd') { const { guild_id: _g, user_id: _u, ...resto } = f; ficha = JSON.stringify(resto); }
    const ja = db.prepare('SELECT * FROM mestre_criaturas WHERE dono_id = ? AND sistema = ? AND nome = ? COLLATE NOCASE').get(dono, c.sistema, String(cr.nome)) as Guardada | undefined;
    if (!ja && (db.prepare('SELECT COUNT(*) n FROM mestre_criaturas WHERE dono_id = ?').get(dono) as { n: number }).n >= MAX_NPCS_DO_MESTRE)
      return erro(400, `Sua biblioteca chegou a ${MAX_NPCS_DO_MESTRE} personagens. Apague alguns antes.`);
    const imagem = copiarImagem(cr.imagem, `bib-${dono}`);
    if (ja) {
      if (ja.imagem) rmSync(`${PASTA}/${ja.imagem}`, { force: true });
      db.prepare('UPDATE mestre_criaturas SET tipo = ?, categoria = ?, dados = ?, ficha = ?, imagem = ? WHERE id = ?').run(String(cr.tipo), String(cr.categoria ?? ''), dados, ficha, imagem, ja.id);
      return ok({ id: ja.id, atualizado: true });
    }
    const id = Number(
      db.prepare('INSERT INTO mestre_criaturas (dono_id, sistema, tipo, categoria, nome, dados, ficha, imagem, criada_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(dono, c.sistema, String(cr.tipo), String(cr.categoria ?? ''), String(cr.nome), dados, ficha, imagem, Date.now()).lastInsertRowid,
    );
    return ok({ id, atualizado: false });
  }

  // Traz da biblioteca do mestre para esta campanha (uma entrada nova, com a ficha e a imagem copiadas).
  if (acao === 'npcs/trazer') {
    const g = db.prepare('SELECT * FROM mestre_criaturas WHERE id = ? AND dono_id = ?').get(Number(b.id), dono) as Guardada | undefined;
    if (!g) return erro(404, 'Esse personagem não está mais na sua biblioteca.');
    if (g.sistema !== c.sistema) return erro(400, 'Esse personagem é de outro sistema.');
    if ((db.prepare('SELECT COUNT(*) AS n FROM campanha_criaturas WHERE campanha_id = ?').get(c.id) as { n: number }).n >= 300) return erro(400, 'A biblioteca da campanha chegou a 300 personagens.');
    const d = JSON.parse(g.dados) as Criatura;
    const id = ctx.criarCriatura({ ...d, tipo: d.tipo === 'inimigo' ? 'inimigo' : 'npc', categoria: d.categoria ?? '' });
    const imagem = copiarImagem(g.imagem, `cri-${c.id}-${id}`);
    if (imagem) db.prepare('UPDATE campanha_criaturas SET imagem = ?, versao_img = versao_img + 1 WHERE id = ?').run(imagem, id);
    if (g.ficha) {
      const f = JSON.parse(g.ficha) as Record<string, unknown>, cols = colunasFicha().filter((k) => k !== 'guild_id' && k !== 'user_id' && k in f);
      db.prepare(`INSERT OR REPLACE INTO fichas (guild_id, user_id, ${cols.join(', ')}) VALUES (?, ?, ${cols.map(() => '?').join(', ')})`).run(
        c.guild_id, `cr:${id}`, ...cols.map((k) => f[k] as string | number | null),
      );
    }
    ctx.avisar();
    return ok({ id, nome: g.nome });
  }

  if (acao === 'npcs/apagar') {
    const g = db.prepare('SELECT * FROM mestre_criaturas WHERE id = ? AND dono_id = ?').get(Number(b.id), dono) as Guardada | undefined;
    if (!g) return erro(404, 'Esse personagem não está mais na sua biblioteca.');
    if (g.imagem) rmSync(`${PASTA}/${g.imagem}`, { force: true });
    db.prepare('DELETE FROM mestre_criaturas WHERE id = ?').run(g.id);
    return ok();
  }

  return undefined;
}
