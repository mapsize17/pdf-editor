import { useEffect, useRef, useState } from 'react';
import { usePDFStore } from '../store/usePDFStore';
import { renderPageToCanvas, getPageViewport } from '../utils/pdfUtils';
import AnnotationCanvas from './AnnotationCanvas';
import TextContentLayer from './TextContentLayer';

export default function PDFViewer() {
  const pdfBytes = usePDFStore((s) => s.pdfBytes);
  const currentPage = usePDFStore((s) => s.currentPage);
  const zoom = usePDFStore((s) => s.zoom);
  const pages = usePDFStore((s) => s.pages);

  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const rotation = pages[currentPage - 1]?.rotation || 0;

  useEffect(() => {
    if (!pdfBytes || !canvasRef.current) return;

    // Cancel any in-flight render
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const signal = controller.signal;

    const canvas = canvasRef.current;

    (async () => {
      try {
        const vp = await getPageViewport(pdfBytes, currentPage, zoom, rotation);
        if (signal.aborted) return;
        setViewport(vp);
        await renderPageToCanvas(pdfBytes, currentPage, canvas, zoom, rotation, signal);
      } catch (err: any) {
        if (err?.name === 'RenderingCancelledException' || signal.aborted) return;
        console.error('PDF render error:', err);
      }
    })();

    return () => {
      controller.abort();
    };
  }, [pdfBytes, currentPage, zoom, rotation]);

  if (!pdfBytes) return null;

  return (
    <div className="flex-1 overflow-auto bg-slate-300 flex items-start justify-center p-4">
      <div
        className="relative shadow-xl bg-white"
        style={
          viewport
            ? { width: viewport.width, height: viewport.height }
            : { width: 600, height: 800 }
        }
      >
        <canvas
          ref={canvasRef}
          className="block"
          style={{ width: '100%', height: '100%' }}
        />
        {viewport && (
          <>
            <AnnotationCanvas
              width={viewport.width}
              height={viewport.height}
              pageNumber={currentPage}
            />
            <TextContentLayer
              height={viewport.height}
              pageNumber={currentPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
