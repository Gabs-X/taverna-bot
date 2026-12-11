// ======================================================================
// "Sua vez!": quando a iniciativa chega no seu personagem, toca um sino,
// a borda da tela brilha, a aba do navegador avisa (se você estiver em
// outra) e aparece uma barrinha com o que se faz no turno: atacar, magia,
// perícias e passar a vez. Quem está sem o mapa aberto é chamado no
// canal da mesa pelo servidor.
// ======================================================================

let vezVista = null; // "rodada:peça" da última vez avisada
let piscaTitulo = 0;
const tituloOriginal = document.title;

function conferirVez() {
  if (!estado) return;
  const cb = estado.combate, eu = minhaPeca();
  const minha = !!(estado.campanha.sistema === 'dnd' && cb && cb.ativo && eu && cb.vez === eu.id);
  const chave = minha ? `${cb.rodada}:${cb.vez}` : null;
  if (minha && chave !== vezVista) avisarMinhaVez(eu);
  vezVista = chave;
  barraDaVez(minha ? eu : null);
  if (!minha) pararPiscaTitulo();
}

function avisarMinhaVez(p) {
  sinoDaVez();
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]); // no celular, treme
  document.body.classList.remove('minha-vez'); void document.body.offsetWidth; document.body.classList.add('minha-vez');
  setTimeout(() => document.body.classList.remove('minha-vez'), 2600);
  aviso(`⚔️ Sua vez, ${p.nome}!`, 'ok', 3500);
  if (document.hidden) {
    pararPiscaTitulo();
    let liga = false;
    piscaTitulo = setInterval(() => { liga = !liga; document.title = liga ? '⚔️ Sua vez!' : tituloOriginal; }, 900);
  }
}
function pararPiscaTitulo() { if (piscaTitulo) { clearInterval(piscaTitulo); piscaTitulo = 0; document.title = tituloOriginal; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) pararPiscaTitulo(); });

/** Três notas de sino, subindo. */
function sinoDaVez() {
  if (!somLigado()) return;
  try {
    const a = audio();
    [659, 880, 1175].forEach((f, i) => {
      const t = a.currentTime + i * 0.13, o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      envelope(g, t, 0.01, 0.9, 0.18);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1);
    });
  } catch { /* sem áudio */ }
}

/** A barrinha do turno, logo acima da bandeja de personagens. */
function barraDaVez(p) {
  let barra = $('barra-vez');
  if (!p) { if (barra) barra.hidden = true; return; }
  if (!barra) {
    barra = el('div', 'vidro'); barra.id = 'barra-vez';
    $('palco').append(barra);
  }
  barra.hidden = false;
  const conjura = p.ficha && ehConjuradorDnd(p.ficha);
  const botoes = [
    ['⚔️ Atacar', 'Clique no alvo no mapa e depois aqui', () => { if (!estado.pecas.some((q) => q.id === selecionada && q.id !== p.id)) return aviso('Primeiro clique no mapa em quem você vai atacar.', '', 2800); abrirAtaqueDnd(); }],
    conjura && ['✨ Magia', 'Suas magias do dia', () => abrirGrimorio(estado.voce.id)],
    ['🎯 Perícias e testes', 'Ficha completa: clique num número para rolar', () => abrirFichaDnd(p.id)],
    ['⏭️ Passar a vez', 'Termina o seu turno', () => post('combate/passar', {}).then(() => aviso('Vez passada.', 'ok', 1500)).catch((e) => aviso(e.message, 'erro'))],
  ].filter(Boolean);
  const titulo = el('div', 'bv-titulo', `⚔️ Sua vez · rodada ${estado.combate.rodada}`);
  const normais = botoes.map(([rot, dica, fn], i) => { const b = el('button', i === botoes.length - 1 ? 'btn sec' : 'btn', rot); b.type = 'button'; b.title = dica; b.onclick = fn; return b; });
  barra.replaceChildren(titulo, ...botoesFavoritos(false), ...normais);
}
