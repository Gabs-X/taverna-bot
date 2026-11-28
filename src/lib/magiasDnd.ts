// Magias do D&D 3.5: leitura do Livro do Jogador (texto do PDF), tabelas de magias por dia e conhecidas,
// magias adicionais pelo atributo e as regras de quem prepara e quem conjura espontâneo.
// O catálogo lido do livro tem o texto dele (resumos), então fica só em dados/magias/dnd.json, fora do Git,
// como o bestiário do Daggerheart. Este arquivo tem só as regras e o leitor.

export const CONJURADORES = ['bardo', 'clerigo', 'druida', 'feiticeiro', 'mago', 'paladino', 'ranger'] as const;
export type Conjurador = (typeof CONJURADORES)[number];

export type Magia = {
  id: string;
  nome: string;
  resumo: string;
  /** Nível da magia em cada classe (bardo: 2, mago: 3...). */
  classes: Partial<Record<Conjurador, number>>;
  /** Nível da magia em cada domínio de clérigo (agua: 1...). */
  dominios: Record<string, number>;
  escola: string;
  componentes: string;
  tempo: string;
  alcance: string;
  alvo: string;
  duracao: string;
  resistencia: string;
  rm: string;
  pagina: number | null;
};
export type Dominio = { id: string; nome: string; deuses: string; poder: string; magias: Record<number, string> };
export type CatalogoMagias = { magias: Magia[]; dominios: Dominio[]; talentos?: import('./talentosDnd.ts').Talento[] };

export const idDe = (nome: string) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- Regras: quem conjura como ----------

/** Atributo que manda na magia de cada classe. */
export const ATRIBUTO_MAGIA: Record<Conjurador, 'inteligencia' | 'sabedoria' | 'carisma'> = {
  bardo: 'carisma', clerigo: 'sabedoria', druida: 'sabedoria', feiticeiro: 'carisma', mago: 'inteligencia', paladino: 'sabedoria', ranger: 'sabedoria',
};
/** Bardo e feiticeiro conjuram espontâneo (escolhem na hora, entre as que conhecem); os outros preparam. */
export const ESPONTANEO = (c: Conjurador) => c === 'bardo' || c === 'feiticeiro';

