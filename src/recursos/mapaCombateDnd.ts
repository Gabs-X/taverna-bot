// Combate do D&D 3.5 no mapa: ataque com decisivo e confirmação, ataque total, Ataque Poderoso, flanquear, investida,
// alvo desprevenido ou de toque, redução de dano; efeitos com duração nas peças (Fúria, magias, condições, formas);
// expulsar mortos-vivos; e a contagem das rodadas dos efeitos no turno de cada peça.
import { db } from '../db.ts';
import {
  danoComRD, dvMaximoDaExpulsao, EFEITO_DND, SEM_DEBUFF_AUTOMATICO, lerDecisivo, lerRD, limparMods, multiplicarDano, resolverAtaqueDnd, resolverExpulsao, rodadasDeFuria, somarEfeitos,
  type ModsEfeito,
} from '../lib/combateDnd.ts';
import { d20Natural } from '../lib/combate.ts';
import { validarDetalhes } from '../lib/fichaMapa.ts';
import { idDe } from '../lib/magiasDnd.ts';
import { interpretarEntrada, rolarEntrada, type ResultadoChat } from '../lib/mapa.ts';
import { efeitosDaCampanha, novoEfeito, registrarHistorico } from './mapaMesa.ts';

export type PecaCombate = { id: number; nome: string; user_id: string | null; criatura_id: number | null; x: number; y: number; pv: number | null; tipo: string | null };
type CriaturaCombate = { defesa: number | null; ataque: number | null; dano: string; notas: string; pv_max: number | null };

/** O que o mapa.ts empresta para o combate. */
export type CtxCombate = {
  c: { id: number; guild_id: string; sistema: 'dh' | 'dnd' };
  userId: string;
  souMestre: boolean;
  autor: (u: string) => Promise<string>;
  chat: (autor: string, tipo: 'msg' | 'dados', texto: string, resultado: ResultadoChat | null, pecaId: number | null) => void;
  ficha: (u: string) => Record<string, unknown> | undefined;
  criatura: (id: number) => CriaturaCombate | undefined;
  peca: (id: number) => PecaCombate | undefined;
  pecas: () => PecaCombate[];
  aplicarDano: (alvo: PecaCombate, dano: number) => string | null;
  grade: () => number;
  avisar: () => void;
};

type Resposta = { status: number; corpo: unknown };
const ok = (corpo: Record<string, unknown> = {}): Resposta => ({ status: 200, corpo: { ok: true, ...corpo } });
const erro = (status: number, msg: string): Resposta => ({ status, corpo: { erro: msg } });
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const sinal = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const mod = (v: unknown) => Math.floor(((Number(v) || 10) - 10) / 2);

// ---------- Ficha ----------

function detalhesDe(f: Record<string, unknown> | undefined): Record<string, unknown> {
  try { return JSON.parse(String(f?.detalhes || '{}')); } catch { return {}; }
}
function salvarDetalhes(ctx: CtxCombate, u: string, d: Record<string, unknown>) {
  db.prepare('UPDATE fichas SET detalhes = ? WHERE guild_id = ? AND user_id = ?').run(validarDetalhes(d), ctx.c.guild_id, u);
}
function classeDe(f: Record<string, unknown> | undefined) {
  try { const g = JSON.parse(String(f?.guia || '{}')); if (g.classe) return String(g.classe); } catch {}
  return idDe(String(f?.classe ?? '')).split('-')[0];
}
const talentos = (d: Record<string, unknown>) => (Array.isArray(d.talentos) ? (d.talentos as { id: string }[]) : []);
const efeitosDaPeca = (ctx: CtxCombate, pecaId: number) => efeitosDaCampanha(ctx.c.id)[pecaId] ?? [];
const modsDaPeca = (ctx: CtxCombate, pecaId: number): ModsEfeito => somarEfeitos(efeitosDaPeca(ctx, pecaId).map((e) => e.mods as ModsEfeito));

