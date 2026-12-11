// ======================================================================
// Dois modos de rolar: ⚡ Automática (os botões de sempre: clicou, rolou) e
// 🤲 Na mão, para o gostinho da mesa presencial: você pega os dados (cada
// um com o formato da sua face), segura, chacoalha com o mouse ou o dedo,
// ouve os dados batendo e solta para jogar. Quem sorteia é sempre o
// servidor (ninguém consegue "viciar" o dado), o chacoalhar é o ritual.
// ======================================================================

const FACES_MAO = [4, 6, 8, 10, 12, 20, 100];
const MAX_NA_MAO = 20;
// Formato de cada dado, desenhado num quadro de 40 × 40.
const FORMA_DADO = {
  4: '<polygon points="20,3 37,34 3,34"/><path class="aresta" d="M20,3 L20,24 L3,34 M20,24 L37,34"/>',
  6: '<rect x="5" y="5" width="30" height="30" rx="5"/>',
  8: '<polygon points="20,2 37,20 20,38 3,20"/><path class="aresta" d="M3,20 L37,20"/>',
  10: '<polygon points="20,2 37,17 20,38 3,17"/><path class="aresta" d="M3,17 L20,24 L37,17 M20,24 L20,38"/>',
  12: '<polygon points="20,2 37,14 31,36 9,36 3,14"/><polygon class="aresta" points="20,10 29,17 26,28 14,28 11,17"/>',
  20: '<polygon points="20,2 36,11 36,29 20,38 4,29 4,11"/><polygon class="aresta" points="20,9 31,27 9,27"/>',
  100: '<polygon points="20,2 37,17 20,38 3,17"/><path class="aresta" d="M3,17 L20,24 L37,17 M20,24 L20,38"/>',
};
const ROTULO_FACE = (f) => (f === 100 ? '%' : String(f));

const mao = { dados: {}, dualidade: false, segurando: false, energia: 0, ult: null, inicio: 0, somEm: 0, anim: 0 };
const totalNaMao = () => Object.values(mao.dados).reduce((t, n) => t + n, 0) + (mao.dualidade ? 1 : 0);

function svgDado(f, classe = '') {
  return `<svg viewBox="0 0 40 40" class="svg-dado d${f} ${classe}" aria-hidden="true">${FORMA_DADO[f]}<text x="20" y="${f === 4 ? 29 : f === 10 || f === 100 ? 21 : 24}">${ROTULO_FACE(f)}</text></svg>`;
}

// ---------- Escolher o modo ----------
function aplicarModoRolagem() {
  const naMao = prefs.rolagem === 'mao';
  for (const b of $('modo-rolagem').querySelectorAll('button')) b.classList.toggle('on', (b.dataset.m === 'mao') === naMao);
  $('botoes-dado').hidden = naMao;
  $('mesa-dados').hidden = !naMao;
  if (naMao) montarMesaDados();
}
for (const b of $('modo-rolagem').querySelectorAll('button')) b.onclick = () => { prefs.rolagem = b.dataset.m; salvarPrefs(); aplicarModoRolagem(); };

// ---------- Os dados para pegar ----------
function montarMesaDados() {
  const caixa = $('dados-escolha'); caixa.textContent = '';
  if (estado && estado.campanha.sistema === 'dh') {
    const b = el('button', 'pegar-dado dualidade'); b.type = 'button'; b.title = 'Dualidade: d12 de Esperança + d12 de Medo';
    b.innerHTML = `<span class="par">${svgDado(12, 'esperanca')}${svgDado(12, 'medo')}</span><small>Dualidade</small>`;
    b.onclick = () => { mao.dualidade = !mao.dualidade; if (mao.dualidade) mao.dados = {}; desenharMao(true); };
    caixa.append(b);
  }
  for (const f of FACES_MAO) {
    const b = el('button', 'pegar-dado'); b.type = 'button'; b.dataset.f = f;
    b.title = `d${f}: clique para pegar · botão direito para devolver`;
    b.innerHTML = `${svgDado(f)}<small>d${f}</small><b class="qtd" hidden></b>`;
    b.onclick = () => pegarDado(f, 1);
    b.oncontextmenu = (e) => { e.preventDefault(); pegarDado(f, -1); };
    caixa.append(b);
  }
  desenharMao();
}