// Magias por dia (Livro do Jogador, tabelas das classes). Linha = nível da classe; coluna = nível da magia, a partir do 0.
// 0 = só com as magias adicionais do atributo. Paladino e ranger começam no nível 1 de magia (coluna 0 = magia de 1º).
const t = (s: string) => s.trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number));
const MAGO = t(`
3 1
4 2
4 2 1
4 3 2
4 3 2 1
4 3 3 2
4 4 3 2 1
4 4 3 3 2
4 4 4 3 2 1
4 4 4 3 3 2
4 4 4 4 3 2 1
4 4 4 4 3 3 2
4 4 4 4 4 3 2 1
4 4 4 4 4 3 3 2
4 4 4 4 4 4 3 2 1
4 4 4 4 4 4 3 3 2
4 4 4 4 4 4 4 3 2 1
4 4 4 4 4 4 4 3 3 2
4 4 4 4 4 4 4 4 3 3
4 4 4 4 4 4 4 4 4 4`);
const CLERIGO = t(`
3 1
4 2
4 2 1
5 3 2
5 3 2 1
5 3 3 2
6 4 3 2 1
6 4 3 3 2
6 4 4 3 2 1
6 4 4 3 3 2
6 5 4 4 3 2 1
6 5 4 4 3 3 2
6 5 5 4 4 3 2 1
6 5 5 4 4 3 3 2
6 5 5 5 4 4 3 2 1
6 5 5 5 4 4 3 3 2
6 5 5 5 5 4 4 3 2 1
6 5 5 5 5 4 4 3 3 2
6 5 5 5 5 5 4 4 3 3
6 5 5 5 5 5 4 4 4 4`);
const FEITICEIRO = t(`
5 3
6 4
6 5
6 6 3
6 6 4
6 6 5 3
6 6 6 4
6 6 6 5 3
6 6 6 6 4
6 6 6 6 5 3
6 6 6 6 6 4
6 6 6 6 6 5 3
6 6 6 6 6 6 4
6 6 6 6 6 6 5 3
6 6 6 6 6 6 6 4
6 6 6 6 6 6 6 5 3
6 6 6 6 6 6 6 6 4
6 6 6 6 6 6 6 6 5 3
6 6 6 6 6 6 6 6 6 4
6 6 6 6 6 6 6 6 6 6`);
const FEITICEIRO_CONHECIDAS = t(`
4 2
5 2
5 3
6 3 1
6 4 2
7 4 2 1
7 5 3 2
8 5 3 2 1
8 5 4 3 2
9 5 4 3 2 1
9 5 5 4 3 2
9 5 5 4 3 2 1
9 5 5 4 4 3 2
9 5 5 4 4 3 2 1
9 5 5 4 4 4 3 2
9 5 5 4 4 4 3 2 1
9 5 5 4 4 4 3 3 2
9 5 5 4 4 4 3 3 2 1
9 5 5 4 4 4 3 3 3 2
9 5 5 4 4 4 3 3 3 3`);
const BARDO = t(`
2
3 0
3 1
3 2 0
3 3 1
3 3 2
3 3 2 0
3 3 3 1
3 3 3 2
3 3 3 2 0
3 3 3 3 1
3 3 3 3 2
3 3 3 3 2 0
4 3 3 3 3 1
4 4 3 3 3 2
4 4 4 3 3 2 0
4 4 4 4 3 3 1
4 4 4 4 4 3 2
4 4 4 4 4 4 3
4 4 4 4 4 4 4`);
const BARDO_CONHECIDAS = t(`
4
5 2
6 3
6 3 2
6 4 3
6 4 3
6 4 4 2
6 4 4 3
6 4 4 3
6 4 4 4 2
6 4 4 4 3
6 4 4 4 3
6 4 4 4 4 2
6 4 4 4 4 3
6 4 4 4 4 3
6 5 4 4 4 4 2
6 5 5 4 4 4 3
6 5 5 5 4 4 3
6 5 5 5 5 4 4
6 5 5 5 5 5 4`);
// Paladino e ranger: a partir do nível 4; magias de 1º a 4º.
const PALADINO = [[], [], [], [0], [0], [1], [1], [1, 0], [1, 0], [1, 1], [1, 1, 0], [1, 1, 1], [1, 1, 1], [2, 1, 1, 0], [2, 1, 1, 1], [2, 2, 1, 1], [2, 2, 2, 1], [3, 2, 2, 1], [3, 3, 3, 2], [3, 3, 3, 3]];

/** Magias adicionais por dia pelo atributo (Livro do Jogador, tabela 1-1): nada no nível 0. */
export function magiasAdicionais(valorAtributo: number, nivelMagia: number) {
  const mod = Math.floor((valorAtributo - 10) / 2);
  if (nivelMagia < 1 || mod < nivelMagia) return 0;
  return Math.floor((mod - nivelMagia) / 4) + 1;
}

/**
 * Magias por dia da classe no nível, já com as adicionais do atributo: índice = nível da magia (0 a 9).
 * null = ainda não conjura esse nível. Sem atributo suficiente (10 + nível da magia) a magia não pode ser lançada.
 */
export function magiasPorDia(classe: Conjurador, nivel: number, valorAtributo: number): (number | null)[] {
  const n = Math.max(1, Math.min(20, nivel));
  const linha = classe === 'mago' ? MAGO[n - 1] : classe === 'clerigo' || classe === 'druida' ? CLERIGO[n - 1] : classe === 'feiticeiro' ? FEITICEIRO[n - 1] : classe === 'bardo' ? BARDO[n - 1] : [null, ...PALADINO[n - 1]];
  const r: (number | null)[] = [];
  for (let m = 0; m <= 9; m++) {
    const base = linha[m];
    if (base === undefined || base === null) { r.push(null); continue; }
    r.push(valorAtributo < 10 + m ? 0 : base + magiasAdicionais(valorAtributo, m));
  }
  return r;
}

/** Tabelas de cada classe para a página do mapa: magias por dia sem as adicionais e conhecidas, do nível 1 ao 20. */
export function tabelasDeMagia() {
  return Object.fromEntries(CONJURADORES.map((c) => [c, {
    base: Array.from({ length: 20 }, (_, i) => magiasPorDia(c, i + 1, 10).map((v, m) => (v === null ? null : (magiasPorDia(c, i + 1, 40)[m] ?? 0) - magiasAdicionais(40, m)))),
    conhecidas: magiasConhecidas(c, 1) ? Array.from({ length: 20 }, (_, i) => magiasConhecidas(c, i + 1)) : null,
  }]));
}

