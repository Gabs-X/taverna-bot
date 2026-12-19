import { DefaultExtractors } from '@discord-player/extractor';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Player, QueryType, QueueRepeatMode, type GuildQueue, type Track } from 'discord-player';
import { getVideoId, YoutubeExtractor } from 'discord-player-youtubei';
import { PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
  type Client,
  type ChatInputCommandInteraction,
  type GuildMember,
  type SendableChannels,
} from 'discord.js';
import {
  AMBIENTES, type Ambiente, type BuscaMusica, type FilaTocando, type PedidoMusica, type ResultadoBusca, type Trilha, buscaDaPaginaSpotify, ehLink, linkDoSpotify,
  normalizarLinkYoutube, trilhaPronta,
} from '../lib/ambientes.ts';
import { FALAS_DRG } from '../lib/drg.ts';
import { chaveMusica, escolherProxima, lembrar } from '../lib/radio.ts';
import type { Comando, HandlerBotao } from '../tipos.ts';

// Quem quiser saber das músicas pedidas (ex.: o resumo da semana) se inscreve aqui. Os bardos rodam em outro
// programa, sem o banco do Taverneiro, então a música não depende de nada de fora.
let aoPedir: (guildId: string, titulo: string) => void = () => {};
export const aoPedirMusica = (f: typeof aoPedir) => {
  aoPedir = f;
};

// radio: ligado pelo /radio. semente: a música inicial (as associadas vêm dela, para o rádio ficar no estilo dela);
// sugestoes: associadas ainda não tocadas; historico: últimas tocadas, para não repetir.
type Sugestao = { title: string; author: string; durationMS: number; videoId: string };
type Radio = { semente: Track; historico: string[]; sugestoes: Sugestao[]; painelId?: string; buscando?: boolean };
// O fim da lista do "a seguir" foge do estilo (de Mamonas Assassinas chega a Katy Perry): fica só com o começo.
const MAX_SUGESTOES = 30;
// ambiente: trilha da mesa de RPG (toca em loop, sem avisar cada volta); trilha: a trilha inteira (para voltar a ela).
// voltar: música pedida por cima de uma trilha; quando a fila acaba, a trilha volta sozinha.
type Metadados = { canal: SendableChannels; radio?: Radio; ambiente?: string; trilha?: Trilha; voltar?: Trilha };

// Quem quer saber quando a música muda (a ponte com o mapa avisa o Taverneiro na hora, sem esperar a próxima volta).
let aoMudar: () => void = () => {};
export const aoMudarMusica = (f: typeof aoMudar) => {
  aoMudar = f;
};

// Tocadores: os bardos (Claudinho, Durgan...), ligados pelo src/bardos.ts. O Discord só deixa cada conta de bot
// numa call por servidor: cada bardo é mais uma call tocando ao mesmo tempo. O primeiro bardo atende os comandos;
// quem toca numa call nova é o primeiro bardo livre.
type Tocador = { nome: string; client: Client; player: Player };
const tocadores: Tocador[] = [];

/** Calls com música tocando agora, somando todos os tocadores (o supervisor espera acabar antes de reiniciar). */
export const musicasTocando = () => tocadores.reduce((n, t) => n + t.player.nodes.cache.filter((f) => f.isPlaying()).size, 0);

// O discord-player usa os tipos CJS do discord.js e o bot os ESM: é o mesmo objeto em
// tempo de execução, mas o TypeScript enxerga duas classes. Converte só nesta fronteira.
type ClientDoPlayer = ConstructorParameters<typeof Player>[0];
type CanalDoPlayer = Parameters<Player['play']>[0];

// O discord-player passa todo áudio por uma cadeia de efeitos em JavaScript (equalizador, filtros, reamostragem)
// mesmo sem usar nenhum, o que deixa o som abafado. Fica só o volume.
const SEM_EFEITOS = { disableEqualizer: true, disableBiquad: true, disableFilterer: true, disableResampler: true } as const;

/** Prepara um tocador para cada bardo já conectado (a ordem define quem é escolhido primeiro). */
export async function iniciarMusica(bardos: Client[]) {
  for (const bardo of bardos) tocadores.push(await criarTocador(bardo, bardo.user?.username ?? 'Bardo'));
}

/**
 * O leitor de Spotify não acha nada (o Spotify fechou o acesso), então link de música do Spotify vira a busca
 * "título artista" no YouTube, lida da página da música. Playlist e álbum do Spotify não dá: avisa.
 */
async function resolverBusca(busca: string, opcoes: { playlist?: boolean } = {}): Promise<string> {
  busca = normalizarLinkYoutube(busca, opcoes);
  const sp = linkDoSpotify(busca);
  if (!sp) return busca;
  if (sp.tipo !== 'track') throw new Error('Do Spotify só dá para tocar link de uma música. Para playlist, use um link do YouTube.');
  const html = await fetch(busca.trim(), { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'pt-BR' }, signal: AbortSignal.timeout(10_000) }).then((r) => r.text()).catch(() => '');
  const texto = buscaDaPaginaSpotify(html);
  if (!texto) throw new Error('Não consegui ler esse link do Spotify. Tente o nome da música.');
  return texto;
}

async function criarTocador(client: Client, nome: string): Promise<Tocador> {
  const player = new Player(client as unknown as ClientDoPlayer);
  await player.extractors.register(YoutubeExtractor, {});
  await player.extractors.loadMulti(DefaultExtractors);
  registrarEventos(player);
  return { nome, client, player };
}

