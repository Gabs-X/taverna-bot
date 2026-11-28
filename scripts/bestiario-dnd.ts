// Monta o bestiário do D&D 3.5 a partir do Livro dos Monstros (texto tirado do PDF com `pdftotext -enc UTF-8 livro.pdf livro.txt`, sem -layout).
// O livro é escaneado: os erros do OCR são corrigidos na leitura (src/lib/monstrosDnd.ts), mas alguns nomes podem sair tortos
// (o mestre corrige na biblioteca). O resultado tem texto do livro, então fica só em dados/ (fora do Git).
// Uso: node scripts/bestiario-dnd.ts caminho/livro.txt [saida.json]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { lerMonstrosDoLivro } from '../src/lib/monstrosDnd.ts';

const [entrada, saida = 'dados/bestiario/dnd.json'] = process.argv.slice(2);
if (!entrada) {
  console.error('Uso: node scripts/bestiario-dnd.ts livro.txt [saida.json]');
  process.exit(1);
}
const lista = lerMonstrosDoLivro(readFileSync(entrada, 'utf8'));
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, JSON.stringify(lista));
const por = new Map<string, number>();
for (const m of lista) por.set(m.categoria, (por.get(m.categoria) ?? 0) + 1);
console.log(`${lista.length} monstros em ${saida}:`, Object.fromEntries(por));
