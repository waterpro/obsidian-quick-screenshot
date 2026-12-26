import { describe, expect, it } from "vitest";
import {
  clamp,
  computeImageCrop,
  normalizeRect,
  moveRect,
  resizeRect,
  type Rect,
} from "../src/utils/coords";

describe("coords", () => {
  it("clamp keeps values inside the range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
  });

  it("normalizeRect handles reversed drag directions", () => {
    expect(normalizeRect(30, 40, 10, 5)).toEqual({ x: 10, y: 5, width: 20, height: 35 });
  });

  it("moveRect clamps to the screen bounds", () => {
    const rect: Rect = { x: 10, y: 10, width: 100, height: 50 };
    expect(moveRect(rect, -30, -30, 1280, 720)).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    expect(moveRect(rect, 2000, 2000, 1280, 720)).toEqual({ x: 1180, y: 670, width: 100, height: 50 });
    expect(rect).toEqual({ x: 10, y: 10, width: 100, height: 50 });
  });

  it("resizeRect enforces minimum size and bounds", () => {
    const rect: Rect = { x: 100, y: 100, width: 200, height: 150 };
    expect(resizeRect(rect, "se", 300, 300, 20, 500, 400)).toEqual({ x: 100, y: 100, width: 400, height: 300 });
    expect(resizeRect(rect, "nw", 200, 200, 20, 500, 400)).toEqual({ x: 280, y: 230, width: 20, height: 20 });
    expect(resizeRect(rect, "n", -500, -500, 20, 500, 400)).toEqual({ x: 100, y: 0, width: 200, height: 250 });
  });

  it("computeImageCrop converts CSS selection to native pixels", () => {
    const crop = computeImageCrop({ x: 100, y: 50, width: 200, height: 100 }, 1000, 500, 2000, 1000);
    expect(crop).toEqual({ x: 200, y: 100, width: 400, height: 200 });
  });

  it("computeImageCrop clamps outside selections", () => {
    const crop = computeImageCrop({ x: -50, y: -20, width: 1200, height: 700 }, 1000, 500, 2000, 1000);
    expect(crop.x).toBe(0);
    expect(crop.y).toBe(0);
    expect(crop.width).toBeLessThanOrEqual(2000);
    expect(crop.height).toBeLessThanOrEqual(1000);
    expect(crop.width).toBeGreaterThan(0);
    expect(crop.height).toBeGreaterThan(0);
  });
});
