import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lerComandoMusica } from './ambientes.ts';

test('comandos de música do mapa: confere trilha, busca e volume', () => {
  const masmorra = { id: 'masmorra', nome: '🕯️ Masmorra', busca: 'dungeon ambience dark music dnd 1 hour', loop: true };
  assert.deepEqual(lerComandoMusica({ acao: 'ambiente', tipo: 'masmorra' }), { acao: 'trilha', trilha: masmorra });
  assert.deepEqual(lerComandoMusica({ acao: 'trilha', id: 'masmorra' }), { acao: 'trilha', trilha: masmorra });
  assert.equal(lerComandoMusica({ acao: 'ambiente', tipo: 'disco' }), 'Trilha desconhecida.');
  // Trilha da campanha: quem chama resolve o id.
  const vilao = { id: 't7', nome: 'Vilão', busca: 'https://youtu.be/x', loop: false };
  assert.deepEqual(lerComandoMusica({ acao: 'trilha', id: 't7' }, (id) => (id === 't7' ? vilao : undefined)), { acao: 'trilha', trilha: vilao });
  assert.deepEqual(lerComandoMusica({ acao: 'tocar', busca: 'x', agora: 1 }), { acao: 'tocar', busca: 'x', agora: true });
  assert.deepEqual(lerComandoMusica({ acao: 'remover', indice: 2 }), { acao: 'remover', indice: 2 });
  assert.equal(lerComandoMusica({ acao: 'remover', indice: -1 }), 'Música inválida.');
  assert.deepEqual(lerComandoMusica({ acao: 'limpar' }), { acao: 'limpar' });
  assert.deepEqual(lerComandoMusica({ acao: 'tocar', busca: '  Mamonas  ' }), { acao: 'tocar', busca: 'Mamonas' });
  assert.equal(lerComandoMusica({ acao: 'tocar', busca: ' ' }), 'Escreva o nome da música ou cole o link.');
  assert.deepEqual(lerComandoMusica({ acao: 'volume', volume: 250 }), { acao: 'volume', volume: 100 });
  assert.deepEqual(lerComandoMusica({ acao: 'pular' }), { acao: 'pular' });
  assert.equal(lerComandoMusica({ acao: 'explodir' }), 'Comando de música desconhecido.');
});

test('trilha nova da campanha: precisa de nome e link; playlist do Spotify não', async () => {
  const { lerTrilhaNova } = await import('./ambientes.ts');
  assert.deepEqual(lerTrilhaNova({ nome: '  Tema   do vilão ', busca: ' https://youtu.be/abc ' }), { nome: 'Tema do vilão', busca: 'https://youtu.be/abc', loop: true });
  assert.deepEqual(lerTrilhaNova({ nome: 'Uma vez', busca: 'x', loop: false }), { nome: 'Uma vez', busca: 'x', loop: false });
  assert.match(lerTrilhaNova({ nome: '', busca: 'x' }) as string, /nome/);
  assert.match(lerTrilhaNova({ nome: 'a', busca: '' }) as string, /link/);
  assert.match(lerTrilhaNova({ nome: 'a', busca: 'https://open.spotify.com/playlist/37i9dQ' }) as string, /Spotify/);
});

test('link do YouTube: tira o Mix e o rastreio, e acha o vídeo em qualquer formato', async () => {
  const { normalizarLinkYoutube: n } = await import('./ambientes.ts');
  const v = 'https://www.youtube.com/watch?v=oGunJrS8SWs';
  // O link que falhou de verdade: vídeo tocando no Mix do YouTube.
  assert.equal(n('https://www.youtube.com/watch?v=oGunJrS8SWs&list=RDoGunJrS8SWs&start_radio=1'), v);
  assert.equal(n('https://youtu.be/oGunJrS8SWs?si=AbCdEf123'), v);
  assert.equal(n('https://m.youtube.com/watch?v=oGunJrS8SWs&t=42s'), v);
  assert.equal(n('https://music.youtube.com/watch?v=oGunJrS8SWs&feature=share'), v);
  assert.equal(n('https://www.youtube.com/shorts/oGunJrS8SWs'), v);
  assert.equal(n(' https://www.youtube.com/embed/oGunJrS8SWs '), v);
  // Playlist de verdade: as trilhas guardam; a música pedida fica só com o vídeo.
  const comLista = 'https://www.youtube.com/watch?v=oGunJrS8SWs&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG&index=3';
  assert.equal(n(comLista), v);
  assert.equal(n(comLista, { playlist: true }), 'https://www.youtube.com/watch?v=oGunJrS8SWs&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG');
  assert.equal(n('https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG&si=x'), 'https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG');
  // O que não é link do YouTube fica como está.
  assert.equal(n('taverna medieval'), 'taverna medieval');
  assert.equal(n('https://soundcloud.com/a/b'), 'https://soundcloud.com/a/b');
});

test('link do Spotify: reconhece o tipo e tira "título artista" da página da música', async () => {
  const { linkDoSpotify, buscaDaPaginaSpotify } = await import('./ambientes.ts');
  assert.deepEqual(linkDoSpotify('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc'), { tipo: 'track' });
  assert.deepEqual(linkDoSpotify('https://open.spotify.com/intl-pt/track/4cOdK2wGLETKBW3PvgPWqT'), { tipo: 'track' });
  assert.deepEqual(linkDoSpotify('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'), { tipo: 'playlist' });
  assert.equal(linkDoSpotify('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), null);
  const html = '<meta property="og:title" content="Don&#x27;t Stop Me Now"/><meta property="og:description" content="Queen · Jazz · Song · 1978"/>';
  assert.equal(buscaDaPaginaSpotify(html), "Don't Stop Me Now Queen");
  assert.equal(buscaDaPaginaSpotify('<html></html>'), null);
});
