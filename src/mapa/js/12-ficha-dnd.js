// ======================================================================
// Ficha guiada do D&D 3.5: raça, classe, atributos, equipamento e nível.
// Os números são do Livro do Jogador 3.5 (SRD): ajustes de raça, dado de vida, bônus base de ataque
// e resistências das classes, compra de pontos, armaduras e escudos.
// ======================================================================

const RACAS_DND = {
  humano: { nome: 'Humano', aj: {}, tam: 'Médio', desl: '9 m', desc: 'Versátil e ambicioso.', tracos: ['+1 talento no 1º nível', '+4 pontos de perícia no 1º nível e +1 por nível'] },
  anao: { nome: 'Anão', aj: { constituicao: 2, carisma: -2 }, tam: 'Médio', desl: '6 m', desc: 'Robusto, teimoso e leal.', tracos: ['Visão no escuro 18 m', '+2 nas resistências contra veneno e magias', 'Estabilidade (+4 contra ser derrubado)'] },
  elfo: { nome: 'Elfo', aj: { destreza: 2, constituicao: -2 }, tam: 'Médio', desl: '9 m', desc: 'Gracioso e de vida longa.', tracos: ['Visão na penumbra', 'Imune a sono mágico, +2 contra encantamentos', '+2 em Observar, Ouvir e Procurar'] },
  gnomo: { nome: 'Gnomo', aj: { constituicao: 2, forca: -2 }, tam: 'Pequeno', desl: '6 m', desc: 'Curioso, inventivo e brincalhão.', tracos: ['Pequeno: +1 na CA e no ataque', 'Visão na penumbra', '+2 contra ilusões'] },
  meioelfo: { nome: 'Meio-elfo', aj: {}, tam: 'Médio', desl: '9 m', desc: 'Entre dois mundos, à vontade nos dois.', tracos: ['Visão na penumbra', 'Imune a sono mágico', '+2 em Diplomacia e Obter Informação'] },
  meioorc: { nome: 'Meio-orc', aj: { forca: 2, inteligencia: -2, carisma: -2 }, tam: 'Médio', desl: '9 m', desc: 'Forte e temido.', tracos: ['Visão no escuro 18 m'] },
  halfling: { nome: 'Halfling', aj: { destreza: 2, forca: -2 }, tam: 'Pequeno', desl: '6 m', desc: 'Pequeno, sortudo e corajoso.', tracos: ['Pequeno: +1 na CA e no ataque', '+1 em todas as resistências', '+2 contra medo'] },
};
// bba: boa (= nível), média (3/4) ou ruim (1/2). boas: resistências boas. arm: armaduras que a classe sabe usar.
const CLASSES_DND = {
  barbaro: { nome: 'Bárbaro', dv: 12, bba: 'boa', boas: ['fort'], per: 4, arm: ['leve', 'media'], esc: true, desc: 'Fúria selvagem na linha de frente.' },
  bardo: { nome: 'Bardo', dv: 6, bba: 'media', boas: ['ref', 'von'], per: 6, arm: ['leve'], esc: true, desc: 'Música mágica, conhecimento e lábia.', magia: 'carisma' },
  clerigo: { nome: 'Clérigo', dv: 8, bba: 'media', boas: ['fort', 'von'], per: 2, arm: ['leve', 'media', 'pesada'], esc: true, desc: 'Servo divino que cura e expulsa mortos-vivos.', magia: 'sabedoria' },
  druida: { nome: 'Druida', dv: 8, bba: 'media', boas: ['fort', 'von'], per: 4, arm: ['leve', 'media'], esc: true, desc: 'Magia da natureza e forma selvagem (sem metal).', magia: 'sabedoria' },
  feiticeiro: { nome: 'Feiticeiro', dv: 4, bba: 'ruim', boas: ['von'], per: 2, arm: [], esc: false, desc: 'Magia arcana de nascença.', magia: 'carisma' },
  guerreiro: { nome: 'Guerreiro', dv: 10, bba: 'boa', boas: ['fort'], per: 2, arm: ['leve', 'media', 'pesada'], esc: true, desc: 'Mestre das armas e dos talentos de combate.' },
  ladino: { nome: 'Ladino', dv: 6, bba: 'media', boas: ['ref'], per: 8, arm: ['leve'], esc: false, desc: 'Ataque furtivo, armadilhas e perícias.' },
  mago: { nome: 'Mago', dv: 4, bba: 'ruim', boas: ['von'], per: 2, arm: [], esc: false, desc: 'Magia arcana estudada no grimório.', magia: 'inteligencia' },
  monge: { nome: 'Monge', dv: 8, bba: 'media', boas: ['fort', 'ref', 'von'], per: 4, arm: [], esc: false, desc: 'Artes marciais; soma a Sabedoria na CA sem armadura.' },
  paladino: { nome: 'Paladino', dv: 10, bba: 'boa', boas: ['fort'], per: 2, arm: ['leve', 'media', 'pesada'], esc: true, desc: 'Cavaleiro sagrado: cura pelas mãos e destrói o mal.', magia: 'sabedoria' },
  ranger: { nome: 'Ranger', dv: 8, bba: 'boa', boas: ['fort', 'ref'], per: 6, arm: ['leve'], esc: true, desc: 'Caçador da natureza com inimigo predileto.', magia: 'sabedoria' },
};
const ARMADURAS_DND = {
  nenhuma: { nome: 'Sem armadura', tipo: '', bonus: 0, maxDes: 99 },
  acolchoada: { nome: 'Acolchoada', tipo: 'leve', bonus: 1, maxDes: 8 },
  couro: { nome: 'Couro', tipo: 'leve', bonus: 2, maxDes: 6 },
  'couro-batido': { nome: 'Couro batido', tipo: 'leve', bonus: 3, maxDes: 5 },
  camisao: { nome: 'Camisão de cota de malha', tipo: 'leve', bonus: 4, maxDes: 4 },
  peles: { nome: 'Gibão de peles', tipo: 'media', bonus: 3, maxDes: 4 },
  brunea: { nome: 'Brunea', tipo: 'media', bonus: 4, maxDes: 3 },
  'cota-malha': { nome: 'Cota de malha', tipo: 'media', bonus: 5, maxDes: 2 },
  peitoral: { nome: 'Peitoral de aço', tipo: 'media', bonus: 5, maxDes: 3 },
  talas: { nome: 'Cota de talas', tipo: 'pesada', bonus: 6, maxDes: 0 },
  loriga: { nome: 'Loriga segmentada', tipo: 'pesada', bonus: 6, maxDes: 1 },
  'meia-armadura': { nome: 'Meia armadura', tipo: 'pesada', bonus: 7, maxDes: 0 },
  batalha: { nome: 'Armadura de batalha', tipo: 'pesada', bonus: 8, maxDes: 1 },
};
const ESCUDOS_DND = { nenhum: { nome: 'Sem escudo', bonus: 0 }, broquel: { nome: 'Broquel', bonus: 1 }, leve: { nome: 'Escudo leve', bonus: 1 }, pesado: { nome: 'Escudo pesado', bonus: 2 }, torre: { nome: 'Escudo de corpo', bonus: 4 } };
const NOME_TIPO_ARM = { leve: 'Leve', media: 'Média', pesada: 'Pesada' };
const DESC_ATRIBUTO = { forca: 'ataque e dano corpo a corpo', destreza: 'CA, Reflexos, ataque à distância', constituicao: 'PV e Fortitude', inteligencia: 'perícias e magia do mago', sabedoria: 'Vontade, Observar, magia divina', carisma: 'presença, bardo, feiticeiro' };
// Compra de pontos (Livro do Mestre): custo de cada valor, partindo de 8.
const CUSTO_PONTOS = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 6, 15: 8, 16: 10, 17: 13, 18: 16 };
const MATRIZ_PADRAO = [15, 14, 13, 12, 10, 8];
const CONJURADORES_DND = ['bardo', 'clerigo', 'druida', 'feiticeiro', 'mago', 'paladino', 'ranger'];
/** Passos da guia: Perícias sempre; Magias só para quem conjura. */
function passosDnd(g) {
  const p = [{ k: 'raca', nome: 'Raça', f: passoRacaDnd }, { k: 'classe', nome: 'Classe', f: passoClasseDnd }, { k: 'atributos', nome: 'Atributos', f: passoAtributosDnd },
    { k: 'equipamento', nome: 'Armadura e armas', f: passoEquipDnd }, { k: 'pericias', nome: 'Perícias', f: passoPericiasDnd }, { k: 'talentos', nome: 'Talentos', f: passoTalentosDnd }];
  if (CONJURADORES_DND.includes(g.classe)) p.push({ k: 'magias', nome: 'Magias', f: passoMagiasDnd });
  p.push({ k: 'itens', nome: 'Itens e dinheiro', f: passoItensDnd });
  p.push({ k: 'nome', nome: 'Quem é', f: passoNomeDnd });
  return p;
}
// Regras vindas do servidor: perícias (com as de classe), catálogo de magias do livro e tabelas de magias por dia.
let regrasDnd = null;
async function carregarRegrasDnd() {
  if (!regrasDnd) { regrasDnd = await pegar('dnd/regras'); regrasDnd.magiaPorId = new Map(regrasDnd.magias.map((m) => [m.id, m])); }
  return regrasDnd;
}
const bonusMagia = (valor, m) => { const mod = modDnd(valor); return m < 1 || mod < m ? 0 : Math.floor((mod - m) / 4) + 1; };
/** Magias por dia (com as adicionais do atributo) e conhecidas no nível. */
function tabelaMagiasDnd(classe, nivel, valorAtr) {
  const t = regrasDnd && regrasDnd.tabelas[classe]; if (!t) return null;
  const n = Math.max(1, Math.min(20, nivel)), base = t.base[n - 1];
  const porDia = base.map((v, m) => (v === null ? null : valorAtr < 10 + m ? 0 : v + bonusMagia(valorAtr, m)));
  let max = -1; base.forEach((v, m) => { if (v !== null) max = m; });
  return { porDia, conhecidas: t.conhecidas ? t.conhecidas[n - 1] : null, max };
}

const modDnd = (v) => Math.floor((Number(v) - 10) / 2);
const bbaDe = (tipo, n) => (tipo === 'boa' ? n : tipo === 'media' ? Math.floor((3 * n) / 4) : Math.floor(n / 2));
const resBase = (boa, n) => (boa ? 2 + Math.floor(n / 2) : Math.floor(n / 3));

