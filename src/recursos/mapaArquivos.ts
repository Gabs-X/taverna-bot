// Arquivos do mapa: endereço público, segredo das assinaturas, imagens (mapas, fotos, peças, handouts), o livro de
// regras em PDF (entregue em pedaços) e as imagens das cartas do Daggerheart. Separado do mapa.ts, que fica com as rotas.
import { createHmac, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { db } from '../db.ts';
import { CARTA } from '../lib/cartasDH.ts';
import { tipoImagem } from '../lib/mapa.ts';
import { arquivoDoMapa, ZIP_VALIDO } from '../lib/mine.ts';

const semArquivo = (res: ServerResponse, erro: string) => {
  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ erro }));
};

export const PORTA = Number(process.env.MAPA_PORTA) || 53135;
export const ENDERECO = (process.env.MAPA_URL?.trim() || `http://localhost:${PORTA}`).replace(/\/+$/, '');
export const mapaPublico = () => !!process.env.MAPA_URL?.trim();
export const PASTA = 'dados/mapas';
export const LIMITE_IMAGEM_PECA = 3 * 1024 * 1024;
export const SEGURO = ENDERECO.startsWith('https://');

/** Segredo que assina os links e as sessões do mapa: sorteado na primeira vez e guardado no banco. */
export function segredo() {
  const salvo = (db.prepare("SELECT valor FROM bot_estado WHERE chave = 'mapa_segredo'").get() as { valor: string } | undefined)?.valor;
  if (salvo) return salvo;
  const novo = randomBytes(32).toString('hex');
  db.prepare("INSERT INTO bot_estado (chave, valor) VALUES ('mapa_segredo', ?)").run(novo);
  return novo;
}

// ---------- Imagens ----------

export const assinarArquivo = (arquivo: string) => createHmac('sha256', segredo()).update(`img:${arquivo}`).digest('base64url').slice(0, 24);
/** Endereço aberto (sem login) de uma imagem do mapa, para o Discord buscar a foto do personagem no webhook. */
export const imagemPublica = (arquivo: string | null | undefined) =>
  arquivo && SEGURO ? `${ENDERECO}/img/${encodeURIComponent(arquivo)}?k=${assinarArquivo(arquivo)}` : null;

export function salvarImagem(dados: Buffer, prefixo: string) {
  const tipo = tipoImagem(dados);
  if (!tipo) return null;
  mkdirSync(PASTA, { recursive: true });
  const arquivo = `${prefixo}-${Date.now()}.${tipo.ext}`;
  writeFileSync(`${PASTA}/${arquivo}`, dados);
  return arquivo;
}
export const apagarImagem = (arquivo: string | null | undefined) => {
  if (arquivo) rmSync(`${PASTA}/${arquivo}`, { force: true });
};

export function servirImagem(res: ServerResponse, arquivo: string | null | undefined) {
  try {
    if (!arquivo || arquivo.includes('/') || arquivo.includes('\\')) throw new Error('sem imagem');
    const dados = readFileSync(`${PASTA}/${arquivo}`);
    const tipo = tipoImagem(dados);
    if (!tipo) throw new Error('arquivo inválido');
    res.writeHead(200, { 'Content-Type': tipo.mime, 'Cache-Control': 'private, max-age=31536000', 'X-Content-Type-Options': 'nosniff' });
    return void res.end(dados);
  } catch {
    return semArquivo(res, 'Sem imagem.');
  }
}

// ---------- Mods extras do mundo de Minecraft (o PC de casa manda o zip por scp para dados/mine) ----------

export function servirZipMine(res: ServerResponse, arquivo: string) {
  const caminho = `dados/mine/${arquivo}`;
  if (!ZIP_VALIDO.test(arquivo) || !existsSync(caminho)) return semArquivo(res, 'Esse pacote de mods não existe mais: peça o link de novo com /mine modpack.');
  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Length': statSync(caminho).size,
    'Content-Disposition': `attachment; filename="${arquivo}"`,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(caminho).pipe(res);
}

