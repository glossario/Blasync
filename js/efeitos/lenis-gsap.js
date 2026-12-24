/* global gsap, ScrollTrigger, Lenis */
// Integração Lenis + GSAP ScrollTrigger num loop só (10 A5, 13 §3.6) e navegação por âncora com foco.
// Na F1: hook useLenis() no layout raiz + utilitário irPara().

export const rolagem = { lenis: null };

const alturaNavbar = () => document.getElementById('navbar')?.offsetHeight || 0;

/** Rola até o alvo (Lenis se existir; senão nativo, que respeita scroll-padding-top) e move o foco. */
export function irPara(alvo, { focar = alvo } = {}) {
  if (!alvo) return;
  const aoChegar = () => {
    if (!focar) return;
    if (!focar.matches('a[href], button, input, [tabindex]')) focar.setAttribute('tabindex', '-1');
    focar.focus({ preventScroll: true });
  };
  if (rolagem.lenis) {
    rolagem.lenis.scrollTo(alvo, { offset: -alturaNavbar(), duration: 1.1, onComplete: aoChegar });
  } else {
    alvo.scrollIntoView({ block: 'start' });
    aoChegar();
  }
}

/** Links internos (#secao): rolam com irPara, atualizam o endereço e levam o foco ao destino. */
export function initAncoras(raiz) {
  const aoClicar = (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    const alvo = id ? document.getElementById(id) : null;
    if (!alvo) return;
    e.preventDefault();
    history.pushState(null, '', `#${id}`);
    irPara(alvo);
  };
  raiz.addEventListener('click', aoClicar);
  return () => raiz.removeEventListener('click', aoClicar);
}

/** Cria Lenis e liga ao ScrollTrigger. Só é chamado dentro de gsap.matchMedia() com no-preference. */
export function initLenisGsap() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.1 }); // syncTouch: false (padrão): toque rola nativo
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  rolagem.lenis = lenis;
  // NC-20: devolve a função de limpeza, com o lenis como propriedade
  const cleanup = () => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
    rolagem.lenis = null;
  };
  return Object.assign(cleanup, { lenis });
}

/** Registra um efeito para o modo ?captura=1 (window.__fx[nome].progress(p)). */
export function registrarEfeito(nome, controle, captura) {
  if (!captura) return;
  window.__fx = window.__fx || {};
  window.__fx[nome] = controle;
}