let guiaDnd = null, passoDnd = 0;
function novoGuiaDnd(p) {
  const f = p && p.ficha;
  let s = {};
  try { s = f && f.guia ? JSON.parse(f.guia) : {}; } catch {}
  return {
    raca: s.raca || null, classe: s.classe || null,
    metodo: s.metodo || 'pontos', orcamento: s.orcamento || 25,
    base: s.base || (s.metodo === 'pontos' || !s.metodo ? Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, 8])) : {}),
    rolados: s.rolados || [],
    aumentos: s.aumentos || {},
    armadura: s.armadura || null, escudo: s.escudo || 'nenhum',
    extras: Object.assign({ pv: 0, ca: 0, res: 0, fort: 0, ref: 0, von: 0, ini: 0, pericias: 0, talentos: 0, iniAprimorada: false }, s.extras || {}),
    nome: (f && f.nome) || '', nivel: (f && f.nivel) || 1,
    pericias: Object.fromEntries(String((f && f.pericias) || '').split(',').filter(Boolean).map((i) => { const [id, n] = i.split(':'); return [id, Number(n) || 0]; })),
    dominios: Array.isArray(s.dominios) ? s.dominios.slice(0, 2) : [],
    conhecidas: null, // carregadas do grimório ao abrir
    ...detalhesDaFicha(f, s),
  };
}
/**
 * Ficha de D&D feita no formulário simples (sem guia): monta a guia com os valores prontos dos atributos,
 * a classe e a raça pelo nome, e o que a ficha tem a mais que a conta vira ajuste (como na importação do PDF).
 * null: classe que o criador guiado não conhece (multiclasse, classe de prestígio), segue no formulário simples.
 */
