import {
  getElectronRemote,
  type ElectronBrowserWindowInstance,
  type ElectronDesktopCapturerSource,
  type ElectronDisplay,
  type ElectronRemote,
} from "./electron";

export type CaptureErrorCode = "electron-unavailable" | "capture-empty" | "capture-failed";

export class CaptureError extends Error {
  readonly code: CaptureErrorCode;

  constructor(code: CaptureErrorCode, message?: string) {
    super(message ?? code);
    this.name = "CaptureError";
    this.code = code;
  }
}

export interface CaptureOptions {
  hideObsidianWindows: boolean;
  delayMs: number;
}

export interface CaptureSession {
  display: ElectronDisplay;
  dataUrl: string;
  mime: string;
  imageWidth: number;
  imageHeight: number;
  hiddenWindows: ElectronBrowserWindowInstance[];
  restore(): void;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function hideObsidianWindows(remote: ElectronRemote): ElectronBrowserWindowInstance[] {
  const hidden: ElectronBrowserWindowInstance[] = [];
  let windows: ElectronBrowserWindowInstance[] = [];
  try {
    windows = remote.BrowserWindow.getAllWindows();
  } catch {
    return hidden;
  }
  for (const win of windows) {
    if (win.isDestroyed()) {
      continue;
    }
    try {
      if (win.isVisible() && !win.isMinimized()) {
        win.hide();
        hidden.push(win);
      }
    } catch {
      // A window may disappear while we iterate over the list.
    }
  }
  return hidden;
}

function restoreHiddenWindows(hidden: ElectronBrowserWindowInstance[]): void {
  for (const win of hidden) {
    if (win.isDestroyed()) {
      continue;
    }
    try {
      win.showInactive();
    } catch {
      // Ignore windows that were already closed.
    }
  }
}

/**
 * Captures the display under the mouse cursor at physical resolution.
 * Obsidian windows can be hidden before the capture and are restored by
 * `session.restore()` or automatically when the capture fails.
 */
export async function captureDisplay(options: CaptureOptions): Promise<CaptureSession> {
  const remote = getElectronRemote();
  if (!remote) {
    throw new CaptureError("electron-unavailable");
  }
  const hidden = options.hideObsidianWindows ? hideObsidianWindows(remote) : [];
  try {
    const wait = Math.max(options.delayMs, hidden.length > 0 ? 350 : 0);
    if (wait > 0) {
      await delay(wait);
    }

    let display: ElectronDisplay;
    try {
      const cursor = remote.screen.getCursorScreenPoint();
      display = remote.screen.getDisplayNearestPoint(cursor);
    } catch (error) {
      throw new CaptureError("capture-failed", error instanceof Error ? error.message : undefined);
    }

    const width = Math.max(1, Math.round(display.bounds.width * display.scaleFactor));
    const height = Math.max(1, Math.round(display.bounds.height * display.scaleFactor));

    let sources: ElectronDesktopCapturerSource[];
    try {
      sources = await remote.desktopCapturer.getSources({
        types: ["screen"],
        thumbnailSize: { width, height },
        fetchWindowIcons: false,
      });
    } catch (error) {
      throw new CaptureError("capture-failed", error instanceof Error ? error.message : undefined);
    }

    const source = sources.find((candidate) => candidate.display_id === String(display.id)) ?? sources[0];
    if (!source || source.thumbnail.isEmpty()) {
      throw new CaptureError("capture-empty");
    }
    const size = source.thumbnail.getSize();
    return {
      display,
      dataUrl: source.thumbnail.toDataURL(),
      mime: "image/png",
      imageWidth: size.width > 0 ? size.width : width,
      imageHeight: size.height > 0 ? size.height : height,
      hiddenWindows: hidden,
      restore: () => restoreHiddenWindows(hidden),
    };
  } catch (error) {
    restoreHiddenWindows(hidden);
    throw error;
  }
}
