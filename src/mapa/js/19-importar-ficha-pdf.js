// ======================================================================
// Importar a ficha de D&D 3.5 de um PDF preenchível (a "Planilha de Personagem" oficial em português).
// Lê os campos do formulário com o pdf.js (o mesmo do livro de regras), preenche a ficha guiada e
// acerta PV, CA, resistências e iniciativa para baterem com o papel, mostrando o que foi ajustado.
// Nada é salvo sozinho: a pessoa confere e clica em Salvar.
// ======================================================================

const normPdf = (t) => chaveClasse(t).replace(/[^a-z0-9]+/g, ' ').trim();
const numPdf = (v) => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(v ?? '')); return m ? Number(m[0].replace(',', '.')) : null; };

async function camposDoPdf(arquivo) {
  const pdfjs = await import(PDFJS + 'pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
  const brutos = (await doc.getFieldObjects()) || {};
  const campos = {};
  for (const [nome, lista] of Object.entries(brutos)) {
    const v = (lista || []).map((x) => x.value).find((x) => x !== undefined && x !== null && x !== '' && x !== 'Off');
    if (v !== undefined) campos[nome.trim()] = typeof v === 'string' ? v.trim() : v;
  }
  doc.destroy();
  return campos;
}

const CLASSE_PDF = { barbaro: 'barbaro', bardo: 'bardo', clerigo: 'clerigo', druida: 'druida', feiticeiro: 'feiticeiro', guerreiro: 'guerreiro', ladino: 'ladino', mago: 'mago', monge: 'monge', paladino: 'paladino', ranger: 'ranger', patrulheiro: 'ranger' };
const RACA_PDF = { humano: 'humano', anao: 'anao', elfo: 'elfo', gnomo: 'gnomo', 'meio elfo': 'meioelfo', meioelfo: 'meioelfo', 'meio orc': 'meioorc', meioorc: 'meioorc', halfling: 'halfling', hobbit: 'halfling' };
// Nomes da planilha que não são iguais aos do livro.
const PERICIA_PDF = { 'arte de fuga': 'arte-da-fuga', disfarce: 'disfarces', intimidar: 'intimidacao', 'usar intrumento magico': 'usar-instrumento-magico', 'abrir fechadura': 'abrir-fechaduras', 'atuacao 1': 'atuacao', 'oficios 1': 'oficios', 'profissao 1': 'profissao' };
const ARMADURA_PDF = [[/acolchoad/, 'acolchoada'], [/couro batido/, 'couro-batido'], [/couro/, 'couro'], [/camisao/, 'camisao'], [/pele/, 'peles'], [/brunea/, 'brunea'], [/cota de malha|cota malha/, 'cota-malha'], [/peitoral/, 'peitoral'], [/talas/, 'talas'], [/loriga|segmentad/, 'loriga'], [/meia armadura/, 'meia-armadura'], [/batalha|placas/, 'batalha']];
const ESCUDO_PDF = [[/broquel/, 'broquel'], [/corpo|torre/, 'torre'], [/pesado|grande/, 'pesado'], [/leve|pequeno/, 'leve']];

/** "Machado Grande +3" → { arma: 'machado-grande', bonus: 3 }; sem arma conhecida → null. */
function armaDoTexto(texto) {
  const t = normPdf(texto);
  let melhor = null;
  for (const a of ARMAS_DND) { const n = normPdf(a.nome); if ((` ${t} `).includes(` ${n} `) && (!melhor || n.length > normPdf(melhor.nome).length)) melhor = a; }
  if (!melhor) return null;
  // +1 a +5 logo depois do nome, sem "/" (que seria a sequência de ataques), é o bônus mágico.
  const m = /(?<![\/\d]\s*)\+\s*([1-5])(?!\s*\/|\d)/.exec(String(texto));
  return { arma: melhor.id, bonus: m ? Number(m[1]) : 0 };
}

async function importarFichaPdf(arquivo) {
  if (!arquivo) return;
  aviso('📄 Lendo a ficha…', '', 1500);
  let f;
  try { f = await camposDoPdf(arquivo); } catch (e) { return aviso('Não consegui ler esse PDF: ' + (e.message || e), 'erro', 5000); }
  if (!Object.keys(f).length) return aviso('Esse PDF não tem campos preenchíveis. Use a planilha oficial preenchida no computador (não escaneada).', 'erro', 6000);
  await carregarRegrasDnd();
  const g = guiaDnd, rel = [], avisos = [];
  const v = (k) => (f[k] === undefined ? '' : String(f[k]));

  // Quem é
  if (v('Nome do Personagem')) g.nome = v('Nome do Personagem').slice(0, 60);
  const nivel = numPdf(v('Nível')); if (nivel) g.nivel = Math.max(1, Math.min(20, nivel));
  const classeTxt = normPdf(v('Classe'));
  const classe = Object.entries(CLASSE_PDF).find(([k]) => classeTxt.includes(k));
  if (classe) g.classe = classe[1]; else if (classeTxt) avisos.push(`Classe "${v('Classe')}" não reconhecida: escolha no passo Classe (multiclasse: use o formulário à mão).`);
  if (classe && /\/|\d.*[a-z]{4}.*\d/.test(v('Classe'))) avisos.push('Parece multiclasse: usei só a primeira classe.');
  const racaTxt = normPdf(v('Raça'));
  const raca = Object.entries(RACA_PDF).sort((a, b) => b[0].length - a[0].length).find(([k]) => racaTxt.includes(k));
  if (raca) g.raca = raca[1]; else if (racaTxt) avisos.push(`Raça "${v('Raça')}" não reconhecida: escolha no passo Raça.`);
  const I = g.identidade;
  for (const [k, campo] of [['jogador', 'Jogador'], ['divindade', 'Divindade'], ['idade', 'Idade'], ['sexo', 'Sexo'], ['altura', 'Altura'], ['peso', 'Peso'], ['olhos', 'Olhos'], ['cabelo', 'Cabelos'], ['pele', 'Pele']]) if (v(campo)) I[k] = v(campo).slice(0, 40);
  const tend = normPdf(v('Tendência')).replace(/\blegal\b|\bleal\b/, 'leal').replace(/\bcaot\w*/, 'caotico');
  const achada = TENDENCIAS.find((t) => { const n = normPdf(t); return n === tend || (tend && n.split(' ').every((p) => p === 'e' || tend.includes(p.slice(0, 4)))); });
  if (achada) I.tendencia = achada; else if (v('Tendência')) I.tendencia = v('Tendência').slice(0, 40);
  const idiomas = Object.keys(f).filter((k) => /^Idiomas\d+$/.test(k)).sort().map((k) => v(k)).filter(Boolean);
  if (idiomas.length) I.idiomas = idiomas.map((x) => x[0].toUpperCase() + x.slice(1)).join(', ');

  // Atributos: os valores da ficha já vêm com raça, aumentos e itens.
  const atr = { forca: 'For', destreza: 'Des', constituicao: 'Con', inteligencia: 'Int', sabedoria: 'Sab', carisma: 'Car' };
  const valores = Object.fromEntries(Object.entries(atr).map(([a, k]) => [a, numPdf(v(k))]));
  if (Object.values(valores).every((x) => x !== null)) { g.metodo = 'valores'; g.base = valores; g.aumentos = {}; rel.push('Atributos: ' + Object.entries(valores).map(([a, x]) => `${abreviarAtr(a)} ${x}`).join(', ')); }
  else avisos.push('Faltou algum atributo na ficha: confira o passo Atributos.');

  // Armadura e escudo (algumas fichas trocam os dois campos de lugar)
  let armTxt = normPdf(v('Armadura')), escTxt = normPdf(v('Escudo'));
  if (/escudo|broquel/.test(armTxt) && !/escudo|broquel/.test(escTxt)) [armTxt, escTxt] = [escTxt, armTxt];
  const arm = ARMADURA_PDF.find(([re]) => re.test(armTxt)); g.armadura = arm ? arm[1] : 'nenhuma';
  const esc = ESCUDO_PDF.find(([re]) => re.test(escTxt)); g.escudo = escTxt && /escudo|broquel/.test(escTxt) && esc ? esc[1] : 'nenhum';
  if (armTxt && !arm) avisos.push(`Armadura "${v('Armadura')}" não reconhecida: o bônus entrou como CA extra.`);
  g.caExtra.natural = numPdf(v('CA4')) || 0;
  g.caExtra.deflexao = numPdf(v('CA5')) || 0;

  // Armas e ataques naturais
  const armas = [];
  for (let i = 1; i <= 6; i++) {
    const nome = v('Ataque ' + i); if (!nome) continue;
    const obs = v(`Ataque ${i} Observações`), extra = /(\d+d\d+)\s*\(?\s*(fogo|frio|eletricidade|el[ée]trico|ácido|acido|sônico|sonico|sagrado|profano)\)?/i.exec(obs);
    const a = armaDoTexto(nome);
    if (a) armas.push({ arma: a.arma, bonus: a.bonus, obra: false, nome: '', notas: '', extra: extra ? `${extra[1]} ${extra[2].toLowerCase()}` : '' });
    else {
      const dano = /(\d+d\d+)/i.exec(obs + ' ' + v(`Ataque ${i} Dano`)), dec = /19-20|x3|x4/i.exec(obs + ' ' + v(`Ataque ${i} Crítico`));
      const nomeNat = nome.replace(/[+-]\s*\d+.*$/, '').trim();
      if (dano && /mordida|garra|chifre|cauda|pancada|ferr[aã]o|asa|natural/i.test(nomeNat)) armas.push({ arma: 'natural', nome: nomeNat.slice(0, 30), dano: dano[1].toLowerCase(), decisivo: dec ? (dec[0].toLowerCase() === '19-20' ? '19-20/x2' : dec[0].toLowerCase()) : 'x2', secundaria: false, bonus: 0, obra: false, extra: '', notas: '' });
      else avisos.push(`Ataque "${nome}" não reconhecido: adicione no passo Armadura e armas.`);
    }
  }
  if (armas.length) { g.armas = armas.slice(0, 10); rel.push('Armas: ' + armas.map((x) => x.arma === 'natural' ? x.nome : ARMA_DND.get(x.arma).nome + (x.bonus ? ' +' + x.bonus : '')).join(', ')); }

  // Talentos (os que pedem arma usam a primeira arma da ficha)
  const talentos = [], fora = [];
  for (const k of Object.keys(f).filter((k) => /^Talentos\d+$/.test(k)).sort((a, b) => numPdf(a) - numPdf(b))) {
    const nome = normPdf(v(k)); if (!nome) continue;
    const t = regrasDnd.talentos.find((x) => normPdf(x.nome) === nome) || regrasDnd.talentos.find((x) => normPdf(x.nome).startsWith(nome) || nome.startsWith(normPdf(x.nome)));
    if (!t) { fora.push(v(k)); continue; }
    const tipo = ESCOLHA_DO_TALENTO[t.id], primeira = armas.find((x) => x.arma !== 'natural');
    talentos.push({ id: t.id, escolha: tipo === 'arma' ? (primeira ? primeira.arma : '') : '' });
  }
  if (talentos.length) { g.talentos = talentos; rel.push('Talentos: ' + talentos.map((x) => regrasDnd.talentos.find((t) => t.id === x.id).nome).join(', ')); }
  if (fora.length) avisos.push('Talentos que não estão no Livro do Jogador (ficaram nas anotações): ' + fora.join(', '));

  // Perícias: a graduação; se a ficha deixou a coluna vazia, usa a coluna "outros".
  const pericias = {};
  for (const pr of regrasDnd.pericias) {
    const nomes = [pr.nome, ...Object.entries(PERICIA_PDF).filter(([, id]) => id === pr.id).map(([n]) => n)];
    for (const n of nomes) {
      const chave = Object.keys(f).find((k) => { const m = /^Perícia (.+?) (Grad|Outros)$/.exec(k); return m && normPdf(m[1]) === normPdf(n); });
      if (!chave) continue;
      const base = chave.replace(/ (Grad|Outros)$/, ''), grad = numPdf(v(base + ' Grad')) ?? numPdf(v(base + ' Outros'));
      if (grad > 0) pericias[pr.id] = Math.max(pericias[pr.id] || 0, grad);
    }
  }
  // Conhecimentos têm o nome escrito à mão: "Planos", "história"...
  for (let i = 1; i <= 5; i++) {
    const nome = normPdf(v(`Perícia Conhecimento ${i} Nome`)), grad = numPdf(v(`Perícia Conhecimento ${i} Grad`)) ?? numPdf(v(`Perícia Conhecimento ${i} Outros`));
    if (!nome || !(grad > 0)) continue;
    const pr = regrasDnd.pericias.find((x) => x.id.startsWith('conhecimento-') && normPdf(x.nome).includes(nome.split(' ')[0].slice(0, 5)));
    if (pr) pericias[pr.id] = grad; else avisos.push(`Conhecimento (${v(`Perícia Conhecimento ${i} Nome`)}) não reconhecido.`);
  }
  if (Object.keys(pericias).length) { g.pericias = pericias; rel.push(`Perícias: ${Object.keys(pericias).length} com graduação`); }

  // Itens, dinheiro, XP, RD, RM, habilidades
  const itens = Object.keys(f).filter((k) => /^Itens\d+$/.test(k)).sort((a, b) => numPdf(a) - numPdf(b)).map((k) => v(k)).filter(Boolean);
  if (itens.length) g.itens = itens.map((nome) => ({ nome: nome.slice(0, 60), qtd: 1, peso: 0 }));
  for (const [k, campo] of [['pc', 'Peças de Cobre'], ['pp', 'Peças de Prata'], ['po', 'Peças de Ouro'], ['pl', 'Peças de Platina']]) { const n = numPdf(v(campo)); if (n !== null) g.moedas[k] = Math.max(0, Math.floor(n)); }
  const xp = numPdf(v('XP Atual')) ?? numPdf(v('XP Atual0')); if (xp !== null) g.xp = xp;
  if (v('Redução de Dano')) g.rd = v('Redução de Dano').slice(0, 30);
  const rm = numPdf(v('Resistência à Magia')); if (rm) g.rm = rm;
  const habs = Object.keys(f).filter((k) => /^Habilidades\d+$/.test(k)).sort((a, b) => numPdf(a) - numPdf(b)).map((k) => v(k)).filter(Boolean);
  g.notas = [g.notas, habs.length ? 'Habilidades da ficha: ' + habs.join('; ') : '', fora.length ? 'Talentos de outros livros: ' + fora.join(', ') : ''].filter(Boolean).join('\n').slice(0, 2000);

  // Acerto final: a plataforma calcula; o que a ficha tem a mais (itens mágicos, regra da casa) vira ajuste.
  for (const k of ['pv', 'ca', 'res', 'fort', 'ref', 'von', 'ini', 'pericias', 'talentos']) g.extras[k] = 0;
  let c = calcularDnd(g);
  const gastos = custoPericias(g); if (c.pericias !== null && gastos > c.pericias) { g.extras.pericias = gastos - c.pericias; rel.push(`➕ ${g.extras.pericias} pontos de perícia extras (a ficha tem mais do que a regra dá)`); }
  if (g.talentos.length > c.talentos) { g.extras.talentos = g.talentos.length - c.talentos; rel.push(`➕ ${g.extras.talentos} talento(s) extra(s)`); }
  c = calcularDnd(g);
  const md = (a) => modDnd(c.atr[a] || 10), ajuste = (rot, campo, papel, nosso) => {
    if (papel === null || nosso === null || papel === nosso) return;
    // A mais no papel: item mágico ou regra da casa (vira ajuste). A menos: pode ser algo que a ficha esqueceu, então só avisa (PV rolados sempre valem).
    if (papel > nosso || campo === 'pv') { g.extras[campo] = (g.extras[campo] || 0) + (papel - nosso); rel.push(`${rot}: a ficha diz ${papel}, a conta dá ${nosso} → ajuste ${sinal(papel - nosso)}`); }
    else avisos.push(`${rot}: a ficha diz ${papel}, mas a conta dá ${nosso} (talento ou item que a ficha não somou?). Se o mestre quiser o valor do papel, ajuste no passo Quem é.`);
  };
  ajuste('PV', 'pv', numPdf(v('PV')), c.pv_max);
  ajuste('CA', 'ca', numPdf(v('CA')), c.ca);
  // Resistência no papel = base + atributo + mágico + outros (sem a coluna temporária, que é a Fúria ou uma magia).
  const resPapel = (nome, mod) => { const partes = [' Bônus Base', ' M ' + mod, ' Mágico', ' Outros'].map((s) => numPdf(v(nome + s))); return partes[0] === null ? numPdf(v(nome)) : partes.reduce((t, x) => t + (x || 0), 0); };
  const fort = resPapel('Fortitude', 'Con'), ref = resPapel('Reflexos', 'Des'), von = resPapel('Vontade', 'Sab');
  const dF = fort === null ? null : fort - (c.fort + md('constituicao')), dR = ref === null ? null : ref - (c.ref + md('destreza')), dV = von === null ? null : von - (c.von + md('sabedoria'));
  if (dF !== null && dF === dR && dR === dV && dF > 0) { g.extras.res = dF; rel.push(`Resistências: ${sinal(dF)} em todas (manto de resistência?)`); }
  else for (const [rot, campo, d] of [['Fortitude', 'fort', dF], ['Reflexos', 'ref', dR], ['Vontade', 'von', dV]]) { if (d > 0) { g.extras[campo] = d; rel.push(`${rot}: ajuste ${sinal(d)}`); } else if (d < 0) avisos.push(`${rot}: a ficha tem ${-d} a menos que a conta. Confira.`); }
  ajuste('Iniciativa', 'ini', numPdf(v('Iniciativa')), md('destreza') + c.ini_extra);
  // Ataques: não muda nada sozinho, só avisa a diferença (pode ser engano da ficha de papel).
  c = calcularDnd(g);
  for (let i = 1; i <= 6; i++) {
    const nome = v('Ataque ' + i), seq = /([+-]\d+)\s*\/\s*[+-]\d+/.exec(nome + ' ' + v(`Ataque ${i} Observações`)) || /[+-](\d{2,})/.exec(nome);
    const a = armaDoTexto(nome); if (!a || !seq) continue;
    const nosso = c.ataques.find((x) => x.id === a.arma), papel = Number(String(seq[1]).replace('+', ''));
    const danoPapel = /\d+d\d+\s*\+\s*(\d+)/.exec(v(`Ataque ${i} Observações`) || v(`Ataque ${i} Dano`));
    if (nosso && danoPapel && Number(danoPapel[1]) !== nosso.danoMod) avisos.push(`${ARMA_DND.get(a.arma).nome}: dano +${danoPapel[1]} no papel, ${sinal(nosso.danoMod)} na conta${nosso.duasMaos ? " (arma de duas mãos soma 1,5 × a Força)" : ""}.`);
    if (nosso && papel !== nosso.atq) avisos.push(`${ARMA_DND.get(a.arma).nome}: a ficha diz ${sinal(papel)}, a conta dá ${sinal(nosso.atq)}. Se for regra da casa, use o ajuste "atq" da arma.`);
  }
  g._relatorio = { rel, avisos };
  passoDnd = 0;
  desenharGuiaDnd();
  aviso('📄 Ficha importada! Confira cada passo e clique em 💾 Salvar personagem.', 'ok', 6000);
}

/** Caixa com o que a importação fez, no topo da ficha guiada. */
function relatorioImportacao(caixa) {
  const r = guiaDnd && guiaDnd._relatorio; if (!r) return;
  const box = el('div', 'relatorio-pdf');
  const fechar = el('button', 'btn sec', '✕'); fechar.type = 'button'; fechar.title = 'Fechar o relatório'; fechar.onclick = () => { guiaDnd._relatorio = null; desenharGuiaDnd(); };
  const cab = el('div', 'cab'); cab.append(el('b', '', r.titulo || '📄 Importado do PDF'), fechar);
  box.append(cab);
  const ul = el('ul'); for (const t of r.rel) ul.append(el('li', '', t)); box.append(ul);
  if (r.avisos.length) { const ua = el('ul', 'avisos'); for (const t of r.avisos) ua.append(el('li', '', '⚠️ ' + t)); box.append(ua); }
  caixa.append(box);
}