function guiaDaFichaSimples(p) {
  const f = p.ficha, g = novoGuiaDnd(p);
  g.classe = Object.keys(CLASSES_DND).find((k) => chaveClasse(CLASSES_DND[k].nome) === chaveClasse(f.classe)) || null;
  if (!g.classe) return null;
  g.raca = Object.keys(RACAS_DND).find((k) => chaveClasse(RACAS_DND[k].nome) === chaveClasse(f.raca)) || null;
  g.metodo = 'valores'; g.aumentos = {};
  g.base = Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, Number(f[a]) || 10]));
  g.armadura = 'nenhuma'; g.escudo = 'nenhum';
  const rel = ['Sua ficha foi feita no formulário simples e agora abriu no criador completo, com os números que ela já tinha. Confira os passos e clique em 💾 Salvar personagem.'], avisos = [];
  if (!g.raca && f.raca) avisos.push(`Raça "${f.raca}" não reconhecida: escolha no passo Raça.`);
  for (const k of ['pv', 'ca', 'res', 'fort', 'ref', 'von', 'ini', 'pericias', 'talentos']) g.extras[k] = 0;
  let c = calcularDnd(g);
  const gastos = custoPericias(g); if (c.pericias !== null && gastos > c.pericias) g.extras.pericias = gastos - c.pericias;
  if (g.talentos.length > c.talentos) g.extras.talentos = g.talentos.length - c.talentos;
  c = calcularDnd(g);
  const ajuste = (rot, campo, salvo, conta) => {
    if (!Number.isFinite(salvo) || conta === null || salvo === conta) return;
    if (salvo > conta || campo === 'pv') { g.extras[campo] = (g.extras[campo] || 0) + (salvo - conta); rel.push(`${rot}: a ficha tinha ${salvo}, a conta dá ${conta} → ajuste ${sinal(salvo - conta)}`); }
    else avisos.push(`${rot}: a ficha tinha ${salvo}, mas a conta dá ${conta}. Se o mestre quiser o valor antigo, ajuste no passo Quem é.`);
  };
  ajuste('PV', 'pv', Number(f.pv_max), c.pv_max);
  ajuste('CA (armadura, escudo e itens; se escolher a armadura no passo Armadura e armas, diminua este ajuste)', 'ca', Number(f.ca), c.ca);
  ajuste('Fortitude', 'fort', Number(f.fort), c.fort);
  ajuste('Reflexos', 'ref', Number(f.ref), c.ref);
  ajuste('Vontade', 'von', Number(f.von), c.von);
  ajuste('Iniciativa extra', 'ini', Number(f.ini_extra) || 0, c.ini_extra);
  g._relatorio = { titulo: '📜 Ficha convertida para o criador completo', rel, avisos };
  return g;
}
/** O resto da ficha (identidade, XP, moedas, armas, talentos, itens...), salvo em fichas.detalhes. */
function detalhesDaFicha(f, s) {
  let d = {};
  try { d = f && f.detalhes ? JSON.parse(f.detalhes) : {}; } catch {}
  const talentos = Array.isArray(d.talentos) ? d.talentos : [];
  // Fichas antigas marcavam Iniciativa Aprimorada numa caixinha: vira o talento.
  if (s.extras && s.extras.iniAprimorada && !talentos.some((t) => t.id === 'iniciativa-aprimorada')) talentos.push({ id: 'iniciativa-aprimorada', escolha: '' });
  return {
    identidade: Object.assign({ jogador: '', tendencia: '', divindade: '', idade: '', sexo: '', altura: '', peso: '', olhos: '', cabelo: '', pele: '', idiomas: '' }, d.identidade || {}),
    xp: Number(d.xp) || 0,
    moedas: Object.assign({ pc: 0, pp: 0, po: 0, pl: 0 }, d.moedas || {}),
    armas: Array.isArray(d.armas) ? d.armas : [],
    talentos,
    itens: Array.isArray(d.itens) ? d.itens : [],
    caExtra: Object.assign({ natural: 0, deflexao: 0 }, d.ca || {}),
    rd: d.rd || '', rm: Number(d.rm) || 0, naoLetal: Number(d.naoLetal) || 0, pvTemp: Number(d.pvTemp) || 0,
    habilidadesTexto: d.habilidades || '', notas: d.notas || '',
    usos: d.usos || {}, formas: Array.isArray(d.formas) ? d.formas : [],
  };
}
/** O que vai para fichas.detalhes (calc: a CA de toque e de surpreso, que o ataque no mapa usa). */
const detalhesParaSalvar = (g, calc) => ({
  identidade: g.identidade, xp: g.xp, moedas: g.moedas, armas: g.armas, talentos: g.talentos, itens: g.itens,
  ca: { natural: g.caExtra.natural, deflexao: g.caExtra.deflexao, outros: Number(g.extras.ca) || 0 }, rd: g.rd, rm: g.rm,
  naoLetal: g.naoLetal, pvTemp: g.pvTemp, habilidades: g.habilidadesTexto, notas: g.notas, usos: g.usos, formas: g.formas,
  calc: calc ? { toque: calc.caToque, surpresa: calc.caSurpresa } : undefined,
});
const temTalento = (g, id, escolha) => (g.talentos || []).filter((t) => t.id === id && (escolha === undefined || t.escolha === escolha)).length;
const ehDeClasse = (g, id) => !!(regrasDnd && g.classe && (regrasDnd.periciasDeClasse[g.classe] || []).includes(id));
const custoPericias = (g) => Object.entries(g.pericias).reduce((t, [id, n]) => t + (Number(n) || 0) * (ehDeClasse(g, id) ? 1 : 2), 0);
/** Magias conhecidas que a ficha pede (bardo, feiticeiro; o grimório do mago) e quantas faltam. */
function faltaMagiasDnd(g, calc) {
  if (!['bardo', 'feiticeiro', 'mago'].includes(g.classe) || !regrasDnd || !regrasDnd.temMagias) return { ok: true, texto: '' };
  const tb = tabelaMagiasDnd(g.classe, calc.nivel, calc.atr[regrasDnd.atributoMagia[g.classe]] || 10), ids = g.conhecidas || [];
  const nivelDe = (id) => ((regrasDnd.magiaPorId.get(id) || {}).classes || {})[g.classe];
  if (g.classe === 'mago') {
    const quer = Math.max(0, 3 + modDnd(calc.atr.inteligencia || 10)) + 2 * (calc.nivel - 1), tem = ids.filter((id) => nivelDe(id) > 0).length;
    return { ok: tem >= Math.min(quer, 1), texto: `Grimório: ${tem} de ${quer} magias` };
  }
  const faltam = tb.conhecidas.reduce((t, q, m) => t + Math.max(0, q - ids.filter((id) => nivelDe(id) === m).length), 0);
  return { ok: faltam === 0, texto: faltam ? `Faltam ${faltam} magias conhecidas` : 'Magias conhecidas' };
}
/** Tudo o que a ficha calcula a partir das escolhas. */
/** ef: soma dos efeitos ativos na peça (Fúria, magias, condições, forma), como vem de somarEfeitosDnd. */
function calcularDnd(g, ef) {
  ef = ef || {};
  const n = Math.max(1, Math.min(20, Number(g.nivel) || 1)), r = RACAS_DND[g.raca], cl = CLASSES_DND[g.classe];
  const arm = ARMADURAS_DND[g.armadura || 'nenhuma'], esc = ESCUDOS_DND[g.escudo || 'nenhum'];
  const atr = {}, atrSemEfeito = {};
  const prontos = g.metodo === 'valores'; // valores da ficha de papel: já com raça, aumentos e itens
  for (const a of ATRIBUTOS_DND) { atrSemEfeito[a] = prontos ? Number(g.base[a]) || 0 : (Number(g.base[a]) || 0) + ((r && r.aj[a]) || 0) + (Number(g.aumentos[a]) || 0); atr[a] = atrSemEfeito[a] + (Number(ef[a]) || 0); }
  const md = (a) => modDnd(atr[a] || 10);
  const pequeno = r && r.tam === 'Pequeno';
  const monge = g.classe === 'monge' && (g.armadura || 'nenhuma') === 'nenhuma' && (g.escudo || 'nenhum') === 'nenhum';
  const habilidades = cl ? habilidadesNoNivel(g.classe, n) : [];
  const tem = (k) => habilidades.some((h) => h.k === k);

  // Carga: armadura, escudo, armas e itens contra a Força (tabela 9-1).
  const armX = ARMADURA_EXTRA[g.armadura || 'nenhuma'] || ARMADURA_EXTRA.nenhuma, escX = ESCUDO_EXTRA[g.escudo || 'nenhum'] || ESCUDO_EXTRA.nenhum;
  const pesoArmas = (g.armas || []).reduce((t, x) => t + ((ARMA_DND.get(x.arma) || {}).peso || 0), 0);
  const pesoItens = (g.itens || []).reduce((t, i) => t + (Number(i.qtd) || 0) * (Number(i.peso) || 0), 0);
  const peso = Math.round(((SEM_PENALIDADE_EQUIP ? 0 : armX.peso + escX.peso + pesoArmas) + pesoItens) * 10) / 10;
  const limites = limitesDeCarga(atr.forca || 10, pequeno);
  const carga = peso <= limites[0] ? 'leve' : peso <= limites[1] ? 'media' : peso <= limites[2] ? 'pesada' : 'acima';
  const cargaLeve = SEM_DEBUFF_AUTOMATICO || carga === 'leve';
  const cargaDes = cargaLeve ? 99 : carga === 'media' ? 3 : 1, cargaPen = cargaLeve ? 0 : carga === 'media' ? -3 : -6;
  // Atordoado, cego, desprevenido...: perde o bônus de Destreza (a penalidade fica).
  const desNaCA = Math.min(md('destreza'), SEM_PENALIDADE_EQUIP ? 99 : arm.maxDes, cargaDes, ef.perdeDes && !SEM_DEBUFF_AUTOMATICO ? 0 : 99);
  const penalidade = Math.min(SEM_PENALIDADE_EQUIP ? 0 : armX.pen + escX.pen, cargaPen);

  // Classe de Armadura, com as partes (tabela 8-6).
  const partesCA = {
    armadura: arm.bonus, escudo: esc.bonus, destreza: desNaCA, tamanho: pequeno ? 1 : 0, natural: Number(g.caExtra && g.caExtra.natural) || 0,
    deflexao: Number(g.caExtra && g.caExtra.deflexao) || 0, monge: monge ? Math.max(0, md('sabedoria')) + Math.floor(n / 5) : 0, outros: Number(g.extras.ca) || 0,
    efeitos: Number(ef.ca) || 0,
  };
  const ca = 10 + Object.values(partesCA).reduce((t, v) => t + v, 0);
  const caToque = 10 + partesCA.destreza + partesCA.tamanho + partesCA.deflexao + partesCA.monge + partesCA.outros + partesCA.efeitos;
  // Surpreso perde a Destreza (quem tem Esquiva sobrenatural não perde).
  const caSurpresa = tem('esq') ? ca : ca - Math.max(0, partesCA.destreza);

  let pv = null;
  if (cl) { pv = Math.max(1, cl.dv + md('constituicao')); for (let i = 2; i <= n; i++) pv += Math.max(1, cl.dv / 2 + 1 + md('constituicao')); pv += (Number(g.extras.pv) || 0) + 3 * temTalento(g, 'vitalidade'); }
  const halfling = g.raca === 'halfling' ? 1 : 0;
  const graca = g.classe === 'paladino' && n >= 2 ? Math.max(0, md('carisma')) : 0;
  const porNivel = cl ? Math.max(1, cl.per + md('inteligencia')) + (g.raca === 'humano' ? 1 : 0) : 0;
  const bba = cl ? bbaDe(cl.bba, n) : null;

  // Deslocamento: armadura média/pesada ou carga média/pesada reduzem (anão não); bárbaro e monge somam.
  const base = parseFloat(String(r ? r.desl : '9').replace(',', '.')) || 9;
  const lento = ((!SEM_PENALIDADE_EQUIP && (arm.tipo === 'media' || arm.tipo === 'pesada')) || !cargaLeve) && g.raca !== 'anao';
  let desloc = lento ? (base >= 9 ? 6 : 4.5) : base;
  if (g.classe === 'barbaro' && (SEM_DEBUFF_AUTOMATICO || (arm.tipo !== 'pesada' && carga !== 'pesada' && carga !== 'acima'))) desloc += 3;
  if (monge && cargaLeve) desloc += 3 * Math.floor(n / 3);
  desloc += Number(ef.desloc) || 0;
  // PV a mais enquanto a Constituição está alta (Fúria, Vigor do Urso): 1 por nível a cada +1 no modificador.
  const pvEfeito = cl ? n * (md('constituicao') - modDnd(atrSemEfeito.constituicao || 10)) : 0;

  // Perícias: graduação + atributo + raça + talentos + penalidade de armadura.
  const pericias = {};
  for (const pr of (regrasDnd && regrasDnd.pericias) || []) {
    const grad = Number((g.pericias || {})[pr.id]) || 0;
    let t = grad + md(pr.atributo) + ((BONUS_PERICIA_RACA[g.raca] || {})[pr.id] || 0);
    for (const [tal, lista] of Object.entries(PERICIAS_DO_TALENTO)) if (lista.includes(pr.id)) t += 2 * Math.min(1, temTalento(g, tal));
    t += 3 * temTalento(g, 'foco-em-pericia', pr.id);
    if (PERICIAS_PENALIDADE.includes(pr.id)) t += penalidade * (pr.id === 'natacao' ? 2 : 1);
    t += Number(ef.pericias) || 0;
    pericias[pr.id] = { grad, total: t, usavel: !pr.treinada || grad > 0 };
  }

  // Ataques de cada arma (e o desarmado do monge).
  const armas = [...(g.armas || [])];
  if (g.classe === 'monge' && !armas.some((x) => x.arma === 'desarmado')) armas.unshift({ arma: 'desarmado', bonus: 0, obra: false, nome: '' });
  // Qualquer um pode lutar desarmado (1d3 não letal): fica por último, para quem não tem arma ou perdeu a dele.
  else if (!armas.some((x) => x.arma === 'desarmado')) armas.push({ arma: 'desarmado', bonus: 0, obra: false, nome: '' });
  const ataques = bba === null ? [] : armas.map((x) => ataqueDnd(g, x, { bba, md, pequeno, n, halfling, ef })).filter(Boolean);
  const res = (Number(ef.resistencias) || 0) + (Number(g.extras.res) || 0);
  const exR = (k) => Number(g.extras[k]) || 0;

  return {
    nivel: n, atr, ca, caToque, caSurpresa, partesCA, pv_max: pv, pvEfeito, bba,
    fort: cl ? resBase(cl.boas.includes('fort'), n) + halfling + 2 * Math.min(1, temTalento(g, 'fortitude-maior')) + graca + res + exR('fort') + (Number(ef.fort) || 0) : null,
    ref: cl ? resBase(cl.boas.includes('ref'), n) + halfling + 2 * Math.min(1, temTalento(g, 'reflexos-rapidos')) + graca + res + exR('ref') + (Number(ef.ref) || 0) : null,
    von: cl ? resBase(cl.boas.includes('von'), n) + halfling + 2 * Math.min(1, temTalento(g, 'vontade-de-ferro')) + graca + res + exR('von') + (Number(ef.von) || 0) : null,
    ini_extra: 4 * Math.min(1, temTalento(g, 'iniciativa-aprimorada')) + (Number(g.extras.ini) || 0),
    agarrar: bba === null ? null : bba + md('forca') + (pequeno ? -4 : 0) + 4 * Math.min(1, temTalento(g, 'agarrar-aprimorado')),
    pericias: cl ? porNivel * 4 + porNivel * (n - 1) + (Number(g.extras.pericias) || 0) : null, periciasTotais: pericias,
    talentos: 1 + Math.floor(n / 3) + (g.raca === 'humano' ? 1 : 0) + (g.classe === 'guerreiro' ? 1 + Math.floor(n / 2) : 0) + (g.classe === 'mago' ? Math.floor(n / 5) : 0) + (g.classe === 'monge' ? (n >= 6 ? 3 : n >= 2 ? 2 : 1) : 0) + (Number(g.extras.talentos) || 0),
    aumentos: Math.floor(n / 4), pequeno, monge, habilidades, ataques,
    peso, limites, carga, penalidade, falha: SEM_PENALIDADE_EQUIP ? 0 : armX.falha + escX.falha, desloc,
    xpProximo: n < 20 ? xpDoNivel(n + 1) : null,
    idiomasBonus: Math.max(0, md('inteligencia')),
    semProficiencia: !SEM_PENALIDADE_EQUIP && !!cl && ((arm.tipo && !cl.arm.includes(arm.tipo)) || ((g.escudo || 'nenhum') !== 'nenhum' && (!cl.esc || (g.escudo === 'torre' && g.classe !== 'guerreiro')))),
  };
}
/** Bônus de ataque (com os ataques extras do bônus base alto), dano e decisivo de uma arma. */
function ataqueDnd(g, x, { bba, md, pequeno, n, halfling, ef }) {
  ef = ef || {};
  if (x.arma === 'propria') return ataqueProprio(x, { bba, md, pequeno, ef });
  // Armas naturais (mordida, garra de licantropo ou de forma selvagem): dano e decisivo escritos na ficha.
  const a = x.arma === 'natural'
    ? { id: 'natural-' + chaveClasse(x.nome || 'ataque').replace(/\s+/g, '-'), nome: x.nome || 'Ataque natural', grupo: 'natural', uso: 'natural', danoP: x.dano || '1d4', danoM: x.dano || '1d4', decisivo: x.decisivo || 'x2', distancia: 0, peso: 0, tipo: 'Natural' + (x.secundaria ? ' (secundário)' : '') }
    : ARMA_DND.get(x.arma);
  if (!a) return null;
  const natural = a.grupo === 'natural';
  const perto = natural || corpoACorpo(a), arremesso = /arremesso/.test(a.uso) || a.uso === 'funda';
  const acuidade = perto && armaLeve(a) && temTalento(g, 'acuidade-com-arma') && md('destreza') > md('forca');
  const atrAtq = perto ? (acuidade ? md('destreza') : md('forca')) : md('destreza');
  const magia = Number(x.bonus) || 0;
  const sabe = natural || sabeUsarArma(g, a);
  const foco = Math.min(1, temTalento(g, 'foco-em-arma', a.id)) + Math.min(1, temTalento(g, 'foco-em-arma-maior', a.id));
  const atqEfeitos = (Number(ef.ataque) || 0) + (Number(perto ? ef.ataqueCorpo : ef.ataqueDist) || 0);
  // Ataque natural secundário: −5 no ataque e metade da Força no dano.
  const ajAtq = Number(x.atqExtra) || 0, ajDano = Number(x.danoExtra) || 0; // regra da casa, item, talento de outro livro
  const atq = ajAtq + bba + atrAtq + (pequeno ? 1 : 0) + (magia || (x.obra ? 1 : 0)) + foco + (sabe ? 0 : -4) + (halfling && arremesso ? 1 : 0) + atqEfeitos + (natural && x.secundaria ? -5 : 0);
  // Ataques extras: +6/+1, +11/+6/+1... (armas naturais atacam uma vez cada no ataque total).
  const seq = [atq]; if (!natural) for (let b = bba - 5; b > 0 && seq.length < 4; b -= 5) seq.push(atq - (bba - b));
  let dado = (pequeno ? a.danoP : a.danoM).split('/')[0];
  if (a.id === 'desarmado' && g.classe === 'monge') dado = danoMonge(n, pequeno);
  const forca = md('forca');
  let danoMod = 0;
  if (natural) danoMod = x.secundaria ? Math.floor(forca / 2) : forca;
  else if (perto || arremesso) danoMod = duasMaos(a) && forca > 0 ? Math.floor(forca * 1.5) : forca;
  else if (a.uso === 'arco') danoMod = Math.min(0, forca);
  danoMod += ajDano + magia + 2 * Math.min(1, temTalento(g, 'especializacao-em-arma', a.id)) + 2 * Math.min(1, temTalento(g, 'especializacao-em-arma-maior', a.id)) + (Number(ef.dano) || 0);
  const decisivo = temTalento(g, 'sucesso-decisivo-aprimorado', a.id) ? dobrarAmeaca(a.decisivo) : a.decisivo;
  return {
    id: a.id, nome: (x.nome || a.nome) + (magia ? ` +${magia}` : x.obra ? ' (obra-prima)' : ''), base: a, atq, sequencia: seq.map(sinal).join('/'), seqNumeros: seq,
    dano: dado === '—' ? '—' : dado + (danoMod ? sinal(danoMod) : '') + (x.extra ? ' + ' + x.extra : ''), dadoDano: dado, danoMod, extra: x.extra || '', decisivo, distancia: a.distancia, tipo: a.tipo, sabe, perto, natural, duasMaos: duasMaos(a), notas: x.notas || '',
  };
}
/** Atributo que a arma própria soma no ataque e no dano. */
const ATR_ARMA_PROPRIA = { forca: 'Força', destreza: 'Destreza', nenhum: 'nenhum' };
const DANO_ARMA_PROPRIA = { forca: 'Força', forca15: 'Força ×1,5 (duas mãos)', nenhum: 'nenhum' };
/**
 * Arma criada pelo jogador (nome, descrição, acerto, dano, decisivo, alcance): ataque = bônus base + atributo
 * escolhido + acerto da arma + efeitos; dano = dados da arma + atributo escolhido + bônus de dano.
 */
