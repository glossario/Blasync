/* global gsap, ScrollTrigger */
import { registrarEfeito } from './lenis-gsap.js';
// F14 — Carrossel com profundidade (sempre presente): scroll-snap nativo; scale/opacity/translateZ de cada carta
// recalculados no evento scroll do próprio contêiner (10 A3). Botões, setas, toque nativo, contador, sem autoplay.
// F13 — Leque (só com movimento): 1 scrub SEM pin (pedido do dono, 2026-12-24: o pin de 120% parecia rolagem travada);
// as cartas saem empilhadas quando a Galeria entra, abrem em leque (rotação ±21°, passo 7°, deslocamento 92 px,
// origem 50% 120%) e assentam no carrossel quando o palco chega ao meio da janela. Celular: 5 cartas, ±10°.
// O mesmo initCarrossel serve aos dois carrosséis da Galeria (o de celulares sem leque), nos mesmos dois modos
// (pedido do dono, 2026-12-24): rolando a página, as telas passam uma a uma até a última e a página segue
// (initRolagemCarrossel: pin curto, sem scrub de posição); pelas setas/teclado o carrossel é circular, nunca para
// na última (clones de cada lado, normalizados quando a rolagem assenta).
// Celular com altura útil < 600 px: sem pin, entrada em sequência. Na F1: <Carrossel> + useLeque().

const CLONE = 'carrossel__slide--clone';

/** Duplica as cartas antes e depois das reais para o giro contínuo. Chamar ANTES de montarImagens: os clones
 *  têm data-img e montam como as reais. Clones: aria-hidden, fora do Tab, sem grupo de ampliação. */
export function prepararCircular(regiao) {
  const trilho = regiao?.querySelector('.carrossel__trilho');
  if (!trilho || trilho.querySelector('.' + CLONE)) return;
  const reais = [...trilho.querySelectorAll('.carrossel__slide')];
  const clonar = (s) => {
    const c = s.cloneNode(true);
    c.classList.add(CLONE);
    c.setAttribute('aria-hidden', 'true');
    c.removeAttribute('role'); c.removeAttribute('aria-roledescription'); c.removeAttribute('aria-label');
    c.querySelectorAll('[data-lightbox]').forEach((b) => { b.removeAttribute('data-lightbox'); b.tabIndex = -1; });
    c.querySelectorAll('[data-alt]').forEach((m) => { m.dataset.alt = ''; });
    c.querySelectorAll('.sr-only').forEach((x) => x.remove());
    return c;
  };
  trilho.prepend(...reais.map(clonar));
  trilho.append(...reais.map(clonar));
}

