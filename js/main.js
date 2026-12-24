/* global gsap, ScrollTrigger */
// Ponto de entrada: lê o manifest, monta <picture>/<video>, liga a interface que sempre existe e, só com
// prefers-reduced-motion: no-preference, cria Lenis + ScrollTrigger e os efeitos dentro de gsap.matchMedia().
// Na F1: App.tsx monta os componentes; cada initX vira useGSAP(() => initX(ref.current, ...), { scope: ref }).

import { CAPTURA, iniciarCaptura } from './captura.js';
import { carregarManifest, suporteAvif, montarImagens, montarVideos, iniciarVideos, economiaDeDados, registrarPeso } from './midia.js';
import { conferirDados } from './dados.js';
import { initLenisGsap, initAncoras } from './efeitos/lenis-gsap.js';
import { initHero } from './efeitos/hero.js';
import { initCresceProjeto } from './efeitos/cresce-projeto.js';
import { initPalcoMobilab, initMascaras, initTrocaPecaCerta, initPalcoBotoes } from './efeitos/troca-capturas.js';
import { initRevealGestor } from './efeitos/reveal-gestor.js';
import { initEntradas } from './efeitos/entradas.js';
import { initVideoSequencia } from './efeitos/video-sequencia.js';
import { initCarrossel, initLeque, prepararCircular, initRolagemCarrossel } from './efeitos/leque-carrossel.js';
import { initRevealContato } from './efeitos/reveal-contato.js';
import { initRevealCelulares } from './efeitos/reveal-celulares.js';
import { initTrilha, posicionarTrilha } from './efeitos/trilha.js';
import { initNavbar, initNavAtivo } from './efeitos/navbar.js';
import { initMarcaClara } from './efeitos/marca-clara.js';
import { initMenu } from './efeitos/menu.js';
import { initBusca } from './efeitos/busca.js';
import { initLightbox } from './efeitos/lightbox.js';

const raiz = document;
const html = document.documentElement;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

let refreshPendente = null;
function pedirRefresh() {
  if (typeof ScrollTrigger === 'undefined') return;
  clearTimeout(refreshPendente);
  refreshPendente = setTimeout(() => ScrollTrigger.refresh(), 250);
}

// NC-20: contrato único. Todo initX(raiz, opts) devolve uma função de limpeza (os que expõem comandos, como menu,
// busca, lightbox e carrossel, devolvem a função com os comandos como propriedades). iniciar() junta todas em
// `limpezas`; limpar() chama todas em ordem inversa. Na F1 isso é o retorno de cada useEffect/useGSAP.
let limpezas = [];
let mm = null;