function ataqueProprio(x, { bba, md, pequeno, ef }) {
  const perto = !x.distancia;
  const atrAtq = x.atr === 'nenhum' ? 0 : md(x.atr === 'destreza' ? 'destreza' : x.atr === 'forca' ? 'forca' : perto ? 'forca' : 'destreza');
  const atqEfeitos = (Number(ef.ataque) || 0) + (Number(perto ? ef.ataqueCorpo : ef.ataqueDist) || 0);
  const atq = bba + atrAtq + (pequeno ? 1 : 0) + (Number(x.atqExtra) || 0) + atqEfeitos;
  const seq = [atq]; for (let b = bba - 5; b > 0 && seq.length < 4; b -= 5) seq.push(atq - (bba - b));
  const forca = md('forca');
  const danoAtr = x.atrDano || (perto ? 'forca' : 'nenhum');
  const danoMod = (danoAtr === 'forca' ? forca : danoAtr === 'forca15' ? (forca > 0 ? Math.floor(forca * 1.5) : forca) : 0) + (Number(x.danoExtra) || 0) + (Number(ef.dano) || 0);
  const dado = x.dano || '1d6';
  const base = { id: 'propria-' + chaveClasse(x.nome || 'arma').replace(/\s+/g, '-'), nome: x.nome || 'Arma própria', grupo: 'propria', uso: perto ? 'corpo' : 'distancia', danoP: dado, danoM: dado, decisivo: x.decisivo || 'x2', distancia: Number(x.distancia) || 0, peso: 0, tipo: x.tipoDano || 'Arma própria' };
  return {
    id: base.id, nome: base.nome, base, atq, sequencia: seq.map(sinal).join('/'), seqNumeros: seq,
    dano: dado + (danoMod ? sinal(danoMod) : '') + (x.extra ? ' + ' + x.extra : ''), dadoDano: dado, danoMod, extra: x.extra || '', decisivo: base.decisivo, distancia: base.distancia, tipo: base.tipo,
    sabe: true, perto, natural: false, propria: true, duasMaos: danoAtr === 'forca15', notas: x.notas || '',
  };
}
/** Sucesso Decisivo Aprimorado dobra a margem de ameaça: x2 vira 19-20, 19-20 vira 17-20, 18-20 vira 15-20. */
function dobrarAmeaca(d) {
  const m = /^(\d+)-20\/(x\d)$/.exec(d);
  if (m) return `${21 - 2 * (21 - Number(m[1]))}-20/${m[2]}`;
  return /^x\d/.test(d) ? '19-20/' + d : d;
}
function pontosGastos(g) { return ATRIBUTOS_DND.reduce((t, a) => t + (CUSTO_PONTOS[g.base[a]] ?? 0), 0); }
function atributosOk(g) {
  if (g.metodo === 'valores') return ATRIBUTOS_DND.every((a) => Number(g.base[a]) >= 1 && Number(g.base[a]) <= 50);
  if (g.metodo === 'pontos') return ATRIBUTOS_DND.every((a) => CUSTO_PONTOS[g.base[a]] !== undefined) && pontosGastos(g) <= g.orcamento;
  const valores = g.metodo === 'matriz' ? MATRIZ_PADRAO : g.rolados;
  if (valores.length !== 6) return false;
  const resta = [...valores];
  for (const a of ATRIBUTOS_DND) { const i = resta.indexOf(Number(g.base[a])); if (g.base[a] === undefined || i < 0) return false; resta.splice(i, 1); }
  return true;
}
function pendenciasDnd(g) {
  const c = calcularDnd(g), aum = Object.values(g.aumentos).reduce((t, v) => t + (Number(v) || 0), 0);
  const lista = [['Raça', !!g.raca], ['Classe', !!g.classe], ['Atributos', atributosOk(g) && (g.metodo !== 'pontos' || pontosGastos(g) > 0)], ['Armadura e escudo', !!g.armadura], ['Nome', !!String(g.nome).trim()]];
  if (c.aumentos && g.metodo !== 'valores') lista.push([`${c.aumentos} aumento${c.aumentos > 1 ? 's' : ''} de atributo`, aum === c.aumentos]);
  if (c.pericias !== null) { const gastos = custoPericias(g); lista.push([`Perícias (${gastos} de ${c.pericias} pontos)`, gastos <= c.pericias && gastos >= c.pericias - 1]); }
  if (g.classe) lista.push([`Talentos (${g.talentos.length} de ${c.talentos})`, g.talentos.length === c.talentos]);
  if (g.classe === 'clerigo') lista.push(['2 domínios', g.dominios.length === 2]);
  const fm = faltaMagiasDnd(g, c); if (fm.texto) lista.push([fm.texto, fm.ok]);
  return lista;
}

/** D&D abre a ficha guiada; quem já tinha ficha feita à mão continua no formulário (para não perder nada). */
let subindoDnd = false; // abrindo pelo ⬆️ Subir de nível: sem importar PDF por cima
/** NPC ou inimigo da biblioteca cuja ficha completa o mestre está fazendo (null: a ficha do próprio jogador). */
let npcFichaDnd = null;
async function abrirFichaGuiadaDnd(subir, cr) {
  npcFichaDnd = cr || null;
  const p = cr ? { nome: cr.nome, ficha: cr.fichaDnd, avatar: cr.avatar } : minhaPeca(); if (!p) return;
  try { await carregarRegrasDnd(); } catch { return; }
  // Ficha feita no formulário simples (sem a guia): vira ficha guiada com os números que já tem.
  const simples = !cr && p.ficha && !p.ficha.guia;
  guiaDnd = simples ? guiaDaFichaSimples(p) : novoGuiaDnd(p);
  if (simples && !guiaDnd) return abrirFichaLivre();
  if (cr && !guiaDnd.nome) guiaDnd.nome = cr.nome;
  if (subir) guiaDnd.nivel = Math.min(20, Number(p.ficha.nivel) + 1);
  subindoDnd = !!subir;
  if (p.ficha && CONJURADORES_DND.includes(guiaDnd.classe)) {
    try { guiaDnd.conhecidas = (await pegar('magias/de/' + (cr ? 'cr:' + cr.id : estado.voce.id))).linhas.filter((l) => l.tipo === 'conhecida').map((l) => l.magia); } catch { guiaDnd.conhecidas = []; }
  }
  if (!guiaDnd.conhecidas) guiaDnd.conhecidas = [];
  const pend = pendenciasDnd(guiaDnd), primeiro = pend.findIndex(([, ok]) => !ok), total = passosDnd(guiaDnd).length;
  passoDnd = subir ? total - 1 : p.ficha ? 0 : Math.max(0, Math.min(total - 1, primeiro < 0 ? 0 : primeiro));
  if (cr) $('mf-titulo').textContent = (p.ficha ? '📜 Ficha de ' : '📜 Nova ficha: ') + cr.nome;
  else $('mf-titulo').textContent = subir ? `⬆️ ${p.nome} sobe para o nível ${guiaDnd.nivel}` : p.ficha ? '✏️ ' + p.nome : '✨ Crie o seu personagem';
  $('mf-sub').textContent = cr
    ? `D&D 3.5 · ${cr.tipo === 'inimigo' ? 'inimigo' : 'NPC'} do mestre · igual à ficha de um jogador; PV, CA, ataque e iniciativa da biblioteca passam a vir dela`
    : 'D&D 3.5 · ' + estado.campanha.nome + ' · a ficha se preenche sozinha conforme você escolhe';
  $('modal-ficha').querySelector('.caixa').classList.add('guia');
  $('mf-livre').hidden = true; $('mf-guia').hidden = false;
  desenharGuiaDnd();
  $('modal-ficha').hidden = false;
}