/** Mapa 3D do mundo (BlueMap): o PC de casa desenha e manda os arquivos prontos para dados/mine/mapa. */
export function servirMapaMine(res: ServerResponse, caminho: string) {
  // As posições dos jogadores não vão para a nuvem: o site recebe uma lista vazia.
  const aoVivo = caminho.match(/^maps\/[^/]+\/live\/(players|markers)\.json$/);
  if (aoVivo) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return void res.end(aoVivo[1] === 'players' ? '{"players":[]}' : '{}');
  }
  const a = arquivoDoMapa(caminho);
  const local = a && `dados/mine/mapa/${a.arquivo}`;
  const st = local ? statSync(local, { throwIfNoEntry: false }) : undefined;
  if (!a || !local || !st?.isFile()) {
    // Pedaço que ainda não foi desenhado: o BlueMap espera 204.
    if (/^maps\/[^/]+\/tiles\//.test(caminho)) return void res.writeHead(204).end();
    return semArquivo(res, 'O mapa do Minecraft ainda não foi publicado.');
  }
  res.writeHead(200, {
    'Content-Type': a.tipo,
    'Content-Length': st.size,
    ...(a.gzip ? { 'Content-Encoding': 'gzip' } : {}),
    'Cache-Control': caminho.startsWith('assets/') ? 'public, max-age=86400' : 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(local).on('error', () => res.destroy()).pipe(res);
}

// ---------- Livros da mesa (PDFs por servidor e sistema, consultados pelo mapa) ----------
// O principal ("jogador": Livro do Jogador no D&D, o livro de regras no Daggerheart) é <servidor>-<sistema>.pdf, como
// sempre foi. Os outros (Livro do Mestre, Livro dos Monstros, suplementos...) são <servidor>-<sistema>--<id>.pdf, e os
// nomes ficam em <servidor>-<sistema>.livros.json. Um PDF copiado direto para a pasta com esse nome já aparece no mapa.

export const PASTA_LIVROS = 'dados/livros';
// O túnel da Cloudflare recusa envios acima de 100 MB; livros maiores são copiados direto para dados/livros.
export const LIMITE_LIVRO = 95 * 1024 * 1024;
export const MAX_LIVROS = 12;
export const LIVRO_PRINCIPAL = 'jogador';
type CampanhaLivro = { guild_id: string; sistema: string };
export type Livro = { id: string; nome: string; tamanho: number; versao: number };
export const idLivroValido = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(id);
export const arquivoLivro = (c: CampanhaLivro, id = LIVRO_PRINCIPAL) =>
  id === LIVRO_PRINCIPAL ? `${PASTA_LIVROS}/${c.guild_id}-${c.sistema}.pdf` : `${PASTA_LIVROS}/${c.guild_id}-${c.sistema}--${id}.pdf`;
const arquivoNomes = (c: CampanhaLivro) => `${PASTA_LIVROS}/${c.guild_id}-${c.sistema}.livros.json`;
const nomePadrao = (c: CampanhaLivro, id: string) =>
  id === LIVRO_PRINCIPAL ? (c.sistema === 'dh' ? 'Livro de regras' : 'Livro do Jogador') : id.replace(/-+/g, ' ').replace(/^./, (l) => l.toUpperCase());

function lerNomes(c: CampanhaLivro): Record<string, string> {
  try {
    const v = JSON.parse(readFileSync(arquivoNomes(c), 'utf8'));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}
/** Dá (ou tira, com nome vazio) o nome de um livro. */
export function nomearLivro(c: CampanhaLivro, id: string, nome: string) {
  const nomes = lerNomes(c);
  if (nome) nomes[id] = nome;
  else delete nomes[id];
  mkdirSync(PASTA_LIVROS, { recursive: true });
  writeFileSync(arquivoNomes(c), JSON.stringify(nomes));
}
/** Nome limpo para um livro (o que o mestre escreveu). */
export const limparNomeLivro = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
/** Um id novo a partir do nome ("Livro dos Monstros" → "livro-dos-monstros", "livro-dos-monstros-2"...). */
export function novoIdDeLivro(c: CampanhaLivro, nome: string) {
  const base = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 34) || 'livro';
  const usados = new Set(livrosDe(c).map((l) => l.id));
  const raiz = base === LIVRO_PRINCIPAL ? 'livro-jogador' : base;
  let id = raiz;
  for (let n = 2; usados.has(id); n++) id = `${raiz}-${n}`;
  return id;
}

export function infoLivro(c: CampanhaLivro, id = LIVRO_PRINCIPAL) {
  if (!idLivroValido(id)) return null;
  try {
    const st = statSync(arquivoLivro(c, id));
    return st.isFile() && st.size > 0 ? { tamanho: st.size, versao: Math.floor(st.mtimeMs) } : null;
  } catch {
    return null;
  }
}

/** Os livros da mesa: o principal primeiro, depois os outros em ordem de nome. */
export function livrosDe(c: CampanhaLivro): Livro[] {
  const nomes = lerNomes(c), lista: Livro[] = [];
  const principal = infoLivro(c);
  if (principal) lista.push({ id: LIVRO_PRINCIPAL, nome: nomes[LIVRO_PRINCIPAL] || nomePadrao(c, LIVRO_PRINCIPAL), ...principal });
  const prefixo = `${c.guild_id}-${c.sistema}--`;
  let arquivos: string[] = [];
  try { arquivos = readdirSync(PASTA_LIVROS); } catch {}
  const outros: Livro[] = [];
  for (const a of arquivos) {
    if (!a.startsWith(prefixo) || !a.endsWith('.pdf')) continue;
    const id = a.slice(prefixo.length, -4), info = id === LIVRO_PRINCIPAL ? null : infoLivro(c, id);
    if (info) outros.push({ id, nome: nomes[id] || nomePadrao(c, id), ...info });
  }
  return [...lista, ...outros.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))];
}

