export const DEFAULT_FILENAME_PATTERN = "Screenshot-YYYYMMDD-HHmmss";

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function formatFilenamePattern(pattern: string, date: Date): string {
  return pattern.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => {
    switch (token) {
      case "YYYY":
        return String(date.getFullYear());
      case "MM":
        return pad2(date.getMonth() + 1);
      case "DD":
        return pad2(date.getDate());
      case "HH":
        return pad2(date.getHours());
      case "mm":
        return pad2(date.getMinutes());
      case "ss":
        return pad2(date.getSeconds());
      default:
        return token;
    }
  });
}

/** Characters that break Windows file names or Obsidian wiki/markdown links. */
const ILLEGAL_NAME_CHARS = new Set([
  "<",
  ">",
  ":",
  '"',
  "/",
  "\\",
  "|",
  "?",
  "*",
  "#",
  "^",
  "[",
  "]",
]);

function isIllegalNameChar(char: string): boolean {
  return char.charCodeAt(0) < 32 || ILLEGAL_NAME_CHARS.has(char);
}

export function sanitizeFilename(input: string): string {
  let name = "";
  for (const char of input) {
    name += isIllegalNameChar(char) ? "-" : char;
  }
  name = name.replace(/\s+/g, " ").trim();
  name = name.replace(/[. ]+$/g, "");
  if (!name) {
    name = "Screenshot";
  }
  if (name.length > 100) {
    name = name.slice(0, 100).replace(/[. ]+$/g, "");
  }
  return name || "Screenshot";
}

export function buildBaseFilename(pattern: string, date: Date): string {
  const trimmed = pattern.trim();
  const source = trimmed.length > 0 ? trimmed : DEFAULT_FILENAME_PATTERN;
  return sanitizeFilename(formatFilenamePattern(source, date));
}

export function extensionForMime(mime: string): string {
  if (mime === "image/jpeg") {
    return "jpg";
  }
  if (mime === "image/webp") {
    return "webp";
  }
  return "png";
}

export function mimeForFormat(format: "png" | "jpeg" | "webp"): string {
  if (format === "jpeg") {
    return "image/jpeg";
  }
  if (format === "webp") {
    return "image/webp";
  }
  return "image/png";
}

/**
 * Finds the first free `<base>.<ext>`, `<base>-1.<ext>`, ... name.
 */
export async function uniqueFilename(
  base: string,
  ext: string,
  exists: (filename: string) => Promise<boolean> | boolean,
): Promise<string> {
  const first = `${base}.${ext}`;
  if (!(await exists(first))) {
    return first;
  }
  for (let i = 1; i < 10000; i += 1) {
    const candidate = `${base}-${i}.${ext}`;
    if (!(await exists(candidate))) {
      return candidate;
    }
  }
  throw new Error("too-many-duplicates");
}

export interface ParsedDataUrl {
  mime: string;
  base64: string;
  bytes: Uint8Array;
}

export function parseDataUrl(dataUrl: string): ParsedDataUrl {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(dataUrl);
  if (!match) {
    throw new Error("invalid-data-url");
  }
  const mime = match[1];
  const base64 = match[2];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { mime, base64, bytes };
}
