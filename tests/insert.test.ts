import { describe, expect, it, vi } from "vitest";

vi.mock("obsidian", () => ({ MarkdownView: class MarkdownView {} }));

import { buildEmbedLink } from "../src/output/insert";

describe("buildEmbedLink", () => {
  it("builds wiki embeds", () => {
    expect(buildEmbedLink("Screenshots/shot 1.png", "wiki")).toBe("![[Screenshots/shot 1.png]]");
  });

  it("builds encoded markdown embeds", () => {
    expect(buildEmbedLink("Screenshots/shot 1.png", "markdown")).toBe(
      "![shot 1](Screenshots/shot%201.png)",
    );
    expect(buildEmbedLink("Screenshots/a(b)#c?.png", "markdown")).toBe(
      "![a(b)#c?](Screenshots/a%28b%29%23c%3F.png)",
    );
  });

  it("normalizes Windows separators", () => {
    expect(buildEmbedLink("Shots\\a.png", "wiki")).toBe("![[Shots/a.png]]");
  });
});