/** CA, CA de toque e de surpreso de uma peça (fichas: o que a ficha calculou; monstros: as notas do bestiário). */
/** Quem é o dono da ficha da peça: o jogador, ou "cr:<id>" quando o NPC ou inimigo tem ficha completa. */
function donoDaFicha(ctx: CtxCombate, p: PecaCombate) {
  if (p.user_id) return p.user_id;
  return p.criatura_id && ctx.ficha(`cr:${p.criatura_id}`) ? `cr:${p.criatura_id}` : null;
}

function defesasDe(ctx: CtxCombate, p: PecaCombate) {
  const dono = donoDaFicha(ctx, p);
  if (dono) {
    const f = ctx.ficha(dono); if (!f) return null;
    const calc = obj(detalhesDe(f).calc);
    return { ca: Number(f.ca), toque: Number(calc.toque) || null, surpresa: Number(calc.surpresa) || null, rd: lerRD(String(detalhesDe(f).rd ?? '')) };
  }
  const cr = p.criatura_id ? ctx.criatura(p.criatura_id) : undefined;
  if (!cr || cr.defesa === null) return null;
  const toque = /toque\s*(\d+)/i.exec(cr.notas), surpresa = /surpresa\s*(\d+)/i.exec(cr.notas);
  return { ca: cr.defesa, toque: toque ? Number(toque[1]) : null, surpresa: surpresa ? Number(surpresa[1]) : null, rd: lerRD(/\bRD\s*(\d+\s*\/\s*\S+)/i.exec(cr.notas)?.[1]) };
}

// ---------- Rotas ----------

export async function tratarCombateDnd(ctx: CtxCombate, acao: string, b: Record<string, unknown>): Promise<Resposta | undefined> {
  if (!/^(combate\/(ataque-dnd|expulsar|furia)|efeito\/(novo|tirar))$/.test(acao)) return undefined;
  if (ctx.c.sistema !== 'dnd') return erro(400, 'Isso é do D&D 3.5.');
  if (acao === 'combate/ataque-dnd') return atacar(ctx, b);
  if (acao === 'combate/expulsar') return expulsar(ctx);
  if (acao === 'combate/furia') return furia(ctx);

  if (acao === 'efeito/novo') {
    const p = ctx.peca(Number(b.peca));
    if (!p) return erro(404, 'Peça não encontrada.');
    if (!ctx.souMestre && p.user_id !== ctx.userId) return erro(403, 'Você só põe efeitos no seu personagem (o mestre põe em qualquer um).');
    const pronto = EFEITO_DND.get(String(b.efeito));
    const rodadas = b.rodadas === null || b.rodadas === undefined || b.rodadas === '' ? null : Math.max(1, Math.min(9999, Math.round(Number(b.rodadas)) || 1));
    const nome = String(b.nome ?? pronto?.nome ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!pronto && !nome) return erro(400, 'Dê um nome ao efeito.');
    novoEfeito(ctx.c.id, p.id, {
      efeito: pronto ? pronto.id : 'personalizado', nome: nome || pronto!.nome, icone: pronto?.icone ?? String(b.icone ?? '✨').slice(0, 4),
      mods: pronto ? pronto.mods : limparMods(b.mods), nota: pronto?.nota ?? String(b.nota ?? '').slice(0, 200), rodadas,
    });
    ctx.chat(await ctx.autor(ctx.userId), 'msg', `${pronto?.icone ?? '✨'} ${p.nome}: ${nome || pronto!.nome}${rodadas ? ` por ${rodadas} rodada${rodadas === 1 ? '' : 's'}` : ''}.`, null, null);
    ctx.avisar();
    return ok();
  }
  // efeito/tirar
  const e = db.prepare('SELECT e.*, p.user_id FROM peca_efeitos e JOIN mapa_pecas p ON p.id = e.peca_id WHERE e.id = ? AND e.campanha_id = ?').get(Number(b.id), ctx.c.id) as { peca_id: number; efeito: string; nome: string; user_id: string | null } | undefined;
  if (!e) return erro(404, 'Esse efeito já acabou.');
  if (!ctx.souMestre && e.user_id !== ctx.userId) return erro(403, 'Você só tira efeitos do seu personagem.');
  await encerrarEfeito(ctx, Number(b.id));
  ctx.avisar();
  return ok();
}

