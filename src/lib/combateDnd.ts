// Combate do D&D 3.5 que não depende do Discord: decisivo (ameaça, confirmação e multiplicador), dano no crítico,
// redução de dano, efeitos com duração (Fúria, magias de bônus e as condições do Livro do Jogador) e expulsar mortos-vivos.

// ---------- Decisivo ----------

/** "19-20/x2" → ameaça a partir do 19, ×2. "x3" → só no 20, ×3. "x3/x4" (armas duplas) usa o primeiro. */
export function lerDecisivo(texto: string | undefined) {
  const t = String(texto ?? '').replace(/\s/g, '').replace(/[–—]/g, '-');
  const faixa = /^(\d{1,2})-20/.exec(t), mult = /x(\d)/i.exec(t);
  return { de: faixa ? Math.max(2, Math.min(20, Number(faixa[1]))) : 20, mult: mult ? Math.max(2, Math.min(6, Number(mult[1]))) : 2 };
}

/**
 * Resolve um ataque: 1 natural erra, 20 natural acerta, senão total ≥ CA.
 * Se acertou com natural na margem de ameaça, a confirmação (outra rolagem com o mesmo bônus) precisa acertar a CA para virar crítico.
 */
export function resolverAtaqueDnd(a: { natural: number; total: number; ca: number | null; ameacaDe: number; confirmacao?: { natural: number; total: number } }) {
  const acertou = a.natural === 20 || (a.natural !== 1 && a.ca !== null && a.total >= a.ca);
  const decidido = a.natural === 20 || a.natural === 1 || a.ca !== null;
  const ameaca = acertou && a.natural >= a.ameacaDe;
  const c = a.confirmacao;
  const critico = ameaca && !!c && c.natural !== 1 && (c.natural === 20 || (a.ca !== null && c.total >= a.ca));
  return { acertou, decidido, ameaca, critico };
}

/** Dano do crítico: os dados e os bônus fixos multiplicados ("1d8+4" ×3 → "3d8+12"). Dano extra (fogo, ataque furtivo) fica fora. */
export function multiplicarDano(expr: string, mult: number) {
  if (mult <= 1) return expr;
  const termos = expr.replace(/\s/g, '').toLowerCase().match(/[+-]?[^+-]+/g) ?? [];
  return termos.map((t, i) => {
    const sinal = t.startsWith('-') ? '-' : i ? '+' : '';
    const corpo = t.replace(/^[+-]/, '');
    const d = /^(\d*)d(\d+)$/.exec(corpo);
    if (d) return `${sinal}${(Number(d[1] || 1)) * mult}d${d[2]}`;
    return /^\d+$/.test(corpo) ? `${sinal}${Number(corpo) * mult}` : `${sinal}${corpo}`;
  }).join('');
}

/** "5/prata" → { valor: 5, vence: 'prata' }. "10/–" vale contra tudo. */
export function lerRD(texto: string | undefined | null) {
  const m = /(\d+)\s*\/\s*([\p{L}\-–—]+(?:\s+(?:e|ou)\s+[\p{L}]+)?)/u.exec(String(texto ?? ''));
  return m ? { valor: Number(m[1]), vence: m[2].replace(/[–—]/g, '-') } : null;
}
/** Dano depois da RD (a RD tira o valor de cada golpe, até zero). */
export const danoComRD = (dano: number, rd: { valor: number } | null, vencida: boolean) => (rd && !vencida ? Math.max(0, dano - rd.valor) : dano);

// ---------- Efeitos ----------

export type ModsEfeito = Partial<Record<
  'forca' | 'destreza' | 'constituicao' | 'inteligencia' | 'sabedoria' | 'carisma' | 'ataque' | 'ataqueCorpo' | 'ataqueDist' | 'dano'
  | 'ca' | 'caContraCorpo' | 'caContraDist' | 'fort' | 'ref' | 'von' | 'resistencias' | 'pericias' | 'desloc', number>> & { perdeDes?: boolean; semAcao?: boolean };

