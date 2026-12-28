import { parseDataUrl } from "../utils/format";
import { normalizeImageMime } from "../utils/image";

export type ImageImportErrorCode = "not-an-image" | "read-failed" | "decode-failed";

export class ImageImportError extends Error {
  constructor(
    readonly code: ImageImportErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "ImageImportError";
  }
}

export interface ImportedImage {
  file: File;
  dataUrl: string;
  base64: string;
  mime: string;
  width: number;
  height: number;
}

/**
 * Opens the platform file picker. Resolves null when the user cancels it.
 * The input is appended to the document so the click works on mobile WebViews.
 */
export function pickImageFile(accept = "image/*"): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.className = "quick-screenshot-file-input";
    input.tabIndex = -1;
    input.setAttribute("aria-hidden", "true");

    let settled = false;
    let focusTimer: number | null = null;

    const clearFocusTimer = (): void => {
      if (focusTimer !== null) {
        window.clearTimeout(focusTimer);
        focusTimer = null;
      }
    };

    const cleanup = (): void => {
      clearFocusTimer();
      input.removeEventListener("change", onChange);
      input.removeEventListener("cancel", onCancel);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onCancel);
      input.remove();
    };

    const finish = (file: File | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve(file);
    };

    const onChange = (): void => {
      finish(input.files?.[0] ?? null);
    };
    const onCancel = (): void => finish(null);
    const onFocus = (): void => {
      if (settled) {
        return;
      }
      clearFocusTimer();
      // Some mobile WebViews do not fire a cancel event on the file input;
      // a focus return without a change event means the picker was dismissed.
      focusTimer = window.setTimeout(() => {
        focusTimer = null;
        if (!settled) {
          finish(input.files?.[0] ?? null);
        }
      }, 1000);
    };

    input.addEventListener("change", onChange);
    input.addEventListener("cancel", onCancel);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onCancel);

    document.body.appendChild(input);
    input.click();
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new ImageImportError("read-failed"));
      }
    };
    reader.onerror = () => reject(new ImageImportError("read-failed"));
    reader.onabort = () => reject(new ImageImportError("read-failed"));
    reader.readAsDataURL(file);
  });
}

function measureImage(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = document.createElement("img");
    let timer: number | null = null;
    const cleanup = (): void => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };
    image.onload = () => {
      cleanup();
      if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
        reject(new ImageImportError("decode-failed"));
        return;
      }
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      cleanup();
      reject(new ImageImportError("decode-failed"));
    };
    timer = window.setTimeout(() => {
      timer = null;
      reject(new ImageImportError("decode-failed"));
    }, 15000);
    image.src = dataUrl;
  });
}

/** Reads and validates an image picked from the device. */
export async function readImportedImage(file: File): Promise<ImportedImage> {
  const mime = normalizeImageMime(file.type, file.name);
  if (!mime) {
    throw new ImageImportError("not-an-image");
  }
  const dataUrl = await readAsDataUrl(file);
  const { width, height } = await measureImage(dataUrl);
  let base64: string;
  try {
    base64 = parseDataUrl(dataUrl).base64;
  } catch {
    throw new ImageImportError("read-failed");
  }
  return { file, dataUrl, base64, mime, width, height };
}