function registrarEventos(player: Player) {
  for (const ev of ['playerStart', 'playerPause', 'playerResume', 'audioTrackAdd', 'audioTracksAdd', 'audioTrackRemove', 'queueDelete', 'disconnect', 'volumeChange', 'emptyQueue'] as const) {
    player.events.on(ev, () => aoMudar());
  }
  player.events.on('playerStart', (fila: GuildQueue<Metadados>, faixa) => {
    if (fila.metadata.ambiente) return;
    const radio = fila.metadata.radio;
    if (radio) {
      radio.historico = lembrar(radio.historico, faixa.title, faixa.author);
      // Última da fila: busca a associada agora, para não ter silêncio entre as músicas.
      const pronto = fila.tracks.size === 0 ? encherRadio(fila) : Promise.resolve();
      pronto.finally(() => postarPainelRadio(fila)).catch((e) => console.error('[rádio]', e));
      return;
    }
    const embed = new EmbedBuilder()
      .setColor(0x1db954)
      .setAuthor({ name: '🎵 Tocando agora' })
      .setTitle(faixa.title)
      .setURL(faixa.url)
      .setDescription(`${faixa.author} · \`${faixa.duration}\``)
      .setThumbnail(faixa.thumbnail || null)
      .setFooter({ text: `Pedido por ${faixa.requestedBy?.username ?? 'alguém'}` });
    fila.metadata.canal.send({ embeds: [embed] }).catch(() => {});
  });
  player.events.on('emptyQueue', (fila: GuildQueue<Metadados>) => {
    if (fila.metadata.ambiente) return;
    if (fila.metadata.voltar) {
      voltarParaTrilha(fila).catch((e) => console.error('[mapa] voltar para a trilha:', (e as Error).message));
      return;
    }
    if (fila.metadata.radio) {
      // A busca antecipada falhou: tenta de novo e volta a tocar.
      encherRadio(fila)
        .then(async () => {
          if (fila.tracks.size) await fila.node.play();
          else await fila.metadata.canal.send('📻 O rádio não achou mais músicas associadas. Recomece com `/radio`.');
        })
        .catch((e) => console.error('[rádio]', e));
      return;
    }
    fila.metadata.canal.send('📭 A fila acabou. Manda mais com `/tocar`!').catch(() => {});
  });
  player.events.on('playerError', (fila: GuildQueue<Metadados>, erro, faixa) => {
    console.error('[música] erro ao tocar', faixa.title, erro);
    fila.metadata.canal.send(`⚠️ Não consegui tocar **${faixa.title}**. Pulando.`).catch(() => {});
  });
  player.events.on('error', (_fila, erro) => console.error('[música]', erro));
}

// ---------- Rádio ----------

// Item do "a seguir" do YouTube Music (só os campos usados).
type ItemASeguir = {
  type: string;
  video_id?: string;
  title?: unknown;
  author?: string;
  artists?: { name: string }[];
  duration?: { seconds?: number };
};

async function sugestoesDoYoutubeMusic(player: Player, base: Track, youtube: { searchEngine: `ext:${string}` }): Promise<Sugestao[]> {
  const ext = player.extractors.get(YoutubeExtractor.identifier) as YoutubeExtractor | undefined;
  let id: string | null = getVideoId(base.url);
  if (!id) {
    // Música de outra fonte (ex.: Spotify): acha a versão do YouTube para pegar as sugestões.
    const achada = await player.search(`${base.title} ${base.author}`, youtube);
    id = achada.tracks[0] ? getVideoId(achada.tracks[0].url) : null;
  }
  if (!ext?.innertube || !id) return [];
  // Algumas músicas vêm sem "a seguir" (resposta vazia): aí o rádio cai no plano B (mesmo artista).
  const aSeguir = await ext.innertube.music.getUpNext(id, true).catch(() => undefined);
  return (aSeguir?.contents ?? [])
    .flatMap((item) => {
      const v = item as unknown as ItemASeguir;
      if (v.type !== 'PlaylistPanelVideo' || !v.video_id) return [];
      const autor = v.author || v.artists?.map((a) => a.name).join(', ') || '';
      return [{ title: String(v.title), author: autor, durationMS: (v.duration?.seconds ?? 0) * 1000, videoId: v.video_id }];
    })
    .slice(0, MAX_SUGESTOES);
}

/** Põe na fila a próxima associada (da lista da música inicial), sem repetir as recentes. */
async function encherRadio(fila: GuildQueue<Metadados>) {
  const radio = fila.metadata.radio;
  if (!radio || radio.buscando) return;
  const base = fila.currentTrack ?? fila.history.previousTrack;
  if (!base) return;
  radio.buscando = true;
  const player = fila.player;
  try {
    const youtube = { searchEngine: `ext:${YoutubeExtractor.identifier}` } as const;
    let proxima: Track | undefined;
    let origem = 'associada';
    try {
      const ineditas = () => radio.sugestoes.filter((s) => !radio.historico.includes(chaveMusica(s.title, s.author)));
      // Lista acabando: pede ao "a seguir" do YouTube Music (o mesmo rádio do app) a partir da música inicial. Buscar
      // sempre da atual faria o estilo ir escapando a cada lista; a atual só entra quando a inicial não tem mais o que dar.
      if (ineditas().length < 5) {
        radio.sugestoes = ineditas();
        radio.sugestoes.push(...(await sugestoesDoYoutubeMusic(player, radio.semente, youtube)));
        if (ineditas().length < 5) radio.sugestoes.push(...(await sugestoesDoYoutubeMusic(player, base, youtube)));
      }
      const escolhida = escolherProxima(radio.sugestoes, radio.historico);
      if (escolhida) {
        radio.sugestoes = radio.sugestoes.filter((s) => s !== escolhida);
        radio.historico = lembrar(radio.historico, escolhida.title, escolhida.author);
        proxima = (await player.search(`https://www.youtube.com/watch?v=${escolhida.videoId}`, youtube)).tracks[0];
      }
    } catch (erro) {
      console.error('[rádio] sem sugestões do YouTube Music', erro);
    }
    if (!proxima) {
      // Sem associadas boas: mais músicas do mesmo artista.
      origem = `plano B: "${base.author} música"`;
      const busca = await player.search(`${base.author} música`, youtube).catch(() => null);
      proxima = escolherProxima(busca?.tracks ?? [], radio.historico);
    }
    // Trocaram de estação ou desligaram durante a busca: esta música era do rádio antigo.
    if (proxima && fila.metadata.radio === radio) {
      proxima.requestedBy = null; // marca como escolhida pelo rádio (o /radio novo tira essas da fila)
      fila.addTrack(proxima);
      console.log(`[rádio] próxima: ${proxima.title} · ${proxima.author} (${origem}; rádio de ${radio.semente.title})`);
    }
  } finally {
    radio.buscando = false;
  }
}

