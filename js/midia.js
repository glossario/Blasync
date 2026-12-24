// Mídia: única fonte de caminhos (MEDIA_PREFIX), <picture> AVIF/WebP a partir do manifest, lazy por
// IntersectionObserver, montagem dos vídeos e o controlador único de reprodução (13 §3.4.3, §3.7).
// Na F1: MEDIA_PREFIX = '' (a raiz servida é public/), pic() vira o componente <Picture>, o controlador vira useVideoAtivo().

// Prefixo relativo à página, lido do <meta name="media-prefix"> (local: ../public; GitHub Pages: public).
// Relativo para funcionar também num subcaminho (https://usuario.github.io/repositorio/).
export const MEDIA_PREFIX = document.querySelector('meta[name="media-prefix"]')?.content ?? '/public';

const imagens = new Map();
const videos = new Map();
const vetores = new Map();
let avifOk = false;

const url = (src) => MEDIA_PREFIX + src;
export const urlMidia = url;

export async function carregarManifest() {
  const resposta = await fetch(url('/media/manifest.json'));
  if (!resposta.ok) throw new Error(`manifest: HTTP ${resposta.status}`);
  const manifest = await resposta.json();
  manifest.imagens.forEach((i) => imagens.set(i.id, i));
  manifest.videos.forEach((v) => videos.set(v.id, v));
  (manifest.vetores || []).forEach((v) => vetores.set(v.id, v));
}

/** Vetores do manifest (SVG da marca clara, NC-19): { id, svg, w, h } ou undefined. */
export const infoVetor = (id) => vetores.get(id);

/** Teste local (sem rede) de decodificação AVIF, para escolher o pôster dos vídeos. */
export function suporteAvif() {
  const teste = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { avifOk = img.width > 0; resolve(avifOk); };
    img.onerror = () => { avifOk = false; resolve(false); };
    img.src = teste;
  });
}

export const infoImagem = (id) => imagens.get(id);

function listaSrcset(lista, max) {
  return lista.filter((v) => !max || v.w <= max).map((v) => `${url(v.src)} ${v.w}w`).join(', ');
}

/** Monta <picture> com AVIF e WebP do manifest. `max` limita as variantes (leque: nunca 1600/2400). */
export function criarPicture(id, { alt = '', sizes = '100vw', eager = false, prioridade = false, max = 0 } = {}) {
  const info = imagens.get(id);
  if (!info) {
    console.error(`[midia] ID inexistente no manifest: ${id}`);
    return null;
  }
  const picture = document.createElement('picture');
  for (const [tipo, lista] of [['image/avif', info.avif], ['image/webp', info.webp]]) {
    const source = document.createElement('source');
    source.type = tipo;
    source.srcset = listaSrcset(lista, max);
    source.sizes = sizes;
    picture.append(source);
  }
  const img = document.createElement('img');
  const webp = info.webp.filter((v) => !max || v.w <= max);
  const reserva = webp.find((v) => v.w >= 960) || webp[webp.length - 1];
  img.width = info.w;
  img.height = info.h;
  img.alt = alt;
  img.decoding = 'async';
  img.loading = eager ? 'eager' : 'lazy';
  if (prioridade) img.setAttribute('fetchpriority', 'high');
  // NC-19: o estado inicial (opacity 0) é posto aqui, antes de montar, e sai no load ou no error
  img.classList.add('aguardando');
  const pronta = () => img.classList.remove('aguardando');
  img.addEventListener('load', pronta, { once: true });
  img.addEventListener('error', () => { pronta(); console.error('[midia] falha ao carregar', id); }, { once: true });
  img.src = url(reserva.src);
  picture.append(img);
  return picture;
}

function conferirProporcao(el, id) {
  const info = imagens.get(id);
  const ar = el.style.getPropertyValue('--ar');
  if (!info || !ar) return;
  const [w, h] = ar.split('/').map(Number);
  if (Math.abs(w / h - info.w / info.h) > 0.01 * (info.w / info.h)) {
    console.warn(`[midia] proporção do HTML difere do manifest em ${id}: ${ar} x ${info.w}/${info.h}`);
  }
}

/**
 * Troca cada [data-img] pendente por <picture>. Eager (primeira dobra) monta já; o resto monta ao chegar
 * a 1 tela de distância (rootMargin 100%). `data-min` só monta a partir daquela largura (peças B e D do Hero).
 * Em ?captura=1 tudo monta na carga, eager. Devolve { prontas(): Promise, cleanup() }.
 */
