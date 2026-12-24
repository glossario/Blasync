// Dados dos 8 projetos: fonte do índice da busca (13 C-13) e conferência dos nomes do HTML.
// Campos do índice: nome, categoria, tipo de negócio e as siglas do Quadro de Análises. Nada além do que
// já está nas descrições propostas do 12 §4 (R92). Na F1 este módulo vira src/data/projetos.ts e também
// renderiza os textos (hoje os textos visíveis ficam no HTML estático, ver 15).

export const PROJETOS = [
  { slug: 'mobilab', nome: 'Mobilab', categoria: 'Mobilidade corporativa · sistema web', tipo: 'mobilidade corporativa', siglas: [] },
  { slug: 'quadro', nome: 'Quadro de Análises', categoria: 'Laboratório · equipamentos de análise', tipo: 'laboratório', siglas: ['HPLC', 'UPLC', 'CG', 'IR'] },
  { slug: 'diagnostico', nome: 'Diagnóstico do Computador', categoria: 'Suporte de TI · aplicativo desktop', tipo: 'suporte de TI', siglas: [] },
  { slug: 'confeitaria', nome: 'Confeitaria', categoria: 'Confeitaria · encomendas on-line e painel', tipo: 'confeitaria', siglas: [] },
  { slug: 'barbearia', nome: 'Barbearia', categoria: 'Barbearia · agendamento e gestão', tipo: 'barbearia', siglas: [] },
  { slug: 'gestor', nome: 'Gestor de Demandas', categoria: 'Gestão interna de TI · aplicativo desktop', tipo: 'gestão interna de TI', siglas: [] },
  { slug: 'peca-certa', nome: 'Peça Certa', categoria: 'Compra de peças · aplicativo desktop', tipo: 'compra de peças', siglas: [] },
  { slug: 'mdm', nome: 'MDM', categoria: 'Mobilidade corporativa · gestão de dispositivos', tipo: 'mobilidade corporativa', siglas: [] },
];

export const normalizar = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const INDICE = PROJETOS.map((p) => ({
  projeto: p,
  alvo: normalizar([p.nome, p.categoria, p.tipo, ...p.siglas].join(' ')),
}));

/** Todos os termos digitados precisam casar (sem acento, sem caixa). */
export function buscarProjetos(consulta) {
  const termos = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  return INDICE.filter(({ alvo }) => termos.every((t) => alvo.includes(t))).map(({ projeto }) => projeto);
}

/** Desenvolvimento: avisa se o nome no HTML divergir do módulo de dados (fonte única na F1). */
export function conferirDados(raiz) {
  PROJETOS.forEach((p) => {
    const h3 = raiz.querySelector(`#p-${p.slug} .projeto__nome`);
    const texto = h3 ? h3.textContent.replace(/\.$/, '').trim() : null;
    if (texto !== p.nome) console.warn(`[dados] nome divergente para ${p.slug}:`, texto);
  });
}
