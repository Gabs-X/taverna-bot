// Cenários prontos da biblioteca do mapa: desenhados aqui em SVG (sem imagem de fora) e transformados em PNG na
// primeira vez que alguém usa. Cada um tem 24 × 16 casas de 70 px, já alinhadas com a grade do mapa.

export const CASA_PADRAO = 70;
const COLS = 24, ROWS = 16;
const W = COLS * CASA_PADRAO, H = ROWS * CASA_PADRAO, G = CASA_PADRAO;

type Desenho = (r: () => number) => string;
export type CenarioPadrao = { chave: string; nome: string; ico: string; desenho: Desenho };

/** Sorteio com semente: o mesmo cenário sai sempre igual. */
function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v: number) => Math.round(v * 10) / 10;
const entre = (r: () => number, a: number, b: number) => a + (b - a) * r();

// ---------- Texturas e efeitos (filtros do SVG) ----------

/** Ruído colorido: manchas da cor dada onde o ruído passa do corte. */
function ruido(id: string, freq: number, oitavas: number, cor: [number, number, number], forca: number, corte: number, semente = 3) {
  const [r, g, b] = cor.map((c) => n(c / 255));
  return `<filter id="${id}" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oitavas}" seed="${semente}"/><feColorMatrix type="matrix" values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${forca} 0 0 0 ${-corte}"/></filter>`;
}
const camada = (filtro: string, opacidade = 1, clip = '') => `<rect width="${W}" height="${H}" filter="url(#${filtro})" opacity="${opacidade}"${clip ? ` clip-path="url(#${clip})"` : ''}/>`;
const SOMBRA = `<filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feOffset dx="5" dy="7"/><feComponentTransfer><feFuncA type="linear" slope="0.45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const BRILHO = `<radialGradient id="brilho"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.75"/><stop offset="0.45" stop-color="#ff9a3c" stop-opacity="0.28"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>`;
const COPA = `<radialGradient id="copa" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#5f9a3e"/><stop offset="0.6" stop-color="#2f6b2a"/><stop offset="1" stop-color="#1c4519"/></radialGradient>`;
const COPA2 = `<radialGradient id="copa2" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#7aa648"/><stop offset="0.6" stop-color="#3f7a2e"/><stop offset="1" stop-color="#25521f"/></radialGradient>`;
const PEDRA = `<radialGradient id="pedra" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#a7a39a"/><stop offset="1" stop-color="#5c5850"/></radialGradient>`;
const AGUA = `<linearGradient id="agua" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6f8f"/><stop offset="1" stop-color="#1d4c6b"/></linearGradient>`;
const POCA = `<radialGradient id="poca"><stop offset="0" stop-color="#3a86a8"/><stop offset="0.75" stop-color="#1e5574"/><stop offset="1" stop-color="#173f57"/></radialGradient>`;

// ---------- Peças de desenho ----------