function botoesRadio(pausado: boolean) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId('radio:pular').setLabel('Pular').setEmoji('⏭️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('radio:pausar').setLabel(pausado ? 'Continuar' : 'Pausar').setEmoji(pausado ? '▶️' : '⏸️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('radio:desligar').setLabel('Desligar rádio').setEmoji('⏹️').setStyle(ButtonStyle.Danger),
  );
}

function painelRadio(fila: GuildQueue<Metadados>) {
  const atual = fila.currentTrack;
  const proxima = fila.tracks.at(0);
  const aSeguir = proxima ? `${proxima.title} · ${proxima.author}` : '_procurando uma associada..._';
  const embed = new EmbedBuilder()
    .setColor(0xe67e22)
    .setAuthor({ name: '📻 Rádio da Taverna · tocando sem parar' })
    .setTitle(atual?.title ?? '...')
    .setURL(atual?.url ?? null)
    .setDescription(`${atual?.author ?? ''} · \`${atual?.duration ?? ''}\`\n\n**A seguir:** ${aSeguir}`)
    .setThumbnail(atual?.thumbnail || null)
    .setFooter({ text: `${atual?.requestedBy ? `Pedido por ${atual.requestedBy.username}` : 'Escolhida pelo rádio'} · peça músicas no meio com /tocar` });
  return { embeds: [embed], components: [botoesRadio(fila.node.isPaused())] };
}

/** Apaga o painel anterior e manda um novo embaixo, para ficar sempre visível. */
async function postarPainelRadio(fila: GuildQueue<Metadados>) {
  const { canal, radio } = fila.metadata;
  if (!radio) return;
  if (radio.painelId && 'messages' in canal) await canal.messages.delete(radio.painelId).catch(() => {});
  const msg = await canal.send(painelRadio(fila)).catch(() => null);
  radio.painelId = msg?.id;
}

const filasDo = (guildId: string) =>
  tocadores.map((t) => t.player.nodes.get<Metadados>(guildId)).filter((f): f is GuildQueue<Metadados> => !!f);

/** A fila da call em que a pessoa está (cada tocador pode estar numa call diferente). */
const filaDe = (i: ChatInputCommandInteraction) => {
  const canal = (i.member as GuildMember).voice.channelId;
  return canal ? filasDo(i.guildId!).find((f) => f.channel?.id === canal) : undefined;
};

/** Quem toca na call da pessoa: o tocador que já está nela, senão o primeiro livre que está no servidor. */
function tocadorPara(guildId: string, canalId: string): Tocador | string {
  const naCall = tocadores.find((t) => t.player.nodes.get(guildId)?.channel?.id === canalId);
  if (naCall) return naCall;
  const livre = tocadores.find((t) => t.client.guilds.cache.has(guildId) && !t.player.nodes.get(guildId)?.channel);
  if (livre) return livre;
  const ocupadas = filasDo(guildId).map((f) => `<#${f.channel?.id}>`).join(', ');
  return `🎵 Todos os bots de música estão ocupados (${ocupadas}). Espera uma call liberar.`;
}

// Comandos que mexem na fila exigem estar na mesma call do bot.
function validarFila(i: ChatInputCommandInteraction): GuildQueue<Metadados> | string {
  const fila = filaDe(i);
  if (fila?.currentTrack) return fila;
  const outras = filasDo(i.guildId!).filter((f) => f.channel);
  if (outras.length) return `Entre em ${outras.map((f) => `<#${f.channel!.id}>`).join(' ou ')} para controlar a música.`;
  return 'Não tem nada tocando. Use `/tocar`.';
}

async function comFila(i: ChatInputCommandInteraction, acao: (fila: GuildQueue<Metadados>) => Promise<unknown> | unknown) {
  const fila = validarFila(i);
  if (typeof fila === 'string') return i.reply({ content: fila, flags: MessageFlags.Ephemeral });
  return acao(fila);
}

const MODOS_LOOP = {
  desligado: { modo: QueueRepeatMode.OFF, texto: '➡️ Loop desligado.' },
  musica: { modo: QueueRepeatMode.TRACK, texto: '🔂 Repetindo esta música.' },
  fila: { modo: QueueRepeatMode.QUEUE, texto: '🔁 Repetindo a fila toda.' },
  autoplay: { modo: QueueRepeatMode.AUTOPLAY, texto: '♾️ Autoplay: quando a fila acabar, toco músicas parecidas.' },
} as const;

