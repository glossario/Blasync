/* global gsap */
import { registrarEfeito } from './lenis-gsap.js';
// F16 — Dark Mode Reveal da emenda 04 → 05 (único de tela cheia, 13 §3.4.5, C-10, C-11).
// Uma camada --c-bg dentro do Contato, que sobe 1 tela sobre o fim da Galeria, abre em círculo a partir do
// ponto onde a trilha chega (centro da emenda) com scrub: start 'top bottom', end 'top 30%'. O conteúdo do
// Contato aparece por opacity depois de 60% do progresso. Celular: inset() (menos pixel repintado).
// Sem movimento: corte seco (a seção já é escura no CSS base). Na F1: useGSAP no componente Contato.

/**
 * NC-04: a navbar (marca clara) precisa saber onde está o topo da camada escura. topoEscuro() devolve o y, na janela,
 * do ponto mais alto já escuro da camada (Infinity sem efeito ou com progresso 0). A cada atualização da timeline o
 * documento recebe o evento 'revelacao'.
 */
export const revelacao = { topoEscuro: () => Infinity };
const avisar = () => document.dispatchEvent(new Event('revelacao'));

export function initRevealContato(raiz, { desktop, captura = false }) {
  const secao = raiz.querySelector('#contato');
  const camada = secao.querySelector('.contato__revelar');
  const conteudo = secao.querySelector('.contato__grade');
  secao.classList.add('fx-revelar');

  // Geometria em px, recalculada a cada refresh (invalidateOnRefresh)
  const emenda = () => camada.offsetHeight - secao.offsetHeight; // y da emenda dentro da camada
  const raio = () => Math.ceil(Math.hypot(camada.offsetWidth / 2, Math.max(emenda(), camada.offsetHeight - emenda())));
  const inicio = () => (desktop ? `circle(0px at 50% ${emenda()}px)` : `inset(${emenda()}px 0px 0px 0px)`);
  const fim = () => (desktop ? `circle(${raio()}px at 50% ${emenda()}px)` : 'inset(0px 0px 0px 0px)');

  let tl;
  const ctx = gsap.context(() => {
    tl = gsap.timeline({
      paused: captura,
      defaults: { ease: 'none' },
      onUpdate: avisar,
      ...(captura ? {} : {
        scrollTrigger: {
          trigger: secao, start: 'top bottom', end: 'top 30%', scrub: 0.6, invalidateOnRefresh: true,
          onToggle: (s) => { camada.style.willChange = s.isActive ? 'clip-path' : ''; },
        },
      }),
    });
    tl.fromTo(camada, { clipPath: inicio }, { clipPath: fim, duration: 1 }, 0)
      .fromTo(conteudo, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.6);
  });
  // O clip-path vai linear (ease none, duração 1 = duração da timeline): raio = p × raio(); inset de cima = emenda × (1 − p)
  revelacao.topoEscuro = () => {
    const p = tl.progress();
    if (p <= 0) return Infinity;
    const centro = camada.getBoundingClientRect().top + emenda();
    return desktop ? centro - p * raio() : centro - p * emenda();
  };
  registrarEfeito('reveal-contato', { progress: (p) => tl.progress(p) }, captura);
  return () => {
    ctx.revert();
    secao.classList.remove('fx-revelar');
    camada.style.willChange = '';
    revelacao.topoEscuro = () => Infinity;
    avisar();
  };
}