function arvore(r: () => number, x: number, y: number, raio: number, grad = 'copa') {
  let s = '';
  const k = 5 + Math.floor(r() * 3);
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2 + r();
    const d = raio * entre(r, 0.35, 0.55);
    s += `<circle cx="${n(x + Math.cos(a) * d)}" cy="${n(y + Math.sin(a) * d)}" r="${n(raio * entre(r, 0.5, 0.68))}" fill="url(#${grad})"/>`;
  }
  s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(raio * 0.62)}" fill="url(#${grad})"/>`;
  for (let i = 0; i < 4; i++) s += `<circle cx="${n(x - raio * 0.25 + entre(r, -raio * 0.3, raio * 0.3))}" cy="${n(y - raio * 0.25 + entre(r, -raio * 0.3, raio * 0.3))}" r="${n(raio * 0.12)}" fill="#8cc25a" opacity="0.35"/>`;
  return s;
}
function arbusto(r: () => number, x: number, y: number, raio: number) {
  let s = '';
  for (let i = 0; i < 4; i++) s += `<circle cx="${n(x + entre(r, -raio * 0.5, raio * 0.5))}" cy="${n(y + entre(r, -raio * 0.5, raio * 0.5))}" r="${n(raio * entre(r, 0.45, 0.7))}" fill="url(#copa2)"/>`;
  return s;
}
function rocha(r: () => number, x: number, y: number, raio: number) {
  const k = 7;
  const pts = Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2, d = raio * entre(r, 0.7, 1.05);
    return `${n(x + Math.cos(a) * d)},${n(y + Math.sin(a) * d * 0.8)}`;
  }).join(' ');
  return `<polygon points="${pts}" fill="url(#pedra)" stroke="#3d3a35" stroke-width="2"/>`;
}
function barril(x: number, y: number, raio = 24) {
  return `<circle cx="${x}" cy="${y}" r="${raio}" fill="#7a4e26" stroke="#3b2410" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${raio * 0.72}" fill="none" stroke="#3b2410" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="${raio * 0.4}" fill="#8f5f31"/>`;
}
function caixa(x: number, y: number, l = 50) {
  return `<rect x="${x - l / 2}" y="${y - l / 2}" width="${l}" height="${l}" fill="#9a6a37" stroke="#4a2e12" stroke-width="3"/><path d="M${x - l / 2} ${y - l / 2}L${x + l / 2} ${y + l / 2}M${x + l / 2} ${y - l / 2}L${x - l / 2} ${y + l / 2}" stroke="#4a2e12" stroke-width="3"/>`;
}
function mesaRedonda(r: () => number, x: number, y: number) {
  let s = '';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4 + entre(r, -0.2, 0.2);
    s += `<rect x="${n(x + Math.cos(a) * 58 - 14)}" y="${n(y + Math.sin(a) * 58 - 14)}" width="28" height="28" rx="5" fill="#6b4421" stroke="#2f1c0b" stroke-width="2.5"/>`;
  }
  s += `<circle cx="${x}" cy="${y}" r="40" fill="#8a5a2c" stroke="#3b2410" stroke-width="4"/><circle cx="${x}" cy="${y}" r="30" fill="none" stroke="#6b4421" stroke-width="2"/>`;
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) s += `<circle cx="${n(x + entre(r, -20, 20))}" cy="${n(y + entre(r, -20, 20))}" r="6" fill="#d8c9a3" stroke="#6b5a3a" stroke-width="2"/>`;
  return s;
}
function vela(x: number, y: number) {
  return `<circle cx="${x}" cy="${y}" r="60" fill="url(#brilho)"/><circle cx="${x}" cy="${y}" r="7" fill="#efe6cf" stroke="#9d907a" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3" fill="#ffcf5a"/>`;
}
function fogueira(x: number, y: number) {
  let s = `<circle cx="${x}" cy="${y}" r="150" fill="url(#brilho)"/>`;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    s += `<circle cx="${n(x + Math.cos(a) * 34)}" cy="${n(y + Math.sin(a) * 34)}" r="11" fill="url(#pedra)" stroke="#3d3a35" stroke-width="2"/>`;
  }
  s += `<path d="M${x - 24} ${y - 8}L${x + 24} ${y + 8}M${x - 20} ${y + 14}L${x + 20} ${y - 14}" stroke="#4a2e12" stroke-width="9" stroke-linecap="round"/>`;
  s += `<circle cx="${x}" cy="${y}" r="15" fill="#ff8a1f"/><circle cx="${x}" cy="${y}" r="8" fill="#ffd45a"/>`;
  return s;
}
/** Chão de pedra: lajes com cor um pouco diferente cada uma. */
function lajes(r: () => number, x0: number, y0: number, cols: number, rows: number, base: [number, number, number], tam = G) {
  let s = '';
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const v = entre(r, -14, 14);
      const [cr, cg, cb] = base.map((c) => Math.max(0, Math.min(255, Math.round(c + v))));
      s += `<rect x="${x0 + i * tam + 2}" y="${y0 + j * tam + 2}" width="${tam - 4}" height="${tam - 4}" rx="4" fill="rgb(${cr},${cg},${cb})"/>`;
    }
  return s;
}
function grama(semente: number) {
  return `<rect width="${W}" height="${H}" fill="#4f7a34"/>${camada(`gm${semente}`)}${camada(`gc${semente}`)}${camada(`gg${semente}`, 0.5)}`;
}
const defsGrama = (semente: number) =>
  ruido(`gm${semente}`, 0.006, 3, [40, 70, 25], 1.6, 0.55, semente) + ruido(`gc${semente}`, 0.01, 3, [130, 160, 70], 1.5, 0.62, semente + 1) + ruido(`gg${semente}`, 0.6, 2, [25, 45, 15], 1.2, 0.35, semente + 2);

// ---------- Os cenários ----------