function pegarDado(f, d) {
  if (d > 0 && totalNaMao() >= MAX_NA_MAO) return aviso(`Cabem até ${MAX_NA_MAO} dados na mão.`, '', 2000);
  mao.dualidade = false;
  mao.dados[f] = Math.max(0, (mao.dados[f] || 0) + d);
  if (!mao.dados[f]) delete mao.dados[f];
  if (d > 0) somDado(0.25, 1);
  desenharMao(d > 0 ? f : 0);
}

/** Mostra os dados na mão (o "copo") e a conta que vai ser rolada. */
function desenharMao(novo) {
  for (const b of $('dados-escolha').querySelectorAll('.pegar-dado[data-f]')) {
    const n = mao.dados[b.dataset.f] || 0, q = b.querySelector('.qtd');
    q.hidden = !n; q.textContent = '×' + n; b.classList.toggle('na-mao', !!n);
  }
  const dh = $('dados-escolha').querySelector('.dualidade'); if (dh) dh.classList.toggle('na-mao', mao.dualidade);
  const copo = $('copo-dados'); copo.textContent = '';
  const lista = mao.dualidade ? ['dh-e', 'dh-m'] : FACES_MAO.flatMap((f) => Array(mao.dados[f] || 0).fill(f));
  lista.forEach((f, i) => {
    const s = el('span', 'dado-mao');
    s.innerHTML = f === 'dh-e' ? svgDado(12, 'esperanca') : f === 'dh-m' ? svgDado(12, 'medo') : svgDado(f);
    s.style.setProperty('--r', (i * 37 % 50 - 25) + 'deg');
    if (novo === true || novo === f) s.classList.add('caiu');
    copo.append(s);
  });
  const vazio = !lista.length;
  $('copo').classList.toggle('vazio', vazio);
  $('copo-limpar').hidden = vazio;
  $('copo-dica').textContent = mao.teste ? `🎯 ${mao.teste.nome} (1d20${comMod(mao.teste.bonus)}): segure, chacoalhe e solte` : vazio ? 'Clique nos dados acima para pegá-los' : `${expressaoDaMao().replace(/^\/(r|dh) /, '').replace(/ # .*$/, '')} · segure aqui, chacoalhe e solte`;
}

function expressaoDaMao() {
  const m = mod();
  if (mao.dualidade) return dualidade(m, '🤲 na mão');
  const v = vantagem(), so20 = Object.keys(mao.dados).length === 1 && mao.dados[20] === 1;
  const partes = so20 && v ? [v > 0 ? '2d20kh1' : '2d20kl1'] : FACES_MAO.filter((f) => mao.dados[f]).map((f) => `${mao.dados[f]}d${f}`);
  return `/r ${partes.join('+')}${comMod(m)} # 🤲 na mão`;
}
$('copo-limpar').onclick = (e) => { e.stopPropagation(); mao.dados = {}; mao.dualidade = false; desenharMao(); };
$('mod').addEventListener('input', () => { if (prefs.rolagem === 'mao') desenharMao(); });
$('vantagem').addEventListener('change', () => { if (prefs.rolagem === 'mao') desenharMao(); });