let resumoDndAnterior = {};
function desenharGuiaDnd() {
  const g = guiaDnd, calc = calcularDnd(g), pend = pendenciasDnd(g), caixa = $('mf-guia');
  caixa.textContent = '';
  const topo = el('div', 'guia-topo');
  const livre = el('button', 'trocar', '✍️ Prefiro preencher tudo à mão (multiclasse, raças de outros livros)'); livre.type = 'button'; livre.onclick = usarFormularioLivre;
  // Importar a planilha oficial preenchida (PDF com campos de formulário).
  const imp = el('label', 'trocar importar', '📄 Importar ficha em PDF'); imp.title = 'A planilha de personagem oficial, preenchida no computador';
  const arq = el('input'); arq.type = 'file'; arq.accept = 'application/pdf,.pdf'; arq.hidden = true; arq.onchange = () => { importarFichaPdf(arq.files[0]).catch((e) => aviso(String(e.message || e), 'erro')); arq.value = ''; };
  imp.append(arq);
  if (subindoDnd) imp.hidden = true;
  if (npcFichaDnd) livre.hidden = true; // o formulário à mão é só da ficha do jogador
  topo.append(imp, livre); caixa.append(topo);
  relatorioImportacao(caixa);
  const lista = passosDnd(g); passoDnd = Math.min(passoDnd, lista.length - 1);
  const okDe = (prefixo) => pend.filter(([n]) => n.startsWith(prefixo)).every(([, ok]) => ok);
  const temMoedas = Object.values(g.moedas || {}).some((v) => Number(v) > 0);
  // Só marca ✓ o que a pessoa já mexeu: compra de pontos com tudo em 8 ainda não está feita.
  const feitoK = { raca: pend[0][1], classe: pend[1][1], atributos: pend[2][1] && (g.metodo !== 'pontos' || pontosGastos(g) > 0), equipamento: pend[3][1], pericias: !!g.classe && okDe('Perícias') && (calc.pericias === 0 || custoPericias(g) > 0), talentos: !!g.classe && okDe('Talentos'), itens: g.itens.length > 0 || temMoedas, magias: okDe('2 domínios') && okDe('Grimório') && okDe('Faltam') && okDe('Magias conhecidas'), nome: pend[4][1] && okDe('aumento') };
  const passos = el('div', 'passos');
  lista.forEach((ps, i) => {
    const b = el('button', (i === passoDnd ? 'atual ' : '') + (feitoK[ps.k] ? 'feito' : '')); b.type = 'button';
    const nn = el('span', 'n'); nn.append(el('span', '', String(i + 1)));
    b.append(nn, document.createTextNode(ps.nome)); b.onclick = () => { passoDnd = i; desenharGuiaDnd(); };
    passos.append(b);
  });
  caixa.append(passos);
  const corpo = el('div', 'guia-corpo'), passo = el('div', 'guia-passo');
  corpo.append(passo, resumoDnd(calc, pend)); caixa.append(corpo);
  lista[passoDnd].f(passo, calc);
  const nav = el('div', 'guia-nav');
  if (passoDnd > 0) { const v = el('button', 'btn sec', '◀ Voltar'); v.type = 'button'; v.onclick = () => { passoDnd--; desenharGuiaDnd(); }; nav.append(v); }
  nav.append(el('span', 'esp'));
  if (passoDnd < lista.length - 1) { const a = el('button', 'btn sec', 'Próximo ▶'); a.type = 'button'; a.onclick = () => { passoDnd++; desenharGuiaDnd(); }; nav.append(a); }
  const salvar = el('button', 'btn', '💾 Salvar personagem'); salvar.type = 'button'; salvar.onclick = () => salvarFichaDnd().catch(() => {});
  nav.append(salvar);
  passo.append(nav);
}
function resumoDnd(calc, pend) {
  const g = guiaDnd, r = el('div', 'resumo');
  r.append(el('h4', '', g.nome || 'Seu personagem'));
  r.append(el('div', 'quem', `${g.raca ? RACAS_DND[g.raca].nome : '—'} · ${g.classe ? CLASSES_DND[g.classe].nome : '—'} · nível ${calc.nivel}`));
  const grade = el('div', 'grade-r'), ini = modDnd(calc.atr.destreza || 10) + calc.ini_extra;
  const caixas = [['CA', calc.ca], ['PV', calc.pv_max ?? '—'], ['Ataque base', calc.bba === null ? '—' : sinal(calc.bba)], ['Fortitude', calc.fort === null ? '—' : sinal(calc.fort + modDnd(calc.atr.constituicao || 10))],
    ['Reflexos', calc.ref === null ? '—' : sinal(calc.ref + modDnd(calc.atr.destreza || 10))], ['Vontade', calc.von === null ? '—' : sinal(calc.von + modDnd(calc.atr.sabedoria || 10))],
    ['Iniciativa', sinal(ini)], ['Toque', calc.caToque], ['Surpreso', calc.caSurpresa], ['Agarrar', calc.agarrar === null ? '—' : sinal(calc.agarrar)],
    ['Desloc.', String(calc.desloc).replace('.', ',') + ' m'], ['Carga', { leve: 'leve', media: 'média', pesada: 'pesada', acima: 'demais!' }[calc.carga]], ['Perícias', calc.pericias ?? '—']];
  for (const [k, v] of caixas) { const c = el('div', 'cx' + (resumoDndAnterior[k] !== undefined && resumoDndAnterior[k] !== v ? ' muda' : '')); c.append(el('b', '', String(v)), el('small', '', k)); grade.append(c); resumoDndAnterior[k] = v; }
  r.append(grade);
  const at = el('div', 'grade-r'); at.style.marginTop = '6px';
  for (const a of ATRIBUTOS_DND) { const c = el('div', 'cx'), v = calc.atr[a]; c.append(el('b', '', v ? `${v} (${sinal(modDnd(v))})` : '—'), el('small', '', NOMES[a])); at.append(c); }
  r.append(at);
  if (calc.semProficiencia) r.append(el('div', 'arma-resumo', '⚠️ A classe não sabe usar essa armadura ou escudo: penalidade nos ataques.'));
  for (const a of calc.ataques.filter((x) => x.id !== 'desarmado' || g.classe === 'monge')) { const l = el('div', 'arma-resumo'); l.append(el('b', '', a.nome), document.createTextNode(` ${a.sequencia} · ${a.dano} · ${a.decisivo}${a.sabe ? '' : ' · sem proficiência (−4)'}`)); r.append(l); }
  const falta = el('ul', 'falta');
  for (const [n, ok] of pend) falta.append(el('li', ok ? 'ok' : 'nao', n));
  r.append(falta);
  return r;
}

