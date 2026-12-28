import type { Annotation } from "./model";
import { computeImageCrop, type Rect } from "../utils/coords";

export interface RenderParams {
  canvas: HTMLCanvasElement;
  bitmap: ImageBitmap | HTMLImageElement;
  /** Selection rectangle in overlay CSS pixels. */
  rect: Rect;
  viewWidth: number;
  viewHeight: number;
  commands: readonly Annotation[];
  preview?: Annotation | null;
}

const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

function pixelate(data: Uint8ClampedArray, width: number, height: number, block: number): void {
  for (let by = 0; by < height; by += block) {
    for (let bx = 0; bx < width; bx += block) {
      const bw = Math.min(block, width - bx);
      const bh = Math.min(block, height - by);
      const sx = bx + (bw >> 1);
      const sy = by + (bh >> 1);
      const sourceIndex = (sy * width + sx) * 4;
      const r = data[sourceIndex];
      const g = data[sourceIndex + 1];
      const b = data[sourceIndex + 2];
      const a = data[sourceIndex + 3];
      for (let y = by; y < by + bh; y += 1) {
        let index = (y * width + bx) * 4;
        for (let x = 0; x < bw; x += 1) {
          data[index] = r;
          data[index + 1] = g;
          data[index + 2] = b;
          data[index + 3] = a;
          index += 4;
        }
      }
    }
  }
}

function drawArrow(ctx: CanvasRenderingContext2D, a: Extract<Annotation, { kind: "arrow" }>): void {
  const dx = a.x2 - a.x1;
  const dy = a.y2 - a.y1;
  const length = Math.hypot(dx, dy);
  if (length < 1) {
    return;
  }
  const ux = dx / length;
  const uy = dy / length;
  const headLength = Math.min(Math.max(10, a.width * 3.2), length * 0.7);
  const halfWidth = headLength / 2.4;

  ctx.strokeStyle = a.color;
  ctx.fillStyle = a.color;
  ctx.lineWidth = a.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(a.x1, a.y1);
  ctx.lineTo(a.x2 - ux * headLength * 0.75, a.y2 - uy * headLength * 0.75);
  ctx.stroke();

  const baseX = a.x2 - ux * headLength;
  const baseY = a.y2 - uy * headLength;
  const px = -uy;
  const py = ux;
  ctx.beginPath();
  ctx.moveTo(a.x2, a.y2);
  ctx.lineTo(baseX + px * halfWidth, baseY + py * halfWidth);
  ctx.lineTo(baseX - px * halfWidth, baseY - py * halfWidth);
  ctx.closePath();
  ctx.fill();
}

function drawPen(ctx: CanvasRenderingContext2D, a: Extract<Annotation, { kind: "pen" }>): void {
  const points = a.points;
  if (points.length === 0) {
    return;
  }
  ctx.strokeStyle = a.color;
  ctx.lineWidth = a.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (points.length === 1) {
    const p = points[0];
    ctx.arc(p.x, p.y, Math.max(0.5, a.width / 2), 0, Math.PI * 2);
    ctx.fillStyle = a.color;
    ctx.fill();
    return;
  }
  if (points.length === 2) {
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.stroke();
    return;
  }
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    const midX = (current.x + next.x) / 2;
    const midY = (current.y + next.y) / 2;
    ctx.quadraticCurveTo(current.x, current.y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawText(ctx: CanvasRenderingContext2D, a: Extract<Annotation, { kind: "text" }>): void {
  ctx.fillStyle = a.color;
  ctx.textBaseline = "top";
  ctx.font = `600 ${a.fontSize}px ${FONT_STACK}`;
  const lines = a.text.split("\n");
  const lineHeight = a.fontSize * 1.25;
  lines.forEach((line, index) => {
    ctx.fillText(line, a.x, a.y + index * lineHeight);
  });
}

function drawMosaic(
  ctx: CanvasRenderingContext2D,
  a: Extract<Annotation, { kind: "mosaic" }>,
  rect: Rect,
  scaleX: number,
  scaleY: number,
): void {
  const canvasWidth = ctx.canvas.width;
  const canvasHeight = ctx.canvas.height;
  const left = Math.max(0, Math.round((a.x - rect.x) * scaleX));
  const top = Math.max(0, Math.round((a.y - rect.y) * scaleY));
  const width = Math.min(Math.max(1, Math.round(a.w * scaleX)), canvasWidth - left);
  const height = Math.min(Math.max(1, Math.round(a.h * scaleY)), canvasHeight - top);
  if (width <= 0 || height <= 0) {
    return;
  }
  const block = Math.max(2, Math.round(a.block * scaleX));
  const imageData = ctx.getImageData(left, top, width, height);
  pixelate(imageData.data, width, height, block);
  ctx.putImageData(imageData, left, top);
}

function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  a: Annotation,
  rect: Rect,
  scaleX: number,
  scaleY: number,
): void {
  switch (a.kind) {
    case "rect":
      ctx.strokeStyle = a.color;
      ctx.lineWidth = a.width;
      ctx.lineJoin = "round";
      ctx.strokeRect(a.x, a.y, a.w, a.h);
      return;
    case "ellipse": {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = a.width;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.ellipse(a.x + a.w / 2, a.y + a.h / 2, Math.max(0.01, a.w / 2), Math.max(0.01, a.h / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    case "arrow":
      drawArrow(ctx, a);
      return;
    case "pen":
      drawPen(ctx, a);
      return;
    case "text":
      drawText(ctx, a);
      return;
    case "mosaic":
      drawMosaic(ctx, a, rect, scaleX, scaleY);
      return;
  }
}

/**
 * Redraws the selection canvas: cropped screen region followed by all annotations.
 * Screen coordinates are overlay CSS pixels; the canvas backing store uses native image pixels.
 */
export function renderRegion(params: RenderParams): void {
  const { canvas, bitmap, rect, viewWidth, viewHeight, commands, preview } = params;
  if (viewWidth <= 0 || viewHeight <= 0 || rect.width <= 0 || rect.height <= 0) {
    return;
  }
  const crop = computeImageCrop(rect, viewWidth, viewHeight, bitmap.width, bitmap.height);
  if (canvas.width !== crop.width) {
    canvas.width = crop.width;
  }
  if (canvas.height !== crop.height) {
    canvas.height = crop.height;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2d-context-unavailable");
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);

  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.translate(-rect.x, -rect.y);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  for (const command of commands) {
    drawAnnotation(ctx, command, rect, scaleX, scaleY);
  }
  if (preview) {
    drawAnnotation(ctx, preview, rect, scaleX, scaleY);
  }
}
