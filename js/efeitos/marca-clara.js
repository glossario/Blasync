import { infoVetor, urlMidia } from '../midia.js';
import { CAPTURA } from '../captura.js';
import { revelacao } from './reveal-contato.js';
import { faixaEscura } from './reveal-celulares.js';
// Marca para fundo claro (12b). O dono escolheu a opção B em 2026-12-20; o atributo <html data-marca-clara="b"> foi
// ligado fora do Front (veio com a decisão, registrada no 14). Vazio = desligado (navbar escura em toda a página, C-06).
// - Opção ligada (b): SVG do pipeline, lido do manifest (lista "vetores", id marca/blasync-wordmark-clara), NC-19.
// - Prévias ?marca-clara=a|c: cópias do 12b em prototipo/marca-clara/. SÓ REVISÃO; não vão para a F1.
// NC-12: o SVG só é pedido quando a Galeria chega a 1 tela de distância (fora do primeiro carregamento).
// NC-04: a navbar fica clara só quando TUDO atrás dela é papel: a Galeria cobre a faixa da navbar e a camada escura
// do reveal 04→05 ainda não chegou a ela. Em qualquer dúvida, fica escura (o padrão da C-06).
// Na F1: useMarcaClara() + o vetor do manifest (public/media/marca/).

const VETOR_B = 'marca/blasync-wordmark-clara';
const PREVIAS = { a: [2400, 427], c: [2592, 619] };

function fonteDaOpcao(opcao) {
  if (opcao === 'b') {
    const v = infoVetor(VETOR_B);
    if (!v) { console.error(`[marca-clara] vetor ausente no manifest: ${VETOR_B}`); return null; }
    return { src: urlMidia(v.svg), w: v.w, h: v.h };
  }
  if (opcao in PREVIAS) return { src: `marca-clara/opcao-${opcao}.svg`, w: PREVIAS[opcao][0], h: PREVIAS[opcao][1] };
  return null;
}

export function initMarcaClara(raiz) {
  const html = document.documentElement;
  const pedido = new URLSearchParams(location.search).get('marca-clara');
  if (['a', 'b', 'c'].includes(pedido)) html.dataset.marcaClara = pedido;
  const fonte = fonteDaOpcao(html.dataset.marcaClara);
  if (!fonte) return () => {};

  const header = raiz.querySelector('#navbar');
  const galeria = raiz.querySelector('#galeria');
  const celulares = galeria.querySelector('.galeria__celulares');
  let img = null;
  const criar = () => {
    if (img) return;
    img = document.createElement('img');
    img.className = 'navbar__wordmark-clara';
    img.alt = 'Blasync Technology';
    img.width = fonte.w;
    img.height = fonte.h;
    img.decoding = 'async';
    img.src = fonte.src;
    header.querySelector('.navbar__marca').append(img);
    pedir();
  };
  const perto = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { perto.disconnect(); criar(); }
  }, { rootMargin: '100% 0px' });

  let quadro = 0;
  const avaliar = () => {
    quadro = 0;
    const h = header.offsetHeight;
    const g = galeria.getBoundingClientRect();
    // A faixa escura dos celulares, no meio da Galeria, também deixa a navbar escura quando passa por trás dela
    // Com o reveal ligado, vale a parte já escura da camada; sem ele, a caixa da faixa
    const c = celulares?.getBoundingClientRect();
    const sobreFaixa = faixaEscura.cobre(h) ?? (Boolean(c) && c.top < h && c.bottom > 0);
    const clara = Boolean(img) && g.top <= 0 && g.bottom >= h && !sobreFaixa && revelacao.topoEscuro() > h;
    header.classList.toggle('navbar--clara', clara);
  };
  function pedir() { if (!quadro) quadro = requestAnimationFrame(avaliar); }

  if (CAPTURA) criar(); else perto.observe(galeria);
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  document.addEventListener('revelacao', pedir);
  pedir();
  return () => {
    perto.disconnect();
    cancelAnimationFrame(quadro);
    quadro = 0;
    window.removeEventListener('scroll', pedir);
    window.removeEventListener('resize', pedir);
    document.removeEventListener('revelacao', pedir);
    img?.remove();
    img = null;
    header.classList.remove('navbar--clara');
  };
}