/** Faixa pedida no cabeçalho Range ("bytes=ini-fim", "bytes=ini-" ou "bytes=-últimos"); null = o arquivo todo; 'invalida' = 416. */
export function faixaPedida(range: string | undefined, total: number): { ini: number; fim: number } | null | 'invalida' {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range?.trim() ?? '');
  if (!m || (!m[1] && !m[2])) return null;
  let ini: number, fim: number;
  if (!m[1]) {
    ini = Math.max(0, total - Number(m[2]));
    fim = total - 1;
  } else {
    ini = Number(m[1]);
    fim = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
  }
  return ini > fim || ini >= total ? 'invalida' : { ini, fim };
}

/** Entrega o PDF em pedaços (Range): o leitor do navegador abre as páginas sem baixar o livro inteiro antes. */
export function servirLivro(req: IncomingMessage, res: ServerResponse, c: CampanhaLivro, id = LIVRO_PRINCIPAL) {
  const info = infoLivro(c, id);
  if (!info) return semArquivo(res, id === LIVRO_PRINCIPAL ? 'Esta mesa ainda não tem o livro de regras.' : 'Esse livro não está mais na mesa.');
  const total = info.tamanho;
  const etag = `"${info.versao}-${total}"`;
  const base = {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="Livro-${id !== LIVRO_PRINCIPAL ? id : c.sistema === 'dh' ? 'Daggerheart' : 'DnD'}.pdf"`,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=86400',
    ETag: etag,
    'X-Content-Type-Options': 'nosniff',
  };
  // If-Range com outra versão: manda o arquivo todo de novo.
  const ifRange = req.headers['if-range'];
  const faixa = ifRange && ifRange !== etag ? null : faixaPedida(req.headers.range, total);
  if (faixa === 'invalida') {
    res.writeHead(416, { 'Content-Range': `bytes */${total}` });
    return void res.end();
  }
  const { ini, fim } = faixa ?? { ini: 0, fim: total - 1 };
  res.writeHead(faixa ? 206 : 200, { ...base, 'Content-Length': fim - ini + 1, ...(faixa ? { 'Content-Range': `bytes ${ini}-${fim}/${total}` } : {}) });
  if (req.method === 'HEAD') return void res.end();
  const leitura = createReadStream(arquivoLivro(c, id), { start: ini, end: fim });
  leitura.on('error', () => res.destroy());
  res.on('close', () => leitura.destroy());
  leitura.pipe(res);
}

/** Grava o corpo do pedido direto no disco (sem guardar tudo na memória), parando se passar do limite. */
export function gravarCorpo(req: IncomingMessage, destino: string, limite: number) {
  return new Promise<number>((ok, falha) => {
    let total = 0;
    const saida = createWriteStream(destino);
    req.on('data', (p: Buffer) => {
      total += p.length;
      if (total > limite) {
        req.unpipe(saida);
        saida.destroy();
        falha(new Error('grande'));
      }
    });
    req.on('error', falha);
    saida.on('error', falha);
    saida.on('finish', () => ok(total));
    req.pipe(saida);
  });
}

// ---------- Cartas do Daggerheart (imagens em dados/cartas/dh, fora do repositório) ----------

export const PASTA_CARTAS = 'dados/cartas/dh';
export const temImagensDeCartas = () => existsSync(`${PASTA_CARTAS}/p`);

export const assinarCarta = (id: string) => assinarArquivo(`carta:${id}`);
/** Endereço aberto (assinado) da imagem da carta, para o Discord mostrar no webhook. */
export const cartaPublica = (id: string) => (SEGURO && temImagensDeCartas() ? `${ENDERECO}/carta/${id}.jpg?k=${assinarCarta(id)}` : null);

export function servirCarta(res: ServerResponse, tamanho: string, id: string) {
  if (!CARTA.has(id) || !/^[pg]$/.test(tamanho)) return semArquivo(res, 'Carta não encontrada.');
  try {
    const dados = readFileSync(`${PASTA_CARTAS}/${tamanho}/${id}.jpg`);
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=604800', 'X-Content-Type-Options': 'nosniff' });
    return void res.end(dados);
  } catch {
    return semArquivo(res, 'A imagem desta carta não está no servidor.');
  }
}

