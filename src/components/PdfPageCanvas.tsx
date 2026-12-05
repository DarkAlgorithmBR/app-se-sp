import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { Loader2 } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface PdfPageCanvasProps {
  pdfUrl: string;
  page: number;
  zoomMultiplier?: number;
  maxFitWidth?: number;
  onNumPages?: (numPages: number) => void;
}

export function PdfPageCanvas({
  pdfUrl,
  page,
  zoomMultiplier = 1,
  maxFitWidth = 680,
  onNumPages,
}: PdfPageCanvasProps) {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        onNumPages?.(doc.numPages);
        setLoadingDoc(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Não foi possível carregar este PDF.');
        setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, [pdfUrl, onNumPages]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;

    let cancelled = false;
    const safePage = Math.min(Math.max(1, page), pdfDoc.numPages);

    pdfDoc.getPage(safePage).then((pdfPage) => {
      if (cancelled || !canvasRef.current || !containerRef.current) return;
      setRenderingPage(true);

      const availableWidth = Math.min(
        Math.max(containerRef.current.clientWidth - 16, 240),
        maxFitWidth
      );
      const baseViewport = pdfPage.getViewport({ scale: 1 });
      const fitScale = Math.min(availableWidth / baseViewport.width, 2.2);
      const viewport = pdfPage.getViewport({ scale: fitScale * zoomMultiplier });

      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }

      const task = pdfPage.render({
        canvas,
        canvasContext: context,
        viewport,
      });
      renderTaskRef.current = task;

      task.promise
        .then(() => {
          if (!cancelled) setRenderingPage(false);
        })
        .catch((err) => {
          if (!cancelled && err?.name !== 'RenderingCancelledException') {
            setRenderingPage(false);
          }
        });
    });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, page, zoomMultiplier, maxFitWidth]);

  return (
    <div ref={containerRef} className="flex w-full items-start justify-center">
      {loadingDoc ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center gap-2.5 text-[#5C5340]">
          <Loader2 className="h-7 w-7 animate-spin text-[#15803D]" />
          <p className="text-xs font-medium">Carregando mapa na página {page}...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-800">
          {error}{' '}
          <a
            href={`${pdfUrl}#page=${page}`}
            target="_blank"
            rel="noreferrer"
            className="font-bold underline"
          >
            Abrir em nova aba
          </a>
        </div>
      ) : (
        <div className="relative rounded-xl bg-white shadow-md ring-1 ring-black/10">
          <canvas ref={canvasRef} className="block rounded-xl" />
          {renderingPage && (
            <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/40 backdrop-blur-[1px]">
              <Loader2 className="h-6 w-6 animate-spin text-[#15803D]" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