export function initCarrossel(raiz, { profundidade = true, regiao = raiz.querySelector('.carrossel'), circular = false } = {}) {
  const trilho = regiao.querySelector('.carrossel__trilho');
  const contador = regiao.querySelector('.carrossel__contador');
  const botoes = regiao.querySelectorAll('[data-carrossel]');
  const todos = [...trilho.querySelectorAll('.carrossel__slide')];
  let comProfundidade = profundidade;
  let emLeque = false;

  // NC-20: geometria lida uma vez (na carga, no resize e ao mudar de modo), nunca dentro do evento de scroll.
  // offsetLeft não muda com os transforms do leque nem da profundidade, então o cache vale até o próximo resize.
  // base = posição da 1ª carta real entre as visíveis; n = número de cartas reais (sem clones: base 0, n = todas)
  let geo = { vis: [], centros: [], passo: 1, meia: 0, base: 0, n: 0 };
  function medir() {
    const vis = todos.filter((s) => getComputedStyle(s).display !== 'none');
    const reais = vis.filter((s) => !s.classList.contains(CLONE));
    geo = {
      vis,
      centros: vis.map((s) => s.offsetLeft + s.offsetWidth / 2),
      passo: vis[0] ? vis[0].offsetWidth : 1,
      meia: trilho.clientWidth / 2,
      base: Math.max(0, vis.indexOf(reais[0])),
      n: reais.length,
    };
    reais.forEach((s, i) => s.setAttribute('aria-label', `${i + 1} de ${reais.length}`));
  }
  const visiveis = () => geo.vis;
  const real = (k) => (((k - geo.base) % geo.n) + geo.n) % geo.n; // índice da carta real que a posição k mostra
  const indiceDe = (c) => {
    let melhor = 0;
    geo.centros.forEach((x, i) => { if (Math.abs(x - c) < Math.abs(geo.centros[melhor] - c)) melhor = i; });
    return melhor;
  };
  const indiceAtual = () => indiceDe(trilho.scrollLeft + geo.meia);
  const dois = (n) => String(n).padStart(2, '0');

  function atualizar() {
    quadro = 0;
    const { vis, centros, passo } = geo;
    const c = trilho.scrollLeft + geo.meia; // única leitura de layout por quadro
    vis.forEach((s, i) => {
      const carta = s.firstElementChild;
      if (emLeque) return; // o leque controla as cartas
      if (!comProfundidade) { carta.style.transform = ''; carta.style.opacity = ''; s.style.zIndex = ''; return; }
      const d = Math.min(Math.abs(centros[i] - c) / passo, 3);
      const escala = d <= 1 ? 1 - 0.2 * d : d <= 2 ? 0.8 - 0.18 * (d - 1) : 0.62;
      const opacidade = d <= 1 ? 1 - 0.1 * d : d <= 2 ? 0.9 - 0.2 * (d - 1) : 0.7;
      carta.style.transform = `translateZ(${(-d * 40).toFixed(1)}px) scale(${escala.toFixed(3)})`;
      carta.style.opacity = opacidade.toFixed(3);
      if (!emLeque) s.style.zIndex = String(10 - Math.round(d));
    });
    contador.textContent = `${dois(real(indiceDe(c)) + 1)} / ${dois(geo.n)}`;
    if (circular) agendarNormalizar();
  }
  let quadro = 0;
  const aoRolar = () => { if (!quadro) quadro = requestAnimationFrame(atualizar); };
  const definirPlano = () => regiao.classList.toggle('carrossel--plano', !comProfundidade);

  function irPara(i, suave = true) {
    const vis = visiveis();
    const alvo = vis[Math.max(0, Math.min(vis.length - 1, i))];
    if (!alvo) return;
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = vis.indexOf(alvo);
    pedido = k;
    trilho.scrollTo({ left: geo.centros[k] - geo.meia, behavior: suave && !reduzir ? 'smooth' : 'auto' });
  }
  let pedido = -1; // última posição pedida (setas, teclado, rolagem); o refresh do ScrollTrigger pode mexer no trilho
  let destino = null; // circular: posição pedida pelas setas enquanto a rolagem anterior ainda anda (cliques rápidos)
  const irParaReal = (r, suave = true) => { destino = null; irPara(geo.base + Math.max(0, Math.min(geo.n - 1, r)), suave); };
  const centralizar = () => irParaReal(Math.floor((geo.n - 1) / 2), false);

  // Circular: parou num clone → salta, sem animação, para a carta real igual (mesma geometria, mesma profundidade).
  // Lido quando a rolagem assenta (scrollend, ou 180 ms sem scroll onde não há scrollend).
  let espera = 0;
  function normalizar() {
    espera = 0;
    if (emLeque || !geo.n) return;
    const k = indiceAtual();
    if (Math.abs(trilho.scrollLeft - (geo.centros[k] - geo.meia)) > 2) return; // ainda não assentou
    destino = null;
    pedido = geo.base + real(k); // inclui o arrasto por toque
    if (k >= geo.base && k < geo.base + geo.n) return;
    trilho.scrollTo({ left: geo.centros[geo.base + real(k)] - geo.meia, behavior: 'auto' });
  }
  function agendarNormalizar() { clearTimeout(espera); espera = setTimeout(normalizar, 180); }

  const passar = (d) => {
    if (!circular) { irPara(Math.max(0, Math.min(geo.n - 1, indiceAtual() + d))); return; }
    // os clones dão a volta; normalizar() traz de volta às reais quando assenta. Cliques seguidos somam ao destino;
    // perto da ponta dos clones, desloca um ciclo inteiro sem animação (a geometria se repete: nada pula na tela)
    let k = (destino ?? indiceAtual()) + d;
    if (k < 1 || k > geo.vis.length - 2) {
      const sentido = k < 1 ? 1 : -1;
      const ciclo = geo.centros[geo.base + geo.n] - geo.centros[geo.base];
      trilho.scrollTo({ left: trilho.scrollLeft + sentido * ciclo, behavior: 'auto' });
      k += sentido * geo.n;
    }
    destino = k;
    irPara(k);
  };
  const aoClicar = (e) => {
    const b = e.target.closest('[data-carrossel]');
    if (b && !emLeque) { passar(b.dataset.carrossel === 'proximo' ? 1 : -1); return; }
    // clique numa carta clone: amplia a carta real equivalente
    const clone = e.target.closest('.' + CLONE);
    if (clone && !emLeque) {
      const k = geo.vis.indexOf(clone);
      geo.vis[geo.base + real(k)]?.querySelector('[data-lightbox]')?.click();
    }
  };
  const aoTeclar = (e) => {
    const mapa = { ArrowRight: 1, ArrowLeft: -1 };
    if (emLeque) return;
    if (e.key in mapa) { e.preventDefault(); passar(mapa[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); irParaReal(0); }
    else if (e.key === 'End') { e.preventDefault(); irParaReal(geo.n - 1); }
  };
  // circular: mantém a carta que estava no centro (o modo rolagem depende dela); os outros recentralizam
  const aoRedimensionar = () => {
    const r = circular && geo.n ? real(indiceAtual()) : null;
    medir();
    if (r === null) centralizar(); else irParaReal(r, false);
    atualizar();
  };

  regiao.addEventListener('click', aoClicar);
  trilho.addEventListener('keydown', aoTeclar);
  trilho.addEventListener('scroll', aoRolar, { passive: true });
  if (circular) trilho.addEventListener('scrollend', normalizar);
  window.addEventListener('resize', aoRedimensionar);
  definirPlano();
  medir();
  centralizar();
  atualizar();

  // NC-20: devolve a função de limpeza; os comandos usados pelo leque ficam como propriedades
  const cleanup = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    clearTimeout(espera);
    trilho.removeEventListener('scrollend', normalizar);
    regiao.removeEventListener('click', aoClicar);
    trilho.removeEventListener('keydown', aoTeclar);
    trilho.removeEventListener('scroll', aoRolar);
    window.removeEventListener('resize', aoRedimensionar);
    regiao.classList.remove('carrossel--plano');
  };
  return Object.assign(cleanup, {
    visiveis,
    atualizar,
    centralizar,
    irParaReal,
    passar,
    total: () => geo.n,
    reais: () => geo.vis.filter((s) => !s.classList.contains(CLONE)),
    /** volta, sem animação, à última carta pedida (depois de um refresh que mexeu no trilho) */
    restaurar() { if (pedido >= 0 && geo.n) irParaReal(real(pedido), false); },
    medir,
    definirProfundidade(v) {
      comProfundidade = v;
      definirPlano(); // a calha muda os centros
      medir();
      centralizar();
      atualizar();
    },
    definirLeque(v) {
      emLeque = v;
      regiao.parentElement.classList.toggle('em-leque', v);
      botoes.forEach((b) => { b.disabled = v; });
      // No leque as cartas ficam opacas e em tamanho cheio; a profundidade volta ao sair dele
      if (v) visiveis().forEach((s) => { s.firstElementChild.style.transform = ''; s.firstElementChild.style.opacity = ''; });
      else atualizar();
    },
  });
}

