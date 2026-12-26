export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function normalizeRect(x1: number, y1: number, x2: number, y2: number): Rect {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

export function moveRect(orig: Rect, dx: number, dy: number, boundsWidth: number, boundsHeight: number): Rect {
  return {
    x: clamp(orig.x + dx, 0, Math.max(0, boundsWidth - orig.width)),
    y: clamp(orig.y + dy, 0, Math.max(0, boundsHeight - orig.height)),
    width: orig.width,
    height: orig.height,
  };
}

export function resizeRect(
  orig: Rect,
  handle: Handle,
  dx: number,
  dy: number,
  minSize: number,
  boundsWidth: number,
  boundsHeight: number,
): Rect {
  let left = orig.x;
  let top = orig.y;
  let right = orig.x + orig.width;
  let bottom = orig.y + orig.height;

  if (handle.includes("w")) {
    left = clamp(orig.x + dx, 0, right - minSize);
  }
  if (handle.includes("e")) {
    right = clamp(orig.x + orig.width + dx, left + minSize, boundsWidth);
  }
  if (handle.includes("n")) {
    top = clamp(orig.y + dy, 0, bottom - minSize);
  }
  if (handle.includes("s")) {
    bottom = clamp(orig.y + orig.height + dy, top + minSize, boundsHeight);
  }

  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function clampPointToRect(x: number, y: number, rect: Rect): { x: number; y: number } {
  return {
    x: clamp(x, rect.x, rect.x + rect.width),
    y: clamp(y, rect.y, rect.y + rect.height),
  };
}

export function pointInRect(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.width && y <= rect.y + rect.height;
}

/**
 * Maps a selection rectangle expressed in overlay CSS pixels to native image pixels.
 */
export function computeImageCrop(
  rect: Rect,
  viewWidth: number,
  viewHeight: number,
  imageWidth: number,
  imageHeight: number,
): Rect {
  const scaleX = imageWidth / viewWidth;
  const scaleY = imageHeight / viewHeight;
  const left = Math.round(rect.x * scaleX);
  const top = Math.round(rect.y * scaleY);
  const right = Math.round((rect.x + rect.width) * scaleX);
  const bottom = Math.round((rect.y + rect.height) * scaleY);

  const x = clamp(left, 0, Math.max(0, imageWidth - 1));
  const y = clamp(top, 0, Math.max(0, imageHeight - 1));
  const width = clamp(right - left, 1, imageWidth - x);
  const height = clamp(bottom - top, 1, imageHeight - y);
  return { x, y, width, height };
}
