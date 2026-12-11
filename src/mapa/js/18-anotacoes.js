// ======================================================================
// Anotações: o caderno pessoal (só quem escreve vê) e o do grupo (todos na mesa leem e escrevem).
// Salva sozinho enquanto a pessoa digita. Se outra pessoa mudar o caderno do grupo enquanto você escreve,
// o texto não é trocado no meio da digitação: aparece um aviso para ver a versão nova.
// ======================================================================

const notas = { aba: 'minha', timer: null, salvando: false, pendente: false, base: { minha: null, grupo: null }, sinc: { minha: '', grupo: '' } };

function textoNotas(tipo) { return ((estado.notas || {})[tipo] || {}).texto || ''; }

function painelAnotacoes() {
  if (!estado.notas) return;
  const ta = $('notas-texto'), aba = notas.aba;
  // Primeira vez (ou depois de salvar): o texto da caixa segue o servidor.
  for (const tipo of ['minha', 'grupo']) {
    const doServidor = estado.notas[tipo].em;
    if (notas.base[tipo] === null) notas.base[tipo] = doServidor;
  }
  const mudouFora = estado.notas[aba].em !== notas.base[aba];
  // Só segura o texto da caixa se a pessoa mudou algo que ainda não foi salvo.
  const digitando = ta.dataset.aba === aba && (!!notas.timer || notas.pendente || notas.salvando || ta.value !== notas.sinc[aba]);
  if (mudouFora && digitando && aba === 'grupo' && ta.value !== textoNotas('grupo')) $('notas-aviso').hidden = false;
  else if (!digitando) { ta.value = textoNotas(aba); notas.sinc[aba] = ta.value; ta.dataset.aba = aba; notas.base[aba] = estado.notas[aba].em; $('notas-aviso').hidden = true; }
  desenharRodapeNotas();
}

function desenharRodapeNotas(texto) {
  const aba = notas.aba, n = estado.notas && estado.notas[aba];
  $('notas-aba-minha').classList.toggle('ativa', aba === 'minha');
  $('notas-aba-grupo').classList.toggle('ativa', aba === 'grupo');
  $('notas-ajuda').textContent = aba === 'minha'
    ? 'Só você vê. Pistas, suspeitas, nomes de NPCs, planos do seu personagem.'
    : 'Todo mundo da mesa (e o mestre) lê e escreve aqui. Missões, mapa do caminho, quem deve o quê.';
  $('notas-texto').placeholder = aba === 'minha' ? 'Escreva aqui… (salva sozinho)' : 'Anotações do grupo… (salva sozinho e aparece para todos)';
  $('notas-conta').textContent = `${$('notas-texto').value.length.toLocaleString('pt-BR')} / 20.000`;
  if (texto) { $('notas-status').textContent = texto; return; }
  if (!n || !n.em) { $('notas-status').textContent = 'Nada anotado ainda.'; return; }
  const quando = new Date(n.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  $('notas-status').textContent = aba === 'grupo' && n.autor ? `Última mudança: ${n.autor}, ${quando}` : `Salvo em ${quando}`;
}

async function salvarNotas() {
  clearTimeout(notas.timer); notas.timer = null;
  if (notas.salvando) { notas.pendente = true; return; }
  const aba = notas.aba, texto = $('notas-texto').value;
  notas.salvando = true; notas.pendente = false;
  desenharRodapeNotas('Salvando…');
  try {
    const r = await post('notas/salvar', { tipo: aba, texto });
    // O estado volta pelo carregar(); a base passa a ser a versão que acabamos de gravar.
    if (estado.notas) { estado.notas[aba].texto = texto; estado.notas[aba].em = r.em; if (aba === 'grupo') estado.notas.grupo.autor = estado.voce.nome; }
    notas.base[aba] = r.em; notas.sinc[aba] = texto;
    $('notas-aviso').hidden = true;
    desenharRodapeNotas('✓ Salvo');
  } catch { desenharRodapeNotas('⚠️ Não salvou. Tente de novo em instantes.'); }
  finally {
    notas.salvando = false;
    if (notas.pendente) salvarNotas();
  }
}

function trocarAbaNotas(aba) {
  if (aba === notas.aba) return;
  if (notas.timer) salvarNotas();
  notas.aba = aba;
  const ta = $('notas-texto');
  ta.value = textoNotas(aba); ta.dataset.aba = aba; notas.base[aba] = estado.notas[aba].em; notas.sinc[aba] = ta.value;
  $('notas-aviso').hidden = true;
  desenharRodapeNotas();
}

$('notas-aba-minha').onclick = () => trocarAbaNotas('minha');
$('notas-aba-grupo').onclick = () => trocarAbaNotas('grupo');
$('notas-texto').addEventListener('input', () => {
  desenharRodapeNotas('Digitando…');
  clearTimeout(notas.timer);
  notas.timer = setTimeout(salvarNotas, 900);
});
$('notas-texto').addEventListener('blur', () => { if (notas.timer) salvarNotas(); });
$('notas-recarregar').onclick = () => {
  const ta = $('notas-texto');
  if (ta.value !== textoNotas('grupo') && !confirmarTroca()) return;
  ta.value = textoNotas('grupo'); notas.sinc.grupo = ta.value; notas.base.grupo = estado.notas.grupo.em; $('notas-aviso').hidden = true; desenharRodapeNotas();
};
// Sem diálogo do navegador: guarda o que a pessoa tinha escrito na área de transferência para não perder.
function confirmarTroca() {
  const meu = $('notas-texto').value;
  if (navigator.clipboard) navigator.clipboard.writeText(meu).catch(() => {});
  aviso('Seu texto foi copiado (Ctrl+V cola de volta) antes de trazer a versão nova.', '', 4500);
  return true;
}
window.addEventListener('beforeunload', () => { if (notas.timer) salvarNotas(); });