const taverna: Desenho = (r) => {
  let tabuas = '';
  for (let j = 0; j < (H - 2 * G) / 35; j++) {
    const y = G + j * 35;
    let x = G - (j % 3) * 60;
    while (x < W - G) {
      const l = 140 + Math.floor(r() * 4) * 35;
      const v = Math.round(entre(r, -12, 12));
      tabuas += `<rect x="${Math.max(G, x)}" y="${y}" width="${Math.min(l, W - G - Math.max(G, x))}" height="35" fill="rgb(${128 + v},${84 + v},${46 + v})" stroke="#4a2e14" stroke-width="2"/>`;
      x += l;
    }
  }
  let parede = '';
  for (let i = 0; i < COLS; i++)
    for (const j of [0, ROWS - 1]) parede += `<rect x="${i * G + 3}" y="${j * G + 3}" width="${G - 6}" height="${G - 6}" rx="8" fill="rgb(${105 + Math.round(entre(r, -15, 15))},100,92)" stroke="#2e2b27" stroke-width="3"/>`;
  for (let j = 1; j < ROWS - 1; j++)
    for (const i of [0, COLS - 1]) parede += `<rect x="${i * G + 3}" y="${j * G + 3}" width="${G - 6}" height="${G - 6}" rx="8" fill="rgb(${105 + Math.round(entre(r, -15, 15))},100,92)" stroke="#2e2b27" stroke-width="3"/>`;
  let mesas = '';
  for (const [cx, cy] of [[5, 5], [9, 9], [5, 12], [13, 5], [13, 11], [17, 13]]) mesas += mesaRedonda(r, cx * G, cy * G);
  // Balcão em L no canto de cima, à direita, com banquetas e barris atrás.
  const bx = 17 * G, by = 2 * G;
  let balcao = `<path d="M${bx} ${by}H${bx + 1 * G}V${by + 6 * G}H${W - G}V${by + 7 * G}H${bx}Z" fill="#5a3518" stroke="#2a170a" stroke-width="4"/><path d="M${bx + 10} ${by}V${by + 6 * G + 60}H${W - G}" fill="none" stroke="#8a5a2c" stroke-width="6"/>`;
  for (let j = 0; j < 6; j++) balcao += `<circle cx="${bx - 30}" cy="${by + j * G + 35}" r="15" fill="#6b4421" stroke="#2f1c0b" stroke-width="2.5"/>`;
  for (let i = 0; i < 4; i++) balcao += `<circle cx="${bx + G + 40 + i * G}" cy="${by + 7 * G + 32}" r="15" fill="#6b4421" stroke="#2f1c0b" stroke-width="2.5"/>`;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) balcao += barril(bx + 2 * G + i * G, by + 40 + j * G);
  for (let i = 0; i < 5; i++) balcao += `<circle cx="${bx + 34}" cy="${by + 40 + i * 80}" r="8" fill="#d8c9a3" stroke="#6b5a3a" stroke-width="2"/>`;
  // Lareira na parede da esquerda.
  const lx = G, ly = 6 * G;
  const lareira = `<rect x="${lx - 10}" y="${ly}" width="${G + 30}" height="${3 * G}" fill="#5c5850" stroke="#2e2b27" stroke-width="4"/><rect x="${lx + 6}" y="${ly + 40}" width="${G - 6}" height="${3 * G - 80}" fill="#1e1512"/><circle cx="${lx + 50}" cy="${ly + 1.5 * G}" r="190" fill="url(#brilho)"/><circle cx="${lx + 34}" cy="${ly + 1.5 * G}" r="20" fill="#ff8a1f"/><circle cx="${lx + 34}" cy="${ly + 1.5 * G}" r="10" fill="#ffd45a"/>`;
  // Tapete no meio e a porta embaixo.
  const tapete = `<rect x="${7 * G + 20}" y="${5 * G + 30}" width="${4 * G - 40}" height="${2 * G - 60}" rx="6" fill="#7a2420" stroke="#d9b45a" stroke-width="5"/><rect x="${7 * G + 40}" y="${5 * G + 50}" width="${4 * G - 80}" height="${2 * G - 100}" fill="none" stroke="#d9b45a" stroke-width="2" stroke-dasharray="10 6"/>`;
  const porta = `<rect x="${11 * G}" y="${(ROWS - 1) * G}" width="${2 * G}" height="${G}" fill="#6b4421" stroke="#2f1c0b" stroke-width="4"/><path d="M${12 * G} ${(ROWS - 1) * G}V${H}" stroke="#2f1c0b" stroke-width="4"/>`;
  const cantos = barril(2 * G - 20, 2 * G - 20) + barril(2 * G + 30, 2 * G - 25, 20) + caixa(2 * G - 15, 14 * G - 10) + caixa(3 * G - 10, 14 * G - 5, 42) + vela(3 * G, 2 * G + 20) + vela(15 * G, 2 * G + 10) + vela(10 * G, 14 * G);
  return `<defs>${SOMBRA}${BRILHO}${PEDRA}${ruido('grao', 0.9, 2, [30, 18, 8], 1.2, 0.4)}</defs>
<rect width="${W}" height="${H}" fill="#2a1d12"/>${tabuas}${camada('grao', 0.35)}${tapete}
<g filter="url(#sombra)">${mesas}${balcao}${cantos}</g>${parede}${lareira}${porta}`;
};