// ---------- Chacoalhar e jogar ----------
const copo = $('copo');
copo.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !totalNaMao() || mao.jogando || e.target.closest('#copo-limpar')) return;
  e.preventDefault();
  copo.setPointerCapture(e.pointerId);
  Object.assign(mao, { segurando: true, energia: 0, ult: { x: e.clientX, y: e.clientY, t: performance.now() }, inicio: performance.now() });
  copo.classList.add('segurando');
  somDado(0.3, 2);
  avisarChacoalho('inicio');
  balancar();
});
copo.addEventListener('pointermove', (e) => {
  if (!mao.segurando) return;
  const agora = performance.now(), dt = Math.max(8, agora - mao.ult.t), dx = e.clientX - mao.ult.x, dy = e.clientY - mao.ult.y;
  const vel = Math.hypot(dx, dy) / dt; // pixels por milissegundo
  mao.ult = { x: e.clientX, y: e.clientY, t: agora };
  mao.energia = Math.min(100, mao.energia + vel * 4.5);
  mao.vel = vel; mao.dir = { x: dx, y: dy };
  // Batidas: mais rápido o chacoalhar, mais batidas (e mais fortes).
  if (agora - (mao.vivoEm || 0) > 180) avisarChacoalho('meio');
  if (vel > 0.25 && agora - mao.somEm > Math.max(35, 140 - vel * 45)) { mao.somEm = agora; somDado(Math.min(1, 0.2 + vel / 3), 1 + Math.floor(Math.random() * 2)); }
});
const soltarCopo = (e) => {
  if (!mao.segurando) return;
  mao.segurando = false; copo.classList.remove('segurando');
  try { copo.releasePointerCapture(e.pointerId); } catch { /* já solto */ }
  // Clique rápido sem chacoalhar: os dados dão uma sacudida sozinhos antes de cair.
  if (mao.energia < 6 && performance.now() - mao.inicio < 350) mao.energia = 35;
  jogarDados();
};
copo.addEventListener('pointerup', soltarCopo);
copo.addEventListener('pointercancel', soltarCopo);

/** Enquanto segura: cada dado sacode conforme a força do movimento. */
function balancar() {
  cancelAnimationFrame(mao.anim);
  const passo = () => {
    if (!mao.segurando) return;
    mao.vel = (mao.vel || 0) * 0.86; // amortece quando o mouse para
    mao.energia = Math.max(0, mao.energia - 0.25);
    const forca = 2 + Math.min(14, mao.vel * 9), dx = mao.dir ? Math.sign(mao.dir.x) : 0;
    for (const d of copo.querySelectorAll('.dado-mao')) {
      const j = () => (Math.random() * 2 - 1) * forca;
      d.style.transform = `translate(${j() + dx * forca * 0.6}px, ${j()}px) rotate(${j() * 6}deg)`;
    }
    $('copo-energia').style.width = mao.energia + '%';
    mao.anim = requestAnimationFrame(passo);
  };
  passo();
}

async function jogarDados() {
  const expr = expressaoDaMao(), forca = mao.energia;
  avisarChacoalho('fim');
  mao.jogando = true; cancelAnimationFrame(mao.anim);
  copo.classList.add('jogando');
  copo.querySelectorAll('.dado-mao').forEach((d, i) => {
    d.style.transform = '';
    d.style.setProperty('--vx', ((Math.random() * 2 - 1) * (40 + forca)) + 'px');
    d.style.setProperty('--giro', ((Math.random() < 0.5 ? -1 : 1) * (360 + forca * 8)) + 'deg');
    d.style.animationDelay = i * 25 + 'ms';
  });
  // Os dados batendo na mesa: várias batidas que vão ficando mais fracas.
  for (let k = 0; k < 5; k++) setTimeout(() => somDado(Math.max(0.15, 0.9 - k * 0.18), 2), 180 + k * (70 + k * 25));
  const teste = mao.teste; // jogada valendo para o teste que o mestre pediu
  try { if (teste) await post('teste/rolar', { id: teste.id, bonus: teste.bonus }); else await enviar(expr); } catch (e) { aviso(e.message || String(e), 'erro'); }
  setTimeout(() => {
    copo.classList.remove('jogando'); mao.jogando = false; $('copo-energia').style.width = '0%';
    if (teste && mao.teste === teste) { sairDoTesteNaMao(); return; }
    desenharMao(true); // os dados voltam para a mão: é só chacoalhar de novo para repetir
  }, 900);
}

