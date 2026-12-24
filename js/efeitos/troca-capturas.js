/* global gsap */
// F3 — Palco do Mobilab: pin + troca SEQUENCIAL de capturas (09 → 02 → 14), um scrub (13 §3.4.2, único pin do bloco).
// F4 — Quadro de Análises: revelação por máscara (clip-path: inset) do cadastro HPLC/UPLC/CG/IR, um scrub, sem pin.
//      Desde 2026-12-21 vale também para uma tela do Diagnóstico, Confeitaria, Barbearia, Gestor e MDM (initMascaras).
// F9 — Peça Certa: troca SEQUENCIAL das 2 capturas (03 → 07) dentro do notebook, um scrub, sem pin.
// NC-06 (decisão da sessão principal): nada de dupla exposição. A tela anterior sai (opacity → 0) antes de a próxima
// entrar (0 → 1): em qualquer progresso, no máximo UMA camada tem opacidade > 0. O intervalo entre as duas é curto
// (≈ 3% do pin) e mostra o fundo da moldura (--c-surface-1), nunca duas telas misturadas.
// initPalcoBotoes: alternativa sem movimento (reduced-motion e ?captura=1): primeira captura + Anterior/Próximo.
// Na F1: usePalco(), useMascara(), useTrocaCapturas() nos componentes de projeto.

/**
 * Timeline de troca sequencial: em cada instante t de `momentos`, a camada k sai em [t, t + d] e a k+1 entra em
 * [t + d, t + 2d]. Devolve uma timeline aninhável (posição 0 = início da timeline-mãe).
 */
function trocaSequencial(camadas, momentos, d) {
  gsap.set([...camadas].slice(1), { opacity: 0 }); // chamado dentro de gsap.context: o revert desfaz
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  momentos.forEach((t, k) => {
    tl.fromTo(camadas[k], { opacity: 1 }, { opacity: 0, duration: d, immediateRender: false }, t)
      .fromTo(camadas[k + 1], { opacity: 0 }, { opacity: 1, duration: d, immediateRender: false }, t + d);
  });
  return tl;
}

export function initPalcoMobilab(raiz, { desktop }) {
  if (!desktop) return () => {};
  const artigo = raiz.querySelector('#p-mobilab');
  const palco = artigo.querySelector('.palco');
  const camadas = artigo.querySelectorAll('.palco__camada');
  artigo.classList.add('fx-palco');
  const ctx = gsap.context(() => {
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: palco, start: 'center center', end: '+=120%', pin: true, scrub: 0.6 },
    })
      .add(trocaSequencial(camadas, [0.25, 0.6], 0.07), 0)
      .set({}, {}, 1);
  });
  return () => { ctx.revert(); artigo.classList.remove('fx-palco'); };
}

// F4 estendido (pedido do dono, 2026-12-21: "gostei do efeito do Quadro, repete nas outras telas"): a mesma
// revelação por máscara, da esquerda para a direita, numa tela de cada projeto que ainda não tinha movimento
// próprio. Mobilab (palco com pin) e Peça Certa (troca no notebook) ficam com o efeito que já têm.
const ALVOS_MASCARA = [
  '#p-quadro .quadro__cadastro',
  '#p-diagnostico .diag__figura > .midia:not(.diag__dialogo)',
  '#p-confeitaria .confeitaria__painel',
  '#p-barbearia .barbearia__painel',
  '#p-gestor .gestor__lembrete',
  '#p-mdm .mdm__login',
];

export function initMascaras(raiz) {
  const alvos = ALVOS_MASCARA.map((s) => raiz.querySelector(s)).filter(Boolean);
  const ctx = gsap.context(() => {
    alvos.forEach((alvo) => {
      gsap.fromTo(alvo, { clipPath: 'inset(0% 100% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: {
          trigger: alvo, start: 'top 90%', end: 'top 40%', scrub: 0.6,
          onToggle: (s) => { alvo.style.willChange = s.isActive ? 'clip-path' : ''; },
        },
      });
    });
  });
  return () => { ctx.revert(); alvos.forEach((a) => { a.style.willChange = ''; }); };
}

export function initTrocaPecaCerta(raiz) {
  const tela = raiz.querySelector('#p-peca-certa .peca__notebook');
  const camadas = tela.querySelectorAll('.peca__camada');
  tela.classList.add('fx-troca');
  const ctx = gsap.context(() => {
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: tela, start: 'top 60%', end: 'bottom 40%', scrub: 0.6 },
    })
      .add(trocaSequencial(camadas, [0.45], 0.08), 0)
      .set({}, {}, 1);
  });
  return () => { ctx.revert(); tela.classList.remove('fx-troca'); };
}

/** Sempre ativo: botões Anterior/Próximo do palco (visíveis só sem o efeito de pin). */
export function initPalcoBotoes(raiz) {
  const artigo = raiz.querySelector('#p-mobilab');
  const camadas = [...artigo.querySelectorAll('.palco__camada')];
  const contador = artigo.querySelector('.palco__contador');
  let i = 0;
  const mostrar = (n) => {
    i = (n + camadas.length) % camadas.length;
    camadas.forEach((c, k) => c.classList.toggle('is-ativa', k === i));
    contador.textContent = `${i + 1} / ${camadas.length}`;
  };
  const aoClicar = (e) => {
    const b = e.target.closest('[data-palco]');
    if (b) mostrar(i + (b.dataset.palco === 'proximo' ? 1 : -1));
  };
  artigo.addEventListener('click', aoClicar);
  return () => artigo.removeEventListener('click', aoClicar);
}