const floresta: Desenho = (r) => {
  const caminho = `M -40 ${9 * G} C ${5 * G} ${7 * G}, ${8 * G} ${12 * G}, ${12 * G} ${9 * G} S ${18 * G} ${5 * G}, ${W + 40} ${6 * G}`;
  let arvores = '', arbustos = '', pedras = '', flores = '';
  for (let i = 0; i < 70; i++) {
    const x = entre(r, -30, W + 30), y = entre(r, -30, H + 30);
    // Clareira no meio e o caminho ficam livres.
    const dx = (x - 12 * G) / (6.5 * G), dy = (y - 8.5 * G) / (4.5 * G);
    if (dx * dx + dy * dy < 1) continue;
    arvores += arvore(r, x, y, entre(r, 55, 95), r() < 0.5 ? 'copa' : 'copa2');
  }
  for (let i = 0; i < 25; i++) arbustos += arbusto(r, entre(r, 0, W), entre(r, 0, H), entre(r, 20, 34));
  for (let i = 0; i < 9; i++) pedras += rocha(r, entre(r, 4 * G, 20 * G), entre(r, 4 * G, 13 * G), entre(r, 14, 34));
  for (let i = 0; i < 120; i++) flores += `<circle cx="${n(entre(r, 0, W))}" cy="${n(entre(r, 0, H))}" r="${n(entre(r, 2, 4))}" fill="${['#f2e47a', '#f5f1e6', '#d98ad8', '#e8704f'][Math.floor(r() * 4)]}"/>`;
  const tronco = `<rect x="${14 * G}" y="${11 * G}" width="${3 * G}" height="34" rx="17" transform="rotate(-18 ${15.5 * G} ${11 * G + 17})" fill="#6b4421" stroke="#3b2410" stroke-width="3"/><circle cx="${14 * G + 8}" cy="${11 * G + 64}" r="15" fill="#a77a48" stroke="#3b2410" stroke-width="3"/>`;
  return `<defs>${defsGrama(11)}${SOMBRA}${COPA}${COPA2}${PEDRA}</defs>${grama(11)}
<path d="${caminho}" fill="none" stroke="#5a4124" stroke-width="${G * 1.5 + 14}" stroke-linecap="round" opacity="0.7"/><path d="${caminho}" fill="none" stroke="#8b6a3f" stroke-width="${G * 1.5}" stroke-linecap="round"/><path d="${caminho}" fill="none" stroke="#a5814f" stroke-width="${G * 0.5}" stroke-linecap="round" opacity="0.5"/>
${flores}<g filter="url(#sombra)">${pedras}${tronco}${arbustos}${arvores}</g>`;
};

const estrada: Desenho = (r) => {
  const y0 = 7 * G;
  let trigo = '';
  for (let i = 0; i < 26; i++) trigo += `<path d="M${13 * G} ${10 * G + 14 + i * 14}H${22 * G}" stroke="${i % 2 ? '#c9a54a' : '#b38d35'}" stroke-width="9"/>`;
  let cerca = '';
  for (let x = 12 * G; x <= 23 * G; x += 35) cerca += `<rect x="${x - 4}" y="${9.5 * G - 4}" width="8" height="8" fill="#5a3518"/>`;
  cerca += `<path d="M${12 * G} ${9.5 * G}H${23 * G}" stroke="#7a4e26" stroke-width="4"/>`;
  let arvores = '', pedras = '';
  for (let i = 0; i < 26; i++) {
    const x = entre(r, -20, W + 20);
    const y = r() < 0.5 ? entre(r, -20, 4.6 * G) : entre(r, 11 * G, H + 20);
    if (x > 12.5 * G && x < 22.5 * G && y > 9.5 * G) continue;
    arvores += arvore(r, x, y, entre(r, 45, 80), r() < 0.5 ? 'copa' : 'copa2');
  }
  for (let i = 0; i < 12; i++) pedras += rocha(r, entre(r, 0, W), r() < 0.5 ? y0 - entre(r, 70, 140) : y0 + 2 * G + entre(r, 70, 140), entre(r, 8, 18));
  const placa = `<rect x="${10 * G - 5}" y="${5 * G}" width="10" height="${G}" fill="#5a3518"/><path d="M${10 * G - 60} ${5 * G + 10}h110l20 14l-20 14h-110z" fill="#9a6a37" stroke="#4a2e12" stroke-width="3"/>`;
  const carroca = `<rect x="${5 * G}" y="${y0 + 18}" width="${2 * G}" height="${G - 10}" rx="6" fill="#8a5a2c" stroke="#3b2410" stroke-width="4"/><rect x="${5 * G - 8}" y="${y0 + 4}" width="16" height="30" fill="#2f1c0b"/><rect x="${7 * G - 8}" y="${y0 + 4}" width="16" height="30" fill="#2f1c0b"/><rect x="${5 * G - 8}" y="${y0 + G - 20}" width="16" height="30" fill="#2f1c0b"/><rect x="${7 * G - 8}" y="${y0 + G - 20}" width="16" height="30" fill="#2f1c0b"/>${caixa(5.5 * G + 6, y0 + 50, 40)}${barril(6.5 * G, y0 + 50, 20)}`;
  return `<defs>${defsGrama(21)}${SOMBRA}${COPA}${COPA2}${PEDRA}${ruido('terra', 0.08, 3, [70, 50, 25], 1.3, 0.45, 5)}<clipPath id="via"><rect x="0" y="${y0}" width="${W}" height="${2 * G}"/><rect x="${11 * G}" y="0" width="${2 * G}" height="${y0}"/></clipPath></defs>${grama(21)}
<rect x="0" y="${y0 - 8}" width="${W}" height="${2 * G + 16}" fill="#6d5230" opacity="0.6"/><rect x="${11 * G - 8}" y="0" width="${2 * G + 16}" height="${y0}" fill="#6d5230" opacity="0.6"/>
<rect x="0" y="${y0}" width="${W}" height="${2 * G}" fill="#a48557"/><rect x="${11 * G}" y="0" width="${2 * G}" height="${y0 + 10}" fill="#a48557"/>${camada('terra', 0.6, 'via')}
<path d="M0 ${y0 + 38}H${W}M0 ${y0 + 2 * G - 38}H${W}" stroke="#7b6040" stroke-width="10" stroke-dasharray="60 25" opacity="0.6"/>
<rect x="${13 * G}" y="${10 * G}" width="${9 * G}" height="${5 * G}" fill="#a88738"/>${trigo}
<g filter="url(#sombra)">${pedras}${cerca}${placa}${carroca}${arvores}</g>`;
};

