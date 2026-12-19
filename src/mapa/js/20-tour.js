// ======================================================================
// Tour guiado: na primeira visita, um balão passa por cada parte da tela
// (um roteiro para o mestre, outro para os jogadores), com um holofote no
// que está sendo explicado. Dá para voltar, avançar ou pular. O ❔ das
// ferramentas refaz o tour quando quiser.
// ======================================================================

const CHAVE_TOUR = (m) => 'taverna-tour-' + (m ? 'mestre' : 'jogador') + '-v1';
let tour = null; // { passos, i }

const dnd = () => estado && estado.campanha.sistema === 'dnd';
const abrirGav = (k) => () => { if (gavetaAberta !== k) abrirGaveta(k); };
const fecharGav = () => { if (gavetaAberta) fecharGaveta(); };
const abrirChat = () => { if (!prefs.painel) alternar('painel'); abrirAba('chat'); fecharGav(); };
const botaoDock = (k) => `#dock button[data-k="${k}"]`;

function passosJogador() {
  return [
    { titulo: '🐉 Bem-vindo à Mesa da Taverna!', texto: 'Este tour mostra cada parte da tela em um minuto. Use <b>Próximo</b> (ou a seta →) para avançar. Se já conhece, clique em <b>Pular tutorial</b>.', antes: fecharGav },
    { alvo: '#palco', titulo: '🗺️ O mapa', texto: 'Arraste com o mouse para andar pelo mapa e use a rodinha para dar zoom. <b>Sua peça</b> é a que tem o seu retrato: arraste-a ou use <kbd>W A S D</kbd> e as setas. Ao arrastar, uma linha conta as casas; passou do seu deslocamento, ela fica <b style="color:#e0442e">vermelha</b>.', lado: 'dentro', antes: fecharGav },
    { alvo: botaoDock('meu'), titulo: '🧙 Meu personagem', texto: 'Seu retrato, a barra de vida e os números principais (CA, ataque, iniciativa, resistências). Daqui você edita a ficha, sobe de nível, descansa e imprime. Os <b>⭐ ataques favoritos</b> (salvos no modal de ataque) aparecem aqui.', antes: abrirGav('meu'), destaque: '#gaveta' },
    { alvo: botaoDock('fichadnd'), titulo: '📜 Ficha completa', texto: 'A ficha inteira, já calculada. <b>Clique em qualquer número para rolar</b> no chat: atributos, perícias, resistências, ataque e dano. É aqui também que ficam o botão <b>⚔️ Atacar</b> e os efeitos (Fúria, Bênção, condições).', antes: fecharGav, se: dnd },
    { alvo: botaoDock('magias'), titulo: '✨ Magias', texto: 'Suas magias por dia: prepare, conjure e veja o resumo de cada uma. O descanso recupera tudo.', antes: fecharGav, se: () => dnd() && minhaPeca() && ehConjuradorDnd(minhaPeca().ficha) },
    { alvo: botaoDock('notas'), titulo: '📝 Anotações', texto: '<b>Minhas</b>: só você vê (pistas, suspeitas, planos). <b>Do grupo</b>: a mesa toda lê e escreve. Salva sozinho enquanto você digita.', antes: abrirGav('notas'), destaque: '#gaveta' },
    { alvo: botaoDock('grupo'), titulo: '💰 Grupo', texto: 'O ouro e o inventário do grupo, que todos veem e mexem.', antes: abrirGav('grupo'), destaque: '#gaveta' },
    { alvo: botaoDock('livro'), titulo: '📖 Livro de regras', texto: 'O livro do jogador dentro do mapa, com busca e marcadores. Atalho: tecla <kbd>L</kbd>.', antes: fecharGav, se: () => !!estado.livro },
    { alvo: '#bandeja', titulo: '👥 Personagens na mesa', texto: 'Todos os personagens com a barra de vida. Clique em um para ver a ficha resumida e centralizar o mapa nele.', antes: fecharGav },
    { alvo: '#acoes-mapa', titulo: '📍 Ações no mapa', texto: '<b>Apontar</b> mostra um lugar para todos, <b>Desenhar</b> rabisca no mapa, <b>Reagir</b> põe um emoji em cima da sua peça e <b>Área</b> marca o alcance de uma magia (círculo, cone, linha).' },
    { alvo: '#ferramentas', titulo: '🧰 Ferramentas', texto: 'Enquadrar, zoom, grade, <b>régua</b> (mede em metros), dados 3D e som. O <b>❔</b> refaz este tour e abre o guia completo.', lado: 'esquerda' },
    { alvo: '#mensagens', titulo: '💬 Chat da mesa', texto: 'Conversa e rolagens de todos, ligado ao canal do Discord: o que se escreve aqui aparece lá, e vice-versa.', antes: abrirChat, lado: 'esquerda' },
    { alvo: '#barra', titulo: '🎲 Rolar dados', texto: 'Dois jeitos: <b>⚡ Automática</b> (clicou, rolou) ou <b>🤲 Na mão</b>: pegue os dados, <b>segure na mesa verde, chacoalhe e solte</b>, como numa mesa de verdade. O <i>mod</i> soma no resultado. No chat também vale <code>/r 1d20+5</code>.', antes: abrirChat, lado: 'esquerda' },
    { alvo: '#combate', titulo: '⚔️ Combate', texto: 'Quando o mestre inicia o combate, a ordem de iniciativa aparece aqui. Na sua vez toca um sino e aparece uma barrinha: clique no inimigo e use <b>⚔️ Atacar</b>, ou <b>⏭️ Passar a vez</b> quando terminar. A plataforma rola, compara com a CA e tira os PV sozinha.', lado: 'baixo', se: () => !$('combate').hidden },
    { titulo: '🎉 Pronto para jogar!', texto: 'Quer rever? Clique no <b>❔</b> das ferramentas. O guia completo, com tudo em detalhes, está em <a href="/ajuda" target="_blank" rel="noopener">📖 Como usar a mesa</a>. Bom jogo!', antes: fecharGav },
  ];
}