/** Batida de dado: um estalo curto de ruído filtrado, com o tom variando um pouco. */
function somDado(forca, batidas = 1) {
  if (!somLigado()) return;
  try {
    const a = audio();
    for (let k = 0; k < batidas; k++) {
      const t = a.currentTime + k * (0.02 + Math.random() * 0.03), src = a.createBufferSource(), filtro = a.createBiquadFilter(), g = a.createGain();
      src.buffer = ruido(a, 0.05);
      filtro.type = 'bandpass'; filtro.frequency.value = 1800 + Math.random() * 2600; filtro.Q.value = 6 + Math.random() * 6;
      envelope(g, t, 0.002, 0.035 + Math.random() * 0.03, 0.05 + forca * 0.35);
      src.connect(filtro).connect(g).connect(a.destination); src.start(t); src.stop(t + 0.08);
    }
  } catch { /* sem áudio: segue sem som */ }
}

// ---------- Chacoalhar ao vivo: a mesa toda vê os dados tremendo ----------
/** Conta para a mesa que estou chacoalhando (com a força), para todos sentirem o suspense. */
function avisarChacoalho(fase) {
  mao.vivoEm = performance.now();
  if (escondida()) return; // rolagem escondida do mestre: a mesa não pode nem saber que ele está rolando
  post('efeito', { tipo: 'chacoalho', fase, forca: Math.round(mao.energia), dados: mao.dados, dualidade: mao.dualidade }).catch(() => {});
}

const chacoalhos = new Map(); // quem → { caixa, forca, ate, anim }
function receberChacoalho(d) {
  if (!estado || d.quem === estado.voce.id) return; // o meu eu já vejo na minha mesa
  let c = chacoalhos.get(d.quem);
  if (d.fase === 'fim') {
    if (c) { c.caixa.classList.add('caindo'); for (let k = 0; k < 4; k++) setTimeout(() => somDado(Math.max(0.1, 0.45 - k * 0.1), 1), 120 + k * 90); setTimeout(() => tirarChacoalho(d.quem), 700); }
    return;
  }
  if (!c) {
    const caixa = el('div', 'chacoalho-vivo');
    const lista = d.dualidade ? [svgDado(12, 'esperanca'), svgDado(12, 'medo')] : FACES_MAO.flatMap((f) => Array(Number(d.dados && d.dados[f]) || 0).fill(svgDado(f)));
    const dados = el('div', 'cv-dados'); dados.innerHTML = lista.slice(0, 12).map((s) => '<span class="dado-mao">' + s + '</span>').join('');
    caixa.append(el('div', 'cv-quem', '🤲 ' + (nomeDeQuem(d.quem) || 'Alguém') + ' está chacoalhando…'), dados);
    let pai = $('chacoalhos'); if (!pai) { pai = el('div'); pai.id = 'chacoalhos'; $('palco').append(pai); }
    pai.append(caixa);
    c = { caixa, forca: 0, ate: 0, anim: 0, som: 0 }; chacoalhos.set(d.quem, c);
    const passo = () => {
      const agora = performance.now();
      if (agora > c.ate) return tirarChacoalho(d.quem); // parou de chegar notícia: some sozinho
      const f = 1.5 + c.forca / 9;
      for (const s of c.caixa.querySelectorAll('.dado-mao')) { const r = () => (Math.random() * 2 - 1) * f; s.style.transform = 'translate(' + r() + 'px,' + r() + 'px) rotate(' + r() * 5 + 'deg)'; }
      if (c.forca > 15 && agora - c.som > 260 - c.forca * 1.6) { c.som = agora; somDado(0.08 + c.forca / 600, 1); } // bem baixinho: o barulho de verdade é de quem segura
      c.anim = requestAnimationFrame(passo);
    };
    c.anim = requestAnimationFrame(passo);
  }
  c.forca = Math.max(c.forca * 0.6, Number(d.forca) || 0); c.ate = performance.now() + 4000;
}
function tirarChacoalho(quem) { const c = chacoalhos.get(quem); if (!c) return; cancelAnimationFrame(c.anim); c.caixa.remove(); chacoalhos.delete(quem); }

aplicarModoRolagem();