export type Efeito = { id: string; nome: string; icone: string; mods: ModsEfeito; nota: string; tipo: 'condicao' | 'magia' | 'classe' };
const E = (id: string, nome: string, icone: string, tipo: Efeito['tipo'], mods: ModsEfeito, nota = ''): Efeito => ({ id, nome, icone, mods, nota, tipo });

/**
 * Regra da casa: nenhum debuff entra sozinho. A Fúria não deixa fatigado ao acabar (nem fatigado impede a Fúria),
 * a investida não tira 2 da CA de quem investiu e as condições não tiram a Destreza da CA do alvo por conta própria
 * (desprevenido só quando quem ataca marca). O mestre ainda põe qualquer condição à mão. Para voltar ao livro: false.
 * (Na página do mapa, a mesma regra está em SEM_DEBUFF_AUTOMATICO de src/mapa/js/14-dnd-regras.js.)
 */
export const SEM_DEBUFF_AUTOMATICO = true;

/** Efeitos do Livro do Jogador (glossário de condições, magias de bônus e habilidades de classe). */
export const EFEITOS_DND: Efeito[] = [
  E('furia', 'Fúria', '😡', 'classe', { forca: 4, constituicao: 4, von: 2, ca: -2 }, SEM_DEBUFF_AUTOMATICO ? 'Não usa perícias de concentração nem lança magias.' : 'Não usa perícias de concentração nem lança magias. Ao acabar: fatigado.'),
  E('furia-maior', 'Fúria maior', '😡', 'classe', { forca: 6, constituicao: 6, von: 3, ca: -2 }, SEM_DEBUFF_AUTOMATICO ? '' : 'Ao acabar: fatigado (até a Fúria incansável).'),
  E('furia-poderosa', 'Fúria poderosa', '😡', 'classe', { forca: 8, constituicao: 8, von: 4, ca: -2 }),
  E('investida', 'Investida', '🏃', 'classe', { ataque: 2, ca: -2 }, '+2 no ataque da investida, −2 na CA até o próximo turno.'),
  E('defesa-total', 'Defesa total', '🛡️', 'classe', { ca: 4 }, 'Não ataca nesta rodada.'),
  E('lutar-defensivamente', 'Lutar defensivamente', '🛡️', 'classe', { ataque: -4, ca: 2 }),
  E('bencao', 'Bênção', '🙏', 'magia', { ataque: 1 }, '+1 contra medo também.'),
  E('ajuda', 'Ajuda', '🙏', 'magia', { ataque: 1 }, '+1 contra medo e 1d8 + nível PV temporários.'),
  E('oracao', 'Oração', '🙏', 'magia', { ataque: 1, dano: 1, resistencias: 1, pericias: 1 }),
  E('heroismo', 'Heroísmo', '🦸', 'magia', { ataque: 2, resistencias: 2, pericias: 2 }),
  E('heroismo-maior', 'Heroísmo maior', '🦸', 'magia', { ataque: 4, resistencias: 4, pericias: 4 }, 'Imune a medo e PV temporários = nível (máx. 20).'),
  E('inspirar-coragem', 'Inspirar coragem', '🎶', 'magia', { ataque: 1, dano: 1 }, '+1 contra medo e enfeitiçar (+2 no 8º nível do bardo, +3 no 14º, +4 no 20º).'),
  E('forca-do-touro', 'Força do Touro', '🐂', 'magia', { forca: 4 }),
  E('agilidade-do-gato', 'Agilidade do Gato', '🐈', 'magia', { destreza: 4 }),
  E('vigor-do-urso', 'Vigor do Urso', '🐻', 'magia', { constituicao: 4 }),
  E('esplendor-da-aguia', 'Esplendor da Águia', '🦅', 'magia', { carisma: 4 }),
  E('sabedoria-da-coruja', 'Sabedoria da Coruja', '🦉', 'magia', { sabedoria: 4 }),
  E('astucia-da-raposa', 'Astúcia da Raposa', '🦊', 'magia', { inteligencia: 4 }),
  E('escudo-arcano', 'Escudo Arcano', '🛡️', 'magia', { ca: 4 }, 'Bloqueia Mísseis Mágicos.'),
  E('armadura-arcana', 'Armadura Arcana', '🛡️', 'magia', { ca: 4 }),
  E('escudo-da-fe', 'Escudo da Fé', '✨', 'magia', { ca: 2 }, '+1 a cada 6 níveis do conjurador (máx. +5).'),
  E('protecao-contra-o-mal', 'Proteção contra o Mal', '✨', 'magia', { ca: 2, resistencias: 2 }, 'Só contra criaturas más; impede controle mental.'),
  E('velocidade', 'Velocidade', '⚡', 'magia', { ataque: 1, ca: 1, ref: 1, desloc: 9 }, 'Um ataque a mais no ataque total.'),
  E('aumentar-pessoa', 'Aumentar Pessoa', '⬆️', 'magia', { forca: 2, destreza: -2, ataque: -1, ca: -1 }, 'Fica Grande: alcance 3 m e dano da arma maior.'),
  E('reduzir-pessoa', 'Reduzir Pessoa', '⬇️', 'magia', { forca: -2, destreza: 2, ataque: 1, ca: 1 }, 'Fica Pequeno.'),
  E('nublar', 'Nublar', '🌫️', 'magia', {}, 'Ataques contra ele têm 20% de chance de errar.'),
  E('deslocamento', 'Deslocamento', '🌫️', 'magia', {}, 'Ataques contra ele têm 50% de chance de errar.'),
  E('invisivel', 'Invisível', '👻', 'magia', { ataque: 2 }, 'O alvo do ataque perde a Des na CA; contra ele, 50% de chance de errar.'),
  E('abalado', 'Abalado', '😟', 'condicao', { ataque: -2, resistencias: -2, pericias: -2 }),
  E('amedrontado', 'Amedrontado', '😨', 'condicao', { ataque: -2, resistencias: -2, pericias: -2 }, 'Foge da fonte do medo.'),
  E('apavorado', 'Apavorado', '😱', 'condicao', { ataque: -2, resistencias: -2, pericias: -2 }, 'Larga o que segura e foge.'),
  E('enjoado', 'Enjoado', '🤢', 'condicao', { ataque: -2, dano: -2, resistencias: -2, pericias: -2 }),
  E('nauseado', 'Nauseado', '🤮', 'condicao', { semAcao: true }, 'Só uma ação de movimento por turno.'),
  E('fatigado', 'Fatigado', '😩', 'condicao', { forca: -2, destreza: -2 }, 'Não corre nem faz investida. Some depois de 8 horas de descanso.'),
  E('exausto', 'Exausto', '🥵', 'condicao', { forca: -6, destreza: -6 }, 'Metade do deslocamento. Vira fatigado depois de 1 hora de descanso.'),
  E('caido', 'Caído', '🛌', 'condicao', { ataqueCorpo: -4, caContraCorpo: -4, caContraDist: 4 }, 'Não ataca à distância (exceto besta).'),
  E('atordoado', 'Atordoado', '💫', 'condicao', { ca: -2, perdeDes: true, semAcao: true }, 'Larga o que segura e não age.'),
  E('pasmo', 'Pasmo', '😵', 'condicao', { semAcao: true }, 'Não age, mas defende normalmente.'),
  E('cego', 'Cego', '🙈', 'condicao', { ca: -2, perdeDes: true }, 'Seus ataques têm 50% de chance de errar; −4 em perícias de For e Des.'),
  E('surdo', 'Surdo', '🙉', 'condicao', {}, '−4 na iniciativa; 20% de falha nas magias com componente verbal.'),
  E('enredado', 'Enredado', '🕸️', 'condicao', { ataque: -2, destreza: -4 }, 'Metade do deslocamento.'),
  E('agarrado', 'Agarrado', '🤼', 'condicao', { perdeDes: true }, 'Perde a Des contra quem não está no agarrão.'),
  E('surpreso', 'Desprevenido', '😳', 'condicao', { perdeDes: true }, 'Ainda não agiu no combate.'),
  E('indefeso', 'Indefeso', '💤', 'condicao', { ca: -5, perdeDes: true, semAcao: true }, 'Paralisado, inconsciente ou amarrado: Des 0; sofre golpe de misericórdia.'),
  E('expulso', 'Expulso', '✝️', 'condicao', { semAcao: true }, 'Foge do clérigo por 10 rodadas (se não puder, defesa total).'),
  E('fascinado', 'Fascinado', '😶', 'condicao', { pericias: -4, semAcao: true }, 'Fica parado prestando atenção no efeito.'),
];
export const EFEITO_DND = new Map(EFEITOS_DND.map((e) => [e.id, e]));

