import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { Annotation, ParagraphEdit, TextContentItem } from '../types';

const PDFJS_VERSION = '4.10.38';
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.mjs`;

export async function renderPageToCanvas(
  bytes: Uint8Array,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale: number,
  rotation: number = 0,
  signal?: AbortSignal
): Promise<void> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(0) });
  const pdf = await loadingTask.promise;
  if (signal?.aborted) { loadingTask.destroy(); return; }

  const page = await pdf.getPage(pageNumber);
  if (signal?.aborted) return;

  const viewport = page.getViewport({ scale, rotation });
  const canvasContext = canvas.getContext('2d')!;
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const renderTask = page.render({ canvasContext, viewport });
  signal?.addEventListener('abort', () => renderTask.cancel(), { once: true });
  await renderTask.promise;
}

export async function getPageViewport(
  bytes: Uint8Array,
  pageNumber: number,
  scale: number,
  rotation: number = 0
): Promise<{ width: number; height: number }> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(0) });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale, rotation });
  return { width: viewport.width, height: viewport.height };
}

function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return rgb(0, 0, 0);
  return rgb(
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  );
}

// ---- Text Content Extraction ----

const textContentCache = new Map<string, any>();

function docCacheKey(bytes: Uint8Array): string {
  let hash = bytes.length.toString(16);
  for (let i = 0; i < Math.min(64, bytes.length); i++) {
    hash += (bytes[i]! & 0xff).toString(16).padStart(2, '0');
  }
  return hash;
}

function getTextItemStr(item: any): string | null {
  return typeof item.str === 'string' ? item.str : null;
}

export async function getTextContentFromPage(
  bytes: Uint8Array,
  pageNumber: number,
  scale: number,
  viewportHeight: number
): Promise<TextContentItem[]> {
  const docKey = docCacheKey(bytes);
  const cacheKey = `${docKey}_${pageNumber}`;

  let textContent: any;
  const cached = textContentCache.get(cacheKey);
  if (cached) {
    textContent = cached;
  } else {
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(0) });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(pageNumber);
    textContent = await page.getTextContent();
    textContentCache.set(cacheKey, textContent);
    if (textContentCache.size > 50) {
      const keys = textContentCache.keys();
      const firstKey = keys.next().value;
      if (firstKey) textContentCache.delete(firstKey);
    }
  }

  const items: TextContentItem[] = [];
  let realIndex = 0;

  for (const item of textContent.items) {
    const str = getTextItemStr(item);
    if (str === null) { realIndex++; continue; }
    const trimmed = str.trim();
    if (!trimmed) { realIndex++; continue; }

    const transform = item.transform as [number, number, number, number, number, number];
    const pdfX = transform[4];
    const pdfY = transform[5];
    const pdfFontSize = Math.abs(transform[0]);
    const pdfWidth = item.width as number;
    const itemHeight = (item.height as number) || pdfFontSize;

    const canvasX = pdfX * scale;
    const canvasY = viewportHeight - pdfY * scale;
    const canvasWidth = pdfWidth * scale;
    const canvasHeight = pdfFontSize * scale;

    items.push({
      index: realIndex,
      str: trimmed,
      canvasX,
      canvasY,
      canvasWidth,
      canvasHeight,
      pdfX,
      pdfY,
      pdfWidth,
      pdfHeight: itemHeight,
      fontSize: canvasHeight,
      pdfFontSize,
    });
    realIndex++;
  }

  return items;
}

// ---- Paragraph Edit Application (with word wrapping) ----

function wrapText(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (text: string, size: number) => number },
  fontSize: number
): string[] {
  if (!text.trim()) return [];

  const lines: string[] = [];

  // Split on explicit newlines first (preserve intentional line breaks from Shift+Enter)
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    const words = para.split(/(\s+)/);
    let currentLine = '';

    for (const word of words) {
      if (!word) continue;
      const testLine = currentLine ? currentLine + word : word;
      const testWidth = font.widthOfTextAtSize(testLine, fontSize);
      if (testWidth > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word.trim() ? word : '';
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine.trim()) lines.push(currentLine);
  }

  return lines;
}

async function applyParagraphEditsToPDF(
  pdfDoc: PDFDocument,
  paragraphEdits: Record<string, ParagraphEdit>
): Promise<void> {
  if (Object.keys(paragraphEdits).length === 0) return;

  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  for (const edit of Object.values(paragraphEdits)) {
    const pageIndex = edit.pageNumber - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const lineHeight = edit.pdfFontSize * 1.2;

    // Cover entire paragraph bounding box with white.
    // edit.pdfY is the baseline of the first line; text ascenders go upward from there.
    // The rectangle must extend above edit.pdfY by at least lineHeight to cover ascenders.
    const coverHeight = edit.pdfHeight + lineHeight;
    const coverPad = edit.pdfFontSize * 0.04;
    page.drawRectangle({
      x: edit.pdfX - coverPad,
      y: edit.pdfY - edit.pdfHeight - coverPad,
      width: edit.pdfWidth + coverPad * 2,
      height: coverHeight + coverPad * 2,
      color: rgb(1, 1, 1),
    });

    // Word-wrap the replacement text
    const wrappedLines = wrapText(edit.newText, edit.pdfWidth, helveticaFont, edit.pdfFontSize);

    // Draw each wrapped line, starting from the first line's baseline and descending
    for (let i = 0; i < wrappedLines.length; i++) {
      const line = wrappedLines[i]!;
      if (!line) continue;
      const lineY = edit.pdfY - lineHeight * i;
      page.drawText(line, {
        x: edit.pdfX,
        y: lineY,
        size: edit.pdfFontSize,
        font: helveticaFont,
        color: rgb(0, 0, 0),
      });
    }
  }
}

// ---- Annotation Application ----

export async function applyAnnotationsToPDF(
  sourceBytes: Uint8Array,
  annotationsByPage: Record<number, Annotation[]>,
  paragraphEdits: Record<string, ParagraphEdit> = {}
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  for (const [pageStr, annotations] of Object.entries(annotationsByPage)) {
    const pageIndex = parseInt(pageStr, 10) - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const { height } = page.getSize();

    for (const ann of annotations) {
      switch (ann.type) {
        case 'text': {
          page.drawText(ann.content, {
            x: ann.x,
            y: height - ann.y,
            size: ann.fontSize,
            font: helveticaFont,
            color: hexToRgb(ann.color),
            opacity: ann.opacity,
          });
          break;
        }

        case 'draw': {
          if (ann.points.length < 2) break;
          const pathParts: string[] = [];
          pathParts.push(`M ${ann.points[0].x} ${height - ann.points[0].y}`);
          for (let i = 1; i < ann.points.length; i++) {
            pathParts.push(`L ${ann.points[i].x} ${height - ann.points[i].y}`);
          }
          const svgPath = pathParts.join(' ');
          page.drawSvgPath(svgPath, {
            borderColor: hexToRgb(ann.color),
            borderWidth: ann.strokeWidth,
            opacity: ann.opacity,
          });
          break;
        }

        case 'highlight': {
          const color = hexToRgb('#fef08a');
          page.drawRectangle({
            x: ann.x,
            y: height - ann.y - ann.height,
            width: ann.width,
            height: ann.height,
            color: rgb(color.red, color.green, color.blue),
            opacity: 0.4,
          });
          break;
        }

        case 'shape': {
          const borderColor = hexToRgb(ann.color);
          const fill = ann.fillColor
            ? hexToRgb(ann.fillColor)
            : undefined;

          if (ann.shapeVariant === 'rectangle') {
            page.drawRectangle({
              x: ann.x,
              y: height - ann.y - ann.height,
              width: ann.width,
              height: ann.height,
              borderColor,
              borderWidth: ann.strokeWidth,
              color: fill,
              opacity: ann.opacity,
            });
          } else if (ann.shapeVariant === 'circle') {
            const cx = ann.x + ann.width / 2;
            const cy = height - ann.y - ann.height / 2;
            const rx = Math.abs(ann.width) / 2;
            const ry = Math.abs(ann.height) / 2;

            page.drawEllipse({
              x: cx,
              y: cy,
              xScale: rx,
              yScale: ry,
              borderColor,
              borderWidth: ann.strokeWidth,
              color: fill,
              opacity: ann.opacity,
            });
          } else if (ann.shapeVariant === 'line') {
            page.drawLine({
              start: { x: ann.x, y: height - ann.y },
              end: { x: ann.x + ann.width, y: height - ann.y - ann.height },
              color: borderColor,
              thickness: ann.strokeWidth,
              opacity: ann.opacity,
            });
          }
          break;
        }
      }
    }
  }

  // Apply paragraph edits (white rect + word-wrapped replacement text)
  await applyParagraphEditsToPDF(pdfDoc, paragraphEdits);

  return pdfDoc.save();
}
