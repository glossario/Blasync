// F18 (parte 1) — Menu oculto (≤ 1023 px): botão com aria-expanded/aria-controls/aria-label; painel com
// visibility:hidden fechado; foco no 1º item ao abrir; fecha com Esc (foco volta ao botão), clique fora e ao
// escolher item. Transição de opacity + transform no CSS (--d-2), desligada em reduced-motion. Na F1: <MenuOculto>.

export function initMenu(raiz) {
  const botao = raiz.querySelector('.navbar__menu-botao');
  const painel = raiz.querySelector('#menu-painel');
  const mq = matchMedia('(max-width: 1023px)');
  const aberto = () => botao.getAttribute('aria-expanded') === 'true';

  function abrir() {
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    painel.classList.add('aberto');
    painel.querySelector('a')?.focus();
  }
  function fechar(devolverFoco) {
    if (!aberto()) return;
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    painel.classList.remove('aberto');
    if (devolverFoco) botao.focus();
  }
  const aoBotao = () => (aberto() ? fechar(true) : abrir());
  const aoTecla = (e) => { if (e.key === 'Escape' && aberto()) { e.preventDefault(); fechar(true); } };
  const aoFora = (e) => { if (aberto() && !painel.contains(e.target) && !botao.contains(e.target)) fechar(false); };
  const aoItem = (e) => { if (e.target.closest('a') && mq.matches) fechar(false); };
  const aoMudar = () => { if (!mq.matches) fechar(false); };
  const aoSairFoco = (e) => {
    if (aberto() && mq.matches && e.relatedTarget && !painel.contains(e.relatedTarget) && e.relatedTarget !== botao) fechar(false);
  };

  botao.addEventListener('click', aoBotao);
  document.addEventListener('keydown', aoTecla);
  document.addEventListener('pointerdown', aoFora);
  painel.addEventListener('click', aoItem);
  painel.addEventListener('focusout', aoSairFoco);
  mq.addEventListener('change', aoMudar);
  // NC-20: devolve a função de limpeza; abrir/fechar ficam como propriedades (modo captura)
  const cleanup = () => {
    fechar(false);
    botao.removeEventListener('click', aoBotao);
    document.removeEventListener('keydown', aoTecla);
    document.removeEventListener('pointerdown', aoFora);
    painel.removeEventListener('click', aoItem);
    painel.removeEventListener('focusout', aoSairFoco);
    mq.removeEventListener('change', aoMudar);
  };
  return Object.assign(cleanup, { abrir, fechar });
}
