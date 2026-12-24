// F19 — Trilha (motivo de continuidade, 12 §3.0): linha de 1 px na margem esquerda, nós e índices.
// posicionarTrilha (sempre): no Contato a linha desce até a altura do botão WhatsApp e dobra 90° até ele.
// initTrilha (só com movimento): progresso por scaleY escrito no evento scroll do Lenis (13 E4.1: não é ScrollTrigger
// e não conta como scrub). Sem movimento: estática. Na F1: componente <Trilha> + hook useProgressoTrilha(lenis).

export function posicionarTrilha(raiz) {
  const secao = raiz.querySelector('#contato');
  const trilha = secao.querySelector('.trilha--contato');
  const botao = secao.querySelector('#cta-whatsapp');
  const linha = trilha.querySelector('.trilha__linha');
  const medir = () => {
    const s = secao.getBoundingClientRect();
    const b = botao.getBoundingClientRect();
    const x = linha.getBoundingClientRect().left;
    const y = b.top + b.height / 2 - s.top;
    trilha.style.setProperty('--trilha-fim', `${Math.round(y)}px`);
    trilha.style.setProperty('--trilha-dobra', `${Math.max(0, Math.round(b.left - x))}px`);
  };
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(secao);
  document.fonts?.ready.then(medir);
  return () => ro.disconnect();
}

export function initTrilha(raiz, { lenis }) {
  const segmentos = [...raiz.querySelectorAll('.secao > .trilha')].map((t) => ({
    secao: t.parentElement,
    progresso: t.querySelector('.trilha__progresso'),
  }));
  document.documentElement.classList.add('fx-trilha');
  const atualizar = () => {
    const meio = window.innerHeight * 0.6;
    // lê tudo, depois escreve tudo (sem layout intercalado)
    const valores = segmentos.map(({ secao }) => {
      const r = secao.getBoundingClientRect();
      return Math.min(1, Math.max(0, (meio - r.top) / r.height));
    });
    segmentos.forEach(({ progresso }, i) => { progresso.style.transform = `scaleY(${valores[i].toFixed(4)})`; });
  };
  lenis.on('scroll', atualizar);
  atualizar();
  return () => {
    lenis.off?.('scroll', atualizar);
    document.documentElement.classList.remove('fx-trilha');
    segmentos.forEach(({ progresso }) => { progresso.style.transform = ''; });
  };
}
