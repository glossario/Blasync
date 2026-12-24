/* global gsap */
// F11 — Entrada do vídeo Peça Certa: cortina por transform (scaleY de uma camada --c-bg que sai) + scale 0,92 → 1,
// com scrub (13 C-05: mesma intenção do clip-path do Designer, só compositor). Abaixo de 1024: só opacity.
// Entrada dos dois vídeos 16:9 do par em sequência, sem scrub. A reprodução (F12) é o controlador de midia.js.
// Na F1: useGSAP no componente VideoAmplo / ParVideos.

export function initVideoSequencia(raiz, { desktop }) {
  const amplo = raiz.querySelector('.video--amplo');
  const quadro = amplo.querySelector('.video__quadro');
  const cortina = amplo.querySelector('.video__cortina');
  const par = raiz.querySelector('.videos__par');
  if (desktop) amplo.classList.add('fx-cortina');
  const ctx = gsap.context(() => {
    if (desktop) {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: quadro, start: 'top 95%', end: 'top 35%', scrub: 0.6 } })
        .fromTo(cortina, { scaleY: 1 }, { scaleY: 0, duration: 1 }, 0)
        .fromTo(quadro, { scale: 0.92 }, { scale: 1, duration: 1 }, 0);
    } else {
      gsap.from(quadro, { opacity: 0, duration: 0.64, ease: 'expo.out', scrollTrigger: { trigger: quadro, start: 'top 85%', toggleActions: 'play none none reverse' } });
    }
    gsap.from(par.querySelectorAll('.video--par'), {
      y: 24, opacity: 0, duration: 0.64, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: par, start: 'top 80%', toggleActions: 'play none none reverse' },
    });
  });
  return () => { ctx.revert(); amplo.classList.remove('fx-cortina'); };
}