/** Magias conhecidas (bardo e feiticeiro): índice = nível da magia. Os outros: null. */
export function magiasConhecidas(classe: Conjurador, nivel: number): number[] | null {
  const n = Math.max(1, Math.min(20, nivel));
  if (classe === 'bardo') return BARDO_CONHECIDAS[n - 1];
  if (classe === 'feiticeiro') return FEITICEIRO_CONHECIDAS[n - 1];
  return null;
}

/** Magias que o mago escreve no grimório: todas de nível 0, mais 3 + mod. Int de 1º no 1º nível e 2 por nível depois. */
export const grimorioInicial = (nivel: number, valorInt: number) => ({ primeiro: 3 + Math.floor((valorInt - 10) / 2), porNivel: 2 * (Math.max(1, nivel) - 1) });

/** Clérigo tem 1 magia de domínio por nível de magia (a partir do 1º), num espaço à parte. */
export const temDominio = (classe: Conjurador, nivelMagia: number) => classe === 'clerigo' && nivelMagia >= 1;

/** O maior nível de magia que a classe conjura no nível. */
export function nivelMaximoDeMagia(classe: Conjurador, nivel: number) {
  const dia = magiasPorDia(classe, nivel, 30);
  let m = -1;
  dia.forEach((v, i) => { if (v !== null) m = i; });
  return m;
}

// ---------- Leitor do livro ----------

const ESCOLAS = /^(Abjuração|Adivinhação|Conjuração|Encantamento|Evocação|Ilusão|Necromancia|Transmutação|Universal)\b/;
const ABREV: Record<string, Conjurador[]> = {
  brd: ['bardo'], clr: ['clerigo'], drd: ['druida'], pal: ['paladino'], rgr: ['ranger'], rar: ['ranger'],
  'fet/mag': ['feiticeiro', 'mago'], 'mag/fet': ['feiticeiro', 'mago'], 'fct/mag': ['feiticeiro', 'mago'], mag: ['mago'], fet: ['feiticeiro'],
};
const SECOES: [RegExp, Conjurador[] | 'dominios'][] = [
  [/^MAGIAS DE BARDO$/, ['bardo']],
  [/^MAGIAS DE CL[ÉE]RIGO$/, ['clerigo']],
  [/^DOM[ÍI]NIOS DE CL[ÉE]RIGO$/, 'dominios'],
  [/^MAGIAS DE DRUIDA$/, ['druida']],
  [/^MAGIAS DE PALADINO$/, ['paladino']],
  [/^MAGIAS DE RANGER$/, ['ranger']],
  [/^MAGIAS DE FEITICEIRO E MAGO$/, ['feiticeiro', 'mago']],
];
// Sujeira das listas: número de página, título do capítulo, rótulos de escola soltos e "(truques)".
const SUJEIRA = /^(\d{1,3}|CAPÍTULO \d+:.*|\((truques|preces|orações)\)|((Abjur|Adiv|Conj|Encan|Evoc|Ilus|Necro|Trans|Univ)\s*)+)$/i;
const LIGA = '(?:de|da|do|das|dos|e|a|o|os|as|um|uma|ou|com|contra|em|na|no|nas|nos|à|às|ao|aos|para|por|pelo|pela|sem|sobre|entre|-se)';
const PALAVRA = "[A-ZÀ-Ý0-9][\\wÀ-ÿ'’\\-/]*";
// Início de um item da lista: "Nome Da Magia: " depois do começo ou do fim de uma frase.
const ITEM = new RegExp(`(?:^|(?<=[.!?)\\]]\\s?|\\s))(${PALAVRA}(?:\\s+(?:${PALAVRA}|${LIGA}))*)\\s*:\\s`, 'gu');

/** Componentes em sobrescrito grudados no nome: "IdentificaçãoM", "AugúrioMF", "PenitênciaFX". */
export const limparNome = (n: string) =>
  n.replace(/\s+/g, ' ').trim().replace(/^((Abjur|Adiv|Conj|Encan|Evoc|Ilus|Necro|Trans|Univ)\s+)+/, '').replace(/(?<=[a-zà-ÿ])[MFXD]{1,3}$/, '').replace(/\s*\*+$/, '').replace(/\s*\/\s*/g, '/').trim();
