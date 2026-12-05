import type { MapaIndexItem, SearchHit } from '../types/map';

/**
 * Conforme instrução de integração:
 * Normaliza a consulta para minúsculas e remove acentos antes de comparar com `busca_normalizada`.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function buildSnippet(textoBusca: string, rawTokens: string[]): string | undefined {
  if (!textoBusca || rawTokens.length === 0) return undefined;
  const normTexto = normalizeText(textoBusca);

  let firstIdx = -1;
  for (const token of rawTokens) {
    const idx = normTexto.indexOf(token);
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }

  if (firstIdx === -1) return undefined;

  const start = Math.max(0, firstIdx - 45);
  const end = Math.min(textoBusca.length, firstIdx + 135);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < textoBusca.length ? '...' : '';
  return `${prefix}${textoBusca.slice(start, end).trim()}${suffix}`;
}

export function searchMapas(
  mapas: MapaIndexItem[],
  query: string,
  selectedModulo: number | 'all'
): SearchHit[] {
  const byModulo =
    selectedModulo === 'all'
      ? mapas
      : mapas.filter((m) => m.modulo === selectedModulo);

  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return byModulo.map((item) => ({ item, score: 0 }));
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const hits: SearchHit[] = [];

  for (const item of byModulo) {
    const buscaField = item.busca_normalizada || normalizeText(item.texto_busca);
    const matchesAll = tokens.every((token) => buscaField.includes(token));

    if (!matchesAll) continue;

    const normTitulo = normalizeText(item.titulo);
    const normKeywords = normalizeText(item.palavras_chave);
    const normModulo = normalizeText(item.nome_modulo);

    let score = 10;
    if (normTitulo.includes(normalizedQuery)) score += 120;
    else if (tokens.every((t) => normTitulo.includes(t))) score += 80;

    if (tokens.every((t) => normKeywords.includes(t))) score += 45;
    if (tokens.every((t) => normModulo.includes(t))) score += 20;

    hits.push({
      item,
      score,
      snippet: buildSnippet(item.texto_busca, tokens),
    });
  }

  return hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Number(a.item.id) - Number(b.item.id);
  });
}
