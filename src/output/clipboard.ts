import { writeImageToClipboard } from "../electron";
import { parseDataUrl } from "../utils/format";

/**
 * Copies the image to the system clipboard. Prefers Electron's clipboard
 * module and falls back to the async clipboard API when available.
 */
export async function copyImageToClipboard(dataUrl: string, mime: string): Promise<boolean> {
  if (writeImageToClipboard(dataUrl)) {
    return true;
  }
  try {
    const clipboard = navigator.clipboard;
    if (typeof ClipboardItem === "undefined" || !clipboard || typeof clipboard.write !== "function") {
      return false;
    }
    const parsed = parseDataUrl(dataUrl);
    const bytes = new Uint8Array(parsed.bytes);
    const blob = new Blob([bytes], { type: parsed.mime || mime });
    await clipboard.write([new ClipboardItem({ [blob.type || mime]: blob })]);
    return true;
  } catch {
    return false;
  }
}
