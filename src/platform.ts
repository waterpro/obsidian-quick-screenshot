import type { SaveMode } from "./settings-data";

export type DeviceKind = "desktop" | "phone" | "tablet";

export interface DeviceIndicators {
  isDesktopApp: boolean;
  isMobileApp?: boolean;
  isPhone?: boolean;
  isTablet?: boolean;
}

/** Classifies the running Obsidian app using the public Platform flags. */
export function detectDevice(indicators: DeviceIndicators): DeviceKind {
  if (indicators.isDesktopApp) {
    return "desktop";
  }
  if (indicators.isTablet) {
    return "tablet";
  }
  return "phone";
}

/**
 * The system-folder destination needs Node.js and is desktop-only. On mobile
 * there is no way to write outside the vault, so fall back to Obsidian's
 * attachment handling instead of failing the whole save.
 */
export function resolveSaveMode(mode: SaveMode, desktop: boolean): SaveMode {
  if (!desktop && mode === "system-folder") {
    return "obsidian-attachment";
  }
  return mode;
}

/** Safe access to Node's process.platform (undefined in the mobile WebView). */
export function getProcessPlatform(): string {
  return typeof process !== "undefined" && typeof process.platform === "string"
    ? process.platform
    : "unknown";
}
