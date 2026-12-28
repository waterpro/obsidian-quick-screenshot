import { normalizePath, Platform, type App } from "obsidian";
import { resolveSaveMode } from "../platform";
import type { ImageFormat, QuickScreenshotSettings } from "../settings-data";
import {
  buildBaseFilename,
  extensionForMime,
  mimeForFormat,
  parseDataUrl,
  uniqueFilename,
} from "../utils/format";
import { expandHome, validateVaultFolder } from "../utils/paths";

export interface SaveRequest {
  app: App;
  settings: QuickScreenshotSettings;
  format: ImageFormat;
  dataUrl: string;
  /** Vault-relative path of the note associated with the screenshot. */
  sourcePath?: string;
}

export interface SaveOutcome {
  filename: string;
  mode: QuickScreenshotSettings["saveMode"];
  /** Set when the file lives inside the vault. */
  vaultPath?: string;
  /** Set when the file lives in a system folder. */
  absolutePath?: string;
}

export type SaveErrorCode = "invalid-vault-folder" | "invalid-system-folder" | "write-failed";

export class SaveError extends Error {
  readonly code: SaveErrorCode;

  constructor(code: SaveErrorCode, message?: string) {
    super(message ?? code);
    this.name = "SaveError";
    this.code = code;
  }
}

type NodeFs = typeof import("node:fs");
type NodeOs = typeof import("node:os");
type NodePath = typeof import("node:path");

interface DesktopNodeModules {
  fs: NodeFs;
  os: NodeOs;
  path: NodePath;
}

let desktopNodeModules: DesktopNodeModules | null = null;

/**
 * Loads Node.js built-ins only when the system-folder destination is actually
 * used. Keeping these requires lazy is what lets the same bundle load on
 * Obsidian mobile.
 */
function loadDesktopNodeModules(): DesktopNodeModules {
  if (desktopNodeModules) {
    return desktopNodeModules;
  }
  const req = typeof require === "function" ? require : null;
  if (!req) {
    throw new SaveError("write-failed", "node-unavailable");
  }
  desktopNodeModules = {
    fs: req("node:fs") as NodeFs,
    os: req("node:os") as NodeOs,
    path: req("node:path") as NodePath,
  };
  return desktopNodeModules;
}

async function ensureVaultFolder(app: App, folder: string): Promise<void> {
  if (!folder) {
    return;
  }
  let current = "";
  for (const segment of folder.split("/").filter(Boolean)) {
    current = current ? `${current}/${segment}` : segment;
    if (app.vault.getAbstractFileByPath(current)) {
      continue;
    }
    try {
      await app.vault.createFolder(current);
    } catch {
      // The folder may already exist on disk even if it is not indexed yet.
    }
  }
}

async function writeVaultBinary(app: App, vaultPath: string, buffer: ArrayBuffer): Promise<void> {
  try {
    await app.vault.createBinary(vaultPath, buffer);
  } catch {
    throw new SaveError("write-failed");
  }
}

export async function saveScreenshot(request: SaveRequest): Promise<SaveOutcome> {
  const { app, settings } = request;
  const saveMode = resolveSaveMode(settings.saveMode, Platform.isDesktopApp);
  const parsed = parseDataUrl(request.dataUrl);
  const mime = parsed.mime || mimeForFormat(request.format);
  const extension = extensionForMime(mime);
  const base = buildBaseFilename(settings.filenamePattern, new Date());
  const buffer = parsed.bytes.buffer.slice(
    parsed.bytes.byteOffset,
    parsed.bytes.byteOffset + parsed.bytes.byteLength,
  ) as ArrayBuffer;

  if (saveMode === "system-folder") {
    const { fs, os, path } = loadDesktopNodeModules();
    let folder = settings.systemFolder.trim();
    if (!folder) {
      throw new SaveError("invalid-system-folder");
    }
    folder = expandHome(folder, os.homedir());
    if (!path.isAbsolute(folder)) {
      throw new SaveError("invalid-system-folder");
    }
    try {
      fs.mkdirSync(folder, { recursive: true });
    } catch {
      throw new SaveError("write-failed");
    }
    const filename = await uniqueFilename(base, extension, (candidate) =>
      fs.existsSync(path.join(folder, candidate)),
    );
    const absolutePath = path.join(folder, filename);
    try {
      fs.writeFileSync(absolutePath, Buffer.from(parsed.bytes));
    } catch {
      throw new SaveError("write-failed");
    }
    return { filename, mode: "system-folder", absolutePath };
  }

  if (saveMode === "vault-folder") {
    const validation = validateVaultFolder(settings.vaultFolder);
    if (!validation.ok) {
      throw new SaveError("invalid-vault-folder");
    }
    const folder = validation.folder;
    await ensureVaultFolder(app, folder);
    const filename = await uniqueFilename(base, extension, (candidate) => {
      const candidatePath = normalizePath(folder ? `${folder}/${candidate}` : candidate);
      return app.vault.getAbstractFileByPath(candidatePath) !== null;
    });
    const vaultPath = normalizePath(folder ? `${folder}/${filename}` : filename);
    await writeVaultBinary(app, vaultPath, buffer);
    return { filename, mode: "vault-folder", vaultPath };
  }

  let vaultPath: string;
  try {
    vaultPath = await app.fileManager.getAvailablePathForAttachment(`${base}.${extension}`, request.sourcePath);
  } catch {
    throw new SaveError("write-failed");
  }
  await writeVaultBinary(app, vaultPath, buffer);
  return {
    filename: vaultPath.slice(vaultPath.lastIndexOf("/") + 1),
    mode: "obsidian-attachment",
    vaultPath,
  };
}