export function montarImagens(raiz, { captura = false, aoMontarLote = () => {} } = {}) {
  const elementos = [...raiz.querySelectorAll('[data-img]')];
  const montadas = [];

  const podeMontar = (el) => !el.dataset.min || matchMedia(`(min-width: ${el.dataset.min}px)`).matches;
  const montar = (el) => {
    if (el.dataset.montado || !podeMontar(el)) return false;
    el.dataset.montado = '1';
    conferirProporcao(el, el.dataset.img);
    const picture = criarPicture(el.dataset.img, {
      alt: el.dataset.alt ?? '',
      sizes: el.dataset.sizes || '100vw',
      eager: captura || 'eager' in el.dataset,
      prioridade: 'prioridade' in el.dataset,
      max: Number(el.dataset.max) || 0,
    });
    if (picture) {
      el.append(picture);
      montadas.push(picture.querySelector('img'));
    }
    return true;
  };

  let observador = null;
  if (captura) {
    elementos.forEach(montar);
  } else {
    observador = new IntersectionObserver((entradas) => {
      let algum = false;
      entradas.forEach((e) => {
        if (e.isIntersecting && montar(e.target)) { observador.unobserve(e.target); algum = true; }
      });
      if (algum) aoMontarLote();
    }, { rootMargin: '100% 0px' });
    elementos.forEach((el) => {
      if ('eager' in el.dataset) montar(el);
      if (!el.dataset.montado) observador.observe(el);
    });
  }

  // Peças condicionadas à largura: montam quando a largura passa a valer
  const consultas = [...new Set(elementos.filter((el) => el.dataset.min).map((el) => el.dataset.min))].map((min) => {
    const mq = matchMedia(`(min-width: ${min}px)`);
    const aoMudar = () => {
      if (!mq.matches) return;
      elementos.filter((el) => el.dataset.min === min && !el.dataset.montado).forEach((el) => {
        if (captura || 'eager' in el.dataset) montar(el);
        else if (observador) { observador.unobserve(el); observador.observe(el); }
      });
    };
    mq.addEventListener('change', aoMudar);
    return () => mq.removeEventListener('change', aoMudar);
  });

  return {
    prontas: () => Promise.all(montadas.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => {})))),
    cleanup() { observador?.disconnect(); consultas.forEach((f) => f()); },
  };
}

/** Monta <video muted playsinline preload="none" poster> a partir de [data-video]. Sem autoplay nem loop no HTML. */
export function montarVideos(raiz, { captura = false } = {}) {
  // O pôster também é pedido só a 1 tela de distância (como as imagens): fora do primeiro carregamento (R84)
  const posterDe = new Map();
  const obsPoster = captura ? null : new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.poster = posterDe.get(e.target);
      obsPoster.unobserve(e.target);
    });
  }, { rootMargin: '100% 0px' });
  raiz.querySelectorAll('[data-video]').forEach((el) => {
    const info = videos.get(el.dataset.video);
    if (!info) { console.error(`[midia] vídeo inexistente no manifest: ${el.dataset.video}`); return; }
    const video = document.createElement('video');
    video.muted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('preload', 'none');
    video.width = info.w;
    video.height = info.h;
    const poster = url(avifOk ? info.poster.avif : info.poster.webp);
    if (captura) video.poster = poster;
    else { posterDe.set(video, poster); obsPoster.observe(video); }
    video.setAttribute('aria-label', `Demonstração em vídeo: ${el.dataset.nome}`);
    if (el.dataset.desc) video.setAttribute('aria-describedby', el.dataset.desc);
    video.dataset.nome = el.dataset.nome;
    // Ordem das fontes (13 C-17): Peça Certa com MP4 primeiro (o WebM é 44% maior); os demais, WebM primeiro
    const ordem = info.id === 'peca-certa' ? [['mp4', 'video/mp4'], ['webm', 'video/webm']] : [['webm', 'video/webm'], ['mp4', 'video/mp4']];
    ordem.forEach(([chave, tipo]) => {
      const source = document.createElement('source');
      source.src = url(info[chave]);
      source.type = tipo;
      video.append(source);
    });
    el.replaceWith(video);
  });
  return () => obsPoster?.disconnect();
}

const formatar = (s) => {
  if (!Number.isFinite(s)) return '00:00';
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export function economiaDeDados() {
  const c = navigator.connection;
  return Boolean(c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '')));
}

/**
 * Controlador único (10 A7, 13 C-04): guarda a razão de interseção de cada vídeo e toca só o mais visível
 * (≥ 0,5, histerese 0,05), pausando os demais. Botões reais de reproduzir/pausar/repetir e som.
 * `podeTocarSozinho()` é consultada a cada decisão (reduced-motion, ?captura=1 e economia de dados desligam).
 */