/** Soma os modificadores de vários efeitos (perdeDes e semAcao se algum tiver). */
export function somarEfeitos(lista: ModsEfeito[]) {
  const total: ModsEfeito = {};
  for (const m of lista) for (const [k, v] of Object.entries(m)) {
    if (typeof v === 'boolean') (total as Record<string, unknown>)[k] = (total as Record<string, unknown>)[k] || v;
    else (total as Record<string, number>)[k] = ((total as Record<string, number>)[k] ?? 0) + Number(v);
  }
  return total;
}

/** Limpa os modificadores de um efeito montado à mão (forma de licantropo, magia de outro livro...). */
export function limparMods(v: unknown): ModsEfeito {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const r: ModsEfeito = {};
  for (const k of ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma', 'ataque', 'ataqueCorpo', 'ataqueDist', 'dano', 'ca', 'caContraCorpo', 'caContraDist', 'fort', 'ref', 'von', 'resistencias', 'pericias', 'desloc'] as const) {
    const n = Math.round(Number(o[k]));
    if (Number.isFinite(n) && n) r[k] = Math.max(-30, Math.min(30, n));
  }
  if (o.perdeDes) r.perdeDes = true;
  if (o.semAcao) r.semAcao = true;
  return r;
}

/** Duração da Fúria: 3 + o modificador de Constituição já com o bônus da fúria. */
export const rodadasDeFuria = (con: number, bonusCon = 4) => 3 + Math.floor((con + bonusCon - 10) / 2);

