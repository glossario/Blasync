/* global gsap, ScrollTrigger */
// Dark Mode Reveal da faixa dos celulares (pedido do dono, 2026-12-24): o mesmo efeito da emenda 04 → 05, nos dois sentidos.
// Uma camada --c-bg dentro da faixa, que passa 1 tela acima e 1 abaixo dela:
// - entrada: abre em círculo a partir do meio da borda de cima da faixa até cobrir a tela
//   (trigger = a faixa, 'top bottom' → 'top 30%');
// - saída (o reverso): fecha em círculo até o meio da borda de baixo e o papel da Galeria volta
//   (trigger = o mosaico, espelho da entrada: borda de baixo da faixa de 70% da tela até o topo).
//   O trigger é o mosaico e não a faixa porque a faixa é a que fica presa no pin; o mosaico vem depois do
//   pin-spacer e por isso já é medido com o espaço do pin.
// Celular: inset() no lugar do círculo (menos pixel repintado), como no Contato.
// O conteúdo da faixa aparece depois de 60% da entrada e some nos primeiros 40% da saída.
// Sem movimento: a faixa já é escura no CSS base (corte seco). Na F1: useGSAP no componente Galeria.

/**
 * A navbar (marca clara) pergunta se a parte escura cobre a faixa [0, h] da janela.
 * Sem o efeito, devolve null e a navbar usa a caixa da faixa.
 */
export const faixaEscura = { cobre: () => null };
const avisar = () => document.dispatchEvent(new Event('revelacao'));

export function initRevealCelulares(raiz, { desktop }) {
  const faixa = raiz.querySelector('.galeria__celulares');
  const mosaico = raiz.querySelector('#galeria .mosaico');
  if (!faixa || !mosaico) return () => {};
  const camada = document.createElement('div');
  camada.className = 'galeria__escuro';
  camada.setAttribute('aria-hidden', 'true');
  faixa.prepend(camada);
  faixa.classList.add('fx-faixa');
  const conteudo = [...faixa.children].filter((e) => e !== camada);

  // Geometria na camada (px): a faixa começa em 'acima' e termina em 'abaixo'
  const acima = () => faixa.getBoundingClientRect().top - camada.getBoundingClientRect().top;
  const abaixo = () => acima() + faixa.offsetHeight;
  const raioDe = (y) => Math.ceil(Math.hypot(camada.offsetWidth / 2, Math.max(y, camada.offsetHeight - y)));
  const margem = () => parseFloat(getComputedStyle(faixa).marginBottom) || 0;

  const estado = { e: 0, s: 0 };
  const desenhar = () => {
    const { e, s } = estado;
    let clip;
    if (s > 0) {
      const y = abaixo();
      clip = desktop ? `circle(${(1 - s) * raioDe(y)}px at 50% ${y}px)` : `inset(0px 0px ${s * (camada.offsetHeight - y)}px 0px)`;
    } else {
      const y = acima();
      clip = desktop ? `circle(${e * raioDe(y)}px at 50% ${y}px)` : `inset(${(1 - e) * y}px 0px 0px 0px)`;
    }
    camada.style.clipPath = clip;
    const op = Math.min(Math.min(Math.max((e - 0.6) / 0.4, 0), 1), 1 - Math.min(s / 0.4, 1));
    conteudo.forEach((el) => { el.style.opacity = op; });
    avisar();
  };

  const ctx = gsap.context(() => {
    gsap.to(estado, {
      e: 1, ease: 'none', onUpdate: desenhar,
      scrollTrigger: { trigger: faixa, start: 'top bottom', end: 'top 30%', scrub: 0.6, invalidateOnRefresh: true },
    });
    gsap.to(estado, {
      s: 1, ease: 'none', onUpdate: desenhar,
      scrollTrigger: {
        trigger: mosaico,
        start: () => `top ${Math.round(innerHeight * 0.7 + margem())}px`,
        end: () => `top ${Math.round(margem())}px`,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onToggle: (st) => { camada.style.willChange = st.isActive ? 'clip-path' : ''; },
      },
    });
    ScrollTrigger.addEventListener('refresh', desenhar);
  });
  desenhar();

  faixaEscura.cobre = (h) => {
    const { e, s } = estado;
    const topo = camada.getBoundingClientRect().top;
    if (s > 0) {
      const y = abaixo();
      const r = desktop ? (1 - s) * raioDe(y) : Infinity;
      const cima = desktop ? topo + y - r : topo;
      const baixo = desktop ? topo + y + r : topo + camada.offsetHeight - s * (camada.offsetHeight - y);
      return s < 1 && cima < h && baixo > 0;
    }
    if (e <= 0) return false;
    const y = acima();
    const cima = desktop ? topo + y - e * raioDe(y) : topo + (1 - e) * y;
    return cima < h && topo + camada.offsetHeight > 0;
  };

  return () => {
    ScrollTrigger.removeEventListener('refresh', desenhar);
    ctx.revert();
    camada.remove();
    faixa.classList.remove('fx-faixa');
    conteudo.forEach((el) => { el.style.opacity = ''; });
    faixaEscura.cobre = () => null;
    avisar();
  };
}
