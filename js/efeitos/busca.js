import { buscarProjetos } from '../dados.js';
import { irPara } from './lenis-gsap.js';
// F18 (parte 2) — Busca expansível (R76, 13 §3.4.0, C-13): botão 44 × 44 abre o campo (44 → 260 px no desktop,
// largura total sob a navbar no celular), foco automático; Esc, botão e perda de foco fecham e limpam.
// Combobox ARIA com listbox, setas ↑/↓, aria-activedescendant, Enter leva ao projeto (rola e foca o <h3>).
// Índice local gerado de dados.js. Na F1: <Busca> com useCombobox().

export function initBusca(raiz) {
  const caixa = raiz.querySelector('#busca');
  const botao = caixa.querySelector('.busca__botao');
  const painel = caixa.querySelector('#busca-painel');
  const campo = caixa.querySelector('#busca-campo');
  const lista = caixa.querySelector('#busca-lista');
  const status = caixa.querySelector('#busca-status');
  const header = caixa.closest('.navbar'); // NC-05: .navbar--busca-aberta esconde os links no desktop
  let resultados = [];
  let ativo = -1;
  const aberta = () => botao.getAttribute('aria-expanded') === 'true';

  function abrir() {
    botao.setAttribute('aria-expanded', 'true');
    painel.classList.add('aberta');
    header?.classList.add('navbar--busca-aberta');
    campo.tabIndex = 0;
    campo.focus();
  }
  function fechar(devolverFoco) {
    if (!aberta()) return;
    botao.setAttribute('aria-expanded', 'false');
    painel.classList.remove('aberta');
    header?.classList.remove('navbar--busca-aberta');
    campo.value = '';
    campo.tabIndex = -1;
    mostrar([]);
    status.textContent = '';
    if (devolverFoco) botao.focus();
  }
  function marcar(i) {
    ativo = i;
    [...lista.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
    if (i >= 0 && lista.children[i]) {
      campo.setAttribute('aria-activedescendant', lista.children[i].id);
      lista.children[i].scrollIntoView({ block: 'nearest' });
    } else campo.removeAttribute('aria-activedescendant');
  }
  function mostrar(itens) {
    resultados = itens;
    lista.replaceChildren(...itens.map((p, i) => {
      const li = document.createElement('li');
      li.id = `busca-op-${i}`;
      li.className = 'busca__opcao';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.dataset.slug = p.slug;
      const nome = document.createElement('span');
      nome.className = 'busca__nome';
      nome.textContent = p.nome;
      const cat = document.createElement('span');
      cat.className = 'rotulo';
      cat.textContent = p.categoria;
      li.append(nome, cat);
      return li;
    }));
    const temConsulta = campo.value.trim().length > 0;
    if (temConsulta && !itens.length) {
      const li = document.createElement('li');
      li.className = 'busca__vazio';
      li.setAttribute('role', 'presentation');
      li.textContent = 'Nenhum projeto encontrado';
      lista.append(li);
    }
    lista.hidden = !temConsulta;
    campo.setAttribute('aria-expanded', String(itens.length > 0));
    marcar(-1);
  }
  function ir(p) {
    fechar(false);
    const artigo = document.getElementById(`p-${p.slug}`);
    irPara(artigo, { focar: artigo.querySelector('.projeto__nome') });
  }

  const aoDigitar = () => {
    const itens = buscarProjetos(campo.value);
    mostrar(itens);
    if (!campo.value.trim()) status.textContent = '';
    else status.textContent = itens.length ? `${itens.length} ${itens.length === 1 ? 'resultado' : 'resultados'}` : 'Nenhum projeto encontrado';
  };
  const aoTeclar = (e) => {
    if (e.key === 'ArrowDown' && resultados.length) { e.preventDefault(); marcar((ativo + 1) % resultados.length); }
    else if (e.key === 'ArrowUp' && resultados.length) { e.preventDefault(); marcar((ativo - 1 + resultados.length) % resultados.length); }
    else if (e.key === 'Enter' && resultados.length) { e.preventDefault(); ir(resultados[Math.max(ativo, 0)]); }
    else if (e.key === 'Escape') { e.preventDefault(); fechar(true); }
  };
  const aoBotao = () => (aberta() ? fechar(true) : abrir());
  const aoEscolher = (e) => {
    const li = e.target.closest('[role="option"]');
    if (li) ir(resultados.find((p) => p.slug === li.dataset.slug));
  };
  const manterFoco = (e) => e.preventDefault(); // clique na lista não tira o foco do campo
  const aoSairFoco = (e) => { if (aberta() && !caixa.contains(e.relatedTarget)) fechar(false); };

  botao.addEventListener('click', aoBotao);
  campo.addEventListener('input', aoDigitar);
  campo.addEventListener('keydown', aoTeclar);
  lista.addEventListener('pointerdown', manterFoco);
  lista.addEventListener('click', aoEscolher);
  caixa.addEventListener('focusout', aoSairFoco);
  // NC-20: devolve a função de limpeza; os comandos do modo captura ficam como propriedades dela
  const cleanup = () => {
    fechar(false);
    botao.removeEventListener('click', aoBotao);
    campo.removeEventListener('input', aoDigitar);
    campo.removeEventListener('keydown', aoTeclar);
    lista.removeEventListener('pointerdown', manterFoco);
    lista.removeEventListener('click', aoEscolher);
    caixa.removeEventListener('focusout', aoSairFoco);
  };
  return Object.assign(cleanup, { abrir, fechar, digitar(texto) { campo.value = texto; aoDigitar(); } });
}
