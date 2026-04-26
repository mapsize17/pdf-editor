import { useRef, useEffect, useCallback, useState } from 'react';
import { usePDFStore } from '../store/usePDFStore';
import type { Annotation, Point } from '../types';
import { HIGHLIGHT_COLOR } from '../types';

const EMPTY_ANNOTATIONS: Annotation[] = [];

function generateId(): string {
  return `ann_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface AnnotationCanvasProps {
  width: number;
  height: number;
  pageNumber: number;
}

export default function AnnotationCanvas({ width, height, pageNumber }: AnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [dragEnd, setDragEnd] = useState<Point | null>(null);

  const activeTool = usePDFStore((s) => s.activeTool);
  const annotationColor = usePDFStore((s) => s.annotationColor);
  const strokeWidth = usePDFStore((s) => s.strokeWidth);
  const fontSize = usePDFStore((s) => s.fontSize);
  const shapeVariant = usePDFStore((s) => s.shapeVariant);
  const addAnnotation = usePDFStore((s) => s.addAnnotation);
  const removeAnnotation = usePDFStore((s) => s.removeAnnotation);
  const selectedAnnotationId = usePDFStore((s) => s.selectedAnnotationId);
  const setSelectedAnnotation = usePDFStore((s) => s.setSelectedAnnotation);
  const annotations = usePDFStore((s) => s.annotationsByPage[pageNumber] ?? EMPTY_ANNOTATIONS);

  // Redraw all annotations on the canvas
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, width, height);

    for (const ann of annotations) {
      drawAnnotation(ctx, ann, ann.id === selectedAnnotationId);
    }

    // Draw in-progress elements
    if (activeTool === 'draw' && currentPoints.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = annotationColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(currentPoints[0].x, currentPoints[0].y);
      for (let i = 1; i < currentPoints.length; i++) {
        ctx.lineTo(currentPoints[i].x, currentPoints[i].y);
      }
      ctx.stroke();
    }

    if (dragStart && dragEnd && (activeTool === 'highlight' || activeTool === 'shape')) {
      const x = Math.min(dragStart.x, dragEnd.x);
      const y = Math.min(dragStart.y, dragEnd.y);
      const w = Math.abs(dragEnd.x - dragStart.x);
      const h = Math.abs(dragEnd.y - dragStart.y);

      if (activeTool === 'highlight') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
        ctx.fillRect(x, y, w, h);
      } else if (activeTool === 'shape') {
        ctx.strokeStyle = annotationColor;
        ctx.lineWidth = strokeWidth;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
      }
    }

    if (activeTool === 'text' && dragStart) {
      ctx.fillStyle = annotationColor;
      ctx.font = `${fontSize}px sans-serif`;
      ctx.globalAlpha = 0.5;
      ctx.fillText('|', dragStart.x, dragStart.y);
      ctx.globalAlpha = 1;
    }
  }, [annotations, selectedAnnotationId, activeTool, annotationColor, strokeWidth, fontSize, currentPoints, dragStart, dragEnd, width, height]);

  // Redraw on changes
  useEffect(() => {
    redraw();
  }, [redraw]);

  // Get canvas-relative coordinates
  const getPos = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): Point => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height),
      };
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getPos(e);

      if (activeTool === 'erase') {
        // Find annotation under click (reverse order for top-first)
        const clicked = [...annotations].reverse().find((ann) => {
          if (ann.type === 'draw') {
            return ann.points.some((p) => Math.hypot(p.x - pos.x, p.y - pos.y) < 10);
          }
          const ax = ann.x;
          const ay = ann.y;
          const aw = 'width' in ann ? (ann as any).width || 20 : 20;
          const ah = 'height' in ann ? (ann as any).height || 20 : 20;
          return pos.x >= ax && pos.x <= ax + aw && pos.y >= ay && pos.y <= ay + ah;
        });
        if (clicked) {
          removeAnnotation(pageNumber, clicked.id);
        }
        return;
      }

      if (activeTool === 'select') {
        const clicked = [...annotations].reverse().find((ann) => {
          if (ann.type === 'draw') {
            return ann.points.some((p) => Math.hypot(p.x - pos.x, p.y - pos.y) < 8);
          }
          const ax = ann.x;
          const ay = ann.y;
          const aw = 'width' in ann ? (ann as any).width || 20 : 20;
          const ah = 'height' in ann ? (ann as any).height || 20 : 20;
          return pos.x >= ax && pos.x <= ax + aw && pos.y >= ay && pos.y <= ay + ah;
        });
        setSelectedAnnotation(clicked?.id || null);
        return;
      }

      if (activeTool === 'text') {
        setDragStart(pos);
        setDragEnd(pos);
        return;
      }

      if (activeTool === 'draw') {
        setIsDrawing(true);
        setCurrentPoints([pos]);
        return;
      }

      if (activeTool === 'highlight' || activeTool === 'shape') {
        setIsDrawing(true);
        setDragStart(pos);
        setDragEnd(pos);
        return;
      }
    },
    [activeTool, annotations, getPos, pageNumber, removeAnnotation, setSelectedAnnotation]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getPos(e);

      if (activeTool === 'draw' && isDrawing) {
        setCurrentPoints((prev) => [...prev, pos]);
        return;
      }

      if ((activeTool === 'highlight' || activeTool === 'shape') && isDrawing) {
        setDragEnd(pos);
        return;
      }
    },
    [activeTool, isDrawing, getPos]
  );

  const handleMouseUp = useCallback(
    (_e: React.MouseEvent<HTMLCanvasElement>) => {
      if (activeTool === 'draw' && isDrawing && currentPoints.length > 1) {
        const ann: Annotation = {
          id: generateId(),
          type: 'draw',
          pageNumber,
          points: currentPoints,
          color: annotationColor,
          opacity: 1,
          strokeWidth,
        };
        addAnnotation(pageNumber, ann);
      }

      if (activeTool === 'highlight' && dragStart && dragEnd) {
        const x = Math.min(dragStart.x, dragEnd.x);
        const y = Math.min(dragStart.y, dragEnd.y);
        const w = Math.abs(dragEnd.x - dragStart.x);
        const h = Math.abs(dragEnd.y - dragStart.y);
        if (w > 3 || h > 3) {
          const ann: Annotation = {
            id: generateId(),
            type: 'highlight',
            pageNumber,
            x,
            y,
            width: w,
            height: h,
            color: HIGHLIGHT_COLOR,
            opacity: 0.4,
          };
          addAnnotation(pageNumber, ann);
        }
      }

      if (activeTool === 'shape' && dragStart && dragEnd) {
        const x = Math.min(dragStart.x, dragEnd.x);
        const y = Math.min(dragStart.y, dragEnd.y);
        const w = Math.abs(dragEnd.x - dragStart.x);
        const h = Math.abs(dragEnd.y - dragStart.y);
        if (w > 3 || h > 3) {
          const ann: Annotation = {
            id: generateId(),
            type: 'shape',
            pageNumber,
            shapeVariant,
            x,
            y,
            width: w,
            height: h,
            color: annotationColor,
            opacity: 0.8,
            strokeWidth,
          };
          addAnnotation(pageNumber, ann);
        }
      }

      if (activeTool === 'text' && dragStart && dragEnd) {
        const dist = Math.hypot(dragEnd.x - dragStart.x, dragEnd.y - dragStart.y);
        if (dist < 10) {
          const text = prompt('Enter text:');
          if (text && text.trim()) {
            const ann: Annotation = {
              id: generateId(),
              type: 'text',
              pageNumber,
              x: dragStart.x,
              y: dragStart.y,
              width: fontSize * text.length * 0.6,
              fontSize,
              content: text.trim(),
              color: annotationColor,
              opacity: 1,
            };
            addAnnotation(pageNumber, ann);
          }
        }
      }

      setIsDrawing(false);
      setCurrentPoints([]);
      setDragStart(null);
      setDragEnd(null);
    },
    [
      activeTool, isDrawing, currentPoints, dragStart, dragEnd,
      annotationColor, strokeWidth, fontSize, pageNumber, addAnnotation,
    ]
  );

  const handleMouseLeave = useCallback(() => {
    if (isDrawing && activeTool === 'draw' && currentPoints.length > 1) {
      const ann: Annotation = {
        id: generateId(),
        type: 'draw',
        pageNumber,
        points: currentPoints,
        color: annotationColor,
        opacity: 1,
        strokeWidth,
      };
      addAnnotation(pageNumber, ann);
    }
    setIsDrawing(false);
    setCurrentPoints([]);
    setDragStart(null);
    setDragEnd(null);
  }, [isDrawing, activeTool, currentPoints, annotationColor, strokeWidth, pageNumber, addAnnotation]);

  const cursorClass = {
    select: 'cursor-default',
    text: 'cursor-text',
    draw: 'cursor-crosshair',
    highlight: 'cursor-cell',
    shape: 'cursor-crosshair',
    erase: 'cursor-pointer',
    edit: 'cursor-default',
  }[activeTool];

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`absolute inset-0 ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      style={{ touchAction: 'none' }}
    />
  );
}

