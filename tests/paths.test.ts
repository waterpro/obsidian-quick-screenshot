import { describe, expect, it } from "vitest";
import { expandHome, isHexColor, validateVaultFolder } from "../src/utils/paths";

describe("paths", () => {
  it("validates vault-relative folders", () => {
    expect(validateVaultFolder("")).toEqual({ ok: true, folder: "" });
    expect(validateVaultFolder("Screenshots")).toEqual({ ok: true, folder: "Screenshots" });
    expect(validateVaultFolder("Assets\\Shots/2026")).toEqual({ ok: true, folder: "Assets/Shots/2026" });
    expect(validateVaultFolder("./Shots/./")).toEqual({ ok: true, folder: "Shots" });
  });

  it("rejects absolute and traversal paths", () => {
    expect(validateVaultFolder("/etc")).toEqual({ ok: false, reason: "absolute" });
    expect(validateVaultFolder("C:\\Shots")).toEqual({ ok: false, reason: "absolute" });
    expect(validateVaultFolder("../Shots")).toEqual({ ok: false, reason: "traversal" });
    expect(validateVaultFolder("Shots/../../x")).toEqual({ ok: false, reason: "traversal" });
    expect(validateVaultFolder("bad:name")).toEqual({ ok: false, reason: "invalid" });
    expect(validateVaultFolder("bad?name")).toEqual({ ok: false, reason: "invalid" });
  });

  it("expands home directories", () => {
    expect(expandHome("~", "/home/user")).toBe("/home/user");
    expect(expandHome("~/Pictures", "/home/user")).toBe("/home/user/Pictures");
    expect(expandHome("~\\Pictures", "C:\\Users\\me")).toBe("C:\\Users\\me/Pictures");
    expect(expandHome("D:\\Shots", "/home/user")).toBe("D:\\Shots");
  });

  it("recognizes six-digit hex colors", () => {
    expect(isHexColor("#ff3b30")).toBe(true);
    expect(isHexColor("#FF3B30")).toBe(true);
    expect(isHexColor("#fff")).toBe(false);
    expect(isHexColor("red")).toBe(false);
  });
});
