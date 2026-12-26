import { DEFAULT_FILENAME_PATTERN } from "./utils/format";
import { isHexColor } from "./utils/paths";

export type DefaultAction = "insert" | "save" | "clipboard";
export type SaveMode = "obsidian-attachment" | "vault-folder" | "system-folder";
export type ImageFormat = "png" | "jpeg" | "webp";
export type LinkFormat = "wiki" | "markdown";
export type UiLanguageSetting = "auto" | "zh" | "en";

export interface QuickScreenshotSettings {
  version: 1;
  globalHotkeyEnabled: boolean;
  globalHotkey: string;
  captureDelayMs: number;
  hideObsidianBeforeCapture: boolean;
  defaultAction: DefaultAction;
  saveMode: SaveMode;
  vaultFolder: string;
  systemFolder: string;
  filenamePattern: string;
  imageFormat: ImageFormat;
  imageQuality: number;
  linkFormat: LinkFormat;
  annotColor: string;
  annotWidth: number;
  uiLanguage: UiLanguageSetting;
}

export const DEFAULT_SETTINGS: Readonly<QuickScreenshotSettings> = {
  version: 1,
  globalHotkeyEnabled: true,
  globalHotkey: "Alt+Shift+S",
  captureDelayMs: 0,
  hideObsidianBeforeCapture: false,
  defaultAction: "insert",
  saveMode: "obsidian-attachment",
  vaultFolder: "Screenshots",
  systemFolder: "",
  filenamePattern: DEFAULT_FILENAME_PATTERN,
  imageFormat: "png",
  imageQuality: 90,
  linkFormat: "wiki",
  annotColor: "#ff3b30",
  annotWidth: 4,
  uiLanguage: "auto",
};

const ACTIONS: readonly DefaultAction[] = ["insert", "save", "clipboard"];
const SAVE_MODES: readonly SaveMode[] = ["obsidian-attachment", "vault-folder", "system-folder"];
const IMAGE_FORMATS: readonly ImageFormat[] = ["png", "jpeg", "webp"];
const LINK_FORMATS: readonly LinkFormat[] = ["wiki", "markdown"];
const UI_LANGUAGES: readonly UiLanguageSetting[] = ["auto", "zh", "en"];

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function pickNumber(value: unknown, fallback: number, min: number, max: number): number {
  const candidate = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isFinite(candidate)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(candidate)));
}

function pickString(value: unknown, fallback: string, maxLength = 256): string {
  if (typeof value !== "string") {
    return fallback;
  }
  return value.slice(0, maxLength);
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** Coerces persisted or user-provided data into a complete, valid settings object. */
export function normalizeSettings(raw: unknown): QuickScreenshotSettings {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const defaults = DEFAULT_SETTINGS;
  const filenamePattern = pickString(source.filenamePattern, defaults.filenamePattern, 200).trim();
  const color = pickString(source.annotColor, defaults.annotColor, 9).trim();
  return {
    version: 1,
    globalHotkeyEnabled: pickBoolean(source.globalHotkeyEnabled, defaults.globalHotkeyEnabled),
    globalHotkey: pickString(source.globalHotkey, defaults.globalHotkey, 64).trim(),
    captureDelayMs: pickNumber(source.captureDelayMs, defaults.captureDelayMs, 0, 10000),
    hideObsidianBeforeCapture: pickBoolean(source.hideObsidianBeforeCapture, defaults.hideObsidianBeforeCapture),
    defaultAction: pickEnum(source.defaultAction, ACTIONS, defaults.defaultAction),
    saveMode: pickEnum(source.saveMode, SAVE_MODES, defaults.saveMode),
    vaultFolder: pickString(source.vaultFolder, defaults.vaultFolder, 512).trim(),
    systemFolder: pickString(source.systemFolder, defaults.systemFolder, 1024).trim(),
    filenamePattern: filenamePattern.length > 0 ? filenamePattern : defaults.filenamePattern,
    imageFormat: pickEnum(source.imageFormat, IMAGE_FORMATS, defaults.imageFormat),
    imageQuality: pickNumber(source.imageQuality, defaults.imageQuality, 10, 100),
    linkFormat: pickEnum(source.linkFormat, LINK_FORMATS, defaults.linkFormat),
    annotColor: isHexColor(color) ? color.toLowerCase() : defaults.annotColor,
    annotWidth: pickNumber(source.annotWidth, defaults.annotWidth, 1, 12),
    uiLanguage: pickEnum(source.uiLanguage, UI_LANGUAGES, defaults.uiLanguage),
  };
}
