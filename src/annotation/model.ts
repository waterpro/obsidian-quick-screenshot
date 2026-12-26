export interface Point {
  x: number;
  y: number;
}

export interface RectShape {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Colored {
  color: string;
  width: number;
}

export type Annotation =
  | ({ kind: "rect" | "ellipse" } & RectShape & Colored)
  | ({ kind: "arrow" } & { x1: number; y1: number; x2: number; y2: number } & Colored)
  | ({ kind: "pen"; points: Point[] } & Colored)
  | ({ kind: "text"; x: number; y: number; text: string; fontSize: number } & Colored)
  | ({ kind: "mosaic" } & RectShape & { block: number });

export type DrawTool = "rect" | "ellipse" | "arrow" | "pen" | "text" | "mosaic";

export type OutputAction = "insert" | "save" | "clipboard";

/** Command stack with a redo stack. When empty the selection may be adjusted again. */
export class AnnotationHistory {
  private commands: Annotation[] = [];
  private redoStack: Annotation[] = [];

  get all(): readonly Annotation[] {
    return this.commands;
  }

  get canUndo(): boolean {
    return this.commands.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get isLocked(): boolean {
    return this.commands.length > 0;
  }

  add(annotation: Annotation): void {
    this.commands.push(annotation);
    this.redoStack.length = 0;
  }

  undo(): boolean {
    const last = this.commands.pop();
    if (!last) {
      return false;
    }
    this.redoStack.push(last);
    return true;
  }

  redo(): boolean {
    const last = this.redoStack.pop();
    if (!last) {
      return false;
    }
    this.commands.push(last);
    return true;
  }

  clear(): void {
    this.commands = [];
    this.redoStack = [];
  }
}

export function mimeForAction(format: "png" | "jpeg" | "webp", action: "insert" | "save" | "copy"): string {
  if (action === "copy") {
    return "image/png";
  }
  if (format === "jpeg") {
    return "image/jpeg";
  }
  if (format === "webp") {
    return "image/webp";
  }
  return "image/png";
}
