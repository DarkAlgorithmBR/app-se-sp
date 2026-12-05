import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MapaIndexItem } from '../types/map';
import { PdfPageCanvas } from './PdfPageCanvas';

interface PdfViewerModalProps {
  activeItem: MapaIndexItem;
  moduleItems: MapaIndexItem[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

export function PdfViewerModal({
  activeItem,
  moduleItems,
  favorites,
  onToggleFavorite,
  onClose,
}: PdfViewerModalProps) {
  const [currentPage, setCurrentPage] = useState(activeItem.pagina);
  const [numPages, setNumPages] = useState(Math.max(moduleItems.length, activeItem.pagina));
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [showIndex, setShowIndex] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const pdfUrl = `/pdfs/${activeItem.arquivo}`;

  const currentMap = useMemo(
    () => moduleItems.find((m) => m.pagina === currentPage) ?? activeItem,
    [moduleItems, currentPage, activeItem]
  );

  const isFavorite = favorites.includes(currentMap.id);

  const handleNumPages = useCallback((total: number) => {
    setNumPages(total);
    setCurrentPage((prev) => Math.min(Math.max(1, prev), total));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setCurrentPage((p) => Math.min(numPages, p + 1));
      if (e.key === 'ArrowLeft') setCurrentPage((p) => Math.max(1, p - 1));
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [numPages, onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const goPrev = () => setCurrentPage((p) => Math.max(1, p - 1));
  const goNext = () => setCurrentPage((p) => Math.min(numPages, p + 1));

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoomMultiplier > 1.05) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || zoomMultiplier > 1.05) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 60) {
      if (diff < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#071426] text-white"
      role="dialog"
      aria-modal="true"
      aria-label={currentMap.titulo}
    >
      <header className="safe-top flex items-center justify-between gap-2 border-b border-[#162C4E] bg-[#0B1F3A]/95 px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#162C4E] text-slate-100 active:scale-95"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#FACC15]">
            Mapa #{currentMap.id} · Módulo {currentMap.modulo} · {currentMap.nome_modulo}
          </p>
          <h2 className="truncate text-sm font-semibold text-white">{currentMap.titulo}</h2>
        </div>

        <div className="flex items-center gap-1.5">
          {moduleItems.length > 1 && (
            <button
              type="button"
              onClick={() => setShowIndex((v) => !v)}
              className={`flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition active:scale-95 ${
                showIndex
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#162C4E] text-slate-100 hover:bg-[#1E3A63]'
              }`}
              aria-label="Mapas deste módulo"
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Mapas ({moduleItems.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(currentMap.id)}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition active:scale-95 ${
              isFavorite
                ? 'bg-amber-500/20 text-amber-400'
                : 'bg-[#162C4E] text-slate-300 hover:bg-[#1E3A63]'
            }`}
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
          >
            <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
          </button>

          <a
            href={pdfUrl}
            download
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162C4E] text-slate-200 hover:bg-[#1E3A63] active:scale-95"
            aria-label="Baixar PDF do módulo"
          >
            <Download className="h-4 w-4" />
          </a>
        </div>
      </header>

      {showIndex && (
        <div className="border-b border-[#162C4E] bg-[#0B1F3A] px-3 py-3">
          <div className="mx-auto max-w-2xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Módulo {activeItem.modulo}: {activeItem.nome_modulo}
              </span>
              <button
                type="button"
                onClick={() => setShowIndex(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
              {moduleItems.map((m) => {
                const active = currentPage === m.pagina;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setCurrentPage(m.pagina);
                      setShowIndex(false);
                    }}
                    className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-[#15803D]/30 text-[#86EFAC] ring-1 ring-[#15803D]'
                        : 'bg-[#162C4E] text-slate-200 hover:bg-[#1E3A63]'
                    }`}
                  >
                    <span className="line-clamp-1 font-medium">
                      #{m.id} · {m.titulo}
                    </span>
                    <span className="shrink-0 rounded-md bg-[#071426] px-2 py-0.5 text-[11px] font-semibold text-[#FACC15]">
                      Pág. {m.pagina}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-auto bg-[#071426] p-2.5 sm:p-4"
      >
        <PdfPageCanvas
          key={pdfUrl}
          pdfUrl={pdfUrl}
          page={currentPage}
          zoomMultiplier={zoomMultiplier}
          maxFitWidth={760}
          onNumPages={handleNumPages}
        />
      </div>

      <footer className="safe-bottom border-t border-[#162C4E] bg-[#0B1F3A]/95 px-3 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPage <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162C4E] text-white disabled:opacity-35 active:scale-95"
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => moduleItems.length > 1 && setShowIndex((v) => !v)}
              className="min-w-[88px] rounded-xl bg-[#162C4E] px-3 py-2 text-center text-xs font-bold text-[#FACC15]"
            >
              Pág. {currentPage} / {numPages}
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={currentPage >= numPages}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162C4E] text-white disabled:opacity-35 active:scale-95"
              aria-label="Próxima página"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
              disabled={zoomMultiplier <= 0.75}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162C4E] text-slate-100 disabled:opacity-35 active:scale-95"
              aria-label="Diminuir zoom"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier(1)}
              className="rounded-xl bg-[#162C4E]/80 px-2.5 py-2 text-xs font-semibold text-slate-200"
              title="Resetar zoom"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.min(2.25, +(z + 0.25).toFixed(2)))}
              disabled={zoomMultiplier >= 2.25}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162C4E] text-slate-100 disabled:opacity-35 active:scale-95"
              aria-label="Aumentar zoom"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
