import { useState, useEffect, useRef, useCallback } from 'react';
import { usePDFStore } from '../store/usePDFStore';
import type { ParagraphGroup, ParagraphEdit } from '../types';

interface TextContentLayerProps {
  height: number;
  pageNumber: number;
}

export default function TextContentLayer({ height, pageNumber }: TextContentLayerProps) {
  const pdfBytes = usePDFStore((s) => s.pdfBytes);
  const zoom = usePDFStore((s) => s.zoom);
  const activeTool = usePDFStore((s) => s.activeTool);
  const paragraphEdits = usePDFStore((s) => s.paragraphEdits);
  const addParagraphEdit = usePDFStore((s) => s.addParagraphEdit);
  const removeParagraphEdit = usePDFStore((s) => s.removeParagraphEdit);

  const [paragraphs, setParagraphs] = useState<ParagraphGroup[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const editRef = useRef<HTMLDivElement>(null);
  const fetchedKeyRef = useRef<string>('');
  const editingParaRef = useRef<ParagraphGroup | null>(null);

  const pageKey = `${pageNumber}_${zoom.toFixed(2)}`;

  // Fetch text content and group into paragraphs
  useEffect(() => {
    if (!pdfBytes || activeTool !== 'edit') return;
    if (fetchedKeyRef.current === pageKey && paragraphs.length > 0) return;

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const { getTextContentFromPage } = await import('../utils/pdfUtils');
        const { groupIntoParagraphs } = await import('../utils/textGrouping');
        const textItems = await getTextContentFromPage(pdfBytes, pageNumber, zoom, height);
        if (!cancelled) {
          const grouped = groupIntoParagraphs(textItems);
          setParagraphs(grouped);
          fetchedKeyRef.current = pageKey;
          setEditingIndex(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to extract text:', err);
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfBytes, pageNumber, zoom, activeTool, height, pageKey]);

  // Cancel editing when tool changes away
  useEffect(() => {
    if (activeTool !== 'edit') {
      setEditingIndex(null);
      editingParaRef.current = null;
    }
  }, [activeTool]);

  // Enter edit mode: set initial text via DOM, then focus + select
  useEffect(() => {
    if (editingIndex === null || !editRef.current) return;
    const para = editingParaRef.current;
    if (!para) return;

    const key = `${pageNumber}_${para.paragraphIndex}`;
    const existingEdit = paragraphEdits[key];
    editRef.current.textContent = existingEdit?.newText ?? para.fullText;

    editRef.current.focus();
    const range = document.createRange();
    range.selectNodeContents(editRef.current);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, [editingIndex, pageNumber, paragraphEdits]);

  const startEditing = useCallback((para: ParagraphGroup) => {
    editingParaRef.current = para;
    setEditingIndex(para.paragraphIndex);
  }, []);

  const finishEditing = useCallback(() => {
    const para = editingParaRef.current;
    if (!para || !editRef.current) return;

    const newText = (editRef.current.textContent || '').trim();

    if (newText !== para.fullText) {
      const edit: ParagraphEdit = {
        pageNumber,
        paragraphIndex: para.paragraphIndex,
        originalText: para.fullText,
        newText,
        pdfX: para.pdfX,
        pdfY: para.pdfY,
        pdfWidth: para.pdfWidth,
        pdfHeight: para.pdfHeight,
        pdfFontSize: para.pdfFontSize,
      };
      addParagraphEdit(pageNumber, para.paragraphIndex, edit);
    } else {
      removeParagraphEdit(pageNumber, para.paragraphIndex);
    }

    editingParaRef.current = null;
    setEditingIndex(null);
  }, [pageNumber, addParagraphEdit, removeParagraphEdit]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      (e.target as HTMLElement).blur();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      const para = editingParaRef.current;
      if (para) removeParagraphEdit(pageNumber, para.paragraphIndex);
      editingParaRef.current = null;
      setEditingIndex(null);
    }
  }, [pageNumber, removeParagraphEdit]);

  if (activeTool !== 'edit') return null;

  return (
    <div className="absolute inset-0" style={{ zIndex: 5 }}>
      {paragraphs.map((para) => {
        const key = `${pageNumber}_${para.paragraphIndex}`;
        const existingEdit = paragraphEdits[key];
        const displayText = existingEdit ? existingEdit.newText : para.fullText;
        const isEditing = editingIndex === para.paragraphIndex;

        if (isEditing) {
          return (
            <div
              key={key}
              ref={editRef}
              contentEditable
              suppressContentEditableWarning
              className="absolute outline-2 outline-indigo-500 bg-white/90 rounded px-1"
              style={{
                left: para.canvasX,
                top: para.canvasY - para.canvasHeight,
                width: para.canvasWidth,
                minHeight: para.canvasHeight + 4,
                fontSize: para.pdfFontSize * zoom,
                fontFamily: 'sans-serif',
                lineHeight: 1.4,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                direction: 'ltr',
                textAlign: 'left',
                unicodeBidi: 'plaintext',
                zIndex: 10,
                cursor: 'text',
              }}
              onBlur={finishEditing}
              onKeyDown={handleKeyDown}
            />
          );
        }

        const isEdited = !!existingEdit;
        const isEmpty = isEdited && !displayText;

        return (
          <div
            key={key}
            className={`absolute rounded px-1 transition-colors ${!isEdited ? 'hover:bg-indigo-100/40' : ''}`}
            style={{
              left: para.canvasX,
              top: para.canvasY - para.canvasHeight,
              width: para.canvasWidth,
              minHeight: para.canvasHeight + 2,
              fontSize: para.pdfFontSize * zoom,
              fontFamily: 'sans-serif',
              lineHeight: 1.4,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              cursor: 'pointer',
              ...(isEmpty
                ? { border: '1.5px dashed #94a3b8', color: 'transparent' }
                : isEdited
                  ? { color: '#000', backgroundColor: 'rgba(255,255,255,0.85)' }
                  : { color: 'rgba(0,0,0,0.01)' }),
            }}
            onClick={() => startEditing(para)}
            onTouchEnd={(e) => {
              e.preventDefault();
              startEditing(para);
            }}
          >
            {displayText}
          </div>
        );
      })}

      {paragraphs.length === 0 && !loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-sm text-slate-400 bg-white/80 px-3 py-1 rounded shadow">
            No selectable text found on this page
          </span>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-sm text-slate-500 bg-white/80 px-3 py-1 rounded shadow">
            Extracting text...
          </span>
        </div>
      )}
    </div>
  );
}
