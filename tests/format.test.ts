import { describe, expect, it } from "vitest";
import {
  buildBaseFilename,
  extensionForMime,
  formatFilenamePattern,
  mimeForFormat,
  parseDataUrl,
  sanitizeFilename,
  uniqueFilename,
} from "../src/utils/format";

describe("format", () => {
  it("formats date tokens", () => {
    const date = new Date(2026, 0, 5, 7, 8, 9);
    expect(formatFilenamePattern("Screenshot-YYYYMMDD-HHmmss", date)).toBe("Screenshot-20260105-070809");
  });

  it("sanitizes illegal link and file name characters", () => {
    expect(sanitizeFilename('a<b>:c"d/e\\f|g?h*i#j^k[l]m')).toBe("a-b--c-d-e-f-g-h-i-j-k-l-m");
    expect(sanitizeFilename("  ...  ")).toBe("Screenshot");
    expect(sanitizeFilename("a".repeat(150))).toHaveLength(100);
  });

  it("built base names fall back to the default pattern", () => {
    const date = new Date(2026, 5, 26, 12, 0, 6);
    expect(buildBaseFilename("", date)).toBe("Screenshot-20260626-120006");
    expect(buildBaseFilename("  ", date)).toBe("Screenshot-20260626-120006");
    expect(buildBaseFilename("My Shot YYYY-MM", date)).toBe("My Shot 2026-06");
  });

  it("maps mime types and formats", () => {
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("image/webp")).toBe("webp");
    expect(extensionForMime("image/png")).toBe("png");
    expect(mimeForFormat("jpeg")).toBe("image/jpeg");
    expect(mimeForFormat("webp")).toBe("image/webp");
    expect(mimeForFormat("png")).toBe("image/png");
  });

  it("finds unique file names", async () => {
    const taken = new Set(["shot.png", "shot-1.png"]);
    const name = await uniqueFilename("shot", "png", async (candidate) => taken.has(candidate));
    expect(name).toBe("shot-2.png");
    const free = await uniqueFilename("new", "png", () => false);
    expect(free).toBe("new.png");
  });

  it("parses base64 data URLs", () => {
    const parsed = parseDataUrl("data:image/png;base64,SGVsbG8=");
    expect(parsed.mime).toBe("image/png");
    expect(parsed.base64).toBe("SGVsbG8=");
    expect(Array.from(parsed.bytes)).toEqual([72, 101, 108, 108, 111]);
  });

  it("rejects malformed data URLs", () => {
    expect(() => parseDataUrl("not-a-data-url")).toThrow("invalid-data-url");
    expect(() => parseDataUrl("data:image/png,plain")).toThrow("invalid-data-url");
  });
});
