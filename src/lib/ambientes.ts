// Trilhas sonoras da mesa de RPG (/ambiente e a música das cenas do mapa). Fica fora do musica.ts para o
// Taverneiro (que não toca música) poder listar as trilhas sem carregar o player.

export const AMBIENTES = {
  taverna: { nome: '🍺 Taverna', busca: 'medieval tavern ambience music 1 hour' },
  combate: { nome: '⚔️ Combate', busca: 'epic battle music dnd combat 1 hour' },
  floresta: { nome: '🌲 Floresta', busca: 'fantasy forest ambience music 1 hour' },
  masmorra: { nome: '🕯️ Masmorra', busca: 'dungeon ambience dark music dnd 1 hour' },
  cidade: { nome: '🏰 Cidade', busca: 'medieval city market ambience 1 hour' },
  chuva: { nome: '🌧️ Chuva e trovões', busca: 'rain thunder fantasy ambience 1 hour' },
  misterio: { nome: '👁️ Mistério', busca: 'dark mystery horror rpg ambience music 1 hour' },
  viagem: { nome: '🗺️ Viagem', busca: 'fantasy exploration travel music rpg 1 hour' },
} as const;
export type Ambiente = keyof typeof AMBIENTES;
export const ehAmbiente = (t: unknown): t is Ambiente => typeof t === 'string' && Object.hasOwn(AMBIENTES, t);

/**
 * Trilha: o que toca em loop na call da mesa. As prontas são as do AMBIENTES (busca no YouTube); as da campanha o mestre
 * monta com um nome e um link (vídeo ou playlist) ou uma busca, e o id delas é "t" + o número no banco.
 */
export type Trilha = { id: string; nome: string; busca: string; loop: boolean };
export const trilhaPronta = (id: Ambiente): Trilha => ({ id, nome: AMBIENTES[id].nome, busca: AMBIENTES[id].busca, loop: true });
export const TRILHAS_PRONTAS: Trilha[] = (Object.keys(AMBIENTES) as Ambiente[]).map(trilhaPronta);
export const ehLink = (busca: string) => /^https?:\/\//i.test(busca.trim());

/** Pedido do mapa para os bardos (vai pela ponte SSH até o PC de casa). "ambiente" é o formato antigo (só as prontas). */
export type ComandoMusica =
  | { acao: 'ambiente'; tipo: Ambiente }
  | { acao: 'trilha'; trilha: Trilha }
  | { acao: 'tocar'; busca: string; agora?: boolean }
  | { acao: 'pausar' | 'continuar' | 'pular' | 'parar' | 'limpar' }
  | { acao: 'remover'; indice: number }
  | { acao: 'volume'; volume: number };
export type PedidoMusica = ComandoMusica & { guildId: string; canalVozId: string; canalTextoId: string | null };

/**
 * O que os bardos contam ao Taverneiro sobre cada call em que estão tocando. ambiente: id da trilha tocando (null se é
 * música pedida). Os campos opcionais vieram depois (bardos antigos não mandam).
 */
export type FilaTocando = {
  guildId: string; canalId: string; bardo: string; titulo: string | null; pausado: boolean; volume: number; ambiente: string | null;
  trilhaNome?: string | null; autor?: string | null; url?: string | null; miniatura?: string | null; duracaoMs?: number; posicaoMs?: number;
  proximas?: string[]; restantes?: number; voltaPara?: string | null;
};

/**
 * Confere o comando mandado pela página do mapa. acharTrilha resolve o id de uma trilha (as prontas e as da campanha);
 * sem ela, só as prontas.
 */
export function lerComandoMusica(
  b: Record<string, unknown>,
  acharTrilha: (id: string) => Trilha | undefined = (id) => (ehAmbiente(id) ? trilhaPronta(id) : undefined),
): ComandoMusica | string {
  switch (b.acao) {
    case 'ambiente':
    case 'trilha': {
      const trilha = acharTrilha(String((b.acao === 'ambiente' ? b.tipo : b.id) ?? ''));
      return trilha ? { acao: 'trilha', trilha } : 'Trilha desconhecida.';
    }
    case 'tocar': {
      const busca = String(b.busca ?? '').trim().slice(0, 300);
      if (!busca) return 'Escreva o nome da música ou cole o link.';
      return b.agora ? { acao: 'tocar', busca, agora: true } : { acao: 'tocar', busca };
    }
    case 'pausar':
    case 'continuar':
    case 'pular':
    case 'parar':
    case 'limpar':
      return { acao: b.acao };
    case 'remover': {
      const i = Number(b.indice);
      return Number.isInteger(i) && i >= 0 && i < 500 ? { acao: 'remover', indice: i } : 'Música inválida.';
    }
    case 'volume': {
      const v = Number(b.volume);
      return Number.isFinite(v) ? { acao: 'volume', volume: Math.round(Math.min(100, Math.max(0, v))) } : 'Volume inválido.';
    }
    default:
      return 'Comando de música desconhecido.';
  }
}

/** Nome e link de uma trilha da campanha, como o mestre escreveu. */
export function lerTrilhaNova(b: Record<string, unknown>): { nome: string; busca: string; loop: boolean } | string {
  const nome = String(b.nome ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const busca = String(b.busca ?? '').trim().slice(0, 300);
  if (!nome) return 'Dê um nome à trilha (ex.: Tema do vilão).';
  if (!busca) return 'Cole o link (YouTube, playlist…) ou escreva o que buscar.';
  if (/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(playlist|album|artist)/i.test(busca)) return 'Playlist do Spotify não toca: use uma playlist do YouTube.';
  return { nome, busca, loop: b.loop !== false };
}

/** Link do Spotify: o tipo (música, playlist, álbum...) e se é dele. */
export function linkDoSpotify(texto: string): { tipo: string } | null {
  const m = /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|playlist|album|artist|episode|show)\/[A-Za-z0-9]+/i.exec(texto.trim());
  return m ? { tipo: m[1].toLowerCase() } : null;
}

/** Da página de uma música do Spotify, o que buscar no YouTube: "título artista" (og:title e o começo do og:description). */
export function buscaDaPaginaSpotify(html: string): string | null {
  const meta = (p: string) => new RegExp(`<meta property="og:${p}" content="([^"]*)"`).exec(html)?.[1];
  const titulo = meta('title');
  if (!titulo) return null;
  const artista = (meta('description') ?? '').split(' · ')[0];
  const limpo = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
  return limpo(`${titulo} ${artista}`).slice(0, 200);
}
