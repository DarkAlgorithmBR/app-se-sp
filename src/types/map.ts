export interface MapaIndexItem {
  id: string;
  modulo: number;
  nome_modulo: string;
  titulo: string;
  pagina: number;
  /** Caminho relativo dentro de /pdfs/ (ex: modulo-01-.../modulo-01-mapas.pdf) */
  arquivo: string;
  /** Caminho relativo com #page=N */
  url: string;
  fonte?: string;
  palavras_chave: string;
  texto_busca: string;
  busca_normalizada: string;
}

export interface IndiceBusca {
  produto: string;
  total_mapas: number;
  mapas: MapaIndexItem[];
}

export interface SearchHit {
  item: MapaIndexItem;
  score: number;
  snippet?: string;
}