const masmorra: Desenho = (r) => {
  // Salas e corredores alinhados à grade (em casas).
  const salas: [number, number, number, number][] = [[2, 2, 6, 5], [12, 1, 7, 6], [2, 10, 7, 4], [14, 9, 8, 5], [9, 7, 3, 2], [8, 3, 4, 2], [19, 4, 3, 2], [5, 7, 2, 3], [17, 7, 2, 2]];
  let chao = '', paredes = '';
  for (const [x, y, w, h] of salas) {
    chao += lajes(r, x * G, y * G, w, h, [92, 88, 82]);
    paredes += `<rect x="${x * G - 10}" y="${y * G - 10}" width="${w * G + 20}" height="${h * G + 20}" fill="#2b2925" stroke="#14120f" stroke-width="4"/>`;
  }
  let pilares = '';
  for (const [x, y] of [[13.5, 2.5], [17.5, 2.5], [13.5, 5.5], [17.5, 5.5]]) pilares += `<circle cx="${x * G}" cy="${y * G}" r="24" fill="url(#pedra)" stroke="#2b2925" stroke-width="4"/>`;
  let entulho = '';
  for (let i = 0; i < 14; i++) entulho += rocha(r, entre(r, 14.3, 21.7) * G, entre(r, 9.3, 13.7) * G, entre(r, 6, 14));
  const portas = [[8, 3.5, 1], [12, 3.5, 1], [9.5, 9, 0], [5.5, 7, 0], [12, 8, 1], [19, 8, 1], [19.5, 6, 0]]
    .map(([x, y, v]) => (v ? `<rect x="${x * G - 8}" y="${y * G - 30}" width="16" height="60" fill="#7a4e26" stroke="#2f1c0b" stroke-width="3"/>` : `<rect x="${x * G - 30}" y="${y * G - 8}" width="60" height="16" fill="#7a4e26" stroke="#2f1c0b" stroke-width="3"/>`))
    .join('');
  const bau = `<rect x="${3 * G + 10}" y="${11 * G + 15}" width="56" height="40" rx="5" fill="#8a5a2c" stroke="#3b2410" stroke-width="4"/><rect x="${3 * G + 10}" y="${11 * G + 29}" width="56" height="7" fill="#d9b45a"/>`;
  let escada = '';
  for (let i = 0; i < 6; i++) escada += `<rect x="${20 * G}" y="${4 * G + i * 23}" width="${G * 2 - 10}" height="20" fill="rgb(${120 - i * 12},${115 - i * 12},${105 - i * 12})"/>`;
  const tochas = [[2.2, 2.2], [7.8, 2.2], [12.2, 1.2], [18.8, 1.2], [2.2, 13.8], [21.8, 9.2]].map(([x, y]) => vela(x * G, y * G)).join('');
  return `<defs>${SOMBRA}${PEDRA}${BRILHO}${ruido('escuro', 0.02, 4, [0, 0, 0], 1.4, 0.4)}</defs>
<rect width="${W}" height="${H}" fill="#14120f"/>${paredes}${chao}${camada('escuro', 0.55)}${escada}
<g filter="url(#sombra)">${pilares}${entulho}${bau}</g>${portas}${tochas}`;
};