export const musica: Comando = {
  data: new SlashCommandBuilder()
    .setName('musica')
    .setDescription('Controle da música')
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((s) => s.setName('pular').setDescription('Pula para a próxima música'))
    .addSubcommand((s) => s.setName('pausar').setDescription('Pausa ou continua a música'))
    .addSubcommand((s) => s.setName('parar').setDescription('Para tudo, limpa a fila e sai da call'))
    .addSubcommand((s) => s.setName('fila').setDescription('Mostra a fila'))
    .addSubcommand((s) => s.setName('tocando').setDescription('Mostra a música atual e o progresso'))
    .addSubcommand((s) => s.setName('embaralhar').setDescription('Embaralha a fila'))
    .addSubcommand((s) =>
      s
        .setName('volume')
        .setDescription('Ajusta o volume')
        .addIntegerOption((o) => o.setName('valor').setDescription('0 a 100').setRequired(true).setMinValue(0).setMaxValue(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('loop')
        .setDescription('Repetição')
        .addStringOption((o) =>
          o
            .setName('modo')
            .setDescription('Como repetir')
            .setRequired(true)
            .addChoices(
              { name: 'Desligado', value: 'desligado' },
              { name: 'Esta música', value: 'musica' },
              { name: 'Fila toda', value: 'fila' },
              { name: 'Autoplay (músicas parecidas)', value: 'autoplay' },
            ),
        ),
    ),

  async executar(i) {
    switch (i.options.getSubcommand()) {
      case 'pular':
        return comFila(i, (f) => {
          const atual = f.currentTrack!;
          f.node.skip();
          return i.reply(`⏭️ Pulei **${atual.title}**.`);
        });
      case 'pausar':
        return comFila(i, (f) => {
          const pausar = !f.node.isPaused();
          f.node.setPaused(pausar);
          return i.reply(pausar ? '⏸️ Pausado.' : '▶️ Continuando.');
        });
      case 'parar':
        return comFila(i, (f) => {
          f.delete();
          return i.reply('⏹️ Parei e saí da call.');
        });
      case 'fila':
        return comFila(i, (f) => {
          const proximas = f.tracks.toArray().slice(0, 10);
          const embed = new EmbedBuilder()
            .setColor(0x1db954)
            .setTitle('🎶 Fila')
            .setDescription(
              `**Agora:** ${f.currentTrack!.title} · \`${f.currentTrack!.duration}\`\n\n` +
                (proximas.length
                  ? proximas.map((t, n) => `\`${n + 1}.\` ${t.title} · \`${t.duration}\``).join('\n')
                  : '_Nada na fila depois desta._'),
            )
            .setFooter({ text: `${f.tracks.size} música(s) na fila` });
          return i.reply({ embeds: [embed] });
        });
      case 'tocando':
        return comFila(i, (f) => {
          const t = f.currentTrack!;
          const embed = new EmbedBuilder()
            .setColor(0x1db954)
            .setTitle(t.title)
            .setURL(t.url)
            .setDescription(`${t.author}\n\n${f.node.createProgressBar() ?? ''}`)
            .setThumbnail(t.thumbnail || null);
          return i.reply({ embeds: [embed] });
        });
      case 'embaralhar':
        return comFila(i, (f) => {
          f.tracks.shuffle();
          return i.reply('🔀 Fila embaralhada.');
        });
      case 'volume':
        return comFila(i, (f) => {
          const valor = i.options.getInteger('valor', true);
          f.node.setVolume(valor);
          return i.reply(`🔊 Volume em **${valor}%**.`);
        });
      case 'loop':
        return comFila(i, (f) => {
          const escolha = MODOS_LOOP[i.options.getString('modo', true) as keyof typeof MODOS_LOOP];
          f.setRepeatMode(escolha.modo);
          return i.reply(escolha.texto);
        });
    }
  },
};

export const tocar: Comando = {
  data: new SlashCommandBuilder()
    .setName('tocar')
    .setDescription('Toca uma música ou playlist (YouTube, Spotify, SoundCloud ou busca por nome)')
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) => o.setName('busca').setDescription('Nome da música ou link').setRequired(true)),

  async executar(i) {
    const canalVoz = (i.member as GuildMember).voice.channel;
    if (!canalVoz) return i.reply({ content: 'Entre numa call primeiro.', flags: MessageFlags.Ephemeral });

    const t = tocadorPara(i.guildId!, canalVoz.id);
    if (typeof t === 'string') return i.reply({ content: t, flags: MessageFlags.Ephemeral });
    // O canal precisa vir do client de quem vai tocar (senão quem entra na call é o Taverneiro).
    const canalDoTocador = t.client.channels.cache.get(canalVoz.id);
    if (!canalDoTocador) return i.reply({ content: `O **${t.nome}** não consegue ver essa call (permissões).`, flags: MessageFlags.Ephemeral });

    await i.deferReply();
    try {
      const { track, searchResult } = await t.player.play(canalDoTocador as unknown as CanalDoPlayer, await resolverBusca(i.options.getString('busca', true)), {
        requestedBy: i.user.id,
        nodeOptions: {
          ...SEM_EFEITOS,
          metadata: { canal: i.channel as SendableChannels } satisfies Metadados,
          volume: 70,
          leaveOnEmpty: true,
          leaveOnEmptyCooldown: 60_000,
          leaveOnEnd: true,
          leaveOnEndCooldown: 180_000,
        },
      });
      // Com o rádio ligado, o pedido passa na frente das músicas escolhidas pelo rádio.
      const fila = t.player.nodes.get<Metadados>(i.guildId!);
      if (fila?.metadata.radio && !searchResult.playlist) fila.moveTrack(track, 0);
      if (!searchResult.playlist) aoPedir(i.guildId!, track.title);
      const texto = searchResult.playlist
        ? `📃 Adicionei **${searchResult.tracks.length}** músicas de **${searchResult.playlist.title}**.`
        : `➕ Na fila: **${track.title}** · \`${track.duration}\``;
      return i.editReply(texto + ` (tocando pelo **${t.nome}**)`);
    } catch (erro) {
      console.error('[música] /tocar', erro);
      if (erro instanceof Error && /Spotify/.test(erro.message)) return i.editReply('😵 ' + erro.message);
      return i.editReply('😵 Não achei nada com essa busca (ou o link não é suportado).');
    }
  },
};

