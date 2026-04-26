import { usePDFStore } from './store/usePDFStore';
import PDFUploader from './components/PDFUploader';
import Toolbar from './components/Toolbar';
import PDFViewer from './components/PDFViewer';
import PageThumbnails from './components/PageThumbnails';
import { applyAnnotationsToPDF } from './utils/pdfUtils';

export default function App() {
  const pdfBytes = usePDFStore((s) => s.pdfBytes);
  const pdfFileName = usePDFStore((s) => s.pdfFileName);
  const annotationsByPage = usePDFStore((s) => s.annotationsByPage);
  const paragraphEdits = usePDFStore((s) => s.paragraphEdits);
  const numPages = usePDFStore((s) => s.numPages);
  const currentPage = usePDFStore((s) => s.currentPage);
  const reset = usePDFStore((s) => s.reset);

  const handleSave = async () => {
    if (!pdfBytes) return;
    try {
      const modifiedBytes = await applyAnnotationsToPDF(pdfBytes, annotationsByPage, paragraphEdits);

      // Download the file
      const blob = new Blob([modifiedBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdfFileName.replace(/\.pdf$/i, '') + '_edited.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to save PDF:', err);
      alert('Failed to save PDF. Please try again.');
    }
  };

  // Upload screen when no PDF is loaded
  if (!pdfBytes) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-100 to-slate-200">
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h1 className="text-lg font-bold text-slate-800">PDF Editor</h1>
          </div>
        </header>
        <PDFUploader />
      </div>
    );
  }

  // Editor view
  return (
    <div className="h-screen flex flex-col bg-slate-200">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-indigo-600 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="text-sm font-semibold text-slate-700">PDF Editor</h1>
          <span className="text-xs text-slate-400 max-w-[200px] truncate">{pdfFileName}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Page status */}
          <span className="text-xs text-slate-500">
            {numPages} page{numPages !== 1 ? 's' : ''} &middot; Page {currentPage}
          </span>

          {/* Clear annotations */}
          <button
            onClick={() => usePDFStore.getState().clearAllAnnotations()}
            className="text-xs px-3 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
          >
            Clear
          </button>

          {/* New document */}
          <button
            onClick={reset}
            className="text-xs px-3 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
          >
            New
          </button>

          {/* Save */}
          <button
            onClick={handleSave}
            className="text-xs px-4 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 font-medium shadow-sm"
          >
            Download
          </button>
        </div>
      </header>

      {/* Toolbar */}
      <Toolbar />

      {/* Main editor area */}
      <div className="flex flex-1 overflow-hidden">
        <PageThumbnails />
        <PDFViewer />
      </div>
    </div>
  );
}
