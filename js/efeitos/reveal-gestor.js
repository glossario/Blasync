/* global gsap */
import { registrarEfeito } from './lenis-gsap.js';
// F8 — Dark Mode Reveal do produto (Gestor de Demandas): o tema escuro se espalha em círculo a partir do canto
// superior direito sobre o tema claro. clip-path com scrub, janela curta (60 vh), sem pin; will-change só ativo.
// Celular: fade (13 C-11). Sem movimento: claro e escuro lado a lado (CSS base). O estado inicial só existe aqui (10 §1).
// Na F1: useGSAP no componente ProjetoGestor.

export function initRevealGestor(raiz, { desktop, captura = false }) {
  const artigo = raiz.querySelector('#p-gestor');
  const temas = artigo.querySelector('.gestor__temas');
  const escuro = artigo.querySelector('.gestor__tema--escuro');
  const prop = desktop ? 'clip-path' : 'opacity';
  artigo.classList.add('fx-gestor');
  let tl;
  const ctx = gsap.context(() => {
    tl = gsap.timeline({
      paused: captura,
      defaults: { ease: 'none' },
      ...(captura ? {} : {
        scrollTrigger: {
          trigger: temas, start: 'top 75%', end: 'top 15%', scrub: 0.6,
          onToggle: (s) => { escuro.style.willChange = s.isActive ? prop : ''; },
        },
      }),
    });
    if (desktop) tl.fromTo(escuro, { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: 1 });
    else tl.fromTo(escuro, { opacity: 0 }, { opacity: 1, duration: 1 });
  });
  registrarEfeito('reveal-gestor', { progress: (p) => tl.progress(p) }, captura);
  return () => { ctx.revert(); artigo.classList.remove('fx-gestor'); escuro.style.willChange = ''; };
}
