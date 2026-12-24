/* global gsap */
// F1 — Entrada do mosaico do Hero + parallax discreto de B, C e D (13 §3.4.1).
// O texto do Hero NÃO anima (E4.3): só as peças do mosaico. Parallax agrupado numa timeline com um único scrub.
// Na F1: useGSAP(() => initHero(ref.current, opcoes), { scope: ref }).

export function initHero(raiz, { desktop }) {
  const hero = raiz.querySelector('#inicio');
  const ctx = gsap.context(() => {
    // Entrada no primeiro quadro, sem esperar imagem (o contêiner já tem a proporção)
    gsap.from(hero.querySelectorAll('.peca__midia'), {
      y: 24, opacity: 0, duration: 0.64, ease: 'expo.out', stagger: 0.06,
    });
    if (desktop) {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
        .to(hero.querySelector('.peca--b'), { yPercent: -8 }, 0)
        .to(hero.querySelector('.peca--c'), { yPercent: -12 }, 0)
        .to(hero.querySelector('.peca--d'), { yPercent: -4 }, 0);
    }
  }, hero);
  return () => ctx.revert();
}
