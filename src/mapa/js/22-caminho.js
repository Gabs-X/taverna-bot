// ======================================================================
// Caminho do arraste: enquanto você puxa uma peça pelo mapa, uma linha sai
// da casa de onde ela partiu até onde vai cair, contando as casas como no
// D&D 3.5 (diagonais alternam 1 e 2: 1-2-1-2…). Não trava nada: passou do
// deslocamento da ficha, a parte de sobra fica vermelha, e o rótulo mostra
// quanto andou e quanto podia.
// ======================================================================

const METROS_POR_CASA = 1.5;

/** Deslocamento em metros: da ficha (com armadura, carga e efeitos) ou das notas do monstro ("Desloc. 9 m"). */
function deslocamentoDaPeca(p) {
  if (!estado || estado.campanha.sistema !== 'dnd') return null;
  try { if (p.ficha && p.tipo === 'jogador') return fichaCalculadaDnd(p).calc.desloc || 9; } catch { /* ficha incompleta: cai no padrão */ }
  const cr = p.criaturaId && estado.biblioteca ? estado.biblioteca.find((c) => c.id === p.criaturaId) : null;
  const m = /Desloc\.?\s*(\d+(?:[.,]\d+)?)\s*m/i.exec((cr && cr.notas) || '');
  return m ? Number(m[1].replace(',', '.')) : 9;
}

/** As casas do caminho, uma a uma: primeiro as diagonais, depois o trecho reto (o mais curto pela regra do 3.5). */
function passosDoCaminho(dc, dr) {
  const sx = Math.sign(dc), sy = Math.sign(dr), ac = Math.abs(dc), ar = Math.abs(dr), diag = Math.min(ac, ar), passos = [];
  let c = 0, r = 0, custo = 0, diagonais = 0;
  for (let i = 0; i < diag; i++) { c += sx; r += sy; diagonais++; custo += diagonais % 2 === 0 ? 2 : 1; passos.push({ c, r, custo }); }
  for (let i = 0; i < Math.max(ac, ar) - diag; i++) { if (ac > ar) c += sx; else r += sy; custo += 1; passos.push({ c, r, custo }); }
  return passos;
}

function pintarCaminho(a, px, grade) {
  const p = a.peca, o = a.origem;
  const c0 = Math.floor(o.x / grade), r0 = Math.floor(o.y / grade), c1 = Math.floor(p.x / grade), r1 = Math.floor(p.y / grade);
  if (c0 === c1 && r0 === r1) return;
  const passos = passosDoCaminho(c1 - c0, r1 - r0), centro = (c, r) => [(c0 + c + 0.5) * grade, (r0 + r + 0.5) * grade];
  const metros = deslocamentoDaPeca(p), limite = metros == null ? Infinity : Math.floor(metros / METROS_POR_CASA + 1e-6);
  const total = passos[passos.length - 1].custo;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Casa de partida marcada no chão.
  const [ox, oy] = centro(0, 0);
  ctx.beginPath(); ctx.arc(ox, oy, grade * 0.18, 0, Math.PI * 2); ctx.fillStyle = 'rgba(240,195,90,.85)'; ctx.fill();
  ctx.lineWidth = 2 * px; ctx.strokeStyle = 'rgba(40,24,10,.8)'; ctx.stroke();
  // Trecho a trecho: dourado dentro do deslocamento, vermelho depois dele.
  let [x, y] = [ox, oy];
  for (const s of passos) {
    const [nx, ny] = centro(s.c, s.r), passou = s.custo > limite;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny);
    ctx.lineWidth = 7 * px; ctx.strokeStyle = 'rgba(20,12,6,.55)'; ctx.stroke();
    ctx.lineWidth = 4 * px; ctx.strokeStyle = passou ? '#e0442e' : '#f0c35a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(nx, ny, 3.2 * px, 0, Math.PI * 2); ctx.fillStyle = passou ? '#e0442e' : '#f0c35a'; ctx.fill();
    [x, y] = [nx, ny];
  }
  // Casa de chegada: contorno da casa, vermelho se passou.
  const [fx, fy] = centro(passos[passos.length - 1].c, passos[passos.length - 1].r), estourou = total > limite;
  ctx.lineWidth = 2.5 * px; ctx.strokeStyle = estourou ? '#e0442e' : '#f0c35a'; ctx.setLineDash([6 * px, 4 * px]);
  ctx.strokeRect(fx - grade / 2 + 2 * px, fy - grade / 2 + 2 * px, grade - 4 * px, grade - 4 * px); ctx.setLineDash([]);
  // Rótulo: casas e metros (e o limite, quando há).
  const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  const texto = `${total} casa${total === 1 ? '' : 's'} · ${fmt(total * METROS_POR_CASA)} m` + (metros != null ? ` / ${fmt(metros)} m` : '');
  const fs = 13 * px; ctx.font = `700 ${fs}px ${FONTE_TITULO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(texto).width + 16 * px, h = 22 * px, lx = fx, ly = fy - grade * 0.5 - (estourou ? 36 : 20) * px; // acima da peça (embaixo fica o nome dela)
  ctx.fillStyle = estourou ? 'rgba(120,22,14,.92)' : 'rgba(30,18,8,.9)'; ctx.strokeStyle = estourou ? '#e0442e' : '#f0c35a'; ctx.lineWidth = 1.5 * px;
  ctx.beginPath(); ctx.roundRect(lx - w / 2, ly - h / 2, w, h, 6 * px); ctx.fill(); ctx.stroke();
  ctx.fillStyle = estourou ? '#ffd9cf' : '#fbe7b5'; ctx.fillText(texto, lx, ly + 1 * px);
  if (estourou) { const dupla = total <= limite * 2; ctx.font = `600 ${11 * px}px ${FONTE_TITULO}`; ctx.fillStyle = '#ffd9cf'; ctx.strokeStyle = 'rgba(20,12,6,.85)'; ctx.lineWidth = 3 * px; const t2 = dupla ? 'movimento duplo' : 'além do movimento duplo'; ctx.strokeText(t2, lx, ly + h * 0.95); ctx.fillText(t2, lx, ly + h * 0.95); }
  ctx.restore();
}
