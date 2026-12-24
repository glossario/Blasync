/* global gsap, ScrollTrigger */
// F17 — Navbar deslizante (13 §3.4.0, 10 A4): esconde ao descer e mostra ao subir, só depois do Hero; sempre visível
// com foco dentro, menu/busca abertos e perto do fim. O tema claro sobre a Galeria (marca B, escolha do dono) é de
// marca-clara.js; este módulo só move a barra.
// initNavAtivo (sempre): marca o item da seção visível (texto --c-text + traço de 1 px, aria-current).
// Na F1: useNavbarDeslizante() + useSecaoAtiva().

export function initNavbar(raiz) {
  const header = raiz.querySelector('#navbar');
  const hero = raiz.querySelector('#inicio');
  let escondida = false;
  const mover = (esconder) => {
    if (esconder === escondida) return;
    escondida = esconder;
    gsap.to(header, { yPercent: esconder ? -100 : 0, duration: 0.3, ease: 'power2.out', overwrite: true });
  };
  const travada = () => header.contains(document.activeElement) || header.querySelector('[aria-expanded="true"]');
  const ctx = gsap.context(() => {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate(self) {
        if (self.scroll() < hero.offsetHeight || travada() || self.progress > 0.97) mover(false);
        else mover(self.direction === 1);
      },
    });
  });
  const aoFocar = () => mover(false);
  header.addEventListener('focusin', aoFocar);
  return () => { ctx.revert(); header.removeEventListener('focusin', aoFocar); gsap.set(header, { clearProps: 'transform' }); };
}

export function initNavAtivo(raiz) {
  const links = [...raiz.querySelectorAll('.navbar__link')];
  const secoes = links.map((a) => raiz.querySelector(a.getAttribute('href')));
  const visiveis = new Map();
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => visiveis.set(e.target, e.isIntersecting));
    const ativa = secoes.find((s) => visiveis.get(s));
    links.forEach((a, i) => {
      if (secoes[i] === ativa) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secoes.forEach((s) => s && obs.observe(s));
  return () => obs.disconnect();
}
