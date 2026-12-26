import { describe, expect, it } from "vitest";
import { AnnotationHistory, mimeForAction, type Annotation } from "../src/annotation/model";

const rect: Annotation = { kind: "rect", x: 1, y: 2, w: 30, h: 40, color: "#ff0000", width: 4 };
const text: Annotation = { kind: "text", x: 5, y: 6, text: "hello", fontSize: 16, color: "#000000", width: 2 };

describe("AnnotationHistory", () => {
  it("supports add, undo, redo and clear", () => {
    const history = new AnnotationHistory();
    expect(history.isLocked).toBe(false);
    expect(history.canUndo).toBe(false);
    history.add(rect);
    history.add(text);
    expect(history.isLocked).toBe(true);
    expect(history.all).toEqual([rect, text]);

    expect(history.undo()).toBe(true);
    expect(history.all).toEqual([rect]);
    expect(history.canRedo).toBe(true);
    expect(history.redo()).toBe(true);
    expect(history.all).toEqual([rect, text]);

    history.undo();
    history.add({ ...rect, x: 99 });
    expect(history.canRedo).toBe(false);
    expect(history.all).toHaveLength(2);

    history.clear();
    expect(history.isLocked).toBe(false);
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);
  });

  it("undo and redo are no-ops on empty stacks", () => {
    const history = new AnnotationHistory();
    expect(history.undo()).toBe(false);
    expect(history.redo()).toBe(false);
  });
});

describe("mimeForAction", () => {
  it("always copies as PNG and respects format for save/insert", () => {
    expect(mimeForAction("jpeg", "copy")).toBe("image/png");
    expect(mimeForAction("jpeg", "save")).toBe("image/jpeg");
    expect(mimeForAction("webp", "insert")).toBe("image/webp");
    expect(mimeForAction("png", "save")).toBe("image/png");
  });
});