export function iniciarVideos(raiz, { podeTocarSozinho = () => true } = {}) {
  const blocos = [...raiz.querySelectorAll('[data-video-bloco]')];
  const razoes = new Map();
  let atual = null;
  const limpezas = [];

  // NC-08: o som nunca sobrevive a uma pausa automática. Saiu da tela ou outro vídeo assumiu: volta a mudo.
  const botoesSom = new Map();
  const silenciar = (video) => {
    video.muted = true;
    const som = botoesSom.get(video);
    if (som) som.setAttribute('aria-pressed', 'false');
  };
  const pausarAuto = (video) => { if (!video.paused) video.pause(); silenciar(video); };

  // peloUsuario: só o clique no play do próprio vídeo toca com o som que o visitante escolheu
  const tocar = (video, { peloUsuario = false } = {}) => {
    blocos.forEach((b) => { const v = b.querySelector('video'); if (v && v !== video) { if (!v.paused) v.pause(); silenciar(v); } });
    if (!peloUsuario) silenciar(video);
    video.preload = 'auto';
    const p = video.play();
    if (p) p.catch(() => {});
    atual = video;
  };

  blocos.forEach((bloco) => {
    const video = bloco.querySelector('video');
    if (!video) return;
    const botao = bloco.querySelector('.video__botao');
    const som = bloco.querySelector('.video__som');
    const tempo = bloco.querySelector('[data-tempo]');
    const progresso = bloco.querySelector('.video__progresso');
    const nome = video.dataset.nome;
    botoesSom.set(video, som);

    const estado = () => {
      const fim = video.ended;
      const tocando = !video.paused && !fim;
      botao.dataset.estado = fim ? 'fim' : tocando ? 'tocando' : 'parado';
      botao.setAttribute('aria-pressed', String(tocando));
      botao.setAttribute('aria-label', `${fim ? 'Repetir' : tocando ? 'Pausar' : 'Reproduzir'} ${nome}`);
      bloco.classList.toggle('tocando', tocando);
    };
    const atualizarTempo = () => {
      const d = video.duration;
      tempo.textContent = `${formatar(video.currentTime)} / ${formatar(d)}`;
      progresso.style.transform = `scaleX(${d ? video.currentTime / d : 0})`;
    };

    const aoClicar = () => {
      if (video.ended) { video.currentTime = 0; delete video.dataset.pausadoPeloUsuario; tocar(video, { peloUsuario: true }); return; }
      if (video.paused) { delete video.dataset.pausadoPeloUsuario; tocar(video, { peloUsuario: true }); }
      else { video.dataset.pausadoPeloUsuario = '1'; video.pause(); }
    };
    // O som só liga por clique (13 E4.7); nenhum vídeo toca com som sozinho
    const aoSom = () => {
      video.muted = !video.muted;
      som.setAttribute('aria-pressed', String(!video.muted));
      som.setAttribute('aria-label', `Som de ${nome}`);
    };

    botao.addEventListener('click', aoClicar);
    som.addEventListener('click', aoSom);
    ['play', 'pause', 'ended'].forEach((ev) => video.addEventListener(ev, estado));
    video.addEventListener('timeupdate', atualizarTempo);
    video.addEventListener('loadedmetadata', atualizarTempo);
    estado();
    limpezas.push(() => {
      botao.removeEventListener('click', aoClicar);
      som.removeEventListener('click', aoSom);
      ['play', 'pause', 'ended'].forEach((ev) => video.removeEventListener(ev, estado));
      video.removeEventListener('timeupdate', atualizarTempo);
      video.removeEventListener('loadedmetadata', atualizarTempo);
    });
  });

  const escolher = () => {
    if (!podeTocarSozinho()) return;
    let melhor = null;
    let maior = 0;
    razoes.forEach((r, v) => { if (r > maior) { maior = r; melhor = v; } });
    const razaoAtual = atual ? razoes.get(atual) || 0 : 0;
    if (atual && !atual.paused && razaoAtual >= 0.45 && (melhor === atual || maior - razaoAtual <= 0.05)) return;
    if (atual && !atual.paused && razaoAtual < 0.45) pausarAuto(atual);
    if (!melhor || maior < 0.5) return;
    if (melhor.dataset.pausadoPeloUsuario || melhor.ended) return;
    if (melhor !== atual || melhor.paused) tocar(melhor);
  };

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      razoes.set(e.target, e.intersectionRatio);
      // Fora da tela: pausa sempre (mesmo que tenha sido o visitante a dar o play) e volta a mudo (NC-08)
      if (e.intersectionRatio < 0.45) pausarAuto(e.target);
    });
    escolher();
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  blocos.forEach((b) => { const v = b.querySelector('video'); if (v) observador.observe(v); });

  return () => { observador.disconnect(); limpezas.forEach((f) => f()); };
}

/**
 * Peso real carregado (R84, 13 §3.7). Soma transferSize (ou encodedBodySize) de documento + recursos.
 * `filtro(url)` decide o que entra. Devolve KB (1 KB = 1000 bytes, mesma convenção do 11).
 */
export function pesoCarregadoKB(filtro = () => true) {
  const entradas = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
  const bytes = entradas.filter((e) => filtro(e.name)).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
  return Math.round(bytes / 100) / 10;
}

/** Fora da captura: escreve no console o peso no primeiro carregamento e ao chegar ao fim da seção 02. */
export function registrarPeso(raiz) {
  const semVideo = (nome) => !/\.(mp4|webm)(\?|$)/.test(nome);
  window.addEventListener('load', () => {
    console.info(`[peso] primeiro carregamento (até window.load): ${pesoCarregadoKB(semVideo)} KB`);
  }, { once: true });
  const fim = raiz.querySelector('#p-mdm');
  if (!fim) return () => {};
  const obs = new IntersectionObserver((entradas) => {
    if (entradas.some((e) => e.isIntersecting)) {
      obs.disconnect();
      setTimeout(() => console.info(`[peso] carregado até o fim da seção 02: ${pesoCarregadoKB(semVideo)} KB`), 1500);
    }
  });
  obs.observe(fim);
  return () => obs.disconnect();
}
