import { pesoCarregadoKB } from './midia.js';
// Modo ?captura=1 (13 §3.9), para o Designer tirar as telas com o Edge headless sem depender de timing de scroll.
// Estado final de tudo (equivale a reduced-motion + efeitos no fim), sem Lenis, sem pins/triggers, vídeos no pôster,
// todas as imagens montadas na carga, data-pronto="1" quando decodificam, data-peso-kb preenchido.
// &prog=<efeito>:<0..1>[,…] congela reveal-contato, reveal-gestor, leque ou cresce-projeto numa fração e rola até a
// posição em que o scroll real teria essa fração (desligar com &rolar=0). &estado=menu | busca&q=… | lightbox&img=<id>.
// Fora de ?captura=1 este módulo só lê o parâmetro; nenhum outro código de captura executa.

const params = new URLSearchParams(location.search);
export const CAPTURA = params.get('captura') === '1';

function lerProgresso() {
  const mapa = new Map();
  (params.get('prog') || '').split(',').filter(Boolean).forEach((par) => {
    const [nome, valor] = par.split(':');
    const p = Math.min(1, Math.max(0, parseFloat(valor)));
    if (nome && Number.isFinite(p)) mapa.set(nome.trim(), p);
  });
  return mapa;
}

const topoNoDocumento = (el) => el.getBoundingClientRect().top + window.scrollY;

/** Posição de rolagem em que o efeito, com o scroll real, estaria na fração p (mesmos start/end dos efeitos). */
function posicaoNatural(raiz, nome, p) {
  const H = window.innerHeight;
  if (nome === 'reveal-contato') return topoNoDocumento(raiz.querySelector('#contato')) - H * (1 - 0.7 * p);
  if (nome === 'reveal-gestor') return topoNoDocumento(raiz.querySelector('#p-gestor .gestor__temas')) - H * (0.75 - 0.6 * p);
  if (nome === 'leque') {
    const palco = raiz.querySelector('.galeria__palco');
    return topoNoDocumento(palco) + palco.offsetHeight / 2 - H / 2;
  }
  if (nome === 'cresce-projeto') {
    const palco = raiz.querySelector('#p-mobilab .palco');
    const topoNaTela = H + p * (H / 2 - palco.offsetHeight / 2 - H);
    return topoNoDocumento(palco) - topoNaTela;
  }
  return null;
}

export async function iniciarCaptura({ raiz, imagens, efeitos, menu, busca, lightbox }) {
  const html = document.documentElement;
  html.classList.add('modo-captura');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  const prog = lerProgresso();
  prog.forEach((p, nome) => {
    const iniciar = efeitos[nome];
    if (!iniciar) { console.warn(`[captura] efeito desconhecido: ${nome}`); return; }
    iniciar();
    window.__fx?.[nome]?.progress(p);
  });

  await document.fonts.ready;
  await imagens.prontas();

  if (prog.size && params.get('rolar') !== '0') {
    const [nome, p] = prog.entries().next().value;
    const y = posicaoNatural(raiz, nome, p);
    if (y !== null) window.scrollTo(0, Math.max(0, Math.round(y)));
  }

  const estado = params.get('estado');
  if (estado === 'menu') menu.abrir();
  if (estado === 'busca') { busca.abrir(); busca.digitar(params.get('q') || ''); }
  if (estado === 'lightbox') {
    if (lightbox.abrirPorId(params.get('img') || '')) {
      const img = raiz.querySelector('#lightbox img');
      if (img) await img.decode().catch(() => {});
    } else console.warn('[captura] imagem não encontrada para o lightbox');
  }

  // Peso até o fim da seção 02: tudo menos vídeos e menos a mídia das seções 03, 04, 05 e rodapé (R84)
  const depois = new Set();
  raiz.querySelectorAll('#videos img, #galeria img, #contato img, .rodape img').forEach((img) => img.currentSrc && depois.add(img.currentSrc));
  raiz.querySelectorAll('#videos video').forEach((v) => v.poster && depois.add(new URL(v.poster, location.href).href));
  html.dataset.pesoKb = String(pesoCarregadoKB((n) => !/\.(mp4|webm)(\?|$)/.test(n) && !depois.has(n)));
  html.dataset.pesoTotalKb = String(pesoCarregadoKB((n) => !/\.(mp4|webm)(\?|$)/.test(n)));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  // Espera as transições CSS dos estados (menu/busca/lightbox, até --d-3) terminarem antes de liberar a captura
  if (estado) await Promise.all(raiz.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
  html.dataset.pronto = '1';
}