/** Id de domínio igual na lista ("DOMÍNIO DOS ANIMAIS") e na ficha da magia ("Animal 1"). */
export const idDominio = (n: string) => idDe(n).replace(/ais$/, 'al').replace(/s$/, '');
const chave = (n: string) => idDe(limparNome(n)).replace(/-(e|o|a|de|da|do)-/g, '-');

function distancia(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Itens "Nome: resumo." de um bloco de texto corrido. */
export function lerItens(texto: string) {
  const corrido = texto.replace(/\s+/g, ' ').trim();
  const achados = [...corrido.matchAll(ITEM)];
  return achados.map((m, i) => ({
    nome: limparNome(m[1]),
    resumo: corrido.slice(m.index! + m[0].length, i + 1 < achados.length ? achados[i + 1].index : undefined).trim()
      .replace(/\s+\d{1,3}$/, '').replace(/\s+[A-ZÀ-Ý]{4,}\b(?!\/).*$/, '').slice(0, 220),
  })).filter((x) => x.nome.length >= 3 && x.nome.length <= 60);
}

type Ficha = Omit<Magia, 'id' | 'nome' | 'resumo' | 'classes' | 'dominios'> & { niveis: string };
const CAMPOS: [keyof Ficha, string][] = [
  ['niveis', 'Nível'], ['componentes', 'Componentes'], ['tempo', 'Tempo de Execução'], ['alcance', 'Alcance'], ['alvo', 'Alvos?|Área|Efeito'],
  ['duracao', 'Duração'], ['resistencia', 'Teste de Resistência'], ['rm', 'Resistência à Magia'],
];

const CAMPO_FICHA = /(N[íi]vel:?\s+[A-ZÀ-Ý]|Componentes:|Tempo de (Execução|Formulação):|Alcance:|Alvos?:|Área:|Efeito:|Duração:|Teste de Resistência:|Resistência à Magia:)/;
const LIXO_LINHA = /^(\d{1,3}|CAPÍTULO \d+:.*)?$/;

/** As fichas técnicas das descrições (nome numa linha, "Escola (...) [...]" na seguinte, depois "Nível: ...") com a página do PDF. */
function lerDescricoes(linhas: { l: string; p: number }[], inicio: number) {
  const achadas = new Map<string, { nome: string; ficha: Ficha }>();
  for (let i = inicio; i + 1 < linhas.length; i++) {
    const nome = linhas[i].l, prox = linhas[i + 1].l;
    if (!nome || nome.length > 60 || /[.:;,]$/.test(nome) || !ESCOLAS.test(prox) || prox.length > 400) continue;
    // A ficha segue nas linhas seguintes (pulando linhas vazias e números de página).
    let bloco = prox, vistas = 0;
    for (let k = i + 2; k < linhas.length && vistas < 4; k++) {
      const l = linhas[k].l;
      if (LIXO_LINHA.test(l)) continue;
      vistas++;
      if (CAMPO_FICHA.test(l) && (l.length < 400 || /^N[íi]vel/.test(l))) bloco += ' ' + l; else break;
    }
    if (!/N[íi]vel:?\s+[A-ZÀ-Ý]/.test(bloco)) continue;
    bloco = bloco.replace(/N[íi]vel:?\s+/, 'Nível: ').replace(/Tempo de Formulação/g, 'Tempo de Execução');
    const cab = /^(\S+)\s*(\([^)]*\))?\s*(\[[^\]]*\])?/.exec(bloco)!;
    const ficha = { escola: [cab[1], cab[2], cab[3]].filter(Boolean).join(' ').replace(/\[\s+/g, '['), pagina: linhas[i].p } as Ficha;
    const chaves = CAMPOS.map(([, r]) => r).join('|');
    for (const [k, rotulo] of CAMPOS) {
      const m = new RegExp(`(?:${rotulo}):\\s*(.*?)(?=\\s(?:${chaves}):|$)`).exec(bloco);
      (ficha as Record<string, unknown>)[k] = m ? m[1].trim().slice(0, 120) : '';
    }
    const c = chave(nome);
    if (!achadas.has(c)) achadas.set(c, { nome: limparNome(nome), ficha });
  }
  return achadas;
}