/** Tira um efeito; pela regra do livro, a Fúria que acaba deixa o bárbaro fatigado (até a Fúria incansável, no 17º). */
async function encerrarEfeito(ctx: CtxCombate, id: number) {
  const e = db.prepare('SELECT * FROM peca_efeitos WHERE id = ? AND campanha_id = ?').get(id, ctx.c.id) as { peca_id: number; efeito: string; nome: string; icone: string } | undefined;
  if (!e) return;
  db.prepare('DELETE FROM peca_efeitos WHERE id = ?').run(id);
  const p = ctx.peca(e.peca_id);
  let fim = `⏳ ${e.icone} ${e.nome} de ${p?.nome ?? 'alguém'} acabou.`;
  if (!SEM_DEBUFF_AUTOMATICO && /^furia/.test(e.efeito) && p?.user_id) {
    const f = ctx.ficha(p.user_id);
    if (!(classeDe(f) === 'barbaro' && Number(f?.nivel) >= 17)) {
      const fat = EFEITO_DND.get('fatigado')!;
      novoEfeito(ctx.c.id, p.id, { efeito: fat.id, nome: fat.nome, icone: fat.icone, mods: fat.mods, nota: fat.nota, rodadas: null });
      fim += ' Ficou 😩 fatigado (−2 For e Des, sem correr nem investir).';
    }
  }
  ctx.chat('⏳ Mesa', 'msg', fim, null, null);
}

/** No começo do turno de uma peça, os efeitos dela perdem uma rodada; os que chegam a zero acabam. */
export async function comecarTurno(ctx: CtxCombate, pecaId: number) {
  db.prepare('UPDATE peca_efeitos SET rodadas = rodadas - 1 WHERE campanha_id = ? AND peca_id = ? AND rodadas IS NOT NULL').run(ctx.c.id, pecaId);
  // A investida e a defesa total só valem até o próximo turno de quem fez.
  db.prepare("DELETE FROM peca_efeitos WHERE campanha_id = ? AND peca_id = ? AND efeito IN ('investida', 'defesa-total') AND rodadas IS NULL").run(ctx.c.id, pecaId);
  const acabaram = db.prepare('SELECT id FROM peca_efeitos WHERE campanha_id = ? AND peca_id = ? AND rodadas IS NOT NULL AND rodadas <= 0').all(ctx.c.id, pecaId) as { id: number }[];
  for (const e of acabaram) await encerrarEfeito(ctx, e.id);
}

async function furia(ctx: CtxCombate): Promise<Resposta> {
  const f = ctx.ficha(ctx.userId);
  if (!f || classeDe(f) !== 'barbaro') return erro(400, 'Só bárbaros entram em fúria.');
  const p = ctx.pecas().find((x) => x.user_id === ctx.userId);
  if (!p) return erro(400, 'Seu personagem não está no mapa.');
  const nivel = Number(f.nivel) || 1, d = detalhesDe(f), usos = obj(d.usos);
  const max = 1 + Math.floor(nivel / 4), feitos = Number(usos.furia) || 0;
  if (feitos >= max) return erro(400, `Você já usou as ${max} fúrias de hoje. Elas voltam no descanso.`);
  if (!SEM_DEBUFF_AUTOMATICO && efeitosDaPeca(ctx, p.id).some((e) => e.efeito === 'fatigado')) return erro(400, 'Fatigado não entra em fúria.');
  const tipo = EFEITO_DND.get(nivel >= 20 ? 'furia-poderosa' : nivel >= 11 ? 'furia-maior' : 'furia')!;
  const bonusCon = Number(tipo.mods.constituicao) || 4;
  const rodadas = Math.max(1, rodadasDeFuria(Number(f.constituicao) || 10, bonusCon));
  novoEfeito(ctx.c.id, p.id, { efeito: tipo.id, nome: tipo.nome, icone: tipo.icone, mods: tipo.mods, nota: tipo.nota, rodadas });
  usos.furia = feitos + 1; d.usos = usos; salvarDetalhes(ctx, ctx.userId, d);
  const pvTemp = (bonusCon / 2) * nivel;
  ctx.chat(await ctx.autor(ctx.userId), 'msg', `😡 ${p.nome} entra em ${tipo.nome.toUpperCase()}! +${tipo.mods.forca} For, +${bonusCon} Con (+${pvTemp} PV enquanto durar), +${tipo.mods.von} Vontade, −2 CA por ${rodadas} rodadas · ${usos.furia} de ${max} hoje.`, null, p.id);
  ctx.avisar();
  return ok({ rodadas });
}