function passosMestre() {
  return [
    { titulo: '🐉 Bem-vindo, mestre!', texto: 'Este tour mostra as ferramentas do mestre, uma de cada vez. Use <b>Próximo</b> (ou a seta →) para avançar, ou <b>Pular tutorial</b> se já conhece.', antes: fecharGav },
    { alvo: botaoDock('mesa'), titulo: '🗺️ Mesa: mapa e combate', texto: '<b>Importe o mapa</b> (ou arraste a imagem para a tela) e ajuste o tamanho da casa para a grade bater. Aqui também ficam <b>⚔️ Iniciar combate</b>, <b>🎯 Pedir teste</b> (todos rolam uma perícia; você vê quem passou), o que os jogadores veem da vida dos inimigos e o livro de regras da mesa.', antes: abrirGav('mesa'), destaque: '#gaveta' },
    { alvo: botaoDock('cenarios'), titulo: '🏞️ Cenários', texto: 'Todo mapa que você importa fica no <b>histórico</b>; a ☆ guarda na sua <b>biblioteca</b> (vale em todas as suas campanhas). Tem também <b>cenários prontos</b>: taverna, floresta, masmorra, caverna, cripta… Um clique e a mesa muda, já com a grade.', antes: () => { abrirGav('cenarios')(); carregarCenarios(); }, destaque: '#gaveta' },
    { alvo: botaoDock('cenas'), titulo: '🎬 Cenas e névoa', texto: 'Várias cenas (taverna, masmorra…) trocadas com um clique. Com a <b>névoa de guerra</b> ligada, revele e cubra o mapa aos poucos.', antes: abrirGav('cenas'), destaque: '#gaveta' },
    { alvo: botaoDock('bestiario'), titulo: '📚 Bestiário e encontros', texto: 'Cerca de 200 monstros do Livro dos Monstros e do SRD. <b>📍 No mapa</b> coloca o monstro; a aba <b>Encontro</b> soma o Nível de Encontro e sugere grupos para o nível da mesa.', antes: fecharGav, se: () => !!estado.temBestiario },
    { alvo: botaoDock('biblioteca'), titulo: '👹 NPCs e inimigos', texto: 'A biblioteca da campanha. Arraste para o mapa: cada cópia ganha número e vida própria (Goblin, Goblin 2…). O <b>👥</b> põe um grupo inteiro, com PV rolados pelos Dados de Vida. Cada um tem um <b>papel</b> (aliado, comerciante, chefe…) e, no D&D, pode ter <b>📜 ficha completa</b> igual à de um jogador (no ✏️). Em <b>📚 Minha biblioteca</b> ficam os seus NPCs de todas as campanhas e os <b>prontos com ficha</b> (guarda, bandido, mago, assassino…).', antes: abrirGav('biblioteca'), destaque: '#gaveta' },
    { alvo: botaoDock('geradores'), titulo: '🎲 Geradores', texto: 'Precisou de um nome de NPC, uma taverna, um tesouro por ND ou um encontro aleatório na floresta? Um clique, e dá para mandar ao chat ou pôr o encontro no mapa.', antes: abrirGav('geradores'), destaque: '#gaveta' },
    { alvo: botaoDock('musica'), titulo: '🎵 Música', texto: 'Toca na call do Discord pelos bardos. Trilhas prontas ou suas (link do YouTube), fila, música pedida que volta para a trilha e a música do combate. Todo mundo vê o que toca no topo.', antes: abrirGav('musica'), destaque: '#gaveta' },
    { alvo: botaoDock('efeitos'), titulo: '✨ Efeitos e sons', texto: 'Tremor, relâmpago, chuva, neve na tela de todos, e sons prontos (trovão, porta, espada) ou os seus.', antes: abrirGav('efeitos'), destaque: '#gaveta' },
    { alvo: botaoDock('handouts'), titulo: '🖼️ Handouts', texto: 'Mostre uma imagem na tela de todos: a carta, o mapa do tesouro, o rosto do vilão.', antes: abrirGav('handouts'), destaque: '#gaveta' },
    { alvo: botaoDock('relogios'), titulo: '⏳ Relógios', texto: 'Contadores de progresso ("os guardas chegam em 6"). Podem ser secretos.', antes: abrirGav('relogios'), destaque: '#gaveta' },
    { alvo: botaoDock('roteiro'), titulo: '📋 Roteiro da sessão', texto: 'Monte a sessão antes: cada passo troca a cena, toca a música e mostra o handout com um clique só.', antes: abrirGav('roteiro'), destaque: '#gaveta' },
    { alvo: '#palco', titulo: '🎯 Peças no mapa', texto: 'Clique numa peça para abrir o painel dela: vida, <b>condições do 3.5</b> (Abalado, Caído, Enredado…), iniciativa, tamanho e ataque. Você move qualquer peça.', lado: 'dentro', antes: fecharGav },
    { alvo: '#acoes-mapa', titulo: '🎭 Ações do mestre', texto: '<b>Selecionar</b> várias peças, <b>Cortina</b> para esconder o mapa enquanto arruma e <b>Olhem aqui!</b> para levar a tela de todos até um ponto.' },
    { alvo: '#linha-como', titulo: '🗣️ Falar como e rolar escondido', texto: 'Escolha um NPC em <b>Falar como</b> para falar no chat como ele. Marque <b>Escondida</b> (ou use <code>/gr 1d20</code>) para rolar só para você.', antes: abrirChat, lado: 'esquerda' },
    { alvo: '#ferramentas', titulo: '🧰 Ferramentas', texto: 'Grade, régua, dados, som e os pincéis da névoa. O <b>❔</b> refaz este tour. Atalho útil no combate: <kbd>N</kbd> passa a vez.', lado: 'esquerda', antes: fecharGav },
    { titulo: '🎉 Mesa pronta!', texto: 'No Discord: <code>/campanha adicionar</code> põe os jogadores e <code>/sessao iniciar</code> abre a sessão e manda o mapa a todos. O guia completo está em <a href="/ajuda" target="_blank" rel="noopener">📖 Como usar a mesa</a>; mande o link aos jogadores. Bom jogo!', antes: fecharGav },
  ];
}

