// Biblioteca de cenários do mestre: os mapas que ele guardou, o histórico dos últimos que usou e os cenários prontos
// (desenhados pelo bot, em lib/cenariosPadrao.ts). Ela é do mestre, não da campanha: vale em todas as mesas dele.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { db } from '../db.ts';
import { CENARIOS_PADRAO, cenarioPadrao, svgDoCenario, TAMANHO_PADRAO } from '../lib/cenariosPadrao.ts';
import { tipoImagem } from '../lib/mapa.ts';
import { renderizarPng } from '../lib/renderizar.ts';
import { PASTA, servirImagem } from './mapaArquivos.ts';

type Resposta = { status: number; corpo: unknown };
const ok = (corpo: Record<string, unknown> = {}): Resposta => ({ status: 200, corpo: { ok: true, ...corpo } });
const erro = (status: number, msg: string): Resposta => ({ status, corpo: { erro: msg } });

export type Cenario = {
  id: number; dono_id: string; nome: string; arquivo: string; largura: number; altura: number; grade: number;
  miniatura: string | null; salvo: number; usado_em: number; criado_em: number;
};

/** Quantos mapas o histórico guarda (fora os da biblioteca). */
export const MAX_HISTORICO = 12;
export const MAX_BIBLIOTECA = 60;
const PREFIXO_PADRAO = 'padrao-';

const nomeLimpo = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
const arquivoPadrao = (chave: string) => `${PREFIXO_PADRAO}${chave}.png`;
const miniPadrao = (chave: string) => `${PREFIXO_PADRAO}${chave}-mini.png`;

/** Apaga a imagem de um mapa só se mais nada usa: nem a biblioteca, nem o histórico, nem outra campanha. */
export function apagarImagemDeMapa(arquivo: string | null | undefined, excetoCampanha: number) {
  if (!arquivo || arquivo.startsWith(PREFIXO_PADRAO) || /[\\/]/.test(arquivo)) return;
  const usada =
    db.prepare('SELECT 1 FROM mapa_cenarios WHERE arquivo = ?').get(arquivo) ||
    db.prepare('SELECT 1 FROM mapas WHERE imagem = ? AND campanha_id != ?').get(arquivo, excetoCampanha) ||
    db.prepare('SELECT 1 FROM mapa_cenas WHERE imagem = ? AND campanha_id != ?').get(arquivo, excetoCampanha);
  if (!usada) rmSync(`${PASTA}/${arquivo}`, { force: true });
}