export const radio: Comando = {
  data: new SlashCommandBuilder()
    .setName('radio')
    .setDescription('Toca uma música e segue sozinho com músicas associadas, sem parar')
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) => o.setName('musica').setDescription('Música que começa o rádio (nome ou link)').setRequired(true)),

  async executar(i) {
    const canalVoz = (i.member as GuildMember).voice.channel;
    if (!canalVoz) return i.reply({ content: 'Entre numa call primeiro.', flags: MessageFlags.Ephemeral });
    const t = tocadorPara(i.guildId!, canalVoz.id);
    if (typeof t === 'string') return i.reply({ content: t, flags: MessageFlags.Ephemeral });
    const canalDoTocador = t.client.channels.cache.get(canalVoz.id);
    if (!canalDoTocador) return i.reply({ content: `O **${t.nome}** não consegue ver essa call (permissões).`, flags: MessageFlags.Ephemeral });
    const filaAtual = t.player.nodes.get<Metadados>(i.guildId!);

    await i.deferReply();
    const busca = await t.player.search(i.options.getString('musica', true), { requestedBy: i.user.id }).catch(() => null);
    const semente = busca?.tracks[0];
    if (!semente) return i.editReply('😵 Não achei essa música para começar o rádio.');
    aoPedir(i.guildId!, semente.title);

    try {
      if (filaAtual?.channel) {
        // Já está na call: liga o rádio na fila atual (a semente entra na frente, com as associadas dela).
        const anterior = filaAtual.metadata.radio;
        filaAtual.metadata.radio = { semente, historico: anterior?.historico ?? [], sugestoes: [], painelId: anterior?.painelId };
        // Troca de estação: a que o rádio antigo já tinha escolhido não pode tocar depois da semente. Os pedidos do /tocar ficam.
        for (const faixa of filaAtual.tracks.toArray()) if (!faixa.requestedBy) filaAtual.removeTrack(faixa);
        // Trilha do /ambiente: vira rádio de verdade (com ela marcada, os eventos ignorariam o rádio).
        if (filaAtual.metadata.ambiente) {
          delete filaAtual.metadata.ambiente;
          filaAtual.node.setVolume(70);
        }
        filaAtual.setRepeatMode(QueueRepeatMode.OFF);
        filaAtual.insertTrack(semente, 0);
        // Parado na call (a fila acabou e ele espera para sair): sem o play, a semente ficaria na fila em silêncio.
        if (!filaAtual.isPlaying()) await filaAtual.node.play();
        // Já era rádio: a estação nova começa agora, sem esperar a música da antiga acabar.
        else if (anterior) filaAtual.node.skip();
      } else {
        // Fila sem call (o bardo foi desconectado) guardaria os metadados antigos, sem o rádio.
        filaAtual?.delete();
        await t.player.play(canalDoTocador as unknown as CanalDoPlayer, semente, {
          requestedBy: i.user.id,
          nodeOptions: {
            ...SEM_EFEITOS,
            metadata: { canal: i.channel as SendableChannels, radio: { semente, historico: [], sugestoes: [] } } satisfies Metadados,
            volume: 70,
            leaveOnEmpty: true,
            leaveOnEmptyCooldown: 60_000,
            leaveOnEnd: true,
            leaveOnEndCooldown: 180_000,
          },
        });
      }
    } catch (erro) {
      console.error('[rádio] /radio', erro);
      return i.editReply('😵 Não consegui começar o rádio com essa música.');
    }
    console.log(`[rádio] ${i.user.username} ligou com ${semente.title} · ${semente.author} (tocando pelo ${t.nome})`);
    const quem = ` (tocando pelo **${t.nome}**)`;
    return i.editReply(`📻 **Rádio ligado**${quem} com **${semente.title}** (${semente.author}). Depois dela, sigo com músicas associadas sem repetir. Desliga no botão do painel ou com \`/musica parar\`.`);
  },
};

export const botaoRadio: HandlerBotao = {
  prefixo: 'radio',
  async executar(i, acao) {
    const canalDaPessoa = (i.member as GuildMember).voice.channelId;
    const filas = filasDo(i.guildId!);
    const fila = filas.find((f) => f.metadata.radio?.painelId === i.message.id) ?? filas.find((f) => f.channel?.id === canalDaPessoa);
    if (!fila) return i.update({ content: '⏹️ Não tem nada tocando.', embeds: [], components: [] });
    const canalMembro = (i.member as GuildMember).voice.channelId;
    if (fila.channel && canalMembro !== fila.channel.id) {
      return i.reply({ content: `Entre em <#${fila.channel.id}> para controlar o rádio.`, flags: MessageFlags.Ephemeral });
    }

    if (acao === 'pular') {
      await i.deferUpdate();
      fila.node.skip(); // o painel novo sai sozinho quando a próxima começar
      return;
    }
    if (acao === 'pausar') {
      fila.node.setPaused(!fila.node.isPaused());
      return i.update(painelRadio(fila));
    }
    // desligar: o mesmo que /musica parar (para, limpa a fila e sai da call).
    delete fila.metadata.radio;
    fila.delete();
    return i.update({ content: `⏹️ Rádio desligado por ${i.user}. Parei a música e saí da call.`, components: [], allowedMentions: { parse: [] } });
  },
};

// ---------- Trilha sonora da mesa de RPG ----------

export { AMBIENTES, type Ambiente } from '../lib/ambientes.ts';


/** Toca a trilha na call de quem pediu (substitui a música que estiver tocando nela). 'parar' desliga. */
export async function executarAmbiente(i: ChatInputCommandInteraction, tipo: Ambiente | 'parar') {
  const canalVoz = (i.member as GuildMember).voice.channel;
  if (!canalVoz) return i.reply({ content: 'Entre na call da mesa primeiro.', flags: MessageFlags.Ephemeral });

  if (tipo === 'parar') {
    const fila = filaDe(i);
    if (!fila) return i.reply({ content: 'Não tem nada tocando na sua call.', flags: MessageFlags.Ephemeral });
    fila.delete();
    return i.reply('🔇 Trilha desligada.');
  }

  const t = tocadorPara(i.guildId!, canalVoz.id);
  if (typeof t === 'string') return i.reply({ content: t, flags: MessageFlags.Ephemeral });
  const canalDoTocador = t.client.channels.cache.get(canalVoz.id);
  if (!canalDoTocador) return i.reply({ content: `O **${t.nome}** não consegue ver essa call (permissões).`, flags: MessageFlags.Ephemeral });

  await i.deferReply();
  const ambiente = AMBIENTES[tipo];
  // Trilha substitui o que estiver tocando nesta call (na mesma conexão, com a troca suave).
  try {
    await tocarTrilha(t, canalDoTocador, canalVoz.id, i.channel as SendableChannels, i.guildId!, trilhaPronta(tipo));
  } catch (erro) {
    console.error('[ambiente]', erro);
    return i.editReply('😵 Não consegui tocar a trilha. Tenta de novo daqui a pouco.');
  }
  const quem = ` pelo **${t.nome}**`;
  return i.editReply(`${ambiente.nome}: trilha tocando em loop${quem}, volume baixo para a narração. Troque com \`/ambiente\` ou desligue com \`/ambiente tipo:parar\`.`);
}

export const ambiente: Comando = {
  data: new SlashCommandBuilder()
    .setName('ambiente')
    .setDescription('Trilha sonora da mesa: toca em loop na sua call, com volume baixo')
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName('tipo').setDescription('Clima da cena').setRequired(true).addChoices(
        ...Object.entries(AMBIENTES).map(([value, a]) => ({ name: a.nome, value })),
        { name: '🔇 Parar', value: 'parar' },
      ),
    ),
  executar: (i) => executarAmbiente(i, i.options.getString('tipo', true) as Ambiente | 'parar'),
};

// ---------- /rockandstone: grito de Deep Rock Galactic (e, se estiver em call, um bardo solta o "Rock and Stone!") ----------