function iniciarTour() {
  if (!estado) return;
  const passos = (estado.voce.mestre ? passosMestre() : passosJogador()).filter((p) => !p.se || p.se());
  document.querySelectorAll('.modal:not([hidden])').forEach((m) => { if (!m.dataset.fixa) m.hidden = true; });
  tour = { passos, i: 0 };
  if (!$('tour')) montarTour();
  $('tour').hidden = false;
  mostrarPasso();
}

function montarTour() {
  const camada = el('div'); camada.id = 'tour';
  camada.innerHTML = '<div class="tour-holofote"></div><div class="tour-balao" role="dialog" aria-live="polite"><div class="tour-cab"><span class="tour-conta"></span><button type="button" class="tour-pular">Pular tutorial ✕</button></div><h3></h3><p></p><div class="tour-pontos"></div><div class="tour-botoes"><button type="button" class="btn sec tour-voltar">◀ Voltar</button><button type="button" class="btn tour-prox">Próximo ▶</button></div></div>';
  document.body.append(camada);
  camada.querySelector('.tour-pular').onclick = () => fecharTour();
  camada.querySelector('.tour-voltar').onclick = () => irPasso(-1);
  camada.querySelector('.tour-prox').onclick = () => irPasso(1);
  // Clicar fora do balão não faz nada (para ninguém sair do tour sem querer).
  camada.addEventListener('mousedown', (e) => { if (!e.target.closest('.tour-balao')) e.preventDefault(); });
  addEventListener('resize', () => { if (tour) mostrarPasso(); });
  addEventListener('keydown', (e) => {
    if (!tour) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fecharTour(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); irPasso(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); irPasso(-1); }
    else e.stopImmediatePropagation(); // WASD e atalhos não mexem no mapa durante o tour
  }, true);
}

function irPasso(d) {
  if (!tour) return;
  const n = tour.i + d;
  if (n >= tour.passos.length) return fecharTour();
  if (n < 0) return;
  tour.i = n; mostrarPasso();
}