function drawAnnotation(ctx: CanvasRenderingContext2D, ann: Annotation, isSelected: boolean) {
  switch (ann.type) {
    case 'text': {
      ctx.font = `${ann.fontSize}px sans-serif`;
      ctx.fillStyle = ann.color;
      ctx.globalAlpha = ann.opacity;
      ctx.fillText(ann.content, ann.x, ann.y);
      if (isSelected) {
        const metrics = ctx.measureText(ann.content);
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(ann.x - 2, ann.y - ann.fontSize, metrics.width + 4, ann.fontSize + 4);
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'draw': {
      if (ann.points.length < 2) break;
      ctx.beginPath();
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = ann.opacity;
      ctx.moveTo(ann.points[0].x, ann.points[0].y);
      for (let i = 1; i < ann.points.length; i++) {
        ctx.lineTo(ann.points[i].x, ann.points[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'highlight': {
      ctx.fillStyle = HIGHLIGHT_COLOR;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(ann.x, ann.y, ann.width, ann.height);
      if (isSelected) {
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(ann.x - 2, ann.y - 2, ann.width + 4, ann.height + 4);
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'shape': {
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth;
      ctx.globalAlpha = ann.opacity;
      if (ann.shapeVariant === 'rectangle') {
        ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
      } else if (ann.shapeVariant === 'circle') {
        ctx.beginPath();
        const cx = ann.x + ann.width / 2;
        const cy = ann.y + ann.height / 2;
        const rx = Math.abs(ann.width) / 2;
        const ry = Math.abs(ann.height) / 2;
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ann.shapeVariant === 'line') {
        ctx.beginPath();
        ctx.moveTo(ann.x, ann.y);
        ctx.lineTo(ann.x + ann.width, ann.y + ann.height);
        ctx.stroke();
      }
      if (isSelected) {
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(ann.x - 3, ann.y - 3, (ann.width || 20) + 6, (ann.height || 20) + 6);
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      break;
    }
  }
}