async function iniciar() {
  html.classList.add('js');
  await Promise.all([carregarManifest(), suporteAvif()]);
  conferirDados(raiz);

  // antes de montarImagens: os clones do giro contínuo montam como as cartas reais
  prepararCircular(raiz.querySelector('.galeria__palco .carrossel'));
  prepararCircular(raiz.querySelector('.carrossel--celulares'));
  const imagens = montarImagens(raiz, { captura: CAPTURA, aoMontarLote: pedirRefresh });
  limpezas.push(imagens.cleanup, montarVideos(raiz, { captura: CAPTURA }));

  // Interface que existe em qualquer modo (sem movimento por scroll)
  const menu = initMenu(raiz);
  const busca = initBusca(raiz);
  const lightbox = initLightbox(raiz);
  const carrossel = initCarrossel(raiz, { profundidade: CAPTURA || !reduzido.matches, circular: true });
  // segundo carrossel: telas no celular (pedido do dono, 2026-12-24), mesma profundidade, sem leque
  // setas e teclado giram sem parar na última (circular); a rolagem da página passa as telas (initRolagemCarrossel)
  const celulares = initCarrossel(raiz, { profundidade: CAPTURA || !reduzido.matches, regiao: raiz.querySelector('.carrossel--celulares'), circular: true });
  const aoMudarMovimento = () => {
    carrossel.definirProfundidade(CAPTURA || !reduzido.matches);
    celulares.definirProfundidade(CAPTURA || !reduzido.matches);
  };
  reduzido.addEventListener('change', aoMudarMovimento);
  limpezas.push(
    initAncoras(raiz),
    menu,
    busca,
    lightbox,
    initNavAtivo(raiz),
    initMarcaClara(raiz), // opção B ligada no <html data-marca-clara="b"> (escolha do dono, 2026-12-20)
    posicionarTrilha(raiz),
    initPalcoBotoes(raiz),
    initFaixaConfeitaria(raiz),
    carrossel,
    celulares,
    () => reduzido.removeEventListener('change', aoMudarMovimento),
    iniciarVideos(raiz, { podeTocarSozinho: () => !CAPTURA && !reduzido.matches && !economiaDeDados() }),
  );

  if (CAPTURA) {
    const desktop = matchMedia('(min-width: 768px)').matches;
    await iniciarCaptura({
      raiz, imagens, menu, busca, lightbox,
      efeitos: {
        'cresce-projeto': () => initCresceProjeto(raiz, { desktop, captura: true }),
        'reveal-gestor': () => initRevealGestor(raiz, { desktop, captura: true }),
        leque: () => initLeque(raiz, { desktop, carrossel, captura: true }),
        'reveal-contato': () => initRevealContato(raiz, { desktop, captura: true }),
      },
    });
    return;
  }

  limpezas.push(registrarPeso(raiz));

  mm = gsap.matchMedia();
  mm.add({
    movimento: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 768px)',
    alto: '(min-height: 600px)',
  }, (contexto) => {
    const { movimento, desktop, alto } = contexto.conditions;
    if (!movimento) return undefined; // reduced-motion: nada é criado (0 triggers, sem Lenis)

    const fimLenis = initLenisGsap();
    html.classList.add('fx');
    // Criados na ordem da página; ScrollTrigger.sort() garante a ordem de refresh com os pins
    const efeitos = [
      initHero(raiz, { desktop }),
      initCresceProjeto(raiz, { desktop }),
      initPalcoMobilab(raiz, { desktop }),
      initMascaras(raiz),
      initRevealGestor(raiz, { desktop }),
      initTrocaPecaCerta(raiz),
      initEntradas(raiz, { desktop }),
      initVideoSequencia(raiz, { desktop }),
      initLeque(raiz, { desktop, alto, carrossel }),
      // rolando, os dois carrosséis da Galeria passam as cartas e a página segue (pedido do dono, 2026-12-24)
      alto ? initRolagemCarrossel(raiz, { carrossel, bloco: '.galeria__palco', inicio: Math.floor((carrossel.total() - 1) / 2) }) : () => {},
      alto ? initRolagemCarrossel(raiz, { carrossel: celulares, bloco: '.galeria__celulares' }) : () => {},
      // depois do pin dos celulares: o trigger de saída (mosaico) é medido já com o espaço do pin
      initRevealCelulares(raiz, { desktop }),
      initRevealContato(raiz, { desktop }),
      initTrilha(raiz, { lenis: fimLenis.lenis }),
      initNavbar(raiz),
    ];
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => {
      efeitos.reverse().forEach((f) => f());
      fimLenis();
      html.classList.remove('fx');
    };
  });

  const aoCarregar = () => pedirRefresh();
  window.addEventListener('load', aoCarregar, { once: true });
  limpezas.push(() => window.removeEventListener('load', aoCarregar));
  document.fonts?.ready.then(pedirRefresh);
}

/** Desfaz tudo o que iniciar() criou: efeitos (matchMedia), interface permanente e observadores. */
function limpar() {
  clearTimeout(refreshPendente);
  mm?.revert();
  mm = null;
  limpezas.reverse().forEach((f) => { if (typeof f === 'function') f(); });
  limpezas = [];
}

/** Indicador "1 / 3" da faixa de celulares da Confeitaria (celular e tablet). Posições lidas fora do scroll (NC-20). */
function initFaixaConfeitaria(r) {
  const faixa = r.querySelector('#p-confeitaria .escada');
  const indicador = r.querySelector('#p-confeitaria .escada__indicador');
  const itens = [...faixa.children];
  let posicoes = [];
  const medir = () => { posicoes = itens.map((el) => el.offsetLeft - faixa.offsetLeft); };
  let quadro = 0;
  const atualizar = () => {
    quadro = 0;
    const x = faixa.scrollLeft;
    let i = 0;
    posicoes.forEach((p, k) => { if (Math.abs(p - x) < Math.abs(posicoes[i] - x)) i = k; });
    indicador.textContent = `${i + 1} / ${itens.length}`;
  };
  const aoRolar = () => { if (!quadro) quadro = requestAnimationFrame(atualizar); };
  medir();
  faixa.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', medir);
  return () => {
    cancelAnimationFrame(quadro);
    faixa.removeEventListener('scroll', aoRolar);
    window.removeEventListener('resize', medir);
  };
}

window.addEventListener('pagehide', limpar);
// Ganchos de teste do critério do NC-20 (limpar e iniciar de novo sem duplicar ouvintes). Não existem na F1.
window.__prototipo = { iniciar, limpar };

iniciar().catch((erro) => console.error('[main] falha ao iniciar', erro));
