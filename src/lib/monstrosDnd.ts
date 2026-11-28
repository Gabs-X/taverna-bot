// Bestiário do D&D 3.5 lido do Livro dos Monstros (texto do PDF escaneado, com os erros de OCR corrigidos aqui).
// Cada bloco de estatísticas ("Dados de Vida: ... Ajuste de Nível: ...") vira um monstro.
// Como o bestiário do Daggerheart, o resultado tem texto do livro e fica só em dados/bestiario/dnd.json (fora do Git).
import type { MonstroDnd } from './bestiarioDnd.ts';
import { idDe } from './magiasDnd.ts';

export type MonstroLivro = MonstroDnd & {
  toque: number | null; surpresa: number | null; agarrar: string; ataqueTexto: string; ataqueTotal: string; espaco: string;
  resistencias: string; habilidades: string; pericias: string; talentos: string; ambiente: string; organizacao: string;
  tesouro: string; tendencia: string; rd: string; pagina: number;
};

/** Corrige os erros mais comuns do OCR nos números e dados ("ld6" → "1d6", "+O" → "+0", "S" → "5"...). */
export function limparOcr(t: string) {
  return t
    .replace(/[­]/g, '')
    .replace(/(?<![A-Za-zÀ-ÿ])[lI]{2}(?=d\d)/g, '11') // lld8 → 11d8
    .replace(/(?<![A-Za-zÀ-ÿ])[lI](?=d\d)/g, '1') // ld6 → 1d6
    .replace(/(?<=\d)[lI](?=\d)|(?<=[+\-−])[lI](?=\b)/g, '1') // 1l → 11, +l → +1
    .replace(/(?<=[\d+\-−d/])O(?=[\d\s,;)/]|$)/g, '0').replace(/(?<=[+\-−])O\b/g, '0') // +O → +0, 1O → 10
    .replace(/(?<=[\d+\-−d/])S(?=[\s,;)/]|$)/g, '5').replace(/(?<=[+\-−])S\b/g, '5') // +S → +5, 1d8+S → 1d8+5
    .replace(/−/g, '-')
    .replace(/(\d)\s*·\s*(\d)/g, '$1$2')
    .replace(/(\p{L})·\s*(\p{Ll})/gu, '$1$2') // nat· ural → natural
    .replace(/[ \t]+/g, ' ');
}

const ROTULOS: [keyof Campos, RegExp][] = [
  ['dv', /Dados de Vida[:.]?/], ['ini', /Iniciativa[:.]?/], ['desl', /Deslocamento[:.]?/], ['ca', /(?:[CcDd]l?a?\s?[s$]{0,2}\s?[s$]?\s?)?e de Armadura\s?\.?[:.]?/],
  ['bba', /Ataque Base\s*\/\s*Agarrar[:.]?/], ['ataque', /(?<!Base\s?\/?\s?)Ataque[:.](?!\s*Total)/], ['total', /Ataque Total[:.]?/],
  ['espaco', /Espa[çc]o\s*\/\s*Alcance[:.]?/], ['especiais', /Ataques Especia[il]s[:.]?/], ['qualidades', /Qualidades Especia[ií]s[:.]?/],
  ['resist', /Testes de Resist[êe]ncia[:.]?/], ['habil', /Hab[ií]lidades[:.]?/], ['pericias', /Per[ií]cias[:.]?/], ['talentos', /Talentos[:.]?/],
  ['ambiente', /Ambiente[:;.]?/], ['organizacao', /Organiza[çc][ãa!l1]o[:.]?/], ['nd', /(?:N\s?[íil1]?\s?vel\s?)?de Desafio\s?\.?[:.]?/], ['tesouro', /Tesouro[:.]?/],
  ['tendencia', /Tend[êe]ncia[:.]?/], ['progressao', /Progress[ãa]o[:.]?/], ['ajuste', /Ajuste de N[íil1]vel[:.]?/],
];
type Campos = Record<'dv' | 'ini' | 'desl' | 'ca' | 'bba' | 'ataque' | 'total' | 'espaco' | 'especiais' | 'qualidades' | 'resist' | 'habil' | 'pericias' | 'talentos' | 'ambiente' | 'organizacao' | 'nd' | 'tesouro' | 'tendencia' | 'progressao' | 'ajuste', string>;