// Os áudios do jogo (as falas de "Salute" da wiki de DRG) ficam só no PC dos bardos: assets/privado/ está no
// .gitignore, porque são da Ghost Ship Games e não vão para o GitHub público. Cada uso sorteia um. Sem nenhum, só grita
// no chat.
const PASTA_GRITOS = fileURLToPath(new URL('../../assets/privado/salute/', import.meta.url));
const sortearGrito = () => {
  const arquivos = existsSync(PASTA_GRITOS) ? readdirSync(PASTA_GRITOS).filter((f) => /\.(ogg|mp3|wav)$/i.test(f)) : [];
  return arquivos.length ? join(PASTA_GRITOS, arquivos[Math.floor(Math.random() * arquivos.length)]) : undefined;
};

export const rockandstone: Comando = {
  data: new SlashCommandBuilder()
    .setName('rockandstone')
    .setDescription('ROCK AND STONE! Se você estiver em call, um bardo entra, grita junto e sai')
    .setContexts(InteractionContextType.Guild),

  async executar(i) {
    const grito = FALAS_DRG[Math.floor(Math.random() * FALAS_DRG.length)];
    const sóGrito = (motivo: string) => {
      console.log(`[rockandstone] ${i.user.username}: só o grito (${motivo}).`);
      return i.reply(`⛏️ ${i.user} grita: **${grito}**`);
    };
    const canalVoz = (i.member as GuildMember).voice.channel;
    if (!canalVoz) return sóGrito('fora de call');
    const audio = sortearGrito();
    if (!audio) return sóGrito(`sem áudios em ${PASTA_GRITOS}`);

    const t = tocadorPara(i.guildId!, canalVoz.id);
    if (typeof t === 'string') return sóGrito('todos os bardos ocupados em outras calls');
    const filaAtual = t.player.nodes.get(i.guildId!);
    // Tocando música: não interrompe. Parado na call (ex.: depois de um /tocar): libera a vaga e grita.
    if (filaAtual?.isPlaying()) return sóGrito(`${t.nome} tocando música`);
    filaAtual?.delete();
    const canalDoTocador = t.client.channels.cache.get(canalVoz.id);
    if (!canalDoTocador) return sóGrito(`${t.nome} não vê a call`);

    await i.reply(`⛏️ ${i.user} grita: **${grito}**\n🪨 O **${t.nome}** está descendo na sua call...`);
    const clipe = (await t.player.search(audio, {
      searchEngine: QueryType.FILE,
      // A extensão do YouTube aceita qualquer busca e tem prioridade: sem bloquear, ela procura o nome do arquivo no
      // YouTube (e acha uma música). Sem cache, para não reaproveitar um resultado errado.
      blockExtractors: [YoutubeExtractor.identifier],
      ignoreCache: true,
    }).catch((e) => console.error('[rockandstone] busca do arquivo', e)))?.tracks[0];
    if (!clipe) {
      console.log('[rockandstone] o discord-player não leu o arquivo.');
      return i.editReply(`⛏️ ${i.user} grita: **${grito}**`);
    }
    console.log(`[rockandstone] ${t.nome} tocando o grito em ${canalVoz.name} para ${i.user.username}.`);
    try {
      await t.player.play(canalDoTocador as unknown as CanalDoPlayer, clipe, {
        requestedBy: i.user.id,
        nodeOptions: {
          ...SEM_EFEITOS,
          // ambiente: não posta "Tocando agora" nem "a fila acabou".
          metadata: { canal: i.channel as SendableChannels, ambiente: 'rockandstone' } satisfies Metadados,
          volume: 80,
          leaveOnEnd: true,
          leaveOnEndCooldown: 1_500,
          leaveOnEmpty: true,
          leaveOnEmptyCooldown: 1_500,
        },
      });
    } catch (erro) {
      console.error('[rockandstone]', erro);
      return i.editReply(`⛏️ ${i.user} grita: **${grito}**`);
    }
    return i.editReply(`⛏️ ${i.user} grita: **${grito}**\n🪨 O **${t.nome}** desceu na call para gritar junto (e sobe de volta quando terminar).`);
  },
};

// ---------- Comandos vindos do mapa da campanha (pela ponte com o Taverneiro na nuvem) ----------

// A música pedida pelo mapa não tem um canal de onde veio o comando: avisa no canal da campanha, ou fica quieta.
const semCanal = { send: async () => undefined } as unknown as SendableChannels;

const VOLUME_TRILHA = 35;
const VOLUME_MUSICA = 70;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Abaixa o volume aos poucos antes de trocar ou parar (na call, a troca fica menos brusca). */
async function sumir(fila: GuildQueue<Metadados>) {
  if (!fila.isPlaying() || fila.node.isPaused()) return;
  const inicio = fila.node.volume;
  for (let i = 1; i <= 6; i++) {
    fila.node.setVolume(Math.round(inicio * (1 - i / 6)));
    await esperar(150);
  }
}
/** Sobe o volume aos poucos até o alvo (começa do 0). */
async function surgir(fila: GuildQueue<Metadados>, alvo: number) {
  for (let i = 1; i <= 6; i++) {
    await esperar(150);
    if (fila.deleted) return;
    fila.node.setVolume(Math.round((alvo * i) / 6));
  }
}

/**
 * As faixas de uma trilha: playlist inteira, o vídeo do link, ou (busca por nome) o primeiro vídeo longo, de 20 min ou
 * mais, para não trocar toda hora.
 */
async function faixasDaTrilha(t: Tocador, trilha: Trilha): Promise<{ faixas: Track[]; playlist: boolean }> {
  const busca = await resolverBusca(trilha.busca, { playlist: true });
  const r = await t.player.search(busca).catch(() => null);
  if (!r?.tracks.length) throw new Error(`Não achei a trilha ${trilha.nome} agora. Tente de novo daqui a pouco.`);
  if (r.playlist) return { faixas: r.tracks.slice(0, 200), playlist: true };
  if (ehLink(busca)) return { faixas: [r.tracks[0]], playlist: false };
  return { faixas: [r.tracks.find((x) => x.durationMS >= 20 * 60_000) ?? r.tracks[0]], playlist: false };
}
const repeticao = (trilha: Trilha, playlist: boolean) => (!trilha.loop ? QueueRepeatMode.OFF : playlist ? QueueRepeatMode.QUEUE : QueueRepeatMode.TRACK);