const caverna: Desenho = (r) => {
  const trilha: [number, number][] = [[1, 8], [4, 6], [7, 7.5], [10, 5], [13, 6], [16, 9], [19, 8], [22, 6], [21, 11], [17, 12.5], [12, 11], [8, 12], [4, 11.5]];
  let chao = '';
  for (let i = 0; i < trilha.length - 1; i++) {
    const [x0, y0] = trilha[i], [x1, y1] = trilha[i + 1];
    for (let t = 0; t <= 1; t += 0.12) chao += `<circle cx="${n((x0 + (x1 - x0) * t) * G + entre(r, -20, 20))}" cy="${n((y0 + (y1 - y0) * t) * G + entre(r, -20, 20))}" r="${n(entre(r, 1.3, 2.1) * G)}"/>`;
  }
  let estalag = '', cristais = '';
  for (let i = 0; i < 30; i++) {
    const [x, y] = trilha[Math.floor(r() * trilha.length)];
    const ex = x * G + entre(r, -110, 110), ey = y * G + entre(r, -110, 110);
    if (((ex - 17 * G) / (2.8 * G)) ** 2 + ((ey - 11.4 * G) / (1.4 * G)) ** 2 < 1) continue; // fora do lago
    estalag += `<circle cx="${n(ex)}" cy="${n(ey)}" r="${n(entre(r, 7, 16))}" fill="url(#pedra)" stroke="#2a2622" stroke-width="2"/>`;
  }
  for (const [x, y] of [[10.3, 4.4], [19.5, 12.6], [3.4, 5.6]])
    for (let i = 0; i < 4; i++) {
      const cx = x * G + entre(r, -30, 30), cy = y * G + entre(r, -20, 20), a = entre(r, -40, 40);
      cristais += `<path d="M${n(cx)} ${n(cy - 24)}l10 18l-10 14l-10-14z" transform="rotate(${n(a)} ${n(cx)} ${n(cy)})" fill="#7fd6e8" stroke="#2c7d94" stroke-width="2" opacity="0.9"/>`;
    }
  const lago = `<ellipse cx="${17 * G}" cy="${11.4 * G}" rx="${2.6 * G}" ry="${1.2 * G}" fill="url(#poca)" stroke="#173f57" stroke-width="5"/><ellipse cx="${16.6 * G}" cy="${11.1 * G}" rx="${1.2 * G}" ry="${0.35 * G}" fill="#5fb2cf" opacity="0.35"/>`;
  return `<defs>${SOMBRA}${PEDRA}${POCA}<clipPath id="gruta">${chao}</clipPath>${ruido('rocha', 0.012, 4, [58, 52, 46], 1.0, 0.42, 9)}${ruido('poeira', 0.5, 2, [20, 16, 12], 1.2, 0.4, 4)}${ruido('limo', 0.04, 3, [60, 80, 50], 1.4, 0.62, 6)}</defs>
<rect width="${W}" height="${H}" fill="#1c1916"/>${camada('rocha')}
<g fill="#2a2622" transform="translate(6 8)">${chao}</g><g fill="#6e6457">${chao}</g>${camada('poeira', 0.6, 'gruta')}${camada('limo', 0.5, 'gruta')}
${lago}<g filter="url(#sombra)">${estalag}</g>${cristais}`;
};

