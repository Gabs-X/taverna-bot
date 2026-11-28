// Grimório do D&D 3.5 no mapa: catálogo de magias (lido do Livro do Jogador para dados/magias/dnd.json),
// magias conhecidas, preparadas e lançadas de cada personagem, e as regras de perícia para a ficha guiada.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { db } from '../db.ts';
import { PERICIAS, PERICIAS_DE_CLASSE } from '../lib/dnd35.ts';
import { validarDetalhes } from '../lib/fichaMapa.ts';
import { EFEITOS_DND } from '../lib/combateDnd.ts';
import {
  ATRIBUTO_MAGIA, CONJURADORES, ESPONTANEO, idDe, magiasConhecidas, magiasPorDia, nivelMaximoDeMagia, tabelasDeMagia, temDominio,
  type CatalogoMagias, type Conjurador, type Magia,
} from '../lib/magiasDnd.ts';
import type { Mesa } from './mapaMesa.ts';

type Resposta = { status: number; corpo: unknown };
const ok = (corpo: Record<string, unknown> = {}): Resposta => ({ status: 200, corpo: { ok: true, ...corpo } });
const erro = (status: number, msg: string): Resposta => ({ status, corpo: { erro: msg } });

// ---------- Catálogo ----------

const ARQUIVO = 'dados/livro-dnd.json';
let cache: { mtime: number; cat: CatalogoMagias; porId: Map<string, Magia> } | null = null;
export function catalogoMagias() {
  if (!existsSync(ARQUIVO)) return null;
  const mtime = statSync(ARQUIVO).mtimeMs;
  if (cache?.mtime !== mtime) {
    try {
      const cat = JSON.parse(readFileSync(ARQUIVO, 'utf8')) as CatalogoMagias;
      cache = { mtime, cat, porId: new Map(cat.magias.map((m) => [m.id, m])) };
    } catch (e) {
      console.error('[mapa] catálogo de magias ilegível:', e);
      return null;
    }
  }
  return cache;
}

// ---------- Personagem ----------

type Linha = { id: number; magia: string; nivel: number; tipo: 'conhecida' | 'preparada' | 'dominio' | 'gasta'; usada: number };
const linhasDe = (g: string, u: string) =>
  db.prepare('SELECT id, magia, nivel, tipo, usada FROM personagem_magias WHERE guild_id = ? AND user_id = ? ORDER BY nivel, id').all(g, u) as Linha[];