export function initLeque(raiz, { desktop, alto = true, carrossel, captura = false }) {
  const palco = raiz.querySelector('.galeria__palco');
  carrossel.centralizar();
  const vis = carrossel.reais(); // os clones do giro contínuo ficam fora do leque (escondidos por .em-leque)

  // Celular baixo: sem pin, entrada em sequência
  if (!captura && !desktop && !alto) {
    const ctx = gsap.context(() => {
      gsap.from(vis, { y: 24, opacity: 0, duration: 0.64, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: palco, start: 'top 80%', toggleActions: 'play none none reverse' } });
    });
    return () => ctx.revert();
  }

  const meio = (vis.length - 1) / 2;
  const rotacao = desktop ? 7 : 5;
  const deslocamento = desktop ? 92 : 46;
  const passo = () => vis[1].offsetLeft - vis[0].offsetLeft;
  const zLeque = (i) => 10 + Math.abs(i - meio) * 2; // z-index crescente do centro para fora

  let leque = null;
  const aoAtualizar = (p) => {
    const agora = p < 0.85;
    if (agora === leque) return;
    leque = agora;
    carrossel.definirLeque(agora);
    if (agora) vis.forEach((s, i) => { s.style.zIndex = String(zLeque(i)); });
  };

  palco.classList.add('fx-leque');
  let tl;
  const ctx = gsap.context(() => {
    tl = gsap.timeline({
      paused: captura,
      defaults: { ease: 'none' },
      onUpdate: () => aoAtualizar(tl.progress()),
      ...(captura ? {} : { scrollTrigger: {
        trigger: palco, start: 'top 85%', end: 'center center', scrub: 0.6, invalidateOnRefresh: true,
        // o refresh (imagens montando, resize) re-renderiza a timeline sem onUpdate: o leque ficava "aberto" e as
        // setas desligadas com as cartas já assentadas (bug relatado pelo dono, 2026-12-24)
        onRefresh: (st) => { leque = null; aoAtualizar(st.progress); },
      } }),
    });
    vis.forEach((s, i) => {
      const k = i - meio;
      tl.fromTo(s, { x: () => -k * passo(), rotation: 0, scale: 1 },
        { x: () => -k * passo() + k * deslocamento, rotation: k * rotacao, scale: 1 - Math.abs(k) * 0.04, duration: 0.6 }, 0)
        .to(s, { x: 0, rotation: 0, scale: 1, duration: 0.4 }, 0.6);
    });
  });
  aoAtualizar(0);
  registrarEfeito('leque', { progress: (p) => { tl.progress(p); aoAtualizar(p); } }, captura);
  return () => { ctx.revert(); palco.classList.remove('fx-leque'); carrossel.definirLeque(false); };
}