const cripta: Desenho = (r) => {
  let tumulos = '';
  for (const [x, y] of [[3, 3], [3, 7], [3, 11], [19, 3], [19, 7], [19, 11]]) {
    tumulos += `<rect x="${x * G + 6}" y="${y * G + 10}" width="${2 * G - 12}" height="${G * 1.2}" rx="6" fill="#77736b" stroke="#2e2b27" stroke-width="4"/><rect x="${x * G + 18}" y="${y * G + 22}" width="${2 * G - 36}" height="${G * 1.2 - 24}" rx="4" fill="#8c877e"/><path d="M${x * G + G} ${y * G + 30}v${G * 0.6}M${x * G + G - 14} ${y * G + 44}h28" stroke="#5c5850" stroke-width="5"/>`;
  }
  let pilares = '';
  for (const x of [7, 17]) for (const y of [3, 6.5, 10, 13]) pilares += `<circle cx="${x * G}" cy="${y * G}" r="28" fill="url(#pedra)" stroke="#2e2b27" stroke-width="4"/>`;
  const altar = `<rect x="${10.5 * G}" y="${2 * G}" width="${3 * G}" height="${1.4 * G}" rx="6" fill="#5c5850" stroke="#2e2b27" stroke-width="4"/><rect x="${10.5 * G + 12}" y="${2 * G + 12}" width="${3 * G - 24}" height="${1.4 * G - 24}" fill="#3a1f2a"/><circle cx="${12 * G}" cy="${2.7 * G}" r="14" fill="#9b2c2c"/>`;
  const tapete = `<rect x="${11 * G}" y="${3.6 * G}" width="${2 * G}" height="${11.4 * G}" fill="#4a1f24" stroke="#b08a3a" stroke-width="4"/>`;
  const velas = [[10.3, 2.2], [13.7, 2.2], [10.3, 3.5], [13.7, 3.5], [6, 1.4], [18, 1.4], [6, 14.6], [18, 14.6]].map(([x, y]) => vela(x * G, y * G)).join('');
  let ossos = '';
  for (let i = 0; i < 8; i++) {
    const x = entre(r, 8, 16) * G, y = entre(r, 5, 14) * G, a = entre(r, 0, 180);
    if (x > 10.8 * G && x < 13.2 * G) continue;
    ossos += `<g transform="rotate(${n(a)} ${n(x)} ${n(y)})"><rect x="${n(x - 16)}" y="${n(y - 3)}" width="32" height="6" fill="#e3dcc8"/><circle cx="${n(x - 16)}" cy="${n(y - 4)}" r="4" fill="#e3dcc8"/><circle cx="${n(x - 16)}" cy="${n(y + 4)}" r="4" fill="#e3dcc8"/><circle cx="${n(x + 16)}" cy="${n(y - 4)}" r="4" fill="#e3dcc8"/><circle cx="${n(x + 16)}" cy="${n(y + 4)}" r="4" fill="#e3dcc8"/></g>`;
  }
  let teias = '';
  for (const [x, y, s] of [[G, G, 1], [W - G, G, -1]]) teias += `<path d="M${x} ${y}l${s * 90} 0M${x} ${y}l0 90M${x} ${y}l${s * 70} 70M${x + s * 30} ${y}q${s * 2} 28 ${-s * 30} 30M${x + s * 60} ${y}q${s * 4} 56 ${-s * 60} 60" stroke="#d8d4cc" stroke-width="1.5" fill="none" opacity="0.6"/>`;
  return `<defs>${SOMBRA}${PEDRA}${BRILHO}${ruido('escuro', 0.02, 4, [0, 0, 0], 1.4, 0.4)}${ruido('musgo', 0.03, 3, [50, 70, 45], 1.3, 0.62, 8)}</defs>
<rect width="${W}" height="${H}" fill="#1a1816"/>${lajes(r, G, G, COLS - 2, ROWS - 2, [78, 76, 72])}${camada('musgo', 0.6)}${camada('escuro', 0.6)}${tapete}
<g filter="url(#sombra)">${tumulos}${pilares}${altar}</g>${ossos}${teias}${velas}`;
};

const acampamento: Desenho = (r) => {
  const tenda = (x: number, y: number, cor: string, escura: string, giro: number) =>
    `<g transform="rotate(${giro} ${x} ${y})"><rect x="${x - 70}" y="${y - 50}" width="140" height="100" rx="6" fill="${cor}" stroke="${escura}" stroke-width="4"/><path d="M${x - 70} ${y}H${x + 70}" stroke="${escura}" stroke-width="5"/><path d="M${x - 70} ${y - 50}L${x - 30} ${y}L${x - 70} ${y + 50}" fill="${escura}" opacity="0.35"/></g>`;
  const tendas = tenda(8 * G, 5 * G, '#b59a64', '#5f4a26', -15) + tenda(16 * G, 4.6 * G, '#8a3d32', '#4a1d17', 12) + tenda(15.5 * G, 11.5 * G, '#5d6f8a', '#2c3647', -8) + tenda(7.5 * G, 11.5 * G, '#b59a64', '#5f4a26', 20);
  const sacos = [[10, 7.3, 30], [14, 7, -25], [10.3, 10, -40], [13.6, 10.2, 35]]
    .map(([x, y, a]) => `<rect x="${x * G - 20}" y="${y * G - 40}" width="40" height="80" rx="16" transform="rotate(${a} ${x * G} ${y * G})" fill="#6f7d4d" stroke="#343c22" stroke-width="3"/>`)
    .join('');
  let arvores = '';
  for (let i = 0; i < 40; i++) {
    const x = entre(r, -30, W + 30), y = entre(r, -30, H + 30);
    const dx = (x - 12 * G) / (8.5 * G), dy = (y - 8 * G) / (6 * G);
    if (dx * dx + dy * dy < 1) continue;
    arvores += arvore(r, x, y, entre(r, 55, 90), r() < 0.5 ? 'copa' : 'copa2');
  }
  const lenha = `<g transform="translate(${19 * G} ${8 * G})"><rect x="-40" y="-14" width="80" height="12" rx="6" fill="#6b4421"/><rect x="-36" y="0" width="80" height="12" rx="6" fill="#7a4e26"/><rect x="-30" y="-28" width="76" height="12" rx="6" fill="#5a3518"/></g>`;
  return `<defs>${defsGrama(31)}${SOMBRA}${COPA}${COPA2}${PEDRA}${BRILHO}</defs>${grama(31)}
<ellipse cx="${12 * G}" cy="${8 * G}" rx="${7 * G}" ry="${5 * G}" fill="#7d6a41" opacity="0.45"/>
<g filter="url(#sombra)">${tendas}${sacos}${lenha}${caixa(4 * G, 8 * G)}${barril(4.8 * G, 9 * G, 22)}${arvores}</g>${fogueira(12 * G, 8 * G)}`;
};

