/* global gsap */
import { registrarEfeito } from './lenis-gsap.js';
// F2 — Transição Hero → 02 (13 C-07, plano B do Designer): a peça A do Hero sai (opacity 1→0, scale 1→0,96)
// enquanto o palco do projeto 01 cresce de 0,86 para 1. Um único trigger com scrub. Celular: metade da amplitude.
// Na F1: useGSAP no componente da página (liga dois componentes irmãos).

export function initCresceProjeto(raiz, { desktop, captura = false }) {
  const pecaA = raiz.querySelector('#inicio .peca--a');
  const palco = raiz.querySelector('#p-mobilab .palco');
  const quadro = palco.querySelector('.palco__quadro');
  const amplitude = desktop ? 1 : 0.5;
  let tl;
  const ctx = gsap.context(() => {
    tl = gsap.timeline({
      paused: captura,
      defaults: { ease: 'none' },
      ...(captura ? {} : { scrollTrigger: { trigger: palco, start: 'top bottom', end: 'center center', scrub: 0.6 } }),
    });
    tl.fromTo(pecaA, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1 - 0.04 * amplitude, duration: 1 }, 0)
      .fromTo(quadro, { scale: 1 - 0.14 * amplitude }, { scale: 1, duration: 1 }, 0);
  });
  registrarEfeito('cresce-projeto', { progress: (p) => tl.progress(p) }, captura);
  return () => ctx.revert();
}