async function atacar(ctx: CtxCombate, b: Record<string, unknown>): Promise<Resposta> {
  const alvo = ctx.peca(Number(b.alvo));
  if (!alvo) return erro(404, 'O alvo não está mais no mapa.');
  const o = obj(b.opcoes);
  let autor = await ctx.autor(ctx.userId), pecaId: number | null = null, atacante: string;
  let bonus: number[], dano: string, extra = '', decisivo = 'x2', distancia = !!o.distancia, nomeArma = 'ataque';
  if (b.como !== undefined && b.como !== null && b.como !== '') {
    if (!ctx.souMestre) return erro(403, 'Só o mestre ataca por um NPC.');
    const npc = ctx.peca(Number(b.como));
    if (!npc || npc.user_id) return erro(404, 'Esse NPC não está mais no mapa.');
    const cr = npc.criatura_id ? ctx.criatura(npc.criatura_id) : undefined;
    autor = `${npc.tipo === 'inimigo' ? '👹' : '🎭'} ${npc.nome} (${npc.tipo === 'inimigo' ? 'inimigo' : 'NPC'})`;
    pecaId = npc.id; atacante = npc.nome;
    const m = modsDaPeca(ctx, npc.id);
    const base = o.bonus !== undefined && o.bonus !== null && o.bonus !== '' ? Number(o.bonus) : (cr?.ataque ?? 0);
    bonus = [base + (m.ataque ?? 0) + ((distancia ? m.ataqueDist : m.ataqueCorpo) ?? 0)];
    dano = String(o.dano || cr?.dano || '').replace(/\s/g, '').toLowerCase();
    if (m.dano && dano) dano += sinal(m.dano);
    decisivo = String(o.decisivo || 'x2');
    nomeArma = /^([^+(\d]+?)\s*[+-]\d/.exec(String(cr?.notas ?? '').split('\n')[2] ?? '')?.[1]?.trim() || 'ataque';
    // NPC com ficha completa: a arma vem da ficha dele (calculada na página do mestre, como a de um jogador).
    const a = obj(b.arma);
    if (npc.criatura_id && ctx.ficha(`cr:${npc.criatura_id}`) && (a.ataque !== undefined || Array.isArray(a.sequencia))) {
      bonus = (Array.isArray(a.sequencia) ? a.sequencia : [a.ataque]).slice(0, 5).map((n) => Math.round(Number(n)));
      dano = String(a.dano ?? '').replace(/\s/g, '').toLowerCase();
      extra = String(a.extra ?? '').trim();
      decisivo = String(a.decisivo ?? 'x2'); distancia = !!a.distancia; nomeArma = String(a.nome ?? 'ataque').slice(0, 40);
    }
  } else {
    const ficha = ctx.ficha(ctx.userId);
    if (!ficha) return erro(400, 'Crie o seu personagem antes de atacar.');
    const eu = ctx.pecas().find((x) => x.user_id === ctx.userId);
    pecaId = eu?.id ?? null; atacante = String(ficha.nome);
    const a = obj(b.arma);
    bonus = (Array.isArray(a.sequencia) ? a.sequencia : [a.ataque]).slice(0, 5).map((n) => Math.round(Number(n)));
    dano = String(a.dano ?? '').replace(/\s/g, '').toLowerCase();
    extra = String(a.extra ?? '').trim();
    decisivo = String(a.decisivo ?? 'x2'); distancia = !!a.distancia; nomeArma = String(a.nome ?? 'ataque').slice(0, 40);
  }
  if (alvo.id === pecaId) return erro(400, 'Uma peça não ataca a si mesma.');
  if (!bonus.length || bonus.some((n) => !Number.isInteger(n) || Math.abs(n) > 80)) return erro(400, 'Bônus de ataque inválido.');
  if (!o.total) bonus = bonus.slice(0, 1);
  // Opções do ataque
  const poderoso = distancia ? 0 : Math.max(0, Math.min(20, Math.round(Number(o.ataquePoderoso) || 0)));
  const ajuste = -poderoso + (o.flanqueando ? 2 : 0) + (o.investida ? 2 : 0) + Math.round(Number(o.bonusExtra) || 0);
  bonus = bonus.map((n) => n + ajuste);
  const danoMais = poderoso * (o.duasMaos ? 2 : 1) + Math.round(Number(o.danoExtra) || 0);
  const danoBase = dano ? dano + (danoMais ? sinal(danoMais) : '') : '';
  const extraDados = /^(\d{1,2}d\d{1,3}|\d{1,3})([+-](\d{1,2}d\d{1,3}|\d{1,3}))*/i.exec(extra.replace(/\s/g, ''))?.[0] ?? '';
  try { if (danoBase) interpretarEntrada(`/r ${danoBase}`); if (extraDados) interpretarEntrada(`/r ${extraDados}`); } catch (e) { return erro(400, `Dano: ${(e as Error).message}`); }

  // Defesa do alvo, com os efeitos dele (caído, atordoado, cego...) e a escolha de toque ou desprevenido.
  const def = defesasDe(ctx, alvo), mAlvo = modsDaPeca(ctx, alvo.id);
  let ca: number | null = null, comoCA = '';
  if (def) {
    const semDes = !!((mAlvo.perdeDes && !SEM_DEBUFF_AUTOMATICO) || o.surpreso);
    const desDoAlvo = def.surpresa !== null ? def.ca - def.surpresa : 0;
    if (o.toque) { ca = (def.toque ?? def.ca) - (semDes ? Math.max(0, desDoAlvo) : 0); comoCA = 'toque'; }
    else if (semDes) { ca = def.surpresa ?? def.ca; comoCA = 'desprevenido'; }
    else ca = def.ca;
    ca += (mAlvo.ca ?? 0) + ((distancia ? mAlvo.caContraDist : mAlvo.caContraCorpo) ?? 0);
  }
  const { de, mult } = lerDecisivo(decisivo);
  const rolar = (cmd: string) => { const ent = interpretarEntrada(cmd); if (ent.tipo === 'msg') throw new Error('rolagem inválida'); return { ent, r: rolarEntrada(ent) }; };
  const linhas: string[] = [];
  let acertos = 0;
  for (const [i, bn] of bonus.entries()) {
    const ordem = bonus.length > 1 ? ` (${i + 1}º)` : '';
    const atq = rolar(`/r 1d20${sinal(bn)} # ⚔️ ${nomeArma} em ${alvo.nome}${ordem}`.slice(0, 120));
    ctx.chat(autor, 'dados', atq.ent.rotulo, atq.r, pecaId);
    const nat = d20Natural(atq.r) ?? 0;
    let res = resolverAtaqueDnd({ natural: nat, total: atq.r.total, ca, ameacaDe: de });
    let txtConf = '';
    if (res.ameaca) {
      const conf = rolar(`/r 1d20${sinal(bn)} # 🎯 Confirmação do crítico${ordem}`);
      ctx.chat(autor, 'dados', conf.ent.rotulo, conf.r, pecaId);
      res = resolverAtaqueDnd({ natural: nat, total: atq.r.total, ca, ameacaDe: de, confirmacao: { natural: d20Natural(conf.r) ?? 0, total: conf.r.total } });
      txtConf = res.critico ? ` 💥 CRÍTICO ×${mult}!` : ' (ameaça não confirmada)';
    }
    if (!res.decidido) { linhas.push(`🎯${ordem} ${atq.r.total} contra ${alvo.nome}: o mestre decide se acertou.`); continue; }
    if (!res.acertou) { linhas.push(`🛡️${ordem} ${atacante} errou ${alvo.nome} (${atq.r.total}${ca !== null ? ` contra CA ${ca}${comoCA ? ' ' + comoCA : ''}` : ''}${nat === 1 ? ', 1 natural' : ''}).`); continue; }
    acertos++;
    if (!danoBase) { linhas.push(`💥${ordem} ${atacante} acertou ${alvo.nome}${txtConf}`); continue; }
    const expr = (res.critico ? multiplicarDano(danoBase, mult) : danoBase) + (extraDados ? '+' + extraDados : '');
    const dn = rolar(`/r ${expr} # 🩸 Dano em ${alvo.nome}${ordem}`.slice(0, 120));
    ctx.chat(autor, 'dados', dn.ent.rotulo, dn.r, pecaId);
    const final = danoComRD(dn.r.total, def?.rd ?? null, !!o.venceRD);
    const rdTxt = def?.rd && final !== dn.r.total ? ` (RD ${def.rd.valor}/${def.rd.vence}: −${dn.r.total - final})` : '';
    const atual = ctx.peca(alvo.id)!;
    const vida = final > 0 ? ctx.aplicarDano(atual, final) : null;
    linhas.push(`💥${ordem} ${atacante} acertou ${alvo.nome}${txtConf} ${final} de dano${rdTxt}${extra ? ` (inclui ${extra})` : ''}${vida ? ` · ${vida}` : ''}.`);
    const depois = ctx.peca(alvo.id);
    if (depois && ((depois.pv !== null && depois.pv <= 0 && !depois.user_id) || (depois.user_id && Number(ctx.ficha(depois.user_id)?.pv_atual) <= 0))) { linhas.push(`☠️ ${alvo.nome} caiu!`); break; }
  }
  if (o.investida && pecaId && !SEM_DEBUFF_AUTOMATICO) {
    const inv = EFEITO_DND.get('investida')!;
    novoEfeito(ctx.c.id, pecaId, { efeito: inv.id, nome: inv.nome, icone: inv.icone, mods: { ca: -2 }, nota: inv.nota, rodadas: null });
  }
  const extras = [poderoso && `Ataque Poderoso −${poderoso}/+${poderoso * (o.duasMaos ? 2 : 1)}`, o.flanqueando && 'flanqueando +2', o.investida && 'investida +2'].filter(Boolean).join(', ');
  ctx.chat(autor, 'msg', linhas.join('\n') + (extras ? `\n(${extras})` : ''), null, pecaId);
  ctx.avisar();
  return ok({ acertos, ataques: bonus.length });
}

async function expulsar(ctx: CtxCombate): Promise<Resposta> {
  const f = ctx.ficha(ctx.userId);
  const classe = classeDe(f);
  if (!f || (classe !== 'clerigo' && classe !== 'paladino')) return erro(400, 'Só clérigos e paladinos (a partir do 4º nível) expulsam mortos-vivos.');
  const nivel = classe === 'paladino' ? Number(f.nivel) - 3 : Number(f.nivel);
  if (nivel < 1) return erro(400, 'O paladino expulsa a partir do 4º nível.');
  const eu = ctx.pecas().find((x) => x.user_id === ctx.userId);
  if (!eu) return erro(400, 'Seu personagem não está no mapa.');
  const d = detalhesDe(f), usos = obj(d.usos), car = mod(f.carisma);
  const max = 3 + car + 4 * talentos(d).filter((t) => t.id === 'expulsao-adicional').length;
  if ((Number(usos.expulsar) || 0) >= max) return erro(400, `Você já usou as ${max} expulsões de hoje.`);
  // Sinergia: 5 graduações em Conhecimento (religião) dão +2 no teste.
  const religiao = /conhecimento-religiao:(\d+)/.exec(String(f.pericias ?? ''));
  const sin = religiao && Number(religiao[1]) >= 5 ? 2 : 0;
  const mau = /\bmau\b/i.test(String(obj(d.identidade).tendencia ?? ''));
  const autor = await ctx.autor(ctx.userId);
  const teste = rolarEntrada(interpretarEntrada(`/r 1d20${sinal(car + sin)} # ✝️ Teste de expulsão`) as Exclude<ReturnType<typeof interpretarEntrada>, { tipo: 'msg' }>);
  ctx.chat(autor, 'dados', '✝️ Teste de expulsão', teste, eu.id);
  const dvMax = dvMaximoDaExpulsao(teste.total, nivel);
  const danoTxt = `2d6${sinal(nivel + car + sin)}`;
  const dano = rolarEntrada(interpretarEntrada(`/r ${danoTxt} # ✝️ Dano de expulsão`) as Exclude<ReturnType<typeof interpretarEntrada>, { tipo: 'msg' }>);
  ctx.chat(autor, 'dados', '✝️ Dano de expulsão (total de DV)', dano, eu.id);
  // Mortos-vivos do mapa a até 18 m (12 casas).
  const grade = ctx.grade() || 50;
  const mortos = ctx.pecas().filter((p) => !p.user_id && p.criatura_id).map((p) => {
    const cr = ctx.criatura(p.criatura_id!);
    if (!cr || !/morto-vivo/i.test(cr.notas)) return null;
    const dv = Number(/DV\s*(\d+)\s*d/i.exec(cr.notas)?.[1] ?? 0);
    return dv ? { id: p.id, nome: p.nome, dv, distancia: Math.hypot(p.x - eu.x, p.y - eu.y) / grade } : null;
  }).filter((m): m is NonNullable<typeof m> => !!m && m.distancia <= 12.05);
  const r = resolverExpulsao(mortos, dvMax, dano.total, nivel);
  const efeito = EFEITO_DND.get(mau ? 'fascinado' : 'expulso')!;
  const nomes: string[] = [];
  for (const a of r.afetados) {
    if (a.destruido && !mau) { db.prepare('UPDATE mapa_pecas SET pv = 0 WHERE id = ?').run(a.id); nomes.push(`${a.nome} (destruído)`); }
    else { novoEfeito(ctx.c.id, a.id, { efeito: efeito.id, nome: mau ? 'Comandado' : efeito.nome, icone: efeito.icone, mods: efeito.mods, nota: efeito.nota, rodadas: mau && a.destruido ? null : 10 }); nomes.push(`${a.nome} (${mau ? (a.destruido ? 'comandado' : 'fascinado') : 'expulso por 10 rodadas'})`); }
  }
  usos.expulsar = (Number(usos.expulsar) || 0) + 1; d.usos = usos; salvarDetalhes(ctx, ctx.userId, d);
  const resumo = `✝️ ${f.nome} ${mau ? 'fascina' : 'expulsa'} mortos-vivos: afeta até ${dvMax} DV, ${dano.total} DV no total. ` +
    (nomes.length ? nomes.join(', ') + '.' : mortos.length ? 'Nenhum morto-vivo foi afetado.' : 'Nenhum morto-vivo a até 18 m.') + ` · ${usos.expulsar} de ${max} hoje`;
  ctx.chat(autor, 'msg', resumo, null, eu.id);
  registrarHistorico(ctx.c.guild_id, ctx.userId, resumo.slice(0, 200));
  ctx.avisar();
  return ok({ afetados: nomes.length });
}
