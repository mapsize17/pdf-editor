import { usePDFStore } from '../store/usePDFStore';
import { ANNOTATION_COLORS } from '../types';
import type { ToolType } from '../types';
import type { ReactNode } from 'react';

const tools: { id: ToolType; label: string; icon: ReactNode }[] = [
  {
    id: 'select',
    label: 'Select',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 2L3 14h6v8l8-12h-6z" />
      </svg>
    ),
  },
  {
    id: 'text',
    label: 'Text',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7V4h16v3M12 4v16m-4-4l4 4 4-4" />
      </svg>
    ),
  },
  {
    id: 'draw',
    label: 'Draw',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l-3 3m0 0l3 3m-3-3h12" />
      </svg>
    ),
  },
  {
    id: 'highlight',
    label: 'Highlight',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: 'shape',
    label: 'Shape',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" strokeWidth={2} stroke="currentColor" fill="none" />
        <circle cx="17.5" cy="6.5" r="3.5" strokeWidth={2} stroke="currentColor" fill="none" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17l4 4 4-4M17 14v7" />
      </svg>
    ),
  },
  {
    id: 'edit',
    label: 'Edit',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    id: 'erase',
    label: 'Erase',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
      </svg>
    ),
  },
];

export default function Toolbar() {
  const activeTool = usePDFStore((s) => s.activeTool);
  const setActiveTool = usePDFStore((s) => s.setActiveTool);
  const annotationColor = usePDFStore((s) => s.annotationColor);
  const setAnnotationColor = usePDFStore((s) => s.setAnnotationColor);
  const strokeWidth = usePDFStore((s) => s.strokeWidth);
  const setStrokeWidth = usePDFStore((s) => s.setStrokeWidth);
  const fontSize = usePDFStore((s) => s.fontSize);
  const setFontSize = usePDFStore((s) => s.setFontSize);
  const zoom = usePDFStore((s) => s.zoom);
  const zoomIn = usePDFStore((s) => s.zoomIn);
  const zoomOut = usePDFStore((s) => s.zoomOut);
  const rotateCurrentPage = usePDFStore((s) => s.rotateCurrentPage);
  const deleteCurrentPage = usePDFStore((s) => s.deleteCurrentPage);
  const currentPage = usePDFStore((s) => s.currentPage);
  const numPages = usePDFStore((s) => s.numPages);
  const setCurrentPage = usePDFStore((s) => s.setCurrentPage);
  const shapeVariant = usePDFStore((s) => s.shapeVariant);
  const setShapeVariant = usePDFStore((s) => s.setShapeVariant);

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-3 flex-wrap">
      {/* Tools */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`p-2 rounded-md transition-colors ${
              activeTool === tool.id
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800 hover:bg-slate-200'
            }`}
            title={tool.label}
          >
            {tool.icon}
          </button>
        ))}
      </div>

      <div className="w-px h-8 bg-slate-300" />

      {/* Color picker */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500 font-medium">Color</span>
        <div className="flex gap-0.5">
          {ANNOTATION_COLORS.slice(0, 8).map((color) => (
            <button
              key={color}
              onClick={() => setAnnotationColor(color)}
              className={`w-5 h-5 rounded-full border-2 transition-all ${
                annotationColor === color ? 'border-slate-800 scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="w-px h-8 bg-slate-300" />

      {/* Stroke width */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500 font-medium">Stroke</span>
        <select
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="text-xs border border-slate-300 rounded px-1.5 py-1 bg-white"
        >
          <option value={1}>1px</option>
          <option value={2}>2px</option>
          <option value={3}>3px</option>
          <option value={5}>5px</option>
          <option value={8}>8px</option>
        </select>
      </div>

      {/* Font size */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500 font-medium">Font</span>
        <select
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="text-xs border border-slate-300 rounded px-1.5 py-1 bg-white"
        >
          <option value={12}>12px</option>
          <option value={14}>14px</option>
          <option value={16}>16px</option>
          <option value={20}>20px</option>
          <option value={24}>24px</option>
          <option value={32}>32px</option>
        </select>
      </div>

      <div className="w-px h-8 bg-slate-300" />

      {/* Page navigation */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setCurrentPage(currentPage - 1)}
          disabled={currentPage <= 1}
          className="p-1.5 rounded text-slate-600 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Previous page"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-sm text-slate-700 font-medium tabular-nums min-w-[60px] text-center">
          {currentPage} / {numPages}
        </span>
        <button
          onClick={() => setCurrentPage(currentPage + 1)}
          disabled={currentPage >= numPages}
          className="p-1.5 rounded text-slate-600 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Next page"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Zoom */}
      <div className="flex items-center gap-1">
        <button
          onClick={zoomOut}
          className="p-1.5 rounded text-slate-600 hover:bg-slate-200"
          title="Zoom out"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <span className="text-xs text-slate-600 font-medium tabular-nums w-12 text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={zoomIn}
          className="p-1.5 rounded text-slate-600 hover:bg-slate-200"
          title="Zoom in"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      <div className="w-px h-8 bg-slate-300" />

      {/* Shape variant (only when shape tool active) */}
      {activeTool === 'shape' && (
        <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
          {(['rectangle', 'circle', 'line'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setShapeVariant(v)}
              className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                shapeVariant === v ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {v === 'rectangle' ? '□' : v === 'circle' ? '○' : '╱'}
            </button>
          ))}
        </div>
      )}

      {/* Rotate */}
      <button
        onClick={rotateCurrentPage}
        className="p-1.5 rounded text-slate-600 hover:bg-slate-200 flex items-center gap-1"
        title="Rotate page"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>

      {/* Delete page */}
      <button
        onClick={deleteCurrentPage}
        disabled={numPages <= 1}
        className="p-1.5 rounded text-red-500 hover:bg-red-50 flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
        title="Delete page"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