/** "Fet/Mag 3, Clr 4, Fogo 4" → classes e domínios. */
function lerNiveis(texto: string, dominiosConhecidos: Map<string, string>) {
  const classes: Partial<Record<Conjurador, number>> = {}, dominios: Record<string, number> = {};
  for (const m of texto.matchAll(/([A-Za-zÀ-ÿ/]+)\s+(\d)/g)) {
    const ab = m[1].toLowerCase(), n = Number(m[2]);
    if (ABREV[ab]) for (const c of ABREV[ab]) classes[c] ??= n;
    else { const d = dominiosConhecidos.get(idDominio(m[1])); if (d) dominios[d] ??= n; }
  }
  return { classes, dominios };
}

/** Lê o catálogo de magias do texto do Livro do Jogador (pdftotext sem -layout, com as quebras de página \f). */
export function lerMagiasDoLivro(texto: string): CatalogoMagias & { semFicha: string[] } {
  const paginas = texto.replace(/\r/g, '').split('\f');
  const linhas: { l: string; p: number }[] = [];
  paginas.forEach((pg, p) => { for (const l of pg.split('\n')) linhas.push({ l: l.trim(), p: p + 1 }); });

  // 1) Listas por classe e domínios.
  const porClasse: { nome: string; resumo: string; classe: Conjurador; nivel: number }[] = [];
  const dominios: Dominio[] = [];
  let secao: Conjurador[] | 'dominios' | null = null, nivel = -1, buffer: string[] = [], dom: Dominio | null = null, domParte: 'cabeca' | 'magias' = 'cabeca';
  const fecharBloco = () => {
    if (Array.isArray(secao) && nivel >= 0) for (const it of lerItens(buffer.join(' '))) for (const c of secao) porClasse.push({ ...it, classe: c, nivel });
    if (secao === 'dominios' && dom) {
      const txt = buffer.join(' ').replace(/\s+/g, ' ');
      if (domParte === 'cabeca') {
        dom.deuses = (/Deus(?:es)?:\s*([^.]*)\./.exec(txt)?.[1] ?? '').trim();
        dom.poder = (/Poderes? Concedidos?:\s*(.*)$/.exec(txt)?.[1] ?? '').trim().slice(0, 500);
      } else {
        for (const m of txt.matchAll(/(?:^|\s)([1-9])\s+([^:]{3,60}?)\s*:/g)) dom.magias[Number(m[1])] = limparNome(m[2]);
        // Alguns domínios perderam os números no PDF: a ordem é a do nível.
        if (!Object.keys(dom.magias).length) lerItens(txt).slice(0, 9).forEach((it, i) => { dom!.magias[i + 1] = it.nome; });
      }
    }
    buffer = [];
  };
  let fimListas = linhas.length;
  for (let i = 0; i < linhas.length; i++) {
    const { l } = linhas[i];
    const s = SECOES.find(([re]) => re.test(l));
    if (s) { fecharBloco(); secao = s[1]; nivel = -1; dom = null; continue; }
    if (!secao) continue;
    // Fim das listas: começa a primeira descrição completa (nome, linha da escola e "Nível" logo depois).
    if (secao === SECOES[6][1] && nivel >= 0 && l.length < 60 && !/:/.test(l) && ESCOLAS.test(linhas[i + 1]?.l ?? '') && linhas.slice(i + 1, i + 5).some((x) => /N[íi]vel:?\s+[A-ZÀ-Ý]/.test(x.l))) { fecharBloco(); fimListas = i; break; }
    if (SUJEIRA.test(l) || !l) continue;
    if (secao === 'dominios') {
      const d = /^DOM[ÍI]NIO (?:D[AOE]S?\s)?(.+)$/.exec(l);
      if (d) { fecharBloco(); dom = { id: idDominio(d[1]), nome: d[1].trim().toLocaleLowerCase('pt-BR').replace(/^./, (x) => x.toLocaleUpperCase('pt-BR')), deuses: '', poder: '', magias: {} }; dominios.push(dom); domParte = 'cabeca'; continue; }
      if (/^Magias do Dom[íi]nio/i.test(l)) { fecharBloco(); domParte = 'magias'; continue; }
      if (/^\*/.test(l)) continue;
      buffer.push(l);
      continue;
    }
    const n = /^MAGIAS DE (?:N[ÍI]VEL )?(\d)\b/i.exec(l);
    if (n) { fecharBloco(); nivel = Number(n[1]); continue; }
    buffer.push(l);
  }
  fecharBloco();

  // 2) Fichas técnicas e páginas das descrições (depois das listas).
  const descricoes = lerDescricoes(linhas, fimListas);
  const chavesDesc = [...descricoes.keys()];
  const exato = (nome: string) => {
    const c = chave(nome);
    if (descricoes.has(c)) return c;
    let melhor: string | undefined, dist = 3;
    for (const k of chavesDesc) { const d = distancia(c, k); if (d < dist) { dist = d; melhor = k; } }
    return dist <= 2 && c.length >= 6 ? melhor : undefined;
  };
  const achar = (nome: string) => {
    const r = exato(nome) ?? exato(nome.replace(/\//g, ' '));
    if (r) return r;
    // Uma palavra da frase anterior grudou no começo ("Aranhas Névoa"): tenta sem ela.
    const ps = nome.split(' ');
    for (let k = 1; k <= 2 && ps.length - k >= 1; k++) { const x = exato(ps.slice(k).join(' ')); if (x) return x; }
    return undefined;
  };
  /** "Proteção Contra o Caos/Mal/Bem/Ordem" vira as quatro magias, quando elas têm descrição própria. */
  const variantes = (nome: string) => {
    const m = /^(.*?)(\S+(?:\/\S+)+)$/.exec(nome);
    if (!m || achar(nome)) return [nome];
    const vs = m[2].split('/').map((v) => m[1] + v);
    return vs.every((v) => achar(v)) ? vs : [nome];
  };

  // 3) Junta: cada magia com resumo, classes (da lista e da ficha), domínios e página.
  const magias = new Map<string, Magia>();
  const nomesDominio = new Map(dominios.map((d) => [d.id, d.id]));
  const nova = (nome: string, c: string | undefined): Magia => {
    const d = c ? descricoes.get(c) : undefined;
    const f = d?.ficha;
    const niveis = f ? lerNiveis(f.niveis, nomesDominio) : { classes: {}, dominios: {} };
    return {
      id: idDe(d?.nome ?? nome), nome: d?.nome ?? nome, resumo: '', classes: niveis.classes, dominios: niveis.dominios,
      escola: f?.escola ?? '', componentes: f?.componentes ?? '', tempo: f?.tempo ?? '', alcance: f?.alcance ?? '', alvo: f?.alvo ?? '',
      duracao: f?.duracao ?? '', resistencia: f?.resistencia ?? '', rm: f?.rm ?? '', pagina: f?.pagina ?? null,
    };
  };
  const semFicha = new Set<string>();
  for (const it of porClasse.flatMap((x) => variantes(x.nome).map((nome) => ({ ...x, nome })))) {
    if ((it.classe === 'paladino' || it.classe === 'ranger') && (it.nivel < 1 || it.nivel > 4)) continue;
    const c = achar(it.nome);
    if (!c) semFicha.add(it.nome);
    const id = c ? idDe(descricoes.get(c)!.nome) : idDe(it.nome);
    const m = magias.get(id) ?? nova(it.nome, c);
    m.classes[it.classe] ??= it.nivel;
    if (!m.resumo || m.resumo.length < it.resumo.length) m.resumo = it.resumo;
    magias.set(id, m);
  }
  // Magias que só aparecem nos domínios.
  for (const d of dominios) for (const [n, nomeLista] of Object.entries(d.magias)) {
    const nome = variantes(nomeLista)[0];
    const c = achar(nome);
    const id = c ? idDe(descricoes.get(c)!.nome) : idDe(nome);
    const m = magias.get(id) ?? nova(nome, c);
    m.dominios[d.id] ??= Number(n);
    magias.set(id, m);
    d.magias[Number(n)] = id;
  }
  // Fichas que nenhuma lista citou, mas que dizem a classe na linha "Nível:".
  for (const [c, d] of descricoes) {
    const id = idDe(d.nome);
    if (magias.has(id)) continue;
    const m = nova(d.nome, c);
    if (Object.keys(m.classes).length || Object.keys(m.dominios).length) magias.set(id, m);
  }
  // Paladino e ranger só têm magias de 1º a 4º nível.
  for (const m of magias.values()) for (const c of ['paladino', 'ranger'] as const) if (m.classes[c] !== undefined && (m.classes[c]! < 1 || m.classes[c]! > 4)) delete m.classes[c];
  return { magias: [...magias.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), dominios, semFicha: [...semFicha] };
}