// Quando cada servidor teve a fila apagada (o bot saiu da call). Entrar de novo logo em seguida dá corrida no Discord:
// o aviso de "saí da call" chega depois e derruba a conexão nova (o bot fica na call calado).
const saidas = new Map<string, number>();
async function apagarFila(fila: GuildQueue<Metadados>) {
  await sumir(fila);
  if (fila.deleted) return;
  fila.delete();
  saidas.set(fila.guild.id, Date.now());
}
async function esperarSaida(guildId: string) {
  const falta = (saidas.get(guildId) ?? 0) + 2500 - Date.now();
  if (falta > 0) await esperar(falta);
}
/** A fila ainda está ligada a esta call (dá para trocar a faixa sem sair dela). */
const filaViva = (fila: GuildQueue<Metadados> | null | undefined, canalId: string): fila is GuildQueue<Metadados> =>
  !!fila && !fila.deleted && fila.channel?.id === canalId && !!fila.dispatcher?.voiceConnection;

/**
 * Troca o que toca na mesma conexão: baixa o volume, troca a faixa na hora (sem passar pela fila), põe o resto
 * depois e sobe o volume. É o jeito de trocar de trilha sem o bot sair e entrar na call.
 */
async function trocarNaFila(fila: GuildQueue<Metadados>, faixas: Track[], metadata: Metadados, modo: QueueRepeatMode, volume: number, sairNoFim: boolean) {
  await sumir(fila);
  fila.setRepeatMode(QueueRepeatMode.OFF);
  fila.tracks.clear();
  fila.metadata = metadata;
  fila.options.leaveOnEnd = sairNoFim;
  fila.options.leaveOnEndCooldown = 120_000;
  fila.node.setVolume(0);
  if (fila.node.isPaused()) fila.node.setPaused(false);
  await fila.node.play(faixas[0], { queue: false });
  if (faixas.length > 1) fila.addTrack(faixas.slice(1));
  fila.setRepeatMode(modo);
  void surgir(fila, volume);
}

/** Toca a trilha na call, no lugar do que estiver tocando nela (com a troca suave). */
async function tocarTrilha(t: Tocador, canalVoz: unknown, canalId: string, canal: SendableChannels, guildId: string, trilha: Trilha) {
  const { faixas, playlist } = await faixasDaTrilha(t, trilha);
  const atual = t.player.nodes.get<Metadados>(guildId);
  if (filaViva(atual, canalId)) {
    await trocarNaFila(atual, faixas, { canal, ambiente: trilha.id, trilha }, repeticao(trilha, playlist), VOLUME_TRILHA, false);
    return;
  }
  if (atual) await apagarFila(atual);
  await esperarSaida(guildId);
  const { queue } = await t.player.play(canalVoz as CanalDoPlayer, faixas[0], {
    nodeOptions: {
      ...SEM_EFEITOS, metadata: { canal, ambiente: trilha.id, trilha } satisfies Metadados,
      volume: 0, leaveOnEmpty: true, leaveOnEmptyCooldown: 60_000, leaveOnEnd: false,
    },
  });
  if (faixas.length > 1) queue.addTrack(faixas.slice(1));
  queue.setRepeatMode(repeticao(trilha, playlist));
  void surgir(queue as GuildQueue<Metadados>, VOLUME_TRILHA);
}

/** A música pedida por cima da trilha acabou: a trilha volta na mesma call, sem sair e entrar de novo. */
async function voltarParaTrilha(fila: GuildQueue<Metadados>) {
  const trilha = fila.metadata.voltar!;
  const t = tocadores.find((x) => x.player === fila.player);
  if (!t) return;
  const { faixas, playlist } = await faixasDaTrilha(t, trilha);
  if (fila.deleted || fila.isPlaying()) return;
  delete fila.metadata.voltar;
  fila.metadata.ambiente = trilha.id;
  fila.metadata.trilha = trilha;
  fila.node.setVolume(0);
  fila.addTrack(faixas);
  fila.setRepeatMode(repeticao(trilha, playlist));
  await fila.node.play();
  void surgir(fila, VOLUME_TRILHA);
  console.log(`[mapa] de volta à trilha ${trilha.nome} pelo ${t.nome}`);
}

