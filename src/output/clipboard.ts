import { writeImageToClipboard } from "../electron";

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
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    await clipboard.write([new ClipboardItem({ [blob.type || mime]: blob })]);
    return true;
  } catch {
    return false;
  }
}