const rio: Desenho = (r) => {
  const margem = (dx: number) => `M ${10 * G + dx} -40 C ${13 * G + dx} ${4 * G}, ${8 * G + dx} ${9 * G}, ${11 * G + dx} ${H + 40}`;
  const leito = `${margem(0)} L ${14 * G} ${H + 40} C ${11 * G} ${9 * G}, ${16 * G} ${4 * G}, ${13 * G} -40 Z`;
  let ondas = '';
  for (let i = 0; i < 40; i++) {
    const y = entre(r, 0, H), x = 12 * G + Math.sin(y / 260) * 70 + entre(r, -60, 60);
    ondas += `<path d="M${n(x - 18)} ${n(y)}q9 -6 18 0t18 0" stroke="#9fd3e6" stroke-width="2.5" fill="none" opacity="0.55"/>`;
  }
  const by = 7 * G;
  let ponte = `<rect x="${8.5 * G}" y="${by}" width="${7 * G}" height="${2 * G}" fill="#7a4e26" stroke="#3b2410" stroke-width="5"/>`;
  for (let i = 1; i < 14; i++) ponte += `<path d="M${8.5 * G + i * 35} ${by}V${by + 2 * G}" stroke="#4a2e12" stroke-width="2.5"/>`;
  ponte += `<path d="M${8.5 * G} ${by + 6}H${15.5 * G}M${8.5 * G} ${by + 2 * G - 6}H${15.5 * G}" stroke="#3b2410" stroke-width="9"/>`;
  let juncos = '', arvores = '', pedras = '';
  for (let i = 0; i < 60; i++) {
    const y = entre(r, 0, H), lado = r() < 0.5 ? -1 : 1, x = 12 * G + Math.sin(y / 260) * 70 + lado * entre(r, 105, 150);
    if (y > by - 20 && y < by + 2 * G + 20) continue;
    juncos += `<path d="M${n(x)} ${n(y)}l${n(entre(r, -6, 6))} -18M${n(x + 4)} ${n(y)}l${n(entre(r, -6, 6))} -14" stroke="#3d5e23" stroke-width="3"/>`;
  }
  for (let i = 0; i < 30; i++) {
    const x = r() < 0.5 ? entre(r, -30, 7 * G) : entre(r, 17 * G, W + 30), y = entre(r, -30, H + 30);
    if (y > by - 60 && y < by + 2 * G + 60) continue;
    arvores += arvore(r, x, y, entre(r, 50, 85), r() < 0.5 ? 'copa' : 'copa2');
  }
  for (let i = 0; i < 10; i++) pedras += rocha(r, 12 * G + entre(r, -90, 90), entre(r, 0, H), entre(r, 10, 22));
  const trilha = `<path d="M-40 ${by + G}H${W + 40}" stroke="#8b6a3f" stroke-width="${1.4 * G}" opacity="0.85"/>`;
  return `<defs>${defsGrama(41)}${SOMBRA}${COPA}${COPA2}${PEDRA}${AGUA}</defs>${grama(41)}${trilha}
<path d="${leito}" fill="#6d5230" transform="translate(0 0) scale(1)" stroke="#6d5230" stroke-width="40"/><path d="${leito}" fill="url(#agua)"/>${ondas}
<g filter="url(#sombra)">${pedras}</g>${juncos}<g filter="url(#sombra)">${ponte}${arvores}</g>`;
};

export const CENARIOS_PADRAO: CenarioPadrao[] = [
  { chave: 'taverna', nome: 'Taverna', ico: '🍺', desenho: taverna },
  { chave: 'floresta', nome: 'Clareira na floresta', ico: '🌲', desenho: floresta },
  { chave: 'estrada', nome: 'Encruzilhada', ico: '🛤️', desenho: estrada },
  { chave: 'acampamento', nome: 'Acampamento', ico: '🏕️', desenho: acampamento },
  { chave: 'rio', nome: 'Rio com ponte', ico: '🌉', desenho: rio },
  { chave: 'masmorra', nome: 'Masmorra', ico: '🗝️', desenho: masmorra },
  { chave: 'caverna', nome: 'Caverna', ico: '🦇', desenho: caverna },
  { chave: 'cripta', nome: 'Cripta', ico: '⚰️', desenho: cripta },
];

export const cenarioPadrao = (chave: string) => CENARIOS_PADRAO.find((c) => c.chave === chave);

/** SVG do cenário. `largura` menor que o tamanho real faz a miniatura (o desenho é o mesmo, só reduzido). */
export function svgDoCenario(c: CenarioPadrao, largura = W) {
  const semente = [...c.chave].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const altura = Math.round((largura * H) / W);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${W} ${H}">${c.desenho(sorteio(semente))}</svg>`;
}

export const TAMANHO_PADRAO = { largura: W, altura: H, grade: G };
