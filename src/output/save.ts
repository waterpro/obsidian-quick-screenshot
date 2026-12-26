import { normalizePath, type App } from "obsidian";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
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
  const parsed = parseDataUrl(request.dataUrl);
  const mime = parsed.mime || mimeForFormat(request.format);
  const extension = extensionForMime(mime);
  const base = buildBaseFilename(settings.filenamePattern, new Date());
  const buffer = parsed.bytes.buffer.slice(
    parsed.bytes.byteOffset,
    parsed.bytes.byteOffset + parsed.bytes.byteLength,
  ) as ArrayBuffer;

  if (settings.saveMode === "system-folder") {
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

  if (settings.saveMode === "vault-folder") {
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
