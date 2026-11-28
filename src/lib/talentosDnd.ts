// Talentos do D&D 3.5 lidos do Livro do Jogador (capítulo 5: "NOME DO TALENTO [Tipo]", pré-requisitos e benefício).
// Como as magias, o catálogo tem o texto do livro e fica só em dados/livro-dnd.json, fora do Git.
import { idDe } from './magiasDnd.ts';

export type Talento = {
  id: string;
  nome: string;
  tipo: string; // Geral, Metamágico, Criação de Item...
  prerequisitos: string;
  beneficio: string;
  guerreiro: boolean; // pode ser talento adicional do guerreiro
  varias: boolean; // pode ser escolhido mais de uma vez (Foco em Arma, Vitalidade...)
  pagina: number | null;
};

const CABECALHO = /^([A-ZÀ-Ý0-9' ()\-]{3,60}?)\s*\[([^\]]{3,30})\]$/;
const capitalizar = (t: string) =>
  t.toLocaleLowerCase('pt-BR').replace(/(^|[\s(\-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('pt-BR'))
    .replace(/\b(De|Da|Do|Das|Dos|E|Em|Com|Sem|Às|Na|No)\b/g, (p) => p.toLocaleLowerCase('pt-BR'));

/** Lê os talentos do texto do livro (pdftotext sem -layout, com as quebras de página \f). */
export function lerTalentosDoLivro(texto: string): Talento[] {
  const linhas: { l: string; p: number }[] = [];
  texto.replace(/\r/g, '').split('\f').forEach((pg, p) => { for (const l of pg.split('\n')) linhas.push({ l: l.trim(), p: p + 1 }); });
  const achados = new Map<string, Talento>();
  for (let i = 0; i < linhas.length; i++) {
    const m = CABECALHO.exec(linhas[i].l);
    if (!m || /NOME DO TALENTO|ESCOLA DE MAGIA/.test(m[1]) || /escola/i.test(m[2])) continue;
    // Corpo: até o próximo talento (ou um título de capítulo).
    const corpo: string[] = [];
    for (let k = i + 1; k < linhas.length && k < i + 80; k++) {
      const l = linhas[k].l;
      if (CABECALHO.test(l) || /^CAPÍTULO \d+/.test(l) && !/TALENTOS/i.test(l)) break;
      if (/^\d{1,3}$/.test(l)) continue;
      corpo.push(l);
    }
    const txt = corpo.join(' ').replace(/\s+/g, ' ').replace(/(\p{L})- (\p{Ll})/gu, '$1$2');
    const pre = /Pr[ée]-requisitos?:\s*(.*?)(?=\s*Benef[íi]cios?:|$)/i.exec(txt)?.[1].trim().replace(/[.,]$/, '') ?? '';
    const ben = /Benef[íi]cios?:\s*(.*?)(?=\s(?:Normal|Especial):|$)/i.exec(txt)?.[1].trim() ?? '';
    const nome = capitalizar(m[1].trim());
    const id = idDe(nome);
    if (achados.has(id)) continue;
    achados.set(id, {
      id, nome,
      tipo: capitalizar(m[2].trim()),
      prerequisitos: pre.slice(0, 200),
      beneficio: (ben || txt).slice(0, 320),
      guerreiro: /guerreiro pode (escolher|selecionar)/i.test(txt),
      varias: /(pode (adquirir|escolher|selecionar) (esse|este) talento (diversas|várias|mais de uma) vezes|diversas vezes)/i.test(txt),
      pagina: linhas[i].p,
    });
  }
  return [...achados.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
