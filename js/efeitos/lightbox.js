import { criarPicture, infoImagem } from '../midia.js';
import { rolagem } from './lenis-gsap.js';
// F20 — Visualização ampliada (R60, 13 §3.4.0): <dialog> modal com showModal() (foco preso e Esc nativos),
// imagem object-fit: contain até 1,5x do tamanho nativo, Anterior/Próximo, ← →, deslize (Pointer Events, 50 px),
// Esc fecha e o foco volta a quem abriu; lenis.stop()/start(). Entrada opacity + scale 0,98 → 1 no CSS.
// Grupos: [data-lightbox="leque" | "celulares" | "mosaico" | "peca-certa"]. Na F1: <Lightbox> + useLightbox().

export function initLightbox(raiz) {
  const dialogo = raiz.querySelector('#lightbox');
  const palco = dialogo.querySelector('[data-lightbox-palco]');
  const legenda = dialogo.querySelector('[data-lightbox-legenda]');
  const contador = dialogo.querySelector('[data-lightbox-contador]');
  let itens = [];
  let indice = 0;
  let origem = null;
  const dois = (n) => String(n).padStart(2, '0');

  const itensDoGrupo = (grupo) => [...raiz.querySelectorAll(`[data-lightbox="${grupo}"]`)]
    .filter((b) => b.offsetParent !== null || b.getClientRects().length)
    .map((b) => { const m = b.querySelector('[data-img]'); return { id: m.dataset.img, alt: m.dataset.alt || '' }; });

  function mostrar(i) {
    indice = (i + itens.length) % itens.length;
    const { id, alt } = itens[indice];
    const picture = criarPicture(id, { alt, sizes: '100vw', eager: true });
    const info = infoImagem(id);
    if (picture && info) picture.querySelector('img').style.setProperty('--max-w', `${Math.round(info.w * 1.5)}px`);
    palco.replaceChildren(picture || '');
    legenda.textContent = alt;
    contador.textContent = `${dois(indice + 1)} / ${dois(itens.length)}`;
  }
  function abrir(grupo, i, quem) {
    itens = itensDoGrupo(grupo);
    if (!itens.length) return;
    origem = quem || document.activeElement;
    mostrar(i);
    dialogo.showModal();
    // Foco inicial no fechar (o showModal escolheria "Imagem anterior"); setas do teclado já navegam
    dialogo.querySelector('[data-lightbox-acao="fechar"]')?.focus();
    rolagem.lenis?.stop();
  }
  function abrirPorId(id) {
    const botao = [...raiz.querySelectorAll('[data-lightbox]')].find((b) => b.querySelector(`[data-img="${id}"]`));
    if (!botao) return false;
    const grupo = botao.dataset.lightbox;
    // NC-15: id fora do grupo visível nesta largura (ex.: slide só de desktop no 390) não abre nada
    const i = itensDoGrupo(grupo).findIndex((x) => x.id === id);
    if (i < 0) return false;
    abrir(grupo, i, botao);
    return true;
  }

  const aoAbrir = (e) => {
    const b = e.target.closest('[data-lightbox]');
    if (!b) return;
    const grupo = b.dataset.lightbox;
    const ids = itensDoGrupo(grupo).map((x) => x.id);
    abrir(grupo, Math.max(0, ids.indexOf(b.querySelector('[data-img]').dataset.img)), b);
  };
  const aoAcao = (e) => {
    const b = e.target.closest('[data-lightbox-acao]');
    if (b) {
      const a = b.dataset.lightboxAcao;
      if (a === 'fechar') dialogo.close();
      else mostrar(indice + (a === 'proximo' ? 1 : -1));
    } else if (e.target === dialogo) dialogo.close();
  };
  const aoTeclar = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(indice + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(indice - 1); }
  };
  const aoFechar = () => {
    rolagem.lenis?.start();
    palco.replaceChildren();
    origem?.focus?.({ preventScroll: true });
  };
  let x0 = null;
  const aoTocar = (e) => { x0 = e.clientX; };
  const aoSoltar = (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) >= 50) mostrar(indice + (dx < 0 ? 1 : -1));
  };

  raiz.addEventListener('click', aoAbrir);
  dialogo.addEventListener('click', aoAcao);
  dialogo.addEventListener('keydown', aoTeclar);
  dialogo.addEventListener('close', aoFechar);
  palco.addEventListener('pointerdown', aoTocar);
  palco.addEventListener('pointerup', aoSoltar);
  const aoCancelarToque = () => { x0 = null; };
  palco.addEventListener('pointercancel', aoCancelarToque);
  // NC-20: devolve a função de limpeza; abrirPorId fica como propriedade (modo captura)
  const cleanup = () => {
    if (dialogo.open) dialogo.close();
    raiz.removeEventListener('click', aoAbrir);
    dialogo.removeEventListener('click', aoAcao);
    dialogo.removeEventListener('keydown', aoTeclar);
    dialogo.removeEventListener('close', aoFechar);
    palco.removeEventListener('pointerdown', aoTocar);
    palco.removeEventListener('pointerup', aoSoltar);
    palco.removeEventListener('pointercancel', aoCancelarToque);
  };
  return Object.assign(cleanup, { abrirPorId });
}