function passoRacaDnd(p) {
  tituloPasso(p, 'Escolha a sua raça', 'A raça muda os atributos, o tamanho e dá habilidades próprias.');
  const op = el('div', 'opcoes');
  for (const [k, r] of Object.entries(RACAS_DND)) {
    const b = el('button', 'opcao' + (guiaDnd.raca === k ? ' sel' : '')); b.type = 'button';
    const aj = Object.entries(r.aj).map(([a, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${abreviarAtr(a)}`).join(', ') || 'sem ajuste de atributo';
    b.append(el('b', '', r.nome), el('small', '', r.desc));
    const st = el('div'); st.style.marginTop = '6px';
    for (const [n, v] of [['', aj], ['', r.tam + ' · ' + r.desl]]) { const s = el('span', 'stat'); s.append(document.createTextNode(n), el('b', '', v)); st.append(s); }
    b.append(st, el('small', '', r.tracos.join(' · ')));
    b.onclick = () => { guiaDnd.raca = k; desenharGuiaDnd(); };
    op.append(b);
  }
  p.append(op);
}
const abreviarAtr = (a) => NOMES[a].slice(0, 3).toUpperCase();

function passoClasseDnd(p) {
  tituloPasso(p, 'Escolha a sua classe', 'A classe define o dado de vida, o ataque base, as resistências boas e as armaduras que você sabe usar. Para multiclasse, use o formulário à mão.');
  const op = el('div', 'opcoes');
  for (const [k, c] of Object.entries(CLASSES_DND)) {
    const b = el('button', 'opcao' + (guiaDnd.classe === k ? ' sel' : '')); b.type = 'button';
    b.append(el('b', '', c.nome), el('small', '', c.desc));
    const st = el('div'); st.style.marginTop = '6px';
    for (const [n, v] of [['DV ', 'd' + c.dv], ['Ataque ', { boa: 'bom', media: 'médio', ruim: 'fraco' }[c.bba]], ['Perícias ', c.per + '/nível']]) { const s = el('span', 'stat'); s.append(document.createTextNode(n), el('b', '', v)); st.append(s); }
    const chips = el('div', 'chips');
    for (const r of c.boas) { const ch = el('span', 'chip-dom', NOMES[r]); ch.style.background = '#6b4a2c'; chips.append(ch); }
    if (c.magia) { const ch = el('span', 'chip-dom', '✨ ' + NOMES[c.magia]); ch.style.background = '#2b5f8f'; chips.append(ch); }
    b.append(st, chips);
    b.onclick = () => { guiaDnd.classe = k; desenharGuiaDnd(); };
    op.append(b);
  }
  p.append(op);
}

function passoAtributosDnd(p, calc) {
  const g = guiaDnd;
  tituloPasso(p, 'Defina os atributos', 'Escolha como o mestre quer: compra de pontos, matriz padrão ou rolagem (4d6 tirando o menor, rolada pelo servidor e mostrada no chat). Os ajustes de raça entram sozinhos.');
  const metodos = el('div', 'bolsa');
  for (const [k, n] of [['pontos', '🧮 Compra de pontos'], ['matriz', '📋 Matriz padrão'], ['rolagem', '🎲 Rolagem'], ['valores', '✍️ Já tenho os valores']]) {
    const b = el('button', 'btn ' + (g.metodo === k ? '' : 'sec'), n); b.type = 'button';
    b.onclick = () => { if (g.metodo === k) return; g.base = k === 'pontos' ? Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, 8])) : k === 'valores' ? Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, calc.atr[a] || 10])) : {}; g.metodo = k; desenharGuiaDnd(); };
    metodos.append(b);
  }
  p.append(metodos);
  const grade = el('div', 'tracos-guia');
  if (g.metodo === 'valores') {
    p.append(el('p', 'ajuda', 'Digite os valores finais da sua ficha de papel, já com a raça, os aumentos de nível e os itens (ex.: Força 20). Use isto para personagens que já existem.'));
    for (const a of ATRIBUTOS_DND) {
      const c = el('div', 'traco-g'), v = Number(g.base[a]) || 10;
      const topo = el('div', 'nome'); topo.append(el('span', '', NOMES[a]), el('span', 'final', sinal(modDnd(v))));
      const i = el('input'); i.type = 'number'; i.min = 1; i.max = 50; i.value = String(v);
      i.onchange = () => { g.base[a] = Math.max(1, Math.min(50, Math.round(Number(i.value)) || 10)); desenharGuiaDnd(); };
      c.append(topo, el('small', '', DESC_ATRIBUTO[a]), i); grade.append(c);
    }
  } else if (g.metodo === 'pontos') {
    const gastos = pontosGastos(g), linha = el('div', 'bolsa');
    linha.append(el('small', '', 'Pontos:'), el('span', 'v' + (gastos > g.orcamento ? ' usado' : ''), `${gastos} / ${g.orcamento}`));
    const orc = el('select'); orc.style.width = 'auto';
    for (const [v, t] of [[25, '25 (padrão)'], [28, '28 (desafiador)'], [32, '32 (heroico)'], [22, '22 (comum)'], [15, '15 (baixo)']]) orc.append(new Option(t, String(v)));
    orc.value = String(g.orcamento); orc.onchange = () => { g.orcamento = Number(orc.value); desenharGuiaDnd(); };
    linha.append(orc, el('small', '', 'Todos começam em 8; o 15 custa 8 pontos, o 18 custa 16.'));
    p.append(linha);
    for (const a of ATRIBUTOS_DND) {
      const c = el('div', 'traco-g'), v = Number(g.base[a]) || 8;
      const topo = el('div', 'nome'); topo.append(el('span', '', NOMES[a]), el('span', 'final', `${calc.atr[a]} (${sinal(modDnd(calc.atr[a]))})`));
      c.append(topo, el('small', '', DESC_ATRIBUTO[a]));
      const av = el('div', 'avanco'), menos = el('button', '', '−'), mais = el('button', '', '+'); menos.type = mais.type = 'button';
      menos.disabled = v <= 8; mais.disabled = v >= 18;
      menos.onclick = () => { g.base[a] = Math.max(8, v - 1); desenharGuiaDnd(); };
      mais.onclick = () => { g.base[a] = Math.min(18, v + 1); desenharGuiaDnd(); };
      av.append(document.createTextNode('Base'), menos, el('b', '', String(v)), mais, el('small', '', ` custo ${CUSTO_PONTOS[v]}`));
      c.append(av); grade.append(c);
    }
  } else {
    const valores = g.metodo === 'matriz' ? MATRIZ_PADRAO : g.rolados;
    const bolsa = el('div', 'bolsa'); bolsa.append(el('small', '', 'Valores:'));
    const resta = [...valores];
    for (const a of ATRIBUTOS_DND) { const i = resta.indexOf(Number(g.base[a])); if (g.base[a] !== undefined && i >= 0) resta.splice(i, 1); }
    const sobra = [...resta];
    for (const v of valores) { const i = sobra.indexOf(v); bolsa.append(el('span', 'v' + (i < 0 ? ' usado' : ''), String(v))); if (i >= 0) sobra.splice(i, 1); }
    if (g.metodo === 'rolagem') {
      const rolar = el('button', 'btn', g.rolados.length ? '🎲 Rolar de novo' : '🎲 Rolar os atributos'); rolar.type = 'button';
      rolar.title = 'O servidor rola 6 vezes 4d6 (tira o menor) e mostra no chat da mesa';
      rolar.onclick = () => post('ficha/rolar-atributos', {}).then((r) => { g.rolados = r.valores; g.base = {}; desenharGuiaDnd(); }).catch(() => {});
      bolsa.append(el('span', 'esp'), rolar); bolsa.querySelector('.esp').style.flex = '1';
      if (!g.rolados.length) bolsa.append(el('small', '', 'Ainda não rolou.'));
    }
    const sug = el('button', 'btn sec', '✨ Sugestão rápida'); sug.type = 'button'; sug.disabled = valores.length !== 6;
    sug.title = 'Põe o maior valor no atributo principal da classe e distribui o resto';
    sug.onclick = () => {
      const cl = CLASSES_DND[g.classe] || {}, principal = cl.magia || (g.classe === 'ladino' || g.classe === 'ranger' || g.classe === 'monge' ? 'destreza' : 'forca');
      const ordem = [principal, ...['constituicao', 'destreza', 'forca', 'sabedoria', 'inteligencia', 'carisma'].filter((x) => x !== principal)];
      const vs = [...valores].sort((x, y) => y - x); g.base = {}; ordem.forEach((x, i) => { g.base[x] = vs[i]; }); desenharGuiaDnd();
    };
    bolsa.append(sug);
    p.append(bolsa);
    for (const a of ATRIBUTOS_DND) {
      const c = el('div', 'traco-g'), atual = g.base[a];
      const topo = el('div', 'nome'); topo.append(el('span', '', NOMES[a]), el('span', 'final', atual === undefined ? '—' : `${calc.atr[a]} (${sinal(modDnd(calc.atr[a]))})`));
      c.append(topo, el('small', '', DESC_ATRIBUTO[a]));
      const s = el('select'); s.append(new Option('escolher…', ''));
      const disp = [...resta]; if (atual !== undefined) disp.push(Number(atual));
      for (const v of [...new Set(disp)].sort((x, y) => y - x)) s.append(new Option(String(v), String(v)));
      s.value = atual === undefined ? '' : String(atual);
      s.onchange = () => { if (s.value === '') delete g.base[a]; else g.base[a] = Number(s.value); desenharGuiaDnd(); };
      c.append(s); grade.append(c);
    }
  }
  p.append(grade);
  const r = g.raca && RACAS_DND[g.raca];
  if (r && Object.keys(r.aj).length && g.metodo !== 'valores') p.append(el('p', 'ajuda', `Ajustes de ${r.nome} já somados: ` + Object.entries(r.aj).map(([a, v]) => `${sinal(v)} ${NOMES[a]}`).join(', ') + '.'));
}

function passoEquipDnd(p, calc) {
  const g = guiaDnd, cl = CLASSES_DND[g.classe];
  tituloPasso(p, 'Armadura e escudo', SEM_PENALIDADE_EQUIP ? 'A armadura e o escudo somam na CA. Regra da mesa: nenhuma penalidade de armadura (Destreza, perícias, deslocamento ou falha arcana) e qualquer classe usa qualquer uma.' : 'A armadura soma na CA, mas limita o bônus de Destreza. Armaduras que a sua classe não sabe usar aparecem marcadas.');
  const op = el('div', 'opcoes'), modDes = modDnd(calc.atr.destreza || 10);
  for (const [k, a] of Object.entries(ARMADURAS_DND)) {
    const sabe = SEM_PENALIDADE_EQUIP || !a.tipo || !cl || cl.arm.includes(a.tipo);
    const b = el('button', 'opcao' + (g.armadura === k ? ' sel' : '') + (sabe ? '' : ' bloqueada')); b.type = 'button';
    b.append(el('b', '', a.nome), el('small', '', a.tipo ? NOME_TIPO_ARM[a.tipo] : g.classe === 'monge' ? 'O monge soma a Sabedoria na CA' : 'Só a Destreza'));
    const st = el('div'); st.style.marginTop = '6px';
    for (const [n, v] of [['CA ', '+' + a.bonus], ...(SEM_PENALIDADE_EQUIP ? [] : [['Des máx. ', a.maxDes === 99 ? '—' : '+' + a.maxDes]])]) { const s = el('span', 'stat'); s.append(document.createTextNode(n), el('b', '', v)); st.append(s); }
    b.append(st);
    if (!sabe) b.append(el('small', 'motivo-op', 'Sem proficiência'));
    else if (!SEM_PENALIDADE_EQUIP && a.maxDes < modDes) b.append(el('small', '', `Corta ${modDes - a.maxDes} da sua Destreza na CA`));
    b.onclick = () => { g.armadura = k; desenharGuiaDnd(); };
    op.append(b);
  }
  p.append(op);
  p.append(el('div', 'rotulo-sec', 'Escudo'));
  const es = el('div', 'opcoes');
  for (const [k, e] of Object.entries(ESCUDOS_DND)) {
    const sabe = SEM_PENALIDADE_EQUIP || k === 'nenhum' || !cl || (cl.esc && (k !== 'torre' || g.classe === 'guerreiro'));
    const b = el('button', 'opcao' + (g.escudo === k ? ' sel' : '') + (sabe ? '' : ' bloqueada')); b.type = 'button';
    b.append(el('b', '', e.nome), el('small', '', e.bonus ? `+${e.bonus} na CA` : 'Mão livre'));
    if (!sabe) b.append(el('small', 'motivo-op', 'Sem proficiência'));
    b.onclick = () => { g.escudo = k; desenharGuiaDnd(); };
    es.append(b);
  }
  p.append(es);
  if (calc.falha) p.append(el('p', 'ajuda', `Falha de magia arcana: ${calc.falha}% (magias arcanas com gestos podem falhar). Penalidade de armadura: ${calc.penalidade}.`));
  armasDoGuia(p, calc);
  if (estado.livro) { const lv = el('button', 'btn sec', '📖 Abrir o livro de regras'); lv.type = 'button'; lv.style.marginTop = '10px'; lv.onclick = () => abrirLivro(); p.append(lv); }
}

function passoPericiasDnd(p, calc) {
  const g = guiaDnd;
  tituloPasso(p, 'Distribua as perícias', 'As perícias de classe (★) custam 1 ponto por graduação e vão até nível + 3; as outras custam 2 e vão até a metade. O bônus final soma o modificador do atributo.');
  if (!g.classe) { p.append(el('p', 'ajuda', 'Escolha a classe primeiro.')); return; }
  const gastos = custoPericias(g), bolsa = el('div', 'bolsa');
  bolsa.append(el('small', '', 'Pontos:'), el('span', 'v' + (gastos > calc.pericias ? ' usado' : ''), `${gastos} / ${calc.pericias}`));
  const so = el('label', 'contador'), ck = el('input'); ck.type = 'checkbox'; ck.checked = !!g._soClasse; ck.onchange = () => { g._soClasse = ck.checked; desenharGuiaDnd(); };
  so.append(ck, el('span', '', 'Só as de classe'));
  const zerar = el('button', 'btn sec', 'Zerar'); zerar.type = 'button'; zerar.onclick = () => { g.pericias = {}; desenharGuiaDnd(); };
  bolsa.append(el('span', 'esp'), so, zerar); bolsa.querySelector('.esp').style.flex = '1';
  p.append(bolsa);
  const grade = el('div', 'pericias-guia');
  for (const pr of regrasDnd.pericias) {
    const classe = ehDeClasse(g, pr.id); if (g._soClasse && !classe) continue;
    const n = Number(g.pericias[pr.id]) || 0, mod = modDnd(calc.atr[pr.atributo] || 10);
    const linha = el('div', 'per' + (n ? ' tem' : '') + (classe ? ' classe' : ''));
    const nome = el('span', 'nome', (classe ? '★ ' : '') + pr.nome); if (pr.treinada) nome.append(el('small', '', ' só treinada'));
    const menos = el('button', '', '−'), mais = el('button', '', '+'); menos.type = mais.type = 'button';
    menos.disabled = n <= 0; mais.disabled = n >= (classe ? calc.nivel + 3 : Math.floor((calc.nivel + 3) / 2)) || gastos + (classe ? 1 : 2) > calc.pericias;
    menos.onclick = () => { g.pericias[pr.id] = n - 1; desenharGuiaDnd(); };
    mais.onclick = () => { g.pericias[pr.id] = n + 1; desenharGuiaDnd(); };
    const t = calc.periciasTotais[pr.id], total = pr.treinada && !n ? '—' : sinal(t ? t.total : n + mod);
    linha.append(nome, el('small', 'atr', abreviarAtr(pr.atributo)), menos, el('b', '', String(n)), mais, el('span', 'total', total));
    linha.title = `Graduação máxima ${classe ? calc.nivel + 3 : Math.floor((calc.nivel + 3) / 2)}` + (pr.treinada ? ' · não pode ser usada sem graduação' : '');
    grade.append(linha);
  }
  p.append(grade);
}

function passoMagiasDnd(p, calc) {
  const g = guiaDnd, R = regrasDnd;
  const atr = R.atributoMagia[g.classe], tb = tabelaMagiasDnd(g.classe, calc.nivel, calc.atr[atr] || 10);
  tituloPasso(p, 'Magias', `Sua magia depende de ${NOMES[atr]} (${calc.atr[atr] || 10}). Para lançar uma magia, o atributo precisa ser pelo menos 10 + o nível dela.`);
  // Magias por dia
  const pd = el('div', 'bolsa'); pd.append(el('small', '', 'Por dia:'));
  tb.porDia.forEach((v, m) => { if (v !== null) pd.append(el('span', 'v', `${m === 0 ? 'T' : m + 'º'}: ${v}${g.classe === 'clerigo' && m > 0 ? '+1' : ''}`)); });
  if (tb.max < 0) pd.append(el('small', '', g.classe === 'paladino' || g.classe === 'ranger' ? 'começa a conjurar no 4º nível' : '—'));
  p.append(pd);
  if (!R.temMagias) { p.append(el('p', 'ajuda', 'O catálogo de magias do livro ainda não está no servidor: o mestre precisa enviar o dados/livro-dnd.json. As escolhas de magia ficam para depois.')); return; }
  if (g.classe === 'clerigo') {
    p.append(el('div', 'rotulo-sec', `Domínios (escolha 2, ligados ao seu deus): ${g.dominios.length} de 2`));
    const op = el('div', 'opcoes');
    for (const d of R.dominios) {
      const sel = g.dominios.includes(d.id), b = el('button', 'opcao' + (sel ? ' sel' : '')); b.type = 'button';
      b.append(el('b', '', d.nome), el('small', '', d.deuses ? 'Deuses: ' + d.deuses : ''), el('small', '', d.poder.slice(0, 160) + (d.poder.length > 160 ? '…' : '')));
      b.title = Object.entries(d.magias).map(([n, id]) => `${n}: ${(R.magiaPorId.get(id) || {}).nome || id}`).join(' · ');
      b.onclick = () => { if (sel) g.dominios = g.dominios.filter((x) => x !== d.id); else if (g.dominios.length < 2) g.dominios.push(d.id); else aviso('Já são 2 domínios: tire um antes.', '', 2000); desenharGuiaDnd(); };
      op.append(b);
    }
    p.append(op);
  }
  if (!['bardo', 'feiticeiro', 'mago'].includes(g.classe)) {
    p.append(el('p', 'ajuda', 'Você prepara as magias todo dia escolhendo da lista inteira da sua classe. Faça isso na janela ✨ Magias, durante a sessão.'));
    return;
  }
  const busca = el('input'); busca.type = 'search'; busca.placeholder = 'Buscar magia (nome ou efeito)'; busca.value = g._buscaMagia || '';
  busca.oninput = () => { g._buscaMagia = busca.value; clearTimeout(busca._t); busca._t = setTimeout(() => { desenharGuiaDnd(); const b = document.querySelector('#mf-guia input[type=search]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, 250); };
  p.append(busca);
  const q = chaveClasse(g._buscaMagia || ''), nivelDe = (m) => m.classes[g.classe];
  const mago = g.classe === 'mago';
  if (mago) {
    const quer = Math.max(0, 3 + modDnd(calc.atr.inteligencia || 10)) + 2 * (calc.nivel - 1);
    p.append(el('p', 'ajuda', `Grimório: todos os truques, mais ${Math.max(0, 3 + modDnd(calc.atr.inteligencia || 10))} magias de 1º nível no começo e 2 a cada nível (${quer} no total até aqui). Pergaminhos e grimórios achados na aventura podem aumentar a lista.`));
  }
  for (let m = mago ? 1 : 0; m <= tb.max; m++) {
    const lista = R.magias.filter((x) => nivelDe(x) === m);
    const escolhidas = g.conhecidas.filter((id) => (R.magiaPorId.get(id) || { classes: {} }).classes[g.classe] === m);
    const limite = tb.conhecidas ? tb.conhecidas[m] : null;
    p.append(el('div', 'rotulo-sec', `${m === 0 ? 'Truques' : m + 'º nível'} · ${escolhidas.length}${limite !== null ? ' de ' + limite : ''} escolhida${escolhidas.length === 1 ? '' : 's'}`));
    const chips = el('div', 'chips-magia');
    for (const x of lista) {
      if (q && !chaveClasse(x.nome + ' ' + x.resumo).includes(q) && !escolhidas.includes(x.id)) continue;
      const sel = escolhidas.includes(x.id), b = el('button', 'chip-magia' + (sel ? ' sel' : ''), x.nome); b.type = 'button';
      b.title = [x.resumo, x.escola, x.pagina ? 'Livro p. ' + x.pagina : ''].filter(Boolean).join(' · ');
      b.onclick = () => {
        if (sel) g.conhecidas = g.conhecidas.filter((id) => id !== x.id);
        else if (limite !== null && escolhidas.length >= limite) return aviso(`No ${calc.nivel}º nível você conhece ${limite} magia${limite === 1 ? '' : 's'} de ${m === 0 ? 'nível 0' : m + 'º nível'}.`, '', 2500);
        else g.conhecidas.push(x.id);
        desenharGuiaDnd();
      };
      chips.append(b);
    }
    p.append(chips);
  }
}

function passoNomeDnd(p, calc) {
  const g = guiaDnd;
  tituloPasso(p, 'Quem é: nome, nível e retrato', 'PV: o máximo do dado no 1º nível e a média nos seguintes (já com a Constituição). Rolou os PV na mesa? Ajuste a diferença abaixo.');
  const linha = el('div', 'form-grade');
  const cn = el('label', 'campo largo'); cn.append(document.createTextNode('Nome do personagem *'));
  const nome = el('input'); nome.type = 'text'; nome.maxLength = 60; nome.value = g.nome; nome.placeholder = 'Thoradin Barba-de-Ferro'; nome.oninput = () => { g.nome = nome.value; }; nome.onchange = () => desenharGuiaDnd();
  cn.append(nome);
  const cv = el('label', 'campo'); cv.append(document.createTextNode('Nível'));
  const nv = el('input'); nv.type = 'number'; nv.min = 1; nv.max = 20; nv.value = String(g.nivel); nv.onchange = () => { g.nivel = Math.max(1, Math.min(20, Number(nv.value) || 1)); desenharGuiaDnd(); };
  cv.append(nv); linha.append(cn, cv); p.append(linha);
  // "Já tenho os valores": os atributos já vêm com os aumentos de nível (o cálculo não soma de novo).
  if (calc.aumentos && g.metodo !== 'valores') {
    const feitos = Object.values(g.aumentos).reduce((t, v) => t + (Number(v) || 0), 0);
    p.append(el('div', 'rotulo-sec', `Aumentos de atributo (nos níveis 4, 8, 12, 16 e 20): ${feitos} de ${calc.aumentos}`));
    const av = el('div', 'avancos');
    for (const a of ATRIBUTOS_DND) {
      const c = el('div', 'contador'), n = Number(g.aumentos[a]) || 0, m = el('button', '', '−'), s = el('button', '', '+'); m.type = s.type = 'button';
      m.onclick = () => { g.aumentos[a] = Math.max(0, n - 1); desenharGuiaDnd(); };
      s.onclick = () => { if (feitos < calc.aumentos) { g.aumentos[a] = n + 1; desenharGuiaDnd(); } };
      c.append(el('span', '', NOMES[a]), el('span'), m, el('b', '', '+' + n), s); av.append(c);
    }
    p.append(av);
  }
  p.append(el('div', 'rotulo-sec', 'Ajustes'));
  const aj = el('div', 'avancos');
  for (const [k, r, min, max] of [['pv', 'PV a mais ou a menos', -200, 200], ['ca', 'CA extra (itens, talentos)', -10, 20], ['res', 'Resistências: todas (manto de resistência)', -10, 20], ['fort', 'Só Fortitude', -10, 20], ['ref', 'Só Reflexos', -10, 20], ['von', 'Só Vontade', -10, 20], ['ini', 'Iniciativa extra', -10, 20], ['pericias', 'Pontos de perícia extras (licantropia, regra da casa)', -50, 200], ['talentos', 'Talentos extras (raça, regra da casa)', -5, 20]]) {
    const c = el('div', 'contador'), n = Number(g.extras[k]) || 0, m = el('button', '', '−'), s = el('button', '', '+'); m.type = s.type = 'button';
    m.onclick = () => { g.extras[k] = Math.max(min, n - 1); desenharGuiaDnd(); }; s.onclick = () => { g.extras[k] = Math.min(max, n + 1); desenharGuiaDnd(); };
    c.append(el('span', '', r), el('span'), m, el('b', '', sinal(n)), s); aj.append(c);
  }
  for (const [k, r] of [['natural', 'Armadura natural'], ['deflexao', 'Deflexão (anéis, magias)']]) {
    const c = el('div', 'contador'), n = Number(g.caExtra[k]) || 0, m = el('button', '', '−'), s = el('button', '', '+'); m.type = s.type = 'button';
    m.onclick = () => { g.caExtra[k] = Math.max(-10, n - 1); desenharGuiaDnd(); }; s.onclick = () => { g.caExtra[k] = Math.min(30, n + 1); desenharGuiaDnd(); };
    c.append(el('span', '', r), el('span'), m, el('b', '', sinal(n)), s); aj.append(c);
  }
  p.append(aj);
  // Identidade e o resto do cabeçalho da ficha oficial.
  p.append(el('div', 'rotulo-sec', 'Quem é'));
  const id = el('div', 'form-grade'), I = g.identidade;
  const campo = (rot, k, opts = {}) => {
    const c = el('label', 'campo' + (opts.largo ? ' largo' : '')); c.append(document.createTextNode(rot));
    let i;
    if (opts.op) { i = el('select'); i.append(new Option('—', '')); for (const o of opts.op) i.append(new Option(o, o)); } else { i = el('input'); i.type = 'text'; i.maxLength = opts.max || 40; if (opts.dica) i.placeholder = opts.dica; }
    i.value = I[k] || ''; i.onchange = () => { I[k] = i.value; };
    c.append(i); id.append(c);
  };
  campo('Jogador', 'jogador'); campo('Tendência', 'tendencia', { op: TENDENCIAS }); campo('Divindade', 'divindade', { dica: 'Pelor, Moradin…' });
  campo('Idade', 'idade'); campo('Sexo', 'sexo'); campo('Altura', 'altura', { dica: '1,70 m' }); campo('Peso', 'peso', { dica: '70 kg' });
  campo('Olhos', 'olhos'); campo('Cabelo', 'cabelo'); campo('Pele', 'pele');
  if (!I.idiomas && g.raca) I.idiomas = IDIOMAS_RACA[g.raca] || 'Comum';
  campo(`Idiomas (+${calc.idiomasBonus} à escolha pela Inteligência)`, 'idiomas', { largo: true, max: 200, dica: 'Comum, Élfico, Dracônico' });
  p.append(id);
  const xp = el('div', 'form-grade');
  const cx = el('label', 'campo'); cx.append(document.createTextNode('Experiência (XP)'));
  const ix = el('input'); ix.type = 'number'; ix.min = 0; ix.value = String(g.xp || 0); ix.onchange = () => { g.xp = Math.max(0, Number(ix.value) || 0); desenharGuiaDnd(); };
  cx.append(ix); xp.append(cx);
  const crd = el('label', 'campo'); crd.append(document.createTextNode('Redução de dano'));
  const ird = el('input'); ird.type = 'text'; ird.maxLength = 30; ird.placeholder = '5/prata'; ird.value = g.rd || ''; ird.onchange = () => { g.rd = ird.value; };
  crd.append(ird); xp.append(crd);
  const crm = el('label', 'campo'); crm.append(document.createTextNode('Resistência à magia'));
  const irm = el('input'); irm.type = 'number'; irm.min = 0; irm.max = 99; irm.value = String(g.rm || 0); irm.onchange = () => { g.rm = Math.max(0, Math.min(99, Number(irm.value) || 0)); };
  crm.append(irm); xp.append(crm);
  p.append(xp);
  if (calc.xpProximo !== null) {
    const falta = calc.xpProximo - (g.xp || 0);
    p.append(el('p', 'ajuda', falta > 0 ? `Próximo nível com ${calc.xpProximo.toLocaleString('pt-BR')} XP (faltam ${falta.toLocaleString('pt-BR')}).` : `🎉 Já tem XP para o nível ${calc.nivel + 1}: use ⬆️ Subir de nível.`));
  }
  const notas = el('label', 'campo largo'); notas.append(document.createTextNode('Outras habilidades, aparência e história'));
  const ta = el('textarea'); ta.maxLength = 2000; ta.rows = 3; ta.value = g.notas || ''; ta.onchange = () => { g.notas = ta.value; };
  notas.append(ta); p.append(notas);
  // NPC: a imagem é a da biblioteca (trocada no ✏️ da biblioteca), não o retrato do jogador.
  if (npcFichaDnd) { p.append(el('p', 'ajuda', '🖼️ A imagem deste NPC é a da biblioteca: troque no ✏️ Editar.')); return; }
  const foto = el('div', 'foto-edit'), avt = el('div', 'avatar'), mp = minhaPeca();
  pintarAvatar(avt, g.nome || 'Personagem', mp && mp.avatar, mp && corDe(mp));
  const botoes = el('div'); const lb = el('label', 'btn sec', '🖼️ Escolher retrato'); lb.htmlFor = 'mf-arquivo';
  botoes.append(lb, el('div', 'mudo', 'Aparece na sua peça, no chat e no Discord.'));
  foto.append(avt, botoes); p.append(foto);
}

/** O que vai para o servidor ao salvar uma ficha guiada (do jogador ou de um NPC do mestre). */
function corpoFichaDnd(g, calc) {
  return {
    nome: g.nome.trim(), classe: CLASSES_DND[g.classe].nome, raca: g.raca ? RACAS_DND[g.raca].nome : '', nivel: calc.nivel,
    ...Object.fromEntries(ATRIBUTOS_DND.map((a) => [a, Math.max(1, Math.min(50, calc.atr[a]))])),
    pv_max: Math.max(1, Math.min(999, calc.pv_max)), ca: Math.max(1, Math.min(80, calc.ca)), bba: calc.bba, fort: calc.fort, ref: calc.ref, von: calc.von, ini_extra: calc.ini_extra,
    pericias: Object.entries(g.pericias).filter(([, n]) => Number(n) > 0).map(([id, n]) => `${id}:${n}`).join(','),
    detalhes: detalhesParaSalvar(g, calc),
    guia: JSON.stringify({ raca: g.raca, classe: g.classe, metodo: g.metodo, orcamento: g.orcamento, base: g.base, rolados: g.rolados, aumentos: g.aumentos, armadura: g.armadura, escudo: g.escudo, extras: g.extras, dominios: g.classe === 'clerigo' ? g.dominios : undefined }),
  };
}
/** Ataque e dano que a biblioteca mostra (e usa sem a ficha): os da primeira arma da ficha. */
function resumoAtaqueDnd(calc) {
  const a = calc.ataques.find((x) => x.id !== 'desarmado') || calc.ataques[0];
  return a ? { ataque: a.atq, dano: a.dadoDano === '—' ? '' : a.dadoDano + (a.danoMod ? sinal(a.danoMod) : '') } : {};
}
/** Salva a ficha completa de um NPC ou inimigo da biblioteca (e as magias conhecidas, se for o caso). */
async function salvarFichaDeNpc(crId, g, calc) {
  await post('criatura/ficha', { id: crId, ficha: corpoFichaDnd(g, calc), resumo: resumoAtaqueDnd(calc) });
  await salvarConhecidasDnd(g, calc, 'cr:' + crId);
}
async function salvarConhecidasDnd(g, calc, user) {
  if (!['bardo', 'feiticeiro', 'mago'].includes(g.classe) || !regrasDnd || !regrasDnd.temMagias) return;
  const nivelDe = (id) => ((regrasDnd.magiaPorId.get(id) || {}).classes || {})[g.classe];
  const ids = g.conhecidas.filter((id) => nivelDe(id) !== undefined && nivelDe(id) <= (tabelaMagiasDnd(g.classe, calc.nivel, 30) || {}).max && !(g.classe === 'mago' && nivelDe(id) === 0));
  await post('magias/conhecidas', user ? { ids, user } : { ids }).catch(() => {});
}

async function salvarFichaDnd() {
  const g = guiaDnd, calc = calcularDnd(g), pend = pendenciasDnd(g), faltando = pend.filter(([, ok]) => !ok).map(([n]) => n);
  if (!g.classe || !String(g.nome).trim()) { aviso('Falta ' + (!g.classe ? 'escolher a classe' : 'o nome do personagem') + '.', 'erro'); passoDnd = !g.classe ? 1 : passosDnd(g).length - 1; return desenharGuiaDnd(); }
  // O mestre tem liberdade com os NPCs: perícias e talentos a mais só ficam avisados.
  if (!npcFichaDnd && calc.pericias !== null && custoPericias(g) > calc.pericias) { aviso('Você gastou mais pontos de perícia do que tem.', 'erro'); passoDnd = 4; return desenharGuiaDnd(); }
  if (!npcFichaDnd && g.talentos.length > calc.talentos) { aviso(`Você escolheu ${g.talentos.length} talentos, mas tem ${calc.talentos}.`, 'erro'); passoDnd = 5; return desenharGuiaDnd(); }
  if (!atributosOk(g)) { aviso('Os atributos ainda não estão completos.', 'erro'); passoDnd = 2; return desenharGuiaDnd(); }
  if (npcFichaDnd) {
    const cr = npcFichaDnd;
    try { await salvarFichaDeNpc(cr.id, g, calc); } catch { return; }
    $('modal-ficha').hidden = true; npcFichaDnd = null;
    return aviso(`📜 Ficha de ${cr.nome} salva: PV ${calc.pv_max}, CA ${calc.ca}, ataque base ${sinal(calc.bba)}.`, 'ok', 5000);
  }
  const antes = minhaPeca() && minhaPeca().ficha;
  await post('ficha', corpoFichaDnd(g, calc));
  await salvarConhecidasDnd(g, calc);
  $('modal-ficha').hidden = true;
  const subiu = antes && Number(antes.nivel) < calc.nivel;
  aviso(faltando.length ? '💾 Salvo! Ainda falta: ' + faltando.join(', ') + '.' : subiu ? `⬆️ Nível ${calc.nivel}! PV ${calc.pv_max}, ataque base ${sinal(calc.bba)}.` : '💾 Personagem pronto!', faltando.length ? '' : 'ok', 6000);
}
