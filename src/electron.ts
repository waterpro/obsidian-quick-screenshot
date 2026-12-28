import type { Rect } from "./utils/coords";
import { getProcessPlatform } from "./platform";

/**
 * Minimal structural typings for the Electron APIs exposed through Obsidian's
 * `require("electron").remote`. Keeping these local avoids depending on extra
 * type packages and makes the adapter easy to mock in tests.
 */

export interface ElectronPoint {
  x: number;
  y: number;
}

export interface ElectronNativeImage {
  isEmpty(): boolean;
  getSize(): { width: number; height: number };
  toDataURL(): string;
}

export interface ElectronDesktopCapturerSource {
  id: string;
  name: string;
  display_id: string;
  thumbnail: ElectronNativeImage;
}

export interface ElectronDisplay {
  id: number;
  bounds: Rect;
  scaleFactor: number;
}

export interface ElectronGlobalShortcut {
  register(accelerator: string, callback: () => void): boolean;
  unregister(accelerator: string): void;
  isRegistered(accelerator: string): boolean;
}

export interface ElectronSystemPreferences {
  getMediaAccessStatus(mediaType: "screen" | "microphone" | "camera"): string;
}

export interface ElectronClipboard {
  writeImage(image: ElectronNativeImage): void;
}

export interface ElectronShell {
  openExternal(url: string): Promise<void>;
}

export interface ElectronWebContents {
  executeJavaScript<T = unknown>(code: string, userGesture?: boolean): Promise<T>;
}

export interface ElectronBrowserWindowInstance {
  webContents: ElectronWebContents;
  loadURL(url: string): Promise<void>;
  show(): void;
  focus(): void;
  destroy(): void;
  isDestroyed(): boolean;
  on(event: "closed", listener: () => void): void;
  setAlwaysOnTop(flag: boolean, level?: string): void;
  setVisibleOnAllWorkspaces(visible: boolean, options?: { visibleOnFullScreen?: boolean }): void;
  isVisible(): boolean;
  isMinimized(): boolean;
  hide(): void;
  showInactive(): void;
}

export interface ElectronBrowserWindowConstructor {
  new (options: Record<string, unknown>): ElectronBrowserWindowInstance;
  getAllWindows(): ElectronBrowserWindowInstance[];
}

export interface ElectronRemote {
  screen: {
    getCursorScreenPoint(): ElectronPoint;
    getDisplayNearestPoint(point: ElectronPoint): ElectronDisplay;
  };
  desktopCapturer: {
    getSources(options: {
      types: Array<"screen" | "window">;
      thumbnailSize?: { width: number; height: number };
      fetchWindowIcons?: boolean;
    }): Promise<ElectronDesktopCapturerSource[]>;
  };
  BrowserWindow: ElectronBrowserWindowConstructor;
  globalShortcut: ElectronGlobalShortcut;
  systemPreferences?: ElectronSystemPreferences;
  clipboard?: ElectronClipboard;
  shell?: ElectronShell;
  nativeImage?: { createFromDataURL(dataUrl: string): ElectronNativeImage };
}

export interface ElectronModule {
  remote?: ElectronRemote;
  clipboard?: ElectronClipboard;
  nativeImage?: { createFromDataURL(dataUrl: string): ElectronNativeImage };
  systemPreferences?: ElectronSystemPreferences;
  shell?: ElectronShell;
}

let cachedModule: ElectronModule | null | undefined;

/**
 * Resolves the Electron module available to Obsidian desktop plugins.
 * Obsidian builds may expose the main-process modules either through the
 * legacy `electron` module's `remote` export or through `@electron/remote`;
 * clipboard and nativeImage are also available on the plain electron module.
 * Returns null when running outside a supported desktop environment.
 */
export function getElectronModule(): ElectronModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  cachedModule = null;
  try {
    const req = typeof require === "function" ? require : undefined;
    if (!req) {
      return cachedModule;
    }
    let mod: ElectronModule | undefined;
    try {
      mod = req("electron") as ElectronModule | undefined;
    } catch {
      mod = undefined;
    }
    let remote: ElectronRemote | undefined = mod?.remote;
    if (!remote) {
      try {
        const remoteModule = req("@electron/remote") as
          | (Partial<ElectronRemote> & { default?: Partial<ElectronRemote> })
          | undefined;
        const candidate = remoteModule?.default ?? remoteModule;
        if (
          candidate &&
          candidate.screen &&
          candidate.desktopCapturer &&
          candidate.BrowserWindow &&
          candidate.globalShortcut
        ) {
          remote = candidate as ElectronRemote;
        }
      } catch {
        // @electron/remote is not bundled by every Obsidian build.
      }
    }
    if (mod || remote) {
      cachedModule = {
        ...(mod ?? {}),
        remote: remote
          ? {
              ...remote,
              clipboard: remote.clipboard ?? mod?.clipboard,
              nativeImage: remote.nativeImage ?? mod?.nativeImage,
              shell: remote.shell ?? mod?.shell,
              systemPreferences: remote.systemPreferences ?? mod?.systemPreferences,
            }
          : undefined,
      };
    }
  } catch {
    // Electron bridge unavailable; callers fall back to a user-facing notice.
  }
  return cachedModule;
}

export function getElectronRemote(): ElectronRemote | null {
  return getElectronModule()?.remote ?? null;
}

export function createOverlayWindow(bounds: Rect): ElectronBrowserWindowInstance {
  const remote = getElectronRemote();
  if (!remote) {
    throw new Error("electron-unavailable");
  }
  const win = new remote.BrowserWindow({
    x: Math.round(bounds.x),
    y: Math.round(bounds.y),
    width: Math.round(bounds.width),
    height: Math.round(bounds.height),
    frame: false,
    transparent: false,
    backgroundColor: "#000000",
    show: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    enableLargerThanScreen: true,
    focusable: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  try {
    win.setAlwaysOnTop(true, "screen-saver");
  } catch {
    // Some platforms do not support window levels.
  }
  if (getProcessPlatform() === "darwin") {
    try {
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    } catch {
      // Ignore; the window still opens on the current Space.
    }
  }
  return win;
}

export type ScreenPermissionStatus = "granted" | "denied" | "restricted" | "not-determined" | "unknown";

export function getScreenPermissionStatus(platform: string = getProcessPlatform()): ScreenPermissionStatus {
  if (platform !== "darwin") {
    return "granted";
  }
  const prefs = getElectronRemote()?.systemPreferences ?? getElectronModule()?.systemPreferences;
  if (!prefs) {
    return "unknown";
  }
  try {
    const status = prefs.getMediaAccessStatus("screen");
    if (status === "granted" || status === "denied" || status === "restricted" || status === "not-determined") {
      return status;
    }
    return "unknown";
  } catch {
    return "unknown";
  }
}

export function openScreenPermissionSettings(): boolean {
  const shell = getElectronRemote()?.shell ?? getElectronModule()?.shell;
  if (!shell) {
    return false;
  }
  try {
    void shell
      .openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture")
      .catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** Writes a PNG data URL to the system clipboard via Electron's clipboard module. */
export function writeImageToClipboard(dataUrl: string): boolean {
  const mod = getElectronModule();
  const remote = mod?.remote;
  const clipboard = remote?.clipboard ?? mod?.clipboard;
  const nativeImage = mod?.nativeImage ?? remote?.nativeImage;
  if (!clipboard || !nativeImage) {
    return false;
  }
  try {
    const image = nativeImage.createFromDataURL(dataUrl);
    if (image.isEmpty()) {
      return false;
    }
    clipboard.writeImage(image);
    return true;
  } catch {
    return false;
  }
}