function fecharTour() {
  if (!tour) return;
  try { localStorage.setItem(CHAVE_TOUR(estado.voce.mestre), '1'); } catch { /* navegador sem armazenamento */ }
  tour = null; $('tour').hidden = true; fecharGav();
}

/** Retângulo visível do alvo (junto com o da gaveta, quando o passo abre uma). */
function retanguloDoPasso(p) {
  // Com gaveta aberta, o holofote fica só nela (o ícone da barra já brilha como ativo).
  const rets = [p.destaque || p.alvo].map((s) => document.querySelector(s)).filter((x) => x && x.offsetParent !== null && x.getClientRects().length).map((x) => x.getBoundingClientRect());
  if (!rets.length) return null;
  const r = { left: Math.min(...rets.map((x) => x.left)), top: Math.min(...rets.map((x) => x.top)), right: Math.max(...rets.map((x) => x.right)), bottom: Math.max(...rets.map((x) => x.bottom)) };
  if (p.lado === 'dentro') r.dentro = true;
  return r;
}

function mostrarPasso() {
  const p = tour.passos[tour.i], raiz = $('tour');
  try { if (p.antes) p.antes(); } catch { /* um passo que não se aplica não trava o tour */ }
  raiz.querySelector('.tour-conta').textContent = `${tour.i + 1} de ${tour.passos.length}`;
  raiz.querySelector('h3').textContent = p.titulo;
  raiz.querySelector('p').innerHTML = p.texto;
  const pontos = raiz.querySelector('.tour-pontos'); pontos.replaceChildren(...tour.passos.map((_, k) => el('i', k === tour.i ? 'on' : k < tour.i ? 'feito' : '')));
  raiz.querySelector('.tour-voltar').disabled = tour.i === 0;
  raiz.querySelector('.tour-prox').textContent = tour.i === tour.passos.length - 1 ? '✓ Começar a jogar' : 'Próximo ▶';
  // Espera a gaveta abrir (tem animação) antes de medir.
  requestAnimationFrame(() => setTimeout(() => posicionarTour(p), 60));
}

function posicionarTour(p) {
  if (!tour || tour.passos[tour.i] !== p) return;
  const raiz = $('tour'), luz = raiz.querySelector('.tour-holofote'), balao = raiz.querySelector('.tour-balao');
  const r = p.alvo ? retanguloDoPasso(p) : null, m = r && r.dentro ? -6 : 8;
  raiz.classList.toggle('sem-alvo', !r);
  if (r) Object.assign(luz.style, { left: r.left - m + 'px', top: r.top - m + 'px', width: r.right - r.left + 2 * m + 'px', height: r.bottom - r.top + 2 * m + 'px' });
  else Object.assign(luz.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px' });
  const bw = balao.offsetWidth, bh = balao.offsetHeight, W = innerWidth, H = innerHeight, folga = 18;
  let x, y;
  if (!r) { x = (W - bw) / 2; y = (H - bh) / 2; }
  else if (r.dentro) { x = (r.left + r.right - bw) / 2; y = (r.top + r.bottom - bh) / 2; }
  else {
    const espacos = { direita: W - r.right, esquerda: r.left, baixo: H - r.bottom, cima: r.top };
    const lado = p.lado && espacos[p.lado] > bw * 0.6 ? p.lado : Object.entries(espacos).sort((a, b) => b[1] - a[1])[0][0];
    if (lado === 'direita') { x = r.right + folga; y = r.top; }
    else if (lado === 'esquerda') { x = r.left - bw - folga; y = r.top; }
    else if (lado === 'baixo') { x = (r.left + r.right) / 2 - bw / 2; y = r.bottom + folga; }
    else { x = (r.left + r.right) / 2 - bw / 2; y = r.top - bh - folga; }
  }
  balao.style.left = Math.max(12, Math.min(W - bw - 12, x)) + 'px';
  balao.style.top = Math.max(12, Math.min(H - bh - 12, y)) + 'px';
  balao.querySelector('.tour-prox').focus({ preventScroll: true });
}

/** Na primeira visita o tour abre sozinho, depois que a ficha (se abriu) for fechada. */
function talvezTour() {
  let visto = false;
  try { visto = localStorage.getItem(CHAVE_TOUR(estado.voce.mestre)) === '1'; } catch { /* sem armazenamento: mostra */ }
  if (visto) return;
  let tentativas = 0;
  const espera = setInterval(() => {
    if (++tentativas > 900 || tour) return clearInterval(espera);
    if (document.querySelector('.modal:not([hidden])')) return;
    clearInterval(espera); setTimeout(iniciarTour, 600);
  }, 1000);
}

$('f-ajuda').onclick = () => iniciarTour();
