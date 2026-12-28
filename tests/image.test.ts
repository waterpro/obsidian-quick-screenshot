import { describe, expect, it } from "vitest";
import { fitImageSize, normalizeImageMime } from "../src/utils/image";

describe("image utilities", () => {
  it("normalizes declared image MIME types", () => {
    expect(normalizeImageMime("image/jpg", "photo.bin")).toBe("image/jpeg");
    expect(normalizeImageMime("IMAGE/PJPEG", "photo.bin")).toBe("image/jpeg");
    expect(normalizeImageMime("image/x-png", "photo.bin")).toBe("image/png");
    expect(normalizeImageMime("image/webp", "photo.png")).toBe("image/webp");
  });

  it("falls back to the file extension when the MIME type is generic", () => {
    expect(normalizeImageMime("", "photo.PNG")).toBe("image/png");
    expect(normalizeImageMime("application/octet-stream", "photo.jpg")).toBe("image/jpeg");
    expect(normalizeImageMime(undefined, "photo.avif")).toBe("image/avif");
    expect(normalizeImageMime("", "photo.txt")).toBeNull();
    expect(normalizeImageMime("application/pdf", "photo.pdf")).toBeNull();
  });

  it("fits an image inside the available box while preserving aspect ratio", () => {
    expect(fitImageSize(200, 200, 400, 200)).toEqual({ width: 200, height: 100 });
    expect(fitImageSize(1000, 1000, 100, 50)).toEqual({ width: 1000, height: 500 });
    expect(fitImageSize(300, 300, 200, 400)).toEqual({ width: 150, height: 300 });
  });

  it("returns zero size for invalid dimensions", () => {
    expect(fitImageSize(0, 100, 100, 100)).toEqual({ width: 0, height: 0 });
    expect(fitImageSize(100, 100, 0, 100)).toEqual({ width: 0, height: 0 });
    expect(fitImageSize(Number.NaN, 100, 100, 100)).toEqual({ width: 0, height: 0 });
  });
});
