export type VaultFolderInvalidReason = "absolute" | "traversal" | "invalid";

export type VaultFolderValidation =
  | { ok: true; folder: string }
  | { ok: false; reason: VaultFolderInvalidReason };

const INVALID_SEGMENT_CHARS = new Set(["<", ">", ":", '"', "|", "?", "*"]);

function hasInvalidSegmentChar(segment: string): boolean {
  for (const char of segment) {
    if (char.charCodeAt(0) < 32 || INVALID_SEGMENT_CHARS.has(char)) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a vault-relative folder path. Returns the normalized folder ("" for vault root).
 */
export function validateVaultFolder(input: string): VaultFolderValidation {
  const raw = input.trim();
  if (raw.length === 0) {
    return { ok: true, folder: "" };
  }
  if (/^[A-Za-z]:/.test(raw) || raw.startsWith("/") || raw.startsWith("\\")) {
    return { ok: false, reason: "absolute" };
  }
  const normalized = raw.replace(/\\/g, "/");
  const parts: string[] = [];
  for (const piece of normalized.split("/")) {
    const segment = piece.trim();
    if (segment.length === 0 || segment === ".") {
      continue;
    }
    if (segment === "..") {
      return { ok: false, reason: "traversal" };
    }
    if (hasInvalidSegmentChar(segment)) {
      return { ok: false, reason: "invalid" };
    }
    parts.push(segment);
  }
  return { ok: true, folder: parts.join("/") };
}

/** Expands a leading `~` to the provided home directory. */
export function expandHome(input: string, homeDir: string): string {
  const trimmed = input.trim();
  if (trimmed === "~") {
    return homeDir;
  }
  if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
    return `${homeDir}/${trimmed.slice(2)}`;
  }
  return trimmed;
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}