/** Guarda o mapa no histórico do mestre (ou só marca que foi usado agora) e tira os mais velhos do histórico. */
export function registrarNoHistorico(dono: string, arquivo: string, nome: string, largura: number, altura: number, grade: number) {
  const agora = Date.now();
  const ja = db.prepare('SELECT id FROM mapa_cenarios WHERE dono_id = ? AND arquivo = ?').get(dono, arquivo) as { id: number } | undefined;
  let id: number;
  if (ja) {
    db.prepare('UPDATE mapa_cenarios SET usado_em = ?, largura = ?, altura = ?, grade = ? WHERE id = ?').run(agora, largura, altura, grade, ja.id);
    id = ja.id;
  } else {
    id = Number(
      db.prepare('INSERT INTO mapa_cenarios (dono_id, nome, arquivo, largura, altura, grade, usado_em, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(dono, nome || 'Mapa sem nome', arquivo, largura, altura, grade, agora, agora).lastInsertRowid,
    );
  }
  const velhos = db
    .prepare('SELECT id, arquivo FROM mapa_cenarios WHERE dono_id = ? AND salvo = 0 ORDER BY usado_em DESC LIMIT -1 OFFSET ?')
    .all(dono, MAX_HISTORICO) as { id: number; arquivo: string }[];
  for (const v of velhos) {
    db.prepare('DELETE FROM mapa_cenarios WHERE id = ?').run(v.id);
    apagarImagemDeMapa(v.arquivo, -1);
  }
  return id;
}

/** O mapa que sai da mesa entra no histórico, se ainda não estiver lá (os mapas de antes desta biblioteca não se perdem). */
export function guardarAnterior(dono: string, m: { imagem: string | null; largura: number; altura: number; grade: number }) {
  if (!m.imagem || db.prepare('SELECT 1 FROM mapa_cenarios WHERE dono_id = ? AND arquivo = ?').get(dono, m.imagem)) return;
  registrarNoHistorico(dono, m.imagem, 'Mapa anterior', m.largura, m.altura, m.grade);
}

/** O mestre mudou a grade: o cenário guardado lembra o tamanho novo da casa. */
export function lembrarGrade(dono: string, arquivo: string | null, grade: number) {
  if (arquivo) db.prepare('UPDATE mapa_cenarios SET grade = ? WHERE dono_id = ? AND arquivo = ?').run(grade, dono, arquivo);
}

// ---------- Cenários prontos: o PNG é feito na primeira vez que alguém pede, e fica guardado ----------

const fazendo = new Map<string, Promise<void>>();
function garantirPng(arquivo: string, svg: () => string) {
  if (existsSync(`${PASTA}/${arquivo}`)) return Promise.resolve();
  let p = fazendo.get(arquivo);
  if (!p) {
    p = renderizarPng(svg())
      .then((png) => {
        mkdirSync(PASTA, { recursive: true });
        writeFileSync(`${PASTA}/${arquivo}`, png);
      })
      .finally(() => fazendo.delete(arquivo));
    fazendo.set(arquivo, p);
  }
  return p;
}

// ---------- Rotas ----------

export type CtxCenarios = {
  c: { id: number; mestre_id: string };
  /** Imagem que está no mapa agora. */
  imagemAtual: () => { imagem: string | null; largura: number; altura: number; grade: number };
  /** Troca o fundo do mapa (e avisa as telas). */
  trocarMapa: (arquivo: string, largura: number, altura: number, grade: number) => void;
};

const doMestre = (dono: string, id: unknown) => db.prepare('SELECT * FROM mapa_cenarios WHERE id = ? AND dono_id = ?').get(Number(id), dono) as Cenario | undefined;

/** Lista para a gaveta: biblioteca, histórico e prontos (sem as imagens, que vêm por endereço próprio). */
export function listaDeCenarios(ctx: CtxCenarios) {
  const dono = ctx.c.mestre_id, atual = ctx.imagemAtual().imagem;
  const todos = db.prepare('SELECT * FROM mapa_cenarios WHERE dono_id = ? ORDER BY usado_em DESC').all(dono) as Cenario[];
  const item = (x: Cenario) => ({
    id: x.id, nome: x.nome, largura: x.largura, altura: x.altura, grade: x.grade, salvo: !!x.salvo, usadoEm: x.usado_em,
    atual: x.arquivo === atual, mini: !!x.miniatura || x.arquivo.startsWith(PREFIXO_PADRAO), padrao: x.arquivo.startsWith(PREFIXO_PADRAO) ? x.arquivo.slice(PREFIXO_PADRAO.length, -4) : null,
  });
  return {
    biblioteca: todos.filter((x) => x.salvo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(item),
    historico: todos.filter((x) => !x.salvo).map(item),
    padroes: CENARIOS_PADRAO.map((p) => ({ chave: p.chave, nome: p.nome, ico: p.ico, atual: atual === arquivoPadrao(p.chave) })),
    atualGuardado: !!atual && todos.some((x) => x.arquivo === atual && x.salvo),
    temMapa: !!atual,
  };
}

/** Miniatura de um cenário (a que o navegador do mestre mandou, ou a do cenário pronto). */
export async function servirMiniatura(ctx: CtxCenarios, res: ServerResponse, qual: string) {
  const padrao = qual.match(/^padrao-([a-z]+)$/);
  const chave = padrao ? padrao[1] : null;
  let cn: Cenario | undefined;
  if (!chave) {
    cn = doMestre(ctx.c.mestre_id, qual);
    const dados = cn?.miniatura?.match(/^data:image\/[a-z]+;base64,(.+)$/)?.[1];
    if (dados) {
      const buf = Buffer.from(dados, 'base64'), tipo = tipoImagem(buf);
      if (tipo) {
        res.writeHead(200, { 'Content-Type': tipo.mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
        return void res.end(buf);
      }
    }
  }
  const k = chave ?? (cn?.arquivo.startsWith(PREFIXO_PADRAO) ? cn.arquivo.slice(PREFIXO_PADRAO.length, -4) : null);
  const p = k ? cenarioPadrao(k) : undefined;
  if (!p) return servirImagem(res, null);
  try {
    await garantirPng(miniPadrao(p.chave), () => svgDoCenario(p, 360));
  } catch {
    return servirImagem(res, null);
  }
  return servirImagem(res, miniPadrao(p.chave));
}

export async function tratarCenarios(ctx: CtxCenarios, acao: string, b: Record<string, unknown>): Promise<Resposta | undefined> {
  const dono = ctx.c.mestre_id;

  if (acao === 'cenario/usar') {
    const cn = doMestre(dono, b.id);
    if (!cn) return erro(404, 'Cenário não encontrado.');
    if (!existsSync(`${PASTA}/${cn.arquivo}`) && !cn.arquivo.startsWith(PREFIXO_PADRAO)) return erro(410, 'A imagem desse cenário sumiu do servidor. Apague-o e importe o mapa de novo.');
    const p = cn.arquivo.startsWith(PREFIXO_PADRAO) ? cenarioPadrao(cn.arquivo.slice(PREFIXO_PADRAO.length, -4)) : undefined;
    if (p) await garantirPng(cn.arquivo, () => svgDoCenario(p));
    ctx.trocarMapa(cn.arquivo, cn.largura, cn.altura, cn.grade);
    registrarNoHistorico(dono, cn.arquivo, cn.nome, cn.largura, cn.altura, cn.grade);
    return ok({ nome: cn.nome });
  }

  if (acao === 'cenario/padrao') {
    const p = cenarioPadrao(String(b.chave ?? ''));
    if (!p) return erro(404, 'Cenário pronto não encontrado.');
    try {
      await garantirPng(arquivoPadrao(p.chave), () => svgDoCenario(p));
    } catch {
      return erro(500, 'Não consegui desenhar esse cenário agora. Tente de novo em instantes.');
    }
    const { largura, altura, grade } = TAMANHO_PADRAO;
    ctx.trocarMapa(arquivoPadrao(p.chave), largura, altura, grade);
    registrarNoHistorico(dono, arquivoPadrao(p.chave), p.nome, largura, altura, grade);
    return ok({ nome: p.nome });
  }

  // Guarda (ou tira) da biblioteca, e muda o nome.
  if (acao === 'cenario/guardar') {
    const cn = doMestre(dono, b.id);
    if (!cn) return erro(404, 'Cenário não encontrado.');
    const salvo = b.salvo === undefined ? !!cn.salvo : !!b.salvo;
    if (salvo && !cn.salvo && (db.prepare('SELECT COUNT(*) n FROM mapa_cenarios WHERE dono_id = ? AND salvo = 1').get(dono) as { n: number }).n >= MAX_BIBLIOTECA)
      return erro(400, `A biblioteca chegou a ${MAX_BIBLIOTECA} cenários. Apague algum antes.`);
    const nome = b.nome === undefined ? cn.nome : nomeLimpo(b.nome);
    if (!nome) return erro(400, 'Dê um nome para o cenário.');
    // Tirado da biblioteca, volta para o histórico como o mais recente (não some na hora).
    db.prepare('UPDATE mapa_cenarios SET salvo = ?, nome = ?, usado_em = CASE WHEN ? THEN usado_em ELSE ? END WHERE id = ?').run(salvo ? 1 : 0, nome, salvo ? 1 : 0, Date.now(), cn.id);
    if (!salvo) registrarNoHistorico(dono, cn.arquivo, nome, cn.largura, cn.altura, cn.grade);
    return ok();
  }

  // O mapa que está na mesa agora vai para a biblioteca.
  if (acao === 'cenario/guardar-atual') {
    const m = ctx.imagemAtual();
    if (!m.imagem) return erro(400, 'A mesa ainda não tem mapa.');
    const nome = nomeLimpo(b.nome);
    if (!nome) return erro(400, 'Dê um nome para o cenário.');
    const id = registrarNoHistorico(dono, m.imagem, nome, m.largura, m.altura, m.grade);
    return tratarCenarios(ctx, 'cenario/guardar', { id, salvo: true, nome });
  }

  if (acao === 'cenario/apagar') {
    const cn = doMestre(dono, b.id);
    if (!cn) return erro(404, 'Cenário não encontrado.');
    db.prepare('DELETE FROM mapa_cenarios WHERE id = ?').run(cn.id);
    // A imagem continua se estiver na mesa agora (ou em outra campanha).
    apagarImagemDeMapa(cn.arquivo, -1);
    return ok();
  }

  // Miniatura feita pelo navegador do mestre logo depois de importar o mapa (bem menor que a imagem).
  if (acao === 'cenario/miniatura') {
    const cn = doMestre(dono, b.id);
    if (!cn) return erro(404, 'Cenário não encontrado.');
    const mini = String(b.mini ?? '');
    const dados = mini.match(/^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/)?.[2];
    if (!dados || mini.length > 250_000 || !tipoImagem(Buffer.from(dados, 'base64'))) return erro(400, 'Miniatura inválida.');
    db.prepare('UPDATE mapa_cenarios SET miniatura = ? WHERE id = ?').run(mini, cn.id);
    return ok();
  }

  return undefined;
}