function guiaDe(ficha: Record<string, unknown>) {
  try {
    const g = JSON.parse(String(ficha.guia || '{}'));
    return g && typeof g === 'object' ? (g as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Classe conjuradora da ficha (pela criação guiada ou pelo nome da classe). */
export function conjuradorDe(ficha: Record<string, unknown> | undefined): Conjurador | null {
  if (!ficha) return null;
  const pela = String(guiaDe(ficha).classe ?? '') || idDe(String(ficha.classe ?? ''));
  return (CONJURADORES as readonly string[]).includes(pela) ? (pela as Conjurador) : null;
}

/** Tudo o que o grimório mostra de um personagem. */
function grimorio(m: Mesa, u: string) {
  const ficha = m.ficha(u);
  const classe = conjuradorDe(ficha);
  if (!ficha || !classe) return null;
  const nivel = Number(ficha.nivel) || 1, atributo = ATRIBUTO_MAGIA[classe];
  const dominios = Array.isArray(guiaDe(ficha).dominios) ? (guiaDe(ficha).dominios as string[]).slice(0, 2) : [];
  return {
    classe, nivel, atributo, valorAtributo: Number(ficha[atributo]) || 10,
    porDia: magiasPorDia(classe, nivel, Number(ficha[atributo]) || 10),
    conhecidasMax: magiasConhecidas(classe, nivel),
    nivelMaximo: nivelMaximoDeMagia(classe, nivel),
    espontaneo: ESPONTANEO(classe),
    dominios: classe === 'clerigo' ? dominios : [],
    linhas: linhasDe(m.c.guild_id, u),
  };
}

/** Volta tudo do dia: preparadas prontas de novo e espaços gastos livres (no descanso). */
export function recuperarMagias(guildId: string, userId: string) {
  db.prepare("DELETE FROM personagem_magias WHERE guild_id = ? AND user_id = ? AND tipo = 'gasta'").run(guildId, userId);
  db.prepare('UPDATE personagem_magias SET usada = 0 WHERE guild_id = ? AND user_id = ?').run(guildId, userId);
}

// ---------- Rotas ----------

/** GET: catálogo e regras (dnd/regras) e o grimório de um personagem (magias/de/<user>). */
export function lerMagias(m: Mesa, acao: string): Resposta | undefined {
  if (acao === 'dnd/regras') {
    if (m.c.sistema !== 'dnd') return erro(400, 'Isso é do D&D.');
    const cat = catalogoMagias();
    return ok({
      pericias: PERICIAS, periciasDeClasse: PERICIAS_DE_CLASSE,
      magias: cat?.cat.magias ?? [], dominios: cat?.cat.dominios ?? [], talentos: cat?.cat.talentos ?? [], efeitos: EFEITOS_DND, temMagias: !!cat, tabelas: tabelasDeMagia(), atributoMagia: ATRIBUTO_MAGIA,
    });
  }
  if (acao.startsWith('magias/de/')) {
    const u = acao.slice('magias/de/'.length);
    if (u !== m.userId && !m.souMestre) return erro(403, 'Você só vê o grimório do seu personagem.');
    const g = grimorio(m, u);
    return g ? ok(g) : erro(404, 'Esse personagem não conjura magias.');
  }
  return undefined;
}

/**
 * POST ficha/detalhes: muda partes do resto da ficha durante a sessão (moedas, XP, itens, dano não letal...),
 * sem abrir a ficha guiada. { campos: {...} } entra por cima do que já está salvo.
 */
export function tratarDetalhes(m: Mesa, acao: string, b: Record<string, unknown>): Resposta | undefined {
  if (acao !== 'ficha/detalhes') return undefined;
  if (m.c.sistema !== 'dnd') return erro(400, 'Isso é da ficha de D&D.');
  const alvo = String(b.user ?? m.userId);
  if (alvo !== m.userId && !m.souMestre) return erro(403, 'Você só mexe na sua ficha.');
  const ficha = m.ficha(alvo);
  if (!ficha) return erro(400, 'Crie a ficha primeiro.');
  let atual: Record<string, unknown> = {};
  try { atual = JSON.parse(String(ficha.detalhes || '{}')); } catch {}
  const campos = b.campos && typeof b.campos === 'object' ? (b.campos as Record<string, unknown>) : {};
  let json: string;
  try { json = validarDetalhes({ ...atual, ...campos }); } catch (e) { return erro(400, (e as Error).message); }
  db.prepare('UPDATE fichas SET detalhes = ? WHERE guild_id = ? AND user_id = ?').run(json, m.c.guild_id, alvo);
  m.avisar();
  return ok();
}

/** POST magias/...: conhecidas, preparar, tirar, conjurar e recuperar. */
export async function tratarMagias(m: Mesa, acao: string, b: Record<string, unknown>): Promise<Resposta | undefined> {
  if (!acao.startsWith('magias/')) return undefined;
  if (m.c.sistema !== 'dnd') return erro(400, 'O grimório é do D&D.');
  const alvo = String(b.user ?? m.userId);
  if (alvo !== m.userId && !m.souMestre) return erro(403, 'Você só mexe nas magias do seu personagem.');
  const g = grimorio(m, alvo);
  if (!g) return erro(400, 'Esse personagem não conjura magias (crie a ficha com uma classe conjuradora).');
  const cat = catalogoMagias();
  if (!cat) return erro(503, 'O catálogo de magias ainda não está no servidor.');
  const G = m.c.guild_id, agora = Date.now();
  const nivelNaClasse = (id: string) => cat.porId.get(id)?.classes[g.classe];
  const nivelNoDominio = (id: string) => {
    const mg = cat.porId.get(id);
    const ns = g.dominios.map((d) => mg?.dominios[d]).filter((n): n is number => n !== undefined);
    return ns.length ? Math.min(...ns) : undefined;
  };

  if (acao === 'magias/conhecidas') {
    if (g.classe !== 'bardo' && g.classe !== 'feiticeiro' && g.classe !== 'mago') return erro(400, 'Essa classe prepara da lista inteira: não escolhe magias conhecidas.');
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(String))].slice(0, 200);
    const porNivel = Array(10).fill(0);
    for (const id of ids) {
      const n = nivelNaClasse(id);
      if (n === undefined) return erro(400, `"${cat.porId.get(id)?.nome ?? id}" não é magia de ${g.classe}.`);
      if (n > g.nivelMaximo) return erro(400, `${cat.porId.get(id)!.nome} é de ${n}º nível: você ainda não conjura esse nível.`);
      porNivel[n]++;
    }
    if (g.conhecidasMax) for (let n = 0; n < 10; n++) if (porNivel[n] > (g.conhecidasMax[n] ?? 0)) return erro(400, `Você conhece no máximo ${g.conhecidasMax[n] ?? 0} magias de ${n}º nível.`);
    db.exec('BEGIN');
    try {
      db.prepare("DELETE FROM personagem_magias WHERE guild_id = ? AND user_id = ? AND tipo = 'conhecida'").run(G, alvo);
      const ins = db.prepare("INSERT INTO personagem_magias (guild_id, user_id, magia, nivel, tipo, criada_em) VALUES (?, ?, ?, ?, 'conhecida', ?)");
      for (const id of ids) ins.run(G, alvo, id, nivelNaClasse(id)!, agora);
      // Preparadas que saíram do grimório saem também.
      if (g.classe === 'mago') db.prepare("DELETE FROM personagem_magias WHERE guild_id = ? AND user_id = ? AND tipo = 'preparada' AND magia NOT IN (SELECT magia FROM personagem_magias WHERE guild_id = ? AND user_id = ? AND tipo = 'conhecida') AND nivel > 0").run(G, alvo, G, alvo);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    m.avisar();
    return ok({ total: ids.length });
  }

  if (acao === 'magias/preparar') {
    if (g.espontaneo) return erro(400, 'Bardo e feiticeiro não preparam: conjuram na hora as que conhecem.');
    const id = String(b.magia ?? ''), espaco = Math.round(Number(b.nivel)), dominio = !!b.dominio;
    if (!Number.isInteger(espaco) || espaco < 0 || espaco > 9 || g.porDia[espaco] === null) return erro(400, 'Você ainda não conjura magias desse nível.');
    const n = dominio ? nivelNoDominio(id) : nivelNaClasse(id);
    if (n === undefined) return erro(400, dominio ? 'Essa magia não é dos seus domínios.' : 'Essa magia não é da sua classe.');
    if (n > espaco) return erro(400, `É uma magia de ${n}º nível: precisa de um espaço de ${n}º ou maior.`);
    if (g.classe === 'mago' && n > 0 && !g.linhas.some((l) => l.tipo === 'conhecida' && l.magia === id)) return erro(400, 'Essa magia não está no seu grimório.');
    const ocupados = g.linhas.filter((l) => l.nivel === espaco && l.tipo === (dominio ? 'dominio' : 'preparada')).length;
    if (dominio) {
      if (!temDominio(g.classe, espaco)) return erro(400, 'O espaço de domínio começa nas magias de 1º nível.');
      if (ocupados >= 1) return erro(400, `O espaço de domínio de ${espaco}º nível já está preparado.`);
    } else if (ocupados >= (g.porDia[espaco] ?? 0)) return erro(400, `Seus espaços de ${espaco}º nível estão cheios (${g.porDia[espaco]} por dia).`);
    db.prepare('INSERT INTO personagem_magias (guild_id, user_id, magia, nivel, tipo, criada_em) VALUES (?, ?, ?, ?, ?, ?)').run(G, alvo, id, espaco, dominio ? 'dominio' : 'preparada', agora);
    m.avisar();
    return ok();
  }

  if (acao === 'magias/tirar') {
    db.prepare("DELETE FROM personagem_magias WHERE id = ? AND guild_id = ? AND user_id = ? AND tipo IN ('preparada', 'dominio', 'gasta')").run(Number(b.id), G, alvo);
    m.avisar();
    return ok();
  }

  if (acao === 'magias/conjurar') {
    let id: string, espaco: number;
    if (g.espontaneo) {
      id = String(b.magia ?? '');
      espaco = Math.round(Number(b.nivel ?? nivelNaClasse(id)));
      const n = nivelNaClasse(id);
      if (n === undefined || !g.linhas.some((l) => l.tipo === 'conhecida' && l.magia === id)) return erro(400, 'Você não conhece essa magia.');
      if (!Number.isInteger(espaco) || espaco < n || espaco > 9 || g.porDia[espaco] === null) return erro(400, 'Espaço de magia inválido.');
      // Truques (nível 0) também contam por dia no 3.5.
      const gastos = g.linhas.filter((l) => l.tipo === 'gasta' && l.nivel === espaco).length;
      if (gastos >= (g.porDia[espaco] ?? 0)) return erro(400, `Acabaram os espaços de ${espaco}º nível hoje. Descanse para recuperar.`);
      db.prepare("INSERT INTO personagem_magias (guild_id, user_id, magia, nivel, tipo, usada, criada_em) VALUES (?, ?, ?, ?, 'gasta', 1, ?)").run(G, alvo, id, espaco, agora);
    } else {
      const l = g.linhas.find((x) => x.id === Number(b.id) && (x.tipo === 'preparada' || x.tipo === 'dominio'));
      if (!l) return erro(404, 'Essa magia não está preparada.');
      if (l.usada) return erro(400, 'Essa magia já foi lançada hoje.');
      db.prepare('UPDATE personagem_magias SET usada = 1 WHERE id = ?').run(l.id);
      id = l.magia; espaco = l.nivel;
    }
    const mg = cat.porId.get(id)!;
    const n = g.espontaneo ? nivelNaClasse(id)! : espaco;
    // CD do teste de resistência: 10 + nível da magia + modificador do atributo de magia.
    const cd = 10 + n + Math.floor((g.valorAtributo - 10) / 2);
    const resiste = mg.resistencia && !/^nenhum/i.test(mg.resistencia);
    const detalhe = [mg.alcance && `alcance ${mg.alcance}`, resiste && `${mg.resistencia}, CD ${cd}`].filter(Boolean).join(' · ');
    await m.falar(`✨ Conjurou **${mg.nome}** (${n === 0 ? 'truque' : `${espaco}º nível`})${mg.resumo ? ` — ${mg.resumo}` : ''}${detalhe ? ` (${detalhe})` : ''}${mg.pagina ? ` · 📖 Livro p. ${mg.pagina}` : ''}`.slice(0, 600), { como: alvo, discord: true });
    m.avisar();
    return ok();
  }

  if (acao === 'magias/recuperar') {
    recuperarMagias(G, alvo);
    m.avisar();
    return ok();
  }
  return erro(404, 'Ação de magia desconhecida.');
}
