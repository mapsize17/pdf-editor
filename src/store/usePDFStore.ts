import { create } from 'zustand';
import type { Annotation, ToolType, PageInfo, ShapeVariant, ParagraphEdit } from '../types';

interface PDFStore {
  // PDF state
  pdfBytes: Uint8Array | null;
  pdfFileName: string;
  numPages: number;
  currentPage: number;
  zoom: number;
  pages: PageInfo[];
  pageLabels: string[];

  // Text editing state
  paragraphEdits: Record<string, ParagraphEdit>;

  // Annotation state
  activeTool: ToolType;
  annotationsByPage: Record<number, Annotation[]>;
  selectedAnnotationId: string | null;
  annotationColor: string;
  strokeWidth: number;
  fontSize: number;
  shapeVariant: ShapeVariant;

  // UI state
  showThumbnails: boolean;

  // Actions
  loadPDF: (bytes: Uint8Array, fileName: string, numPages: number) => void;
  setCurrentPage: (page: number) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  rotateCurrentPage: () => void;
  deleteCurrentPage: () => void;
  setPageOrder: (order: number[]) => void;
  setActiveTool: (tool: ToolType) => void;
  setAnnotationColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setFontSize: (size: number) => void;
  setShapeVariant: (variant: ShapeVariant) => void;
  addAnnotation: (pageNum: number, annotation: Annotation) => void;
  updateAnnotation: (pageNum: number, id: string, updates: Partial<Annotation>) => void;
  removeAnnotation: (pageNum: number, id: string) => void;
  clearAllAnnotations: () => void;
  setSelectedAnnotation: (id: string | null) => void;
  addParagraphEdit: (pageNum: number, paragraphIndex: number, edit: ParagraphEdit) => void;
  removeParagraphEdit: (pageNum: number, paragraphIndex: number) => void;
  clearParagraphEdits: () => void;
  reset: () => void;
}

const initialPages = (numPages: number): PageInfo[] =>
  Array.from({ length: numPages }, (_, i) => ({
    originalIndex: i,
    rotation: 0,
    deleted: false,
  }));

export const usePDFStore = create<PDFStore>((set, get) => ({
  pdfBytes: null,
  pdfFileName: '',
  numPages: 0,
  currentPage: 1,
  zoom: 1.0,
  pages: [],
  pageLabels: [],

  activeTool: 'select',
  annotationsByPage: {},
  selectedAnnotationId: null,
  annotationColor: '#3b82f6',
  strokeWidth: 2,
  fontSize: 16,
  shapeVariant: 'rectangle',

  showThumbnails: true,

  paragraphEdits: {},

  loadPDF: (bytes, fileName, numPages) => {
    const labels = Array.from({ length: numPages }, (_, i) => `${i + 1}`);
    set({
      pdfBytes: bytes,
      pdfFileName: fileName,
      numPages,
      currentPage: 1,
      zoom: 1.0,
      pages: initialPages(numPages),
      pageLabels: labels,
      annotationsByPage: {},
      paragraphEdits: {},
      selectedAnnotationId: null,
    });
  },

  setCurrentPage: (page) => {
    const { numPages } = get();
    if (page >= 1 && page <= numPages) {
      set({ currentPage: page, selectedAnnotationId: null });
    }
  },

  setZoom: (zoom) => set({ zoom: Math.max(0.25, Math.min(5, zoom)) }),

  zoomIn: () => {
    const { zoom } = get();
    set({ zoom: Math.min(5, +(zoom + 0.25).toFixed(2)) });
  },

  zoomOut: () => {
    const { zoom } = get();
    set({ zoom: Math.max(0.25, +(zoom - 0.25).toFixed(2)) });
  },

  rotateCurrentPage: () => {
    const { currentPage, pages } = get();
    const updated = [...pages];
    const idx = currentPage - 1;
    if (updated[idx]) {
      updated[idx] = { ...updated[idx], rotation: (updated[idx].rotation + 90) % 360 };
    }
    set({ pages: updated });
  },

  deleteCurrentPage: () => {
    const { currentPage, pages, numPages } = get();
    const idx = currentPage - 1;
    if (pages[idx]) {
      const updated = [...pages];
      updated[idx] = { ...updated[idx], deleted: true };
      // Find next visible page
      let nextPage = currentPage;
      while (nextPage <= numPages && updated[nextPage - 1]?.deleted) nextPage++;
      if (nextPage > numPages) {
        nextPage = currentPage - 1;
        while (nextPage >= 1 && updated[nextPage - 1]?.deleted) nextPage--;
      }
      set({
        pages: updated,
        currentPage: Math.max(1, nextPage),
      });
    }
  },

  setPageOrder: (order) => {
    const { pages, pageLabels } = get();
    set({
      pages: order.map((i) => pages[i]),
      pageLabels: order.map((i) => pageLabels[i]),
    });
  },

  setActiveTool: (tool) => set({ activeTool: tool, selectedAnnotationId: null }),

  setAnnotationColor: (color) => set({ annotationColor: color }),

  setStrokeWidth: (width) => set({ strokeWidth: width }),

  setFontSize: (size) => set({ fontSize: size }),
  setShapeVariant: (variant) => set({ shapeVariant: variant }),

  addAnnotation: (pageNum, annotation) => {
    const { annotationsByPage } = get();
    const pageAnnotations = annotationsByPage[pageNum] || [];
    set({
      annotationsByPage: {
        ...annotationsByPage,
        [pageNum]: [...pageAnnotations, annotation],
      },
    });
  },

  updateAnnotation: (pageNum, id, updates) => {
    const { annotationsByPage } = get();
    const pageAnnotations = annotationsByPage[pageNum] || [];
    set({
      annotationsByPage: {
        ...annotationsByPage,
        [pageNum]: pageAnnotations.map((a) =>
          a.id === id ? ({ ...a, ...updates } as Annotation) : a
        ),
      },
    });
  },

  removeAnnotation: (pageNum, id) => {
    const { annotationsByPage, selectedAnnotationId } = get();
    const pageAnnotations = annotationsByPage[pageNum] || [];
    set({
      annotationsByPage: {
        ...annotationsByPage,
        [pageNum]: pageAnnotations.filter((a) => a.id !== id),
      },
      selectedAnnotationId: selectedAnnotationId === id ? null : selectedAnnotationId,
    });
  },

  clearAllAnnotations: () => set({ annotationsByPage: {} }),

  setSelectedAnnotation: (id) => set({ selectedAnnotationId: id }),

  addParagraphEdit: (pageNum, paragraphIndex, edit) => {
    const key = `${pageNum}_${paragraphIndex}`;
    set((state) => ({ paragraphEdits: { ...state.paragraphEdits, [key]: edit } }));
  },

  removeParagraphEdit: (pageNum, paragraphIndex) => {
    const key = `${pageNum}_${paragraphIndex}`;
    set((state) => {
      const { [key]: _, ...rest } = state.paragraphEdits;
      return { paragraphEdits: rest };
    });
  },

  clearParagraphEdits: () => set({ paragraphEdits: {} }),

  reset: () =>
    set({
      pdfBytes: null,
      pdfFileName: '',
      numPages: 0,
      currentPage: 1,
      zoom: 1.0,
      pages: [],
      pageLabels: [],
      annotationsByPage: {},
      paragraphEdits: {},
      selectedAnnotationId: null,
      activeTool: 'select',
    }),
}));
