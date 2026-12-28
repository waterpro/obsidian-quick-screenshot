import { describe, expect, it } from "vitest";
import { detectDevice, getProcessPlatform, resolveSaveMode } from "../src/platform";

describe("device detection", () => {
  it("classifies desktop, tablet and phone from Platform flags", () => {
    expect(detectDevice({ isDesktopApp: true, isMobileApp: false })).toBe("desktop");
    expect(
      detectDevice({ isDesktopApp: false, isMobileApp: true, isPhone: false, isTablet: true }),
    ).toBe("tablet");
    expect(
      detectDevice({ isDesktopApp: false, isMobileApp: true, isPhone: true, isTablet: false }),
    ).toBe("phone");
  });

  it("falls back from system folders on mobile", () => {
    expect(resolveSaveMode("system-folder", false)).toBe("obsidian-attachment");
    expect(resolveSaveMode("system-folder", true)).toBe("system-folder");
    expect(resolveSaveMode("vault-folder", false)).toBe("vault-folder");
    expect(resolveSaveMode("obsidian-attachment", true)).toBe("obsidian-attachment");
  });

  it("exposes a safe process platform", () => {
    expect(getProcessPlatform()).toBe(process.platform);
  });
});