// ---------- Expulsar mortos-vivos (Livro do Jogador, tabela 8-9) ----------

/** O teste de expulsão (1d20 + Car) diz o DV máximo afetado, relativo ao nível do clérigo. */
export function dvMaximoDaExpulsao(teste: number, nivel: number) {
  const ajuste = teste <= 0 ? -4 : teste <= 3 ? -3 : teste <= 6 ? -2 : teste <= 9 ? -1 : teste <= 12 ? 0 : teste <= 15 ? 1 : teste <= 18 ? 2 : teste <= 21 ? 3 : 4;
  return nivel + ajuste;
}

export type MortoVivo = { id: number; nome: string; dv: number; distancia: number };
/**
 * Quem é expulso: os mais próximos primeiro, com DV até o máximo, enquanto sobrar dano de expulsão (2d6 + nível + Car).
 * Quem tem DV até a metade do nível do clérigo é destruído (clérigo bom) ou comandado (clérigo mau).
 */
export function resolverExpulsao(mortos: MortoVivo[], dvMax: number, danoExpulsao: number, nivel: number) {
  let resta = danoExpulsao;
  const afetados: (MortoVivo & { destruido: boolean })[] = [];
  for (const m of [...mortos].sort((a, b) => a.distancia - b.distancia || a.dv - b.dv)) {
    if (m.dv > dvMax || m.dv > resta) continue;
    resta -= m.dv;
    afetados.push({ ...m, destruido: m.dv <= Math.floor(nivel / 2) });
  }
  return { afetados, sobra: resta };
}