/** Executa o que o mestre pediu no mapa, na call da mesa. Devolve o texto para o aviso na página; erro sai como exceção. */
export async function executarDoMapa(p: PedidoMusica): Promise<string> {
  const filaDaCall = filasDo(p.guildId).find((f) => f.channel?.id === p.canalVozId);
  if (p.acao !== 'ambiente' && p.acao !== 'trilha' && p.acao !== 'tocar') {
    if (!filaDaCall) throw new Error('Não tem nada tocando na call da mesa.');
    switch (p.acao) {
      case 'pausar':
        filaDaCall.node.setPaused(true);
        return '⏸️ Música pausada.';
      case 'continuar':
        filaDaCall.node.setPaused(false);
        return '▶️ Música de volta.';
      case 'pular':
        filaDaCall.node.skip();
        return '⏭️ Pulei.';
      case 'parar':
        await apagarFila(filaDaCall);
        return '⏹️ Música desligada.';
      case 'volume':
        filaDaCall.node.setVolume(p.volume);
        return `🔊 Volume ${p.volume}.`;
      case 'limpar':
        filaDaCall.tracks.clear();
        return '🧹 Fila limpa.';
      case 'remover': {
        const tirada = filaDaCall.removeTrack(p.indice);
        if (!tirada) throw new Error('Essa música já saiu da fila.');
        return `🗑️ ${tirada.title} saiu da fila.`;
      }
    }
  }
  const t = tocadorPara(p.guildId, p.canalVozId);
  if (typeof t === 'string') throw new Error('Todos os bardos estão ocupados em outras calls.');
  const canalVoz = t.client.channels.cache.get(p.canalVozId) ?? (await t.client.channels.fetch(p.canalVozId).catch(() => null));
  if (!canalVoz) throw new Error(`O ${t.nome} não consegue ver a call da mesa (permissões).`);
  const pode = 'permissionsFor' in canalVoz && t.client.user ? canalVoz.permissionsFor(t.client.user) : null;
  if (pode && !pode.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak])) {
    throw new Error(`O ${t.nome} não tem permissão para entrar na call da mesa. Rode /sessao iniciar de novo para liberar.`);
  }
  const texto = p.canalTextoId ? await t.client.channels.fetch(p.canalTextoId).catch(() => null) : null;
  const canal = texto?.isTextBased() && 'send' in texto ? (texto as SendableChannels) : semCanal;

  // Trilha (o formato antigo "ambiente" é uma das prontas).
  if (p.acao === 'ambiente' || p.acao === 'trilha') {
    const trilha = p.acao === 'trilha' ? p.trilha : trilhaPronta(p.tipo);
    await tocarTrilha(t, canalVoz, p.canalVozId, canal, p.guildId, trilha);
    console.log(`[mapa] trilha ${trilha.nome} pelo ${t.nome}`);
    return `${trilha.nome}: trilha tocando${trilha.loop ? ' em loop' : ''} pelo ${t.nome}.`;
  }

  // Tocar: igual ao /tocar (o player entende nome, link do YouTube/Spotify/SoundCloud e playlist). Por cima de uma
  // trilha, a trilha sai e volta sozinha quando a fila acabar. Com "agora", entra na frente da fila e já toca.
  const busca = await resolverBusca(p.busca);
  const achou = await t.player.search(busca).catch(() => null);
  if (!achou?.tracks.length) throw new Error('Não achei nada com essa busca (ou o link não é suportado).');
  const nomeDe = achou.playlist ? `${achou.tracks.length} músicas de ${achou.playlist.title}` : achou.tracks[0].title;
  // Por cima de uma trilha: a música entra no lugar dela na mesma conexão, e a trilha volta quando a fila acabar.
  if (filaDaCall?.metadata.ambiente && filaViva(filaDaCall, p.canalVozId)) {
    const voltar = filaDaCall.metadata.trilha;
    await trocarNaFila(filaDaCall, achou.tracks.slice(0, 200), { canal, ...(voltar ? { voltar } : {}) }, QueueRepeatMode.OFF, VOLUME_MUSICA, !voltar);
    return `${achou.playlist ? '📃' : '🎵'} ${nomeDe} tocando pelo ${t.nome}${voltar ? ` (depois volta ${voltar.nome})` : ''}.`;
  }
  let voltar = filaDaCall?.metadata.voltar;
  if (filaDaCall?.metadata.ambiente) {
    voltar = filaDaCall.metadata.trilha ?? voltar;
    await apagarFila(filaDaCall);
  }
  const filaMusica = filaDaCall && !filaDaCall.deleted ? filaDaCall : null;
  if (!filaMusica) await esperarSaida(p.guildId);
  const jaTocava = !!filaMusica?.currentTrack;
  try {
    if (filaMusica && p.agora) {
      achou.tracks.slice(0, 200).forEach((faixa, i) => filaMusica.insertTrack(faixa, i));
      if (filaMusica.isPlaying()) filaMusica.node.skip();
      else await filaMusica.node.play();
      return `▶️ ${nomeDe} tocando agora pelo ${t.nome}.`;
    }
    await t.player.play(canalVoz as unknown as CanalDoPlayer, achou, {
      nodeOptions: {
        ...SEM_EFEITOS, metadata: { canal, ...(voltar ? { voltar } : {}) } satisfies Metadados,
        volume: VOLUME_MUSICA, leaveOnEmpty: true, leaveOnEmptyCooldown: 60_000, leaveOnEnd: true, leaveOnEndCooldown: 120_000,
      },
    });
    return `${achou.playlist ? '📃' : '🎵'} ${nomeDe} ${jaTocava ? 'na fila' : 'tocando'} pelo ${t.nome}${voltar && !jaTocava ? ` (depois volta ${voltar.nome})` : ''}.`;
  } catch (erro) {
    console.error('[mapa] tocar:', p.busca, erro);
    throw new Error('Não consegui tocar isso (o link pode não ser suportado).');
  }
}

/** Busca no YouTube para o mapa (resultados para o mestre escolher, ou o nome de um pedido). Não precisa de call. */
export async function buscarDoMapa(p: BuscaMusica): Promise<ResultadoBusca[]> {
  const t = tocadores[0];
  if (!t) throw new Error('Os bardos ainda estão acordando.');
  const busca = await resolverBusca(p.busca);
  const r = await t.player.search(busca, ehLink(busca) ? {} : { searchEngine: `ext:${YoutubeExtractor.identifier}` }).catch(() => null);
  return (r?.tracks ?? []).slice(0, Math.max(1, Math.min(10, p.limite))).map((x) => ({
    titulo: x.title, autor: x.author, duracao: x.duration, url: x.url, miniatura: x.thumbnail || null,
  }));
}

/** IDs dos bardos (as contas que tocam), para o Taverneiro liberar a call das mesas para eles. */
export const idsDosBardos = () => tocadores.map((t) => t.client.user?.id).filter((id): id is string => !!id);

/** O que está tocando em cada call (para o mapa mostrar à mesa): a faixa, o andamento, a trilha e as próximas. */
export function filasTocando(): FilaTocando[] {
  return tocadores.flatMap((t) =>
    [...t.player.nodes.cache.values()]
      .filter((f) => f.channel)
      .map((f) => {
        const fila = f as GuildQueue<Metadados>;
        const faixa = fila.currentTrack;
        const trilha = fila.metadata.trilha;
        return {
          guildId: fila.guild.id,
          canalId: fila.channel!.id,
          bardo: t.nome,
          titulo: faixa?.title ?? null,
          pausado: fila.node.isPaused(),
          volume: fila.node.volume,
          ambiente: fila.metadata.ambiente ?? null,
          trilhaNome: fila.metadata.ambiente ? (trilha?.nome ?? null) : null,
          autor: faixa?.author ?? null,
          url: faixa?.url ?? null,
          miniatura: faixa?.thumbnail || null,
          duracaoMs: faixa?.durationMS ?? 0,
          posicaoMs: faixa ? fila.node.playbackTime : 0,
          // Trilha em playlist: as próximas são da trilha, não interessam ao mestre.
          proximas: fila.metadata.ambiente ? [] : fila.tracks.toArray().slice(0, 15).map((x) => x.title),
          restantes: fila.metadata.ambiente ? 0 : fila.tracks.size,
          voltaPara: fila.metadata.voltar?.nome ?? null,
        };
      }),
  );
}