/** Separa o bloco pelos rótulos, na ordem em que aparecem. */
function campos(bloco: string): Partial<Campos> {
  const achados: { k: keyof Campos; i: number; fim: number }[] = [];
  for (const [k, re] of ROTULOS) {
    const m = new RegExp(re.source, 'g').exec(bloco);
    if (m) achados.push({ k, i: m.index, fim: m.index + m[0].length });
  }
  achados.sort((a, b) => a.i - b.i);
  const r: Partial<Campos> = {};
  achados.forEach((a, j) => { r[a.k] = bloco.slice(a.fim, j + 1 < achados.length ? achados[j + 1].i : undefined).trim().replace(/\s+/g, ' '); });
  return r;
}

const TAMANHOS = ['Mínimo', 'Diminuto', 'Miúdo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Imenso', 'Colossal'];
const tamanhoDe = (t: string) => TAMANHOS.find((x) => idDe(t).startsWith(idDe(x).slice(0, 4))) ?? 'Médio';
const ndDe = (t: string) => {
  const m = /(\d+)\s*\/\s*(\d+)|(\d+)/.exec(t.trim().replace(/^[sS](?=\b|\s|$)/, '5').replace(/^[lI](?=\b|\s|$)/, '1').replace(/O/g, '0'));
  if (!m) return null;
  return m[1] ? Number(m[1]) / Number(m[2]) : Number(m[3]);
};
const ehNome = (l: string) => l.length >= 3 && l.length <= 40 && /^[A-ZÀ-Ý0-9 ,'()\-]+$/.test(l) && /[A-ZÀ-Ý]{3}/.test(l) && !/^(CAPITULO|CAPÍTULO|COMBATE|TABELA)/.test(l);
const capitalizar = (t: string) => t.toLocaleLowerCase('pt-BR').replace(/(^|[\s(\-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('pt-BR')).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (p) => p.toLowerCase());

/** Lê os monstros do texto do Livro dos Monstros (pdftotext sem -layout). Só os blocos com rótulos; tabelas de variantes ficam de fora. */
export function lerMonstrosDoLivro(texto: string): MonstroLivro[] {
  const paginas = texto.replace(/\r/g, '').split('\f');
  const linhas: { l: string; p: number }[] = [];
  paginas.forEach((pg, p) => { for (const l of pg.split('\n')) linhas.push({ l: l.trim(), p: p + 1 }); });
  const achados = new Map<string, MonstroLivro>();
  for (let i = 0; i < linhas.length; i++) {
    const k = linhas[i].l.search(/Dados de Vida[:.]/);
    if (k < 0) continue;
    // Tipo e tamanho logo antes de "Dados de Vida" (na mesma linha ou na anterior).
    let tipo = linhas[i].l.slice(0, k).trim(), n = i - 1;
    while (n >= 0 && n > i - 4 && !linhas[n].l) n--;
    if (!tipo && linhas[n]) { tipo = linhas[n].l; n--; }
    const tm = /^(.+?)\s*\(([^)]*)\)?\s*$/.exec(tipo);
    if (!tm) continue;
    // Nome: as linhas em maiúsculas logo acima.
    const nome: string[] = [];
    // (pula linhas vazias e marcas soltas do OCR até achar o nome)
    while (n >= 0 && n >= i - 7 && (ehNome(linhas[n].l) || (!nome.length && /^[•·.,]?$/.test(linhas[n].l)))) { if (ehNome(linhas[n].l)) nome.unshift(linhas[n].l); n--; }
    if (!nome.length) continue;
    // Bloco: até "Ajuste de Nível" (ou umas 30 linhas).
    let bloco = linhas[i].l.slice(k);
    for (let j = i + 1; j < Math.min(linhas.length, i + 30); j++) {
      bloco += ' ' + linhas[j].l;
      if (/Ajuste de N[íil1]vel/.test(linhas[j].l)) { bloco += ' ' + (linhas[j + 1]?.l.slice(0, 10) ?? ''); break; }
    }
    const c = campos(limparOcr(bloco));
    const dv = /^(.*?)\s*\((\d+)\s*PV\)/.exec(c.dv ?? '');
    const ca = /^(-?\d+)/.exec(c.ca ?? ''), toque = /toque\s*(\d+)/.exec(c.ca ?? ''), surpresa = /surpresa\s*(\d+)/.exec(c.ca ?? '');
    const nd = ndDe(c.nd ?? '');
    if (!dv || !ca || nd === null) continue;
    // Primeiro ataque: "Corpo a corpo: mordida +4 (dano: 1d6+2)".
    const at = /(?:(?:Corpo a corpo|[àa] dist[âa]ncia)[:.]?\s*)?(?:\d+\s+)?([^:+(]{2,40}?)\s*([+-]\d+)(?:\/[+-]\d+)*\s*(?:corpo a corpo|[àa] dist[âa]ncia)?\s*\((?:dano[:.]?\s*)?([^);]+)/i.exec(c.ataque ?? '');
    const danoDe = (d: string) => (/^(\d+d\d+(?:[+-]\d+)?|\d+)/.exec(d.replace(/\s/g, ''))?.[1] ?? '');
    const qual = c.qualidades ?? '';
    const especiais = [c.especiais, qual].filter((x) => x && !/^[-—]$/.test(x)).join(', ').split(/,\s*/).map((s) => s.trim()).filter((s) => s.length > 2).slice(0, 14);
    const m: MonstroLivro = {
      id: idDe(nome.join(' ')), nome: capitalizar(nome.join(' ')), nd,
      categoria: tm[1].trim().replace(/\s+/g, ' ') as MonstroDnd['categoria'], tamanho: tamanhoDe(tm[2] ?? '') as MonstroDnd['tamanho'],
      dv: dv[1].trim(), pv: Number(dv[2]), ca: Number(ca[1]), toque: toque ? Number(toque[1]) : null, surpresa: surpresa ? Number(surpresa[1]) : null,
      iniciativa: Number((/([+-]?)\s*(\d+)/.exec(c.ini ?? '0') ?? ['', '', '0']).slice(1).join('')),
      ataque: at ? Number(at[2]) : 0, arma: at ? at[1].trim().replace(/^(ou|e)\s+/, '') : '', dano: at ? danoDe(at[3]) : '',
      deslocamento: (c.desl ?? '').replace(/\s*\(\d+ quadrados?\)/g, '').slice(0, 80),
      especiais, descricao: '',
      agarrar: (c.bba ?? '').slice(0, 20), ataqueTexto: (c.ataque ?? '').slice(0, 300), ataqueTotal: (c.total ?? '').slice(0, 300), espaco: (c.espaco ?? '').slice(0, 30),
      resistencias: (c.resist ?? '').slice(0, 60), habilidades: (c.habil ?? '').slice(0, 90), pericias: (c.pericias ?? '').slice(0, 300), talentos: (c.talentos ?? '').slice(0, 300),
      ambiente: (c.ambiente ?? '').slice(0, 80), organizacao: (c.organizacao ?? '').slice(0, 160), tesouro: (c.tesouro ?? '').slice(0, 100), tendencia: (c.tendencia ?? '').slice(0, 60),
      rd: /Redu[çc][ãa]o de Dano\s*(\d+\s*\/\s*[\p{L}\-—]+)/iu.exec(qual)?.[1].replace(/\s/g, '') ?? '',
      pagina: linhas[i].p,
    };
    if (!achados.has(m.id)) achados.set(m.id, m);
  }
  for (const m of lerTabelas(linhas)) if (!achados.has(m.id)) achados.set(m.id, m);
  for (const m of achados.values()) m.categoria = categoriaOficial(m.categoria) as MonstroDnd['categoria'];
  // Nomes: o índice do começo do livro ajuda a desfazer os erros do OCR.
  const indice = lerIndice(linhas);
  const final = new Map<string, MonstroLivro>();
  for (const m of achados.values()) {
    m.nome = corrigirNome(m.nome, indice);
    m.id = idDe(m.nome);
    if (!final.has(m.id)) final.set(m.id, m);
  }
  return [...final.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

// ---------- Tabelas de variantes (troll, gigantes, esqueletos...) ----------

const TIPOS = 'Aberra[çc][ãa]o|Animal|Besta M[áa]gica|Constructo|Drag[ãa]o|Elemental|Fada|Gigante|Human[óo]ide Monstruoso|Human[óo]ide|Limo|Extra-Planar|Planta|Morto-vivo|Inseto|Verme';
const TAM = 'M[íi]nimo|Diminuto|Mi[úu]do|Pequeno|M[ée]dio|Grande|Enorme|Imenso|Colossal';
const LINHA_TABELA = new RegExp(`^(.+?)\\s+((?:${TIPOS})\\s*\\((?:${TAM})[^)}]*[)}])\\s+(\\d+d\\d+(?:[+-]\\d+(?:d\\d+)?)*)\\s*\\((\\d+)\\s*PV\\)\\s+(?:[-—]\\s*)*([+-]?\\d+)\\s+(.+?)\\s+(\\d+)\\s*\\(([^)]*)\\),?\\s*toque\\s*(\\d+)[.,]?\\s*surpresa\\s*(\\d+)`, 'iu');
const TESOURO = /^(\S{1,4})?\s*(Padr[ãa]o|Nenhum|Dobro|Metade|Triplo|1\/10|Sem moedas|Somente)/i;

function lerTabelas(linhas: { l: string; p: number }[]): MonstroLivro[] {
  const r: MonstroLivro[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const t = LINHA_TABELA.exec(limparOcr(linhas[i].l));
    if (!t) continue;
    // O resto da linha (às vezes o ataque vem nela) e as linhas seguintes, até a próxima linha da tabela.
    const resto = limparOcr(linhas[i].l).slice(t[0].length).trim();
    const prox: string[] = resto ? [resto] : [];
    for (let k = i + 1; k < Math.min(linhas.length, i + 14); k++) {
      const l = limparOcr(linhas[k].l);
      if (LINHA_TABELA.test(l)) break;
      if (l) prox.push(l);
    }
    const atq = /^([+-]\d+)\s*\/\s*([+-]?[\d']+)\s+(.*)$/.exec(prox[0] ?? '');
    // Nível de Desafio: o número logo antes da coluna do tesouro (na mesma linha ou na de cima).
    let nd: number | null = null;
    const corrido = prox.join(' \n ');
    const emLinha = /(?:^|\s)(\d+\s*\/\s*\d+|\d{1,2}|[sSlI])\s+(?:\([^)]*\)\s+)?(?:\n\s*)?(Padr[ãa]o|Nenhum|Dobro|Metade|Triplo|1\/10|Sem moedas)/.exec(corrido);
    if (emLinha) nd = ndDe(emLinha[1]);
    else for (let k = 1; k < prox.length; k++) {
      const m = TESOURO.exec(prox[k]);
      if (!m) continue;
      nd = ndDe(m[1] ?? (prox[k - 1].length <= 4 ? prox[k - 1] : ''));
      break;
    }
    if (nd === null) continue;
    const ataque = atq?.[3] ?? '';
    const at = /([^:+(]{2,40}?)\s*([+-]\d+)\s*\((?:dano[:.]?\s*)?([^);]+)/i.exec(ataque.replace(/^(Corpo a corpo|[àa] dist[âa]ncia)[:.]?\s*/i, ''));
    const tipo = /^(.+?)\s*[({]([^)}]*)/.exec(t[2])!;
    const linhaEsp = prox[2] ?? '';
    r.push({
      id: idDe(t[1]), nome: capitalizar(t[1].replace(/,.*$/, '').trim()), nd,
      categoria: tipo[1].trim() as MonstroDnd['categoria'], tamanho: tamanhoDe(tipo[2]) as MonstroDnd['tamanho'],
      dv: t[3], pv: Number(t[4]), ca: Number(t[7]), toque: Number(t[9]), surpresa: Number(t[10]), iniciativa: Number(t[5]),
      ataque: at ? Number(at[2]) : 0, arma: at ? at[1].trim() : '', dano: at ? (/^(\d+d\d+(?:[+-]\d+)?|\d+)/.exec(at[3].replace(/\s/g, ''))?.[1] ?? '') : '',
      deslocamento: t[6].replace(/\s*\(\d+ quadrados?\)/g, '').slice(0, 80),
      especiais: linhaEsp.replace(/^\S+\s*\/\s*\S+\s*/, '').split(/,\s*/).map((s) => s.trim()).filter((s) => s.length > 2).slice(0, 12), descricao: '',
      agarrar: atq ? `${atq[1]}/${atq[2].replace(/'/g, '1')}` : '', ataqueTexto: ataque.slice(0, 300), ataqueTotal: (prox[1] ?? '').slice(0, 300), espaco: (/^(\S+\s*\/\s*\S+)/.exec(linhaEsp)?.[1] ?? ''),
      resistencias: (/Fort[^A-Z]*Ref[^A-Z]*Von\s*[+-]?\d+/.exec(prox[3] ?? '')?.[0] ?? '').slice(0, 60), habilidades: (/For\s.*?Car\s*\d+/.exec(prox[3] ?? '')?.[0] ?? '').slice(0, 90),
      pericias: '', talentos: (prox[4] ?? '').slice(0, 200), ambiente: '', organizacao: '', tesouro: '', tendencia: '',
      rd: /Redu[çc][ãa]o de Dano\s*(\d+\s*\/\s*[\p{L}\-—]+)/iu.exec(linhaEsp)?.[1].replace(/\s/g, '') ?? '',
      pagina: linhas[i].p,
    });
  }
  return r;
}

// ---------- Tipos de criatura ----------

const CATEGORIAS = ['Humanoide Monstruoso', 'Besta Mágica', 'Extra-Planar', 'Morto-vivo', 'Aberração', 'Constructo', 'Elemental', 'Humanoide', 'Gigante', 'Animal', 'Dragão', 'Inseto', 'Planta', 'Fada', 'Limo'];
/** "Besta M;igica", "Extra·planar Médio", "Kobold Combatente de 1° Nível Humanóide" → o tipo oficial. */
export function categoriaOficial(texto: string) {
  const s = idDe(texto).replace(/-/g, '');
  for (const c of CATEGORIAS) {
    const k = idDe(c).replace(/-/g, '');
    if (s.includes(k)) return c;
    for (let i = 0; i + k.length - 2 <= s.length; i++) for (const tam of [k.length - 1, k.length, k.length + 1]) {
      const pedaco = s.slice(i, i + tam);
      if (pedaco.length >= k.length - 1 && distanciaNomes(pedaco, k) <= (k.length >= 8 ? 2 : 1)) return c;
    }
  }
  return texto.replace(/[^\p{L}\s-]/gu, '').trim() || 'Outro';
}

// ---------- Nomes ----------

/** As entradas do índice ("Troll" e na linha seguinte "245"). */
function lerIndice(linhas: { l: string; p: number }[]) {
  const nomes: string[] = [];
  for (let i = 0; i < Math.min(linhas.length - 2, 4000); i++) {
    const l = linhas[i].l.replace(/[_ ]+\d+$/, '').trim(), prox = linhas[i + 1].l || linhas[i + 2].l;
    if (l.length >= 3 && l.length <= 45 && /^\p{Lu}/u.test(l) && /^\d{1,3}$/.test(prox)) nomes.push(l.replace(/\s*\(.*\)$/, ''));
  }
  return nomes;
}
// Trocas comuns do OCR nos nomes.
const TROCAS: [RegExp, string][] = [[/\bOe\b/g, 'de'], [/\b00\b/g, 'do'], [/\bDo\b/g, 'do'], [/\bDa\b/g, 'da'], [/\bDe\b/g, 'de'], [/Arroz\b/g, 'Atroz'], [/Monsrro/g, 'Monstro'], [/(?<=\p{L})j(?=\p{L})/gu, 'i'], [/\bJ(?=[nr])/g, 'I'], [/\s+-\s*/g, '-']];
const chaveNome = (n: string) => idDe(n).replace(/-/g, '').replace(/j/g, 'i').replace(/0/g, 'o').replace(/rr/g, 'tr');
function corrigirNome(nome: string, indice: string[]) {
  let n = nome;
  for (const [re, s] of TROCAS) n = n.replace(re, s);
  const alvo = chaveNome(n);
  let melhor = '', dist = 99;
  for (const cand of indice) {
    const c = chaveNome(cand);
    if (Math.abs(c.length - alvo.length) > 3) continue;
    const d = distanciaNomes(alvo, c);
    if (d < dist) { dist = d; melhor = cand; }
  }
  const limite = Math.max(1, Math.floor(alvo.length / 5));
  let escolhido = melhor && dist <= limite ? melhor : n;
  for (const [re, s] of TROCAS) escolhido = escolhido.replace(re, s);
  return capitalizar(escolhido.replace(/\s+/g, ' ').trim());
}
function distanciaNomes(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
