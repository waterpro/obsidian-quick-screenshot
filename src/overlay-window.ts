import { PICKER_PAGE } from "virtual:overlay-page";
import { createOverlayWindow, getElectronRemote, type ElectronBrowserWindowInstance } from "./electron";
import type { OverlayPayload, OverlayResult } from "./types/overlay";
import type { Rect } from "./utils/coords";

export interface OverlayWindowHooks {
  onCreated?: (win: ElectronBrowserWindowInstance) => void;
  onClosed?: () => void;
}

/**
 * opens the annotation overlay on the captured display and resolves once the
 * overlay either reports a result or is closed by the user.
 */
export async function showOverlayWindow(
  bounds: Rect,
  payload: OverlayPayload,
  hooks: OverlayWindowHooks = {},
): Promise<OverlayResult | null> {
  if (!getElectronRemote()) {
    throw new Error("electron-unavailable");
  }
  const win = createOverlayWindow(bounds);
  hooks.onCreated?.(win);

  let closed = false;
  const closedSignal = new Promise<null>((resolve) => {
    win.on("closed", () => {
      closed = true;
      hooks.onClosed?.();
      resolve(null);
    });
  });

  let result: OverlayResult | null = null;
  try {
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(PICKER_PAGE)}`);
    win.show();
    win.focus();
    try {
      win.setAlwaysOnTop(true, "screen-saver");
    } catch {
      // Window levels are platform specific.
    }
    const script = `window.__qsStart(${JSON.stringify(payload)})`;
    const evaluated = win.webContents.executeJavaScript<OverlayResult>(script, true);
    result = await Promise.race<OverlayResult | null>([evaluated, closedSignal]);
  } catch (error) {
    result = { action: "cancel", error: error instanceof Error ? error.message : String(error) };
  } finally {
    if (!closed && !win.isDestroyed()) {
      try {
        win.destroy();
      } catch {
        // Window already disposed.
      }
    }
  }
  return result ?? null;
}
