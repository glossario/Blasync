/* global gsap */
// Entradas sem scrub (toggleActions) e o parallax da escada da Confeitaria (13 §3.4.2, §3.4.4):
// F22 texto de cada projeto (índice e nome sobem 24 px; "entre projetos"), F5 diálogos do Diagnóstico depois da tela,
// F6 escada de celulares da Confeitaria (1 scrub, só desktop), F7 celulares da Barbearia, F10 login do MDM,
// F15 mosaico da Galeria. Na F1: um hook useEntrada(ref) por componente + useParallax na Confeitaria.

const ENTRADA = { y: 24, opacity: 0, duration: 0.64, ease: 'expo.out', stagger: 0.06 };
const gatilho = (trigger, start = 'top 80%') => ({ trigger, start, toggleActions: 'play none none reverse' });

export function initEntradas(raiz, { desktop }) {
  const ctx = gsap.context(() => {
    // F22 — texto de cada projeto
    raiz.querySelectorAll('.projeto__texto').forEach((bloco) => {
      gsap.from(bloco.querySelectorAll(':scope > .rotulo, :scope > .projeto__nome'), { ...ENTRADA, scrollTrigger: gatilho(bloco, 'top 85%') });
    });
    // F5 — diálogos do Diagnóstico entram depois da tela principal ("analisa e depois limpa")
    const diag = raiz.querySelector('#p-diagnostico .diag__figura');
    gsap.from(diag.querySelectorAll('.diag__dialogo'), { ...ENTRADA, delay: 0.25, stagger: 0.18, scrollTrigger: gatilho(diag, 'top 60%') });
    // F6 — escada de celulares da Confeitaria: parallax escalonado num único scrub (desktop)
    if (desktop) {
      const escada = raiz.querySelector('#p-confeitaria .escada');
      const cel = escada.querySelectorAll('.escada__celular');
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: escada, start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
        .to(cel[0], { yPercent: -4 }, 0)
        .to(cel[1], { yPercent: -8 }, 0)
        .to(cel[2], { yPercent: -12 }, 0);
    }
    // F7 — celulares da Barbearia em sequência
    const barb = raiz.querySelector('#p-barbearia .barbearia__celulares');
    gsap.from(barb.children, { ...ENTRADA, scrollTrigger: gatilho(barb) });
    // F10 — login do MDM: desde 2026-12-21 entra com a máscara do Quadro (initMascaras, troca-capturas.js)
    // F15 — mosaico da Galeria em sequência
    const mosaico = raiz.querySelector('.mosaico');
    gsap.from(mosaico.children, { ...ENTRADA, scrollTrigger: gatilho(mosaico, 'top 75%') });
  });
  return () => ctx.revert();
}