/** Modo rolagem dos carrosséis da Galeria (pedido do dono, 2026-12-24): com o bloco no meio da janela, a página
 *  fica presa por 30% da altura da janela por carta; cada trecho passa uma carta (animação suave do próprio trilho)
 *  e, depois de passar todas, a página segue. Começa em `inicio` e anda sempre para a frente, dando a volta pelos
 *  clones (carrossel circular): o da seção 04 sai do leque no meio e passa 04 › 07 › 01 › 03.
 *  Sem movimento reduzido e com altura útil >= 600 px (o chamador decide). */
export function initRolagemCarrossel(raiz, { carrossel, bloco, inicio = 0 }) {
  const regiao = typeof bloco === 'string' ? raiz.querySelector(bloco) : bloco;
  if (!regiao) return () => {};
  let ultimo = -1;
  const aplicar = (p) => {
    const n = carrossel.total();
    const passo = Math.min(n - 1, Math.floor(p * n));
    if (passo === ultimo) return;
    if (ultimo === -1) carrossel.irParaReal((inicio + passo) % n, false);
    else carrossel.passar(passo - ultimo);
    ultimo = passo;
  };
  const ctx = gsap.context(() => {
    ScrollTrigger.create({
      trigger: regiao,
      start: 'center center',
      end: () => '+=' + Math.round(window.innerHeight * 0.3 * (carrossel.total() - 1)),
      pin: true,
      invalidateOnRefresh: true,
      onUpdate: (st) => aplicar(st.progress),
      // o refresh (imagens montando, resize) re-arranja o pin e pode deslocar o trilho: volta à última carta pedida,
      // sem desfazer o clique nas setas; só na primeira vez aplica a posição da rolagem
      onRefresh: (st) => { if (ultimo === -1) aplicar(st.progress); else carrossel.restaurar(); },
    });
  });
  return () => { ctx.revert(); carrossel.centralizar(); };
}
