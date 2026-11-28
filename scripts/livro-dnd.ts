// Monta o catálogo do D&D 3.5 (magias, domínios e talentos) a partir do Livro do Jogador
// (texto tirado do PDF com `pdftotext -enc UTF-8 livro.pdf livro.txt`, sem -layout).
// O resultado (dados/livro-dnd.json) tem os resumos do livro, então fica só em dados/ (fora do Git), como o bestiário do Daggerheart.
// Uso: node scripts/livro-dnd.ts caminho/livro.txt [saida.json]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CONJURADORES, lerMagiasDoLivro } from '../src/lib/magiasDnd.ts';
import { lerTalentosDoLivro } from '../src/lib/talentosDnd.ts';

const [entrada, saida = 'dados/livro-dnd.json'] = process.argv.slice(2);
if (!entrada) {
  console.error('Uso: node scripts/livro-dnd.ts livro.txt [saida.json]');
  process.exit(1);
}
const texto = readFileSync(entrada, 'utf8');
const { magias, dominios, semFicha } = lerMagiasDoLivro(texto);
const talentos = lerTalentosDoLivro(texto);
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, JSON.stringify({ magias, dominios, talentos }));
console.log(`${magias.length} magias, ${dominios.length} domínios e ${talentos.length} talentos em ${saida}`);
for (const c of CONJURADORES) {
  const por = Array(10).fill(0);
  for (const m of magias) if (m.classes[c] !== undefined) por[m.classes[c]!]++;
  console.log(`  ${c.padEnd(11)} por nível (0 a 9): ${por.join(' ')}`);
}
console.log(`  sem página no livro: ${magias.filter((m) => !m.pagina).length} · nomes da lista sem descrição: ${semFicha.length}`);
