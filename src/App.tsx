import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { IndiceBusca, MapaIndexItem } from './types/map';
import { searchMapas } from './utils/search';
import { PdfPageCanvas } from './components/PdfPageCanvas';
import { PdfViewerModal } from './components/PdfViewerModal';

const QUICK_SUGGESTIONS = [
  'indisciplina',
  'avaliação formativa',
  'planejamento reverso',
  'Lemov',
  'inclusão',
];

const FAVORITES_STORAGE_KEY = 'see-sp-mapas-favoritos';

export function App() {
  const [indice, setIndice] = useState<IndiceBusca | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [selectedModulo, setSelectedModulo] = useState<number | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [selectedItem, setSelectedItem] = useState<MapaIndexItem | null>(null);
  const [modalItem, setModalItem] = useState<MapaIndexItem | null>(null);
  const [desktopZoom, setDesktopZoom] = useState(1);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetch('/pdfs/indice-de-busca.json')
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao carregar o índice');
        return res.json() as Promise<IndiceBusca>;
      })
      .then((data) => {
        setIndice(data);
        if (data.mapas.length > 0) {
          const initial = data.mapas.find((m) => m.id === '08') ?? data.mapas[0];
          setSelectedItem(initial);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoadError('Não foi possível carregar o índice de mapas em /pdfs/indice-de-busca.json.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignora erro de storage em modo privado
    }
  }, [favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const modules = useMemo(() => {
    if (!indice) return [];
    const seen = new Map<number, string>();
    for (const m of indice.mapas) {
      if (!seen.has(m.modulo)) {
        seen.set(m.modulo, m.nome_modulo);
      }
    }
    return Array.from(seen.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([modulo, nome]) => ({ modulo, nome }));
  }, [indice]);

  const results = useMemo(() => {
    if (!indice) return [];
    const hits = searchMapas(indice.mapas, query, selectedModulo);
    if (!onlyFavorites) return hits;
    return hits.filter((h) => favorites.includes(h.item.id));
  }, [indice, query, selectedModulo, onlyFavorites, favorites]);

  // Se o item selecionado não estiver nos resultados filtrados, mostra automaticamente o 1º resultado
  const previewItem = useMemo(() => {
    if (selectedItem && results.some((r) => r.item.id === selectedItem.id)) {
      return selectedItem;
    }
    return results[0]?.item ?? selectedItem ?? null;
  }, [selectedItem, results]);

  const activeModuleItems = useMemo(() => {
    if (!indice || !modalItem) return [];
    return indice.mapas
      .filter((m) => m.modulo === modalItem.modulo)
      .sort((a, b) => a.pagina - b.pagina);
  }, [indice, modalItem]);

  const previewModuleItems = useMemo(() => {
    if (!indice || !previewItem) return [];
    return indice.mapas
      .filter((m) => m.modulo === previewItem.modulo)
      .sort((a, b) => a.pagina - b.pagina);
  }, [indice, previewItem]);

  const handleSelectItem = (item: MapaIndexItem) => {
    setSelectedItem(item);
  };

  const goPreviewPage = (delta: number) => {
    if (!previewItem || previewModuleItems.length === 0) return;
    const idx = previewModuleItems.findIndex((m) => m.id === previewItem.id);
    const next = previewModuleItems[idx + delta];
    if (next) setSelectedItem(next);
  };

  const previewIdx = previewItem
    ? previewModuleItems.findIndex((m) => m.id === previewItem.id)
    : -1;

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#FAF3E3] px-2 py-2.5 text-[#0B1F3A] sm:px-5 sm:py-5">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-[#E6DEC8] bg-white shadow-lg">
        {/* Topo Azul-Marinho responsivo (sem cortar no celular) */}
        <header className="flex items-center justify-between gap-2 bg-[#0B1F3A] px-3.5 py-3 text-white sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FACC15] text-base font-black text-[#0B1F3A] shadow-xs sm:h-10 sm:w-10 sm:text-lg">
              M
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">
                {indice?.produto ?? 'Mapa Visual da Aprovação'}
              </h1>
              <p className="truncate text-[11px] text-slate-300 sm:text-xs">
                SEE-SP · {indice ? `${indice.total_mapas} mapas visuais` : 'Biblioteca completa'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold transition active:scale-95 sm:px-3 ${
              onlyFavorites
                ? 'bg-[#FACC15] text-[#0B1F3A]'
                : 'bg-[#162C4E] text-slate-200 hover:bg-[#1E3A63]'
            }`}
            aria-label="Filtrar favoritos"
          >
            <Bookmark className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-[#0B1F3A]' : ''}`} />
            <span className="hidden sm:inline">Favoritos</span>
            <span>({favorites.length})</span>
          </button>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-[#5C5340]">
            <Loader2 className="h-8 w-8 animate-spin text-[#15803D]" />
            <p className="text-sm font-medium">Carregando biblioteca de mapas...</p>
          </div>
        ) : loadError ? (
          <div className="p-8 text-center text-sm text-rose-700">{loadError}</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr]">
            {/* Coluna Esquerda: Busca + Filtros + Lista */}
            <section className="flex min-w-0 flex-col border-b border-[#E6DEC8] p-3.5 sm:p-5 lg:border-b-0 lg:border-r">
              <label htmlFor="search-input" className="text-sm font-extrabold text-[#0B1F3A]">
                Buscar por assunto
              </label>

              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ex.: indisciplina, avaliação formativa..."
                  className="h-10 w-full rounded-xl border border-[#D8CEB8] bg-white pl-10 pr-9 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 sm:h-11"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-[#FAF3E3] hover:text-[#0B1F3A]"
                    aria-label="Limpar busca"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Chips de busca rápida */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                      query.toLowerCase() === term.toLowerCase()
                        ? 'border-[#15803D] bg-[#DCFCE7] text-[#15803D]'
                        : 'border-[#E6DEC8] bg-[#FAF3E3]/70 text-[#0B1F3A] hover:border-[#15803D]/50 hover:bg-[#F0FDF4]'
                    }`}
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Filtro por Módulos */}
              <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedModulo('all')}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selectedModulo === 'all'
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-[#FAF3E3] text-[#475569] hover:bg-[#EFE5CE]'
                  }`}
                >
                  Todos ({indice?.total_mapas ?? 0})
                </button>
                {modules.map(({ modulo, nome }) => (
                  <button
                    key={modulo}
                    type="button"
                    onClick={() => setSelectedModulo(modulo)}
                    title={nome}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      selectedModulo === modulo
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-[#FAF3E3] text-[#475569] hover:bg-[#EFE5CE]'
                    }`}
                  >
                    Mód. {modulo}
                  </button>
                ))}
              </div>

              {/* Contador */}
              <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-[#6B624F]">
                <span>
                  {results.length} {results.length === 1 ? 'mapa encontrado' : 'mapas encontrados'}
                </span>
                {(query || selectedModulo !== 'all' || onlyFavorites) && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSelectedModulo('all');
                      setOnlyFavorites(false);
                    }}
                    className="font-bold text-[#15803D] hover:underline"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>

              {/* Lista Rolável de Mapas */}
              <div className="mt-2 flex max-h-[210px] flex-col gap-2 overflow-y-auto pr-1 lg:max-h-[calc(100dvh-310px)]">
                {results.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D6CCB2] bg-[#FAF3E3]/50 p-5 text-center text-xs text-[#5C5340]">
                    Nenhum mapa encontrado para "{query}".
                  </div>
                ) : (
                  results.map(({ item, snippet }) => {
                    const isSelected = previewItem?.id === item.id;
                    const isFav = favorites.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectItem(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectItem(item);
                          }
                        }}
                        className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                          isSelected
                            ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#14532D] shadow-2xs'
                            : 'border-[#E6DEC8] bg-white text-[#0B1F3A] hover:border-[#15803D]/50 hover:bg-[#FAF3E3]/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span
                            className={`text-[11px] font-bold ${
                              isSelected ? 'text-[#15803D]' : 'text-[#6B624F]'
                            }`}
                          >
                            #{item.id} · Mód. {item.modulo} · Pág. {item.pagina}
                          </span>
                          <p
                            className={`mt-0.5 text-sm font-bold leading-snug ${
                              isSelected ? 'text-[#15803D]' : 'text-[#0B1F3A]'
                            }`}
                          >
                            {item.titulo}
                          </p>
                          {snippet && (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#475569]">
                              {snippet}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id);
                          }}
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                            isFav
                              ? 'text-[#CA8A04]'
                              : 'text-slate-300 opacity-70 lg:opacity-0 lg:group-hover:opacity-100 hover:text-[#0B1F3A]'
                          }`}
                          aria-label="Favoritar"
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isFav ? 'fill-[#EAB308]' : ''}`} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Painel Visual do Mapa (agora visível tanto no Celular quanto no PC!) */}
            <section className="flex min-w-0 flex-col bg-[#FAF3E3]/45 p-3.5 sm:p-5">
              {previewItem ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#5C5340] sm:text-xs">
                        Módulo {previewItem.modulo} · Página {previewItem.pagina}
                      </p>
                      <h2 className="truncate text-sm font-extrabold text-[#0B1F3A] sm:text-base">
                        {previewItem.titulo}
                      </h2>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goPreviewPage(-1)}
                        disabled={previewIdx <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#0B1F3A] disabled:opacity-35 hover:bg-[#FAF3E3] sm:h-9 sm:w-9"
                        title="Mapa anterior do módulo"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goPreviewPage(1)}
                        disabled={previewIdx < 0 || previewIdx >= previewModuleItems.length - 1}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#0B1F3A] disabled:opacity-35 hover:bg-[#FAF3E3] sm:h-9 sm:w-9"
                        title="Próximo mapa do módulo"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDesktopZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
                        className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#0B1F3A] hover:bg-[#FAF3E3] sm:flex"
                        title="Diminuir zoom"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesktopZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                        className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#0B1F3A] hover:bg-[#FAF3E3] sm:flex"
                        title="Aumentar zoom"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>

                      <a
                        href={`/pdfs/${previewItem.arquivo}`}
                        download
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#0B1F3A] hover:bg-[#FAF3E3] sm:h-9 sm:w-9"
                        title="Baixar PDF do módulo"
                      >
                        <Download className="h-4 w-4" />
                      </a>

                      <button
                        type="button"
                        onClick={() => setModalItem(previewItem)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#15803D] px-2.5 text-xs font-bold text-white hover:bg-[#166534] sm:h-9 sm:px-3"
                        title="Abrir em tela cheia"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Ampliar</span>
                      </button>
                    </div>
                  </div>

                  {/* PDF Renderizado */}
                  <div
                    onClick={() => {
                      if (window.innerWidth < 1024) setModalItem(previewItem);
                    }}
                    className="flex-1 overflow-auto rounded-2xl border border-[#E6DEC8] bg-[#F4ECDA]/60 p-2 sm:p-3 lg:max-h-[calc(100dvh-210px)]"
                  >
                    <PdfPageCanvas
                      key={previewItem.arquivo}
                      pdfUrl={`/pdfs/${previewItem.arquivo}`}
                      page={previewItem.pagina}
                      zoomMultiplier={desktopZoom}
                      maxFitWidth={560}
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center py-12 text-sm text-[#5C5340]">
                  Selecione um mapa na lista para visualizar aqui.
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Leitor em Tela Cheia */}
      {modalItem && (
        <PdfViewerModal
          key={`${modalItem.id}-${modalItem.pagina}`}
          activeItem={modalItem}
          moduleItems={activeModuleItems}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onClose={() => setModalItem(null)}
        />
      )}
    </div>
  );
}

export default App;
