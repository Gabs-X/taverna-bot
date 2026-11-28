// Monta o catálogo de magias do D&D 3.5 a partir do Livro do Jogador (texto tirado do PDF com `pdftotext -enc UTF-8 livro.pdf livro.txt`, sem -layout).
// O resultado (dados/magias/dnd.json) tem os resumos do livro, então fica só em dados/ (fora do Git), como o bestiário do Daggerheart.
// Uso: node scripts/magias-dnd.ts caminho/livro.txt [saida.json]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CONJURADORES, lerMagiasDoLivro } from '../src/lib/magiasDnd.ts';

const [entrada, saida = 'dados/magias/dnd.json'] = process.argv.slice(2);
if (!entrada) {
  console.error('Uso: node scripts/magias-dnd.ts livro.txt [saida.json]');
  process.exit(1);
}
const { magias, dominios, semFicha } = lerMagiasDoLivro(readFileSync(entrada, 'utf8'));
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, JSON.stringify({ magias, dominios }));
console.log(`${magias.length} magias e ${dominios.length} domínios em ${saida}`);
for (const c of CONJURADORES) {
  const por = Array(10).fill(0);
  for (const m of magias) if (m.classes[c] !== undefined) por[m.classes[c]!]++;
  console.log(`  ${c.padEnd(11)} por nível (0 a 9): ${por.join(' ')}`);
}
console.log(`  sem página no livro: ${magias.filter((m) => !m.pagina).length} · nomes da lista sem descrição: ${semFicha.length}`);
