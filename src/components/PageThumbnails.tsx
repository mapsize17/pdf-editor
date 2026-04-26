import { useEffect, useRef } from 'react';
import { usePDFStore } from '../store/usePDFStore';
import { renderPageToCanvas } from '../utils/pdfUtils';

export default function PageThumbnails() {
  const pdfBytes = usePDFStore((s) => s.pdfBytes);
  const numPages = usePDFStore((s) => s.numPages);
  const pages = usePDFStore((s) => s.pages);
  const currentPage = usePDFStore((s) => s.currentPage);
  const setCurrentPage = usePDFStore((s) => s.setCurrentPage);
  const showThumbnails = usePDFStore((s) => s.showThumbnails);

  if (!showThumbnails || !pdfBytes) return null;

  return (
    <div className="w-48 bg-white border-r border-slate-200 overflow-y-auto flex-shrink-0 p-2">
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">
        Pages
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: numPages }, (_, i) => i + 1)
          .filter((pageNum) => !pages[pageNum - 1]?.deleted)
          .map((pageNum) => (
            <Thumbnail
              key={pageNum}
              pageNum={pageNum}
              isActive={pageNum === currentPage}
              onClick={() => setCurrentPage(pageNum)}
              bytes={pdfBytes}
              rotation={pages[pageNum - 1]?.rotation || 0}
            />
          ))}
      </div>
    </div>
  );
}

function Thumbnail({
  pageNum,
  isActive,
  onClick,
  bytes,
  rotation,
}: {
  pageNum: number;
  isActive: boolean;
  onClick: () => void;
  bytes: Uint8Array;
  rotation: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scale = rotation === 0 || rotation === 180 ? 0.2 : 0.15;
    renderPageToCanvas(bytes, pageNum, canvas, scale, rotation).catch(console.error);

    return () => {
      mountedRef.current = false;
    };
  }, [bytes, pageNum, rotation]);

  return (
    <button
      onClick={onClick}
      className={`w-full rounded-lg overflow-hidden border-2 transition-all ${
        isActive
          ? 'border-indigo-500 shadow-md'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-auto block"
        style={{ imageRendering: 'auto' }}
      />
      <div className={`text-xs py-1 font-medium ${
        isActive ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
      }`}>
        {pageNum}
      </div>
    </button>
  );
}
