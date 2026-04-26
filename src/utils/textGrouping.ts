import type { TextContentItem, ParagraphGroup } from '../types';

/**
 * Group text items into lines, then lines into paragraphs.
 *
 * A "line" is items with similar pdfY (within `fontSize * 0.5`).
 * A "paragraph" is consecutive lines separated by less than `fontSize * 1.5` vertical gap.
 */
export function groupIntoParagraphs(items: TextContentItem[]): ParagraphGroup[] {
  if (items.length === 0) return [];

  // Work with a copy sorted in reading order: top-to-bottom (desc pdfY), left-to-right (asc pdfX)
  const sorted = [...items].sort((a, b) => {
    const yDiff = b.pdfY - a.pdfY;
    if (Math.abs(yDiff) > Math.min(a.pdfFontSize, b.pdfFontSize) * 0.3) return yDiff;
    return a.pdfX - b.pdfX;
  });

  // Step 1: group into lines
  const lines: { items: TextContentItem[]; pdfY: number }[] = [];
  let currentLine: TextContentItem[] = [sorted[0]!];

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    const threshold = Math.min(prev.pdfFontSize, curr.pdfFontSize) * 0.5;

    if (Math.abs(curr.pdfY - prev.pdfY) <= threshold) {
      // Same line
      currentLine.push(curr);
    } else {
      // Save current line and start a new one
      lines.push({ items: currentLine, pdfY: currentLine[0]!.pdfY });
      currentLine = [curr];
    }
  }
  if (currentLine.length > 0) {
    lines.push({ items: currentLine, pdfY: currentLine[0]!.pdfY });
  }

  // Step 2: group lines into paragraphs
  const paragraphs: ParagraphGroup[] = [];
  let currentParaLines: typeof lines = [lines[0]!];
  let paraIndex = 0;

  for (let i = 1; i < lines.length; i++) {
    const prevLine = lines[i - 1]!;
    const currLine = lines[i]!;
    // Gap in PDF coords: prev is higher on page (larger pdfY), curr is lower
    const prevFontSize = modeFontSize(prevLine.items);
    const gap = prevLine.pdfY - currLine.pdfY;

    if (gap > prevFontSize * 1.5) {
      // New paragraph
      paragraphs.push(buildParagraph(currentParaLines, paraIndex++));
      currentParaLines = [currLine];
    } else {
      currentParaLines.push(currLine);
    }
  }
  if (currentParaLines.length > 0) {
    paragraphs.push(buildParagraph(currentParaLines, paraIndex));
  }

  return paragraphs;
}

function modeFontSize(items: TextContentItem[]): number {
  const freq = new Map<number, number>();
  for (const item of items) {
    freq.set(item.pdfFontSize, (freq.get(item.pdfFontSize) || 0) + 1);
  }
  let maxCount = 0;
  let mode = items[0]!.pdfFontSize;
  for (const [size, count] of freq) {
    if (count > maxCount) {
      maxCount = count;
      mode = size;
    }
  }
  return mode;
}

function buildParagraph(lines: { items: TextContentItem[]; pdfY: number }[], paraIndex: number): ParagraphGroup {
  // Collect all items
  const allItems = lines.flatMap((l) => l.items);
  const fontSize = modeFontSize(allItems);
  const lineHeight = fontSize * 1.2;

  // Sort items in each line left-to-right
  for (const line of lines) {
    line.items.sort((a, b) => a.pdfX - b.pdfX);
  }

  // PDF bounding box
  const pdfX = Math.min(...allItems.map((i) => i.pdfX));
  const maxRight = Math.max(...allItems.map((i) => i.pdfX + i.pdfWidth));
  const pdfWidth = maxRight - pdfX;

  // pdfY of first line = highest baseline (top of paragraph in PDF coords)
  const firstLinePdfY = lines[0]!.pdfY;
  // pdfY of last line = lowest baseline (bottom of paragraph in PDF coords)
  const lastLinePdfY = lines[lines.length - 1]!.pdfY;
  // Total height in PDF coords: from top of first line text to baseline of last line
  const pdfHeight = firstLinePdfY - lastLinePdfY + lineHeight;

  // Full text: each line joined left-to-right, lines separated by newline
  const fullText = lines
    .map((l) => l.items.map((i) => i.str).join(''))
    .join('\n');

  // Canvas bounding box (using the first item's scale factors as reference)
  const canvasX = Math.min(...allItems.map((i) => i.canvasX));
  const canvasRight = Math.max(...allItems.map((i) => i.canvasX + i.canvasWidth));
  const canvasWidth = canvasRight - canvasX;

  // Canvas Y: top of paragraph = min(canvasY - canvasHeight), bottom = max(canvasY)
  const canvasTop = Math.min(...allItems.map((i) => i.canvasY - i.canvasHeight));
  const canvasBottom = Math.max(...allItems.map((i) => i.canvasY));
  const canvasY = canvasBottom;
  const canvasHeight = canvasBottom - canvasTop;

  return {
    fullText,
    lines: lines.map((l) => ({
      items: l.items,
      pdfY: l.pdfY,
    })),
    canvasX,
    canvasY,
    canvasWidth,
    canvasHeight,
    pdfX,
    pdfY: firstLinePdfY,
    pdfWidth,
    pdfHeight,
    pdfFontSize: fontSize,
    paragraphIndex: paraIndex,
  };
}
