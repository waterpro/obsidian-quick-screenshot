import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/settings-data";

describe("normalizeSettings", () => {
  it("returns defaults for missing data", () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings("garbage")).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid values", () => {
    const normalized = normalizeSettings({
      ...DEFAULT_SETTINGS,
      globalHotkey: "  Ctrl+Shift+X  ",
      globalHotkeyHide: "  Ctrl+Shift+Y  ",
      defaultAction: "save",
      saveMode: "vault-folder",
      imageFormat: "webp",
      imageQuality: 75,
      annotColor: "#00AAFF",
      annotWidth: 6,
    });
    expect(normalized.globalHotkey).toBe("Ctrl+Shift+X");
    expect(normalized.globalHotkeyHide).toBe("Ctrl+Shift+Y");
    expect(normalized.defaultAction).toBe("save");
    expect(normalized.saveMode).toBe("vault-folder");
    expect(normalized.imageFormat).toBe("webp");
    expect(normalized.imageQuality).toBe(75);
    expect(normalized.annotColor).toBe("#00aaff");
    expect(normalized.annotWidth).toBe(6);
  });

  it("clamps numbers and rejects invalid values", () => {
    const normalized = normalizeSettings({
      captureDelayMs: 999999,
      imageQuality: 1,
      annotWidth: 0,
      annotColor: "not-a-color",
      defaultAction: "explode",
      saveMode: "everywhere",
      imageFormat: "gif",
      linkFormat: "html",
      uiLanguage: "fr",
      filenamePattern: "   ",
      globalHotkeyEnabled: "yes",
    });
    expect(normalized.captureDelayMs).toBe(5000);
    expect(normalized.imageQuality).toBe(10);
    expect(normalized.annotWidth).toBe(1);
    expect(normalized.annotColor).toBe(DEFAULT_SETTINGS.annotColor);
    expect(normalized.defaultAction).toBe(DEFAULT_SETTINGS.defaultAction);
    expect(normalized.saveMode).toBe(DEFAULT_SETTINGS.saveMode);
    expect(normalized.imageFormat).toBe(DEFAULT_SETTINGS.imageFormat);
    expect(normalized.linkFormat).toBe(DEFAULT_SETTINGS.linkFormat);
    expect(normalized.uiLanguage).toBe(DEFAULT_SETTINGS.uiLanguage);
    expect(normalized.filenamePattern).toBe(DEFAULT_SETTINGS.filenamePattern);
    expect(normalized.globalHotkeyEnabled).toBe(DEFAULT_SETTINGS.globalHotkeyEnabled);
  });

  it("drops the retired hide-before-capture option and defaults the hide hotkey", () => {
    const normalized = normalizeSettings({
      globalHotkey: "Alt+Shift+S",
      hideObsidianBeforeCapture: true,
    });
    expect("hideObsidianBeforeCapture" in normalized).toBe(false);
    expect(normalized.globalHotkeyHide).toBe(DEFAULT_SETTINGS.globalHotkeyHide);
  });
});
