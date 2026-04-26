import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { usePDFStore } from '../store/usePDFStore';

export default function PDFUploader() {
  const loadPDF = usePDFStore((s) => s.loadPDF);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file || file.type !== 'application/pdf') return;

      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Count pages by doing a quick load
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(bytes);
      const numPages = pdfDoc.getPageCount();

      loadPDF(bytes, file.name, numPages);
    },
    [loadPDF]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    multiple: false,
  });

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div
        {...getRootProps()}
        className={`w-full max-w-2xl p-16 border-3 border-dashed rounded-2xl cursor-pointer transition-all duration-200 text-center
          ${
            isDragActive
              ? isDragReject
                ? 'border-red-400 bg-red-50'
                : 'border-indigo-400 bg-indigo-50 scale-[1.02]'
              : 'border-slate-300 bg-white hover:border-indigo-300 hover:bg-slate-50'
          }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center">
            <svg className="w-10 h-10 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 11v6M9 14h6"
              />
            </svg>
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-800">
              {isDragActive ? 'Drop your PDF here' : 'Upload PDF'}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Drag & drop or click to browse
            </p>
          </div>
          <p className="text-xs text-slate-400 mt-2">Supports PDF files only</p>
        </div>
      </div>
    </div>
  );
}
