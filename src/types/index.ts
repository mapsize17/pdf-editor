export type ToolType = 'select' | 'text' | 'draw' | 'highlight' | 'shape' | 'erase' | 'edit';

export type ShapeVariant = 'rectangle' | 'circle' | 'line';

export interface Point {
  x: number;
  y: number;
}

export interface AnnotationBase {
  id: string;
  pageNumber: number;
  color: string;
  opacity: number;
}

export interface TextAnnotation extends AnnotationBase {
  type: 'text';
  x: number;
  y: number;
  width: number;
  fontSize: number;
  content: string;
}

export interface DrawAnnotation extends AnnotationBase {
  type: 'draw';
  points: Point[];
  strokeWidth: number;
}

export interface HighlightAnnotation extends AnnotationBase {
  type: 'highlight';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShapeAnnotation extends AnnotationBase {
  type: 'shape';
  shapeVariant: ShapeVariant;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeWidth: number;
  fillColor?: string;
}

export type Annotation = TextAnnotation | DrawAnnotation | HighlightAnnotation | ShapeAnnotation;

export interface TextContentItem {
  index: number;
  str: string;
  canvasX: number;
  canvasY: number;
  canvasWidth: number;
  canvasHeight: number;
  pdfX: number;
  pdfY: number;
  pdfWidth: number;
  pdfHeight: number;
  fontSize: number;
  pdfFontSize: number;
}

export interface ParagraphEdit {
  pageNumber: number;
  paragraphIndex: number;
  originalText: string;
  newText: string;
  pdfX: number;
  pdfY: number;
  pdfWidth: number;
  pdfHeight: number;
  pdfFontSize: number;
}

export interface ParagraphGroup {
  fullText: string;
  lines: { items: TextContentItem[]; pdfY: number }[];
  canvasX: number;
  canvasY: number;
  canvasWidth: number;
  canvasHeight: number;
  pdfX: number;
  pdfY: number;
  pdfWidth: number;
  pdfHeight: number;
  pdfFontSize: number;
  paragraphIndex: number;
}

export interface PageInfo {
  originalIndex: number;
  rotation: number;
  deleted: boolean;
}

export const ANNOTATION_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#a855f7', // purple
  '#ec4899', // pink
  '#000000', // black
  '#6b7280', // gray
] as const;

export const DEFAULT_ANNOTATION_COLOR = '#3b82f6';
export const HIGHLIGHT_COLOR = '#fef08a';
