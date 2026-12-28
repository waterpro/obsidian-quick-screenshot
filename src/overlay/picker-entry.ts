import {
  AnnotationHistory,
  mimeForAction,
  type Annotation,
  type DrawTool,
  type Point,
} from "../annotation/model";
import { renderRegion } from "../annotation/render";
import {
  clamp,
  clampPointToRect,
  moveRect,
  normalizeRect,
  pointInRect,
  resizeRect,
  type Handle,
  type Rect,
} from "../utils/coords";
import type { OverlayPayload, OverlayResult } from "../types/overlay";
import { overlayT, type OverlayKey } from "./i18n";

declare global {
  interface Window {
    __qsStart?: (payload: OverlayPayload) => Promise<OverlayResult>;
  }
}

const COLORS = [
  "#ff3b30",
  "#ff9500",
  "#ffcc00",
  "#34c759",
  "#007aff",
  "#5856d6",
  "#af52de",
  "#000000",
  "#ffffff",
];
const WIDTHS = [2, 4, 6, 8, 12];

const ICON_BODIES = {
  rect: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
  arrow: '<path d="M5 19L19 5"/><path d="M19 5h-7"/><path d="M19 5v7"/>',
  pen: '<path d="M4 20l1.5-5L16 4.5l3.5 3.5L9 18.5 4 20z"/><path d="M13.5 7L17 10.5"/>',
  text: '<path d="M5 6h14"/><path d="M12 6v13"/><path d="M9 19h6"/>',
  mosaic:
    '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  trash:
    '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
  reselect: '<path d="M6 2v14a2 2 0 002 2h14"/><path d="M18 22V8a2 2 0 00-2-2H2"/>',
};

type IconName = keyof typeof ICON_BODIES;

function createIcon(name: IconName): SVGSVGElement {
  const markup =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    `${ICON_BODIES[name]}</svg>`;
  const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
  return document.importNode(parsed.documentElement, true) as unknown as SVGSVGElement;
}

const TOOL_ENTRIES: ReadonlyArray<{ tool: DrawTool; icon: IconName; label: OverlayKey; key: string }> = [
  { tool: "rect", icon: "rect", label: "toolRect", key: "R" },
  { tool: "ellipse", icon: "ellipse", label: "toolEllipse", key: "O" },
  { tool: "arrow", icon: "arrow", label: "toolArrow", key: "A" },
  { tool: "pen", icon: "pen", label: "toolPen", key: "P" },
  { tool: "text", icon: "text", label: "toolText", key: "T" },
  { tool: "mosaic", icon: "mosaic", label: "toolMosaic", key: "M" },
];

const TOOL_CURSOR_BODIES: Record<DrawTool, string> = {
  rect: '<rect x="3" y="5" width="18" height="14" rx="2"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="7"/>',
  arrow: '<path d="M4 20L20 4"/><path d="M20 4h-8"/><path d="M20 4v8"/>',
  pen: '<path d="M4 20l2-6L16 4l4 4L10 18l-6 2z"/><path d="M13 7l4 4"/>',
  text: '<path d="M5 6h14"/><path d="M12 6v13"/><path d="M9 19h6"/>',
  mosaic:
    '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
};

function makeToolCursor(body: string): string {
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M6 0v12M0 6h12" stroke="#000" stroke-width="4"/>` +
    `<path d="M6 0v12M0 6h12" stroke="#fff" stroke-width="2"/>` +
    `<g transform="translate(13 13) scale(0.75)" stroke="#000" stroke-width="5">${body}</g>` +
    `<g transform="translate(13 13) scale(0.75)" stroke="#fff" stroke-width="2.6">${body}</g>` +
    `</svg>`;
  const encoded = encodeURIComponent(markup).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `url("data:image/svg+xml,${encoded}") 6 6, crosshair`;
}

const TOOL_CURSORS: Record<DrawTool, string> = {
  rect: makeToolCursor(TOOL_CURSOR_BODIES.rect),
  ellipse: makeToolCursor(TOOL_CURSOR_BODIES.ellipse),
  arrow: makeToolCursor(TOOL_CURSOR_BODIES.arrow),
  pen: makeToolCursor(TOOL_CURSOR_BODIES.pen),
  text: makeToolCursor(TOOL_CURSOR_BODIES.text),
  mosaic: makeToolCursor(TOOL_CURSOR_BODIES.mosaic),
};

type DragState =
  | { kind: "select"; startX: number; startY: number }
  | { kind: "move"; startX: number; startY: number; orig: Rect }
  | { kind: "resize"; startX: number; startY: number; handle: Handle; orig: Rect }
  | { kind: "draw"; drawTool: DrawTool; startX: number; startY: number; points: Point[] };

interface EditingState {
  textarea: HTMLTextAreaElement;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  width: number;
}

function mustGet<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`overlay-missing-element:${id}`);
  }
  return el as T;
}

function createButton(title: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.title = title;
  button.setAttribute("aria-label", title);
  return button;
}

function makeIconButton(icon: IconName, title: string): HTMLButtonElement {
  const button = createButton(title);
  button.appendChild(createIcon(icon));
  return button;
}

function makeTextButton(label: string, title = label): HTMLButtonElement {
  const button = createButton(title);
  button.textContent = label;
  return button;
}

function makeSeparator(): HTMLSpanElement {
  const sep = document.createElement("span");
  sep.className = "qs-sep";
  return sep;
}

function targetElement(event: Event): Element | null {
  const target = event.target as Element | null;
  return target && typeof target.closest === "function" ? target : null;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("encode-failed"));
        }
      },
      mime,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("read-failed"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("read-failed"));
    reader.readAsDataURL(blob);
  });
}

function decodeWithImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = document.createElement("img");
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image-decode-failed"));
    };
    image.src = url;
  });
}

function isValidAnnotation(a: Annotation): boolean {
  switch (a.kind) {
    case "rect":
    case "ellipse":
    case "mosaic":
      return a.w >= 2 && a.h >= 2;
    case "arrow":
      return Math.hypot(a.x2 - a.x1, a.y2 - a.y1) >= 2;
    case "pen": {
      if (a.points.length < 2) {
        return false;
      }
      const first = a.points[0];
      return a.points.some((p) => Math.hypot(p.x - first.x, p.y - first.y) >= 2);
    }
    case "text":
      return a.text.trim().length > 0;
  }
}

async function startOverlay(payload: OverlayPayload): Promise<OverlayResult> {
  const t = (key: OverlayKey): string => overlayT(payload.language, key);
  const viewW = (): number => window.innerWidth;
  const viewH = (): number => window.innerHeight;

  const baseCanvas = mustGet<HTMLCanvasElement>("base");
  const shade = mustGet<HTMLDivElement>("shade");
  const selEl = mustGet<HTMLDivElement>("sel");
  const annotCanvas = mustGet<HTMLCanvasElement>("annot");
  const hint = mustGet<HTMLDivElement>("hint");
  const toolbar = mustGet<HTMLDivElement>("toolbar");
  const palette = mustGet<HTMLDivElement>("palette");
  const widths = mustGet<HTMLDivElement>("widths");

  const binary = atob(payload.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const imageBuffer = bytes.buffer;
  const imageBlob = new Blob([imageBuffer], { type: payload.mime });
  let bitmap: ImageBitmap | HTMLImageElement;
  if (typeof createImageBitmap === "function") {
    try {
      bitmap = await createImageBitmap(imageBlob);
    } catch {
      bitmap = await decodeWithImageElement(imageBlob);
    }
  } else {
    bitmap = await decodeWithImageElement(imageBlob);
  }
  document.body.classList.toggle("qs-touch", payload.touch === true);
  baseCanvas.width = bitmap.width;
  baseCanvas.height = bitmap.height;
  const baseCtx = baseCanvas.getContext("2d");
  if (!baseCtx) {
    throw new Error("2d-context-unavailable");
  }
  baseCtx.drawImage(bitmap, 0, 0);

  let selection: Rect | null =
    payload.initialSelection === "full" ? normalizeRect(0, 0, viewW(), viewH()) : null;
  let tool: DrawTool | null = null;
  let drag: DragState | null = null;
  let activePointerId: number | null = null;
  let preview: Annotation | null = null;
  let exporting = false;
  let finished = false;
  let editing: EditingState | null = null;
  let color = /^#[0-9a-fA-F]{6}$/.test(payload.color) ? payload.color.toLowerCase() : "#ff3b30";
  let width = clamp(Math.round(payload.width), 1, 12);
  const history = new AnnotationHistory();

  let resolveResult!: (value: OverlayResult) => void;
  const resultPromise = new Promise<OverlayResult>((resolve) => {
    resolveResult = resolve;
  });

  const toolButtons = new Map<DrawTool, HTMLButtonElement>();
  for (const entry of TOOL_ENTRIES) {
    const button = makeIconButton(entry.icon, `${t(entry.label)} (${entry.key})`);
    button.dataset.tool = entry.tool;
    toolButtons.set(entry.tool, button);
    toolbar.appendChild(button);
  }
  toolbar.appendChild(makeSeparator());

  const undoBtn = makeIconButton("undo", `${t("undo")} (Ctrl+Z)`);
  undoBtn.dataset.action = "undo";
  toolbar.appendChild(undoBtn);

  const redoBtn = makeIconButton("redo", `${t("redo")} (Ctrl+Shift+Z)`);
  redoBtn.dataset.action = "redo";
  toolbar.appendChild(redoBtn);

  const clearBtn = makeIconButton("trash", t("clear"));
  clearBtn.dataset.action = "clear";
  toolbar.appendChild(clearBtn);
  let reselectBtn: HTMLButtonElement | null = null;
  if (payload.showReselect) {
    reselectBtn = makeIconButton("reselect", t("reselect"));
    reselectBtn.dataset.action = "reselect";
    toolbar.appendChild(reselectBtn);
  }
  toolbar.appendChild(makeSeparator());

  const colorBtn = createButton(t("color"));
  colorBtn.dataset.action = "color";
  const colorDot = document.createElement("span");
  colorDot.className = "qs-color-dot";
  colorBtn.appendChild(colorDot);
  toolbar.appendChild(colorBtn);
  colorDot.style.background = color;

  const widthBtn = makeTextButton(String(width), t("width"));
  widthBtn.dataset.action = "width";
  widthBtn.classList.add("qs-width-btn");
  toolbar.appendChild(widthBtn);
  toolbar.appendChild(makeSeparator());

  const actionButtons: HTMLButtonElement[] = [];
  const makeActionButton = (label: string, action: string, className: string): HTMLButtonElement => {
    const button = makeTextButton(label);
    button.className = className;
    button.dataset.action = action;
    actionButtons.push(button);
    return button;
  };
  toolbar.appendChild(makeActionButton(t("insert"), "insert", "qs-text-btn qs-primary"));
  toolbar.appendChild(makeActionButton(t("save"), "save", "qs-text-btn"));
  toolbar.appendChild(makeActionButton(t("copy"), "copy", "qs-text-btn"));
  toolbar.appendChild(makeActionButton(t("cancel"), "cancel", "qs-text-btn"));

  for (const swatchColor of COLORS) {
    const swatch = createButton(swatchColor);
    swatch.className = "qs-swatch";
    swatch.dataset.color = swatchColor;
    swatch.style.background = swatchColor;
    palette.appendChild(swatch);
  }
  for (const optionWidth of WIDTHS) {
    const option = createButton(String(optionWidth));
    option.className = "qs-width-option";
    option.dataset.width = String(optionWidth);
    const dot = document.createElement("i");
    const size = Math.min(18, 4 + optionWidth);
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    option.appendChild(dot);
    widths.appendChild(option);
  }

  function activeSize(): { width: number; height: number } {
    return { width: viewW(), height: viewH() };
  }

  function closePopovers(): void {
    palette.classList.add("hidden");
    widths.classList.add("hidden");
  }

  function positionPopover(popover: HTMLElement, anchor: HTMLElement): void {
    popover.classList.remove("hidden");
    const popRect = popover.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    let left = clamp(anchorRect.left, 8, Math.max(8, viewW() - popRect.width - 8));
    let top = anchorRect.top - popRect.height - 6;
    if (top < 8) {
      top = anchorRect.bottom + 6;
    }
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }

  function syncColorUi(): void {
    colorDot.style.background = color;
    for (const child of Array.from(palette.children)) {
      child.classList.toggle("active", (child as HTMLElement).dataset.color?.toLowerCase() === color.toLowerCase());
    }
  }

  function syncWidthUi(): void {
    widthBtn.textContent = String(width);
    for (const child of Array.from(widths.children)) {
      child.classList.toggle("active", Number((child as HTMLElement).dataset.width) === width);
    }
  }

  function renderNow(rect: Rect): void {
    try {
      renderRegion({
        canvas: annotCanvas,
        bitmap,
        rect,
        viewWidth: viewW(),
        viewHeight: viewH(),
        commands: history.all,
        preview,
      });
    } catch {
      // Rendering errors are non-fatal here; the window can still be cancelled.
    }
  }

  function updateUi(): void {
    const sel = selection && selection.width > 0 && selection.height > 0 ? selection : null;
    const locked = history.isLocked;
    document.body.classList.toggle("has-selection", !!sel);
    document.body.classList.toggle("tool-active", !!tool && tool !== "text");
    document.body.classList.toggle("tool-text", tool === "text");
    if (payload.touch) {
      document.body.style.cursor = "";
      selEl.style.cursor = "";
    } else {
      const toolCursor = tool ? TOOL_CURSORS[tool] : "";
      document.body.style.cursor = toolCursor;
      selEl.style.cursor = toolCursor;
    }

    if (sel) {
      selEl.classList.remove("hidden");
      shade.classList.add("hidden");
      selEl.style.left = `${sel.x}px`;
      selEl.style.top = `${sel.y}px`;
      selEl.style.width = `${sel.width}px`;
      selEl.style.height = `${sel.height}px`;
      selEl.classList.toggle("locked", locked);
      renderNow(sel);
      hint.textContent = t(payload.touch ? "hintSelectedTouch" : "hintSelected");
    } else {
      selEl.classList.add("hidden");
      shade.classList.remove("hidden");
      closePopovers();
      hint.textContent = t(payload.touch ? "hintSelectTouch" : "hintSelect");
    }

    for (const [toolName, button] of toolButtons) {
      const active = tool === toolName;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
      button.disabled = false;
    }
    undoBtn.disabled = !sel || !history.canUndo;
    redoBtn.disabled = !sel || !history.canRedo;
    clearBtn.disabled = !sel || (!history.canUndo && !history.canRedo);
    if (reselectBtn) {
      reselectBtn.disabled = !sel || locked;
    }
    colorBtn.disabled = !sel;
    widthBtn.disabled = !sel;
    for (const button of actionButtons) {
      button.disabled = !sel;
    }
    syncColorUi();
    syncWidthUi();
  }

  function setTool(next: DrawTool | null): void {
    if (next !== "text" && editing) {
      commitEditing();
    }
    tool = next;
    updateUi();
  }

  function startTextEditing(x: number, y: number): void {
    if (!selection) {
      return;
    }
    if (editing) {
      commitEditing();
    }
    const sel = selection;
    const fontSize = Math.max(payload.touch ? 16 : 12, 10 + width * 2);
    const textarea = document.createElement("textarea");
    textarea.className = "qs-textarea";
    textarea.tabIndex = -1;
    textarea.wrap = "off";
    textarea.spellcheck = false;
    textarea.placeholder = t("textPlaceholder");
    textarea.style.left = `${x - sel.x}px`;
    textarea.style.top = `${y - sel.y}px`;
    textarea.style.fontSize = `${fontSize}px`;
    textarea.style.color = color;
    selEl.appendChild(textarea);

    const state: EditingState = { textarea, x, y, fontSize, color, width };
    editing = state;

    const fit = (): void => {
      textarea.classList.add("qs-textarea-measuring");
      const nextHeight = Math.max(20, textarea.scrollHeight);
      const nextWidth = Math.max(40, textarea.scrollWidth + 4);
      textarea.classList.remove("qs-textarea-measuring");
      textarea.style.height = `${nextHeight}px`;
      textarea.style.width = `${nextWidth}px`;
    };

    textarea.addEventListener("input", fit);
    textarea.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        cancelEditing();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        commitEditing();
      }
    });
    textarea.addEventListener("blur", () => {
      if (editing === state) {
        commitEditing();
      }
    });
    fit();
    textarea.focus();
  }

  function commitEditing(): void {
    if (!editing) {
      return;
    }
    const current = editing;
    editing = null;
    const text = current.textarea.value.replace(/\r\n/g, "\n").trimEnd();
    current.textarea.remove();
    if (text.trim().length > 0) {
      history.add({
        kind: "text",
        x: current.x,
        y: current.y,
        text,
        fontSize: current.fontSize,
        color: current.color,
        width: current.width,
      });
    }
    updateUi();
  }

  function cancelEditing(): void {
    if (!editing) {
      return;
    }
    const current = editing;
    editing = null;
    current.textarea.remove();
    updateUi();
  }

  function buildPreview(currentX: number, currentY: number): Annotation | null {
    if (!drag || drag.kind !== "draw" || !selection) {
      return null;
    }
    const start = clampPointToRect(drag.startX, drag.startY, selection);
    const end = clampPointToRect(currentX, currentY, selection);
    switch (drag.drawTool) {
      case "pen":
        return { kind: "pen", points: drag.points.slice(), color, width };
      case "rect": {
        const r = normalizeRect(start.x, start.y, end.x, end.y);
        return { kind: "rect", x: r.x, y: r.y, w: r.width, h: r.height, color, width };
      }
      case "ellipse": {
        const r = normalizeRect(start.x, start.y, end.x, end.y);
        return { kind: "ellipse", x: r.x, y: r.y, w: r.width, h: r.height, color, width };
      }
      case "arrow":
        return { kind: "arrow", x1: start.x, y1: start.y, x2: end.x, y2: end.y, color, width };
      case "mosaic": {
        const r = normalizeRect(start.x, start.y, end.x, end.y);
        return { kind: "mosaic", x: r.x, y: r.y, w: r.width, h: r.height, block: Math.max(6, width * 3) };
      }
      case "text":
        return null;
    }
  }

  function finishDraw(x: number, y: number): void {
    if (!drag || drag.kind !== "draw" || !selection) {
      drag = null;
      preview = null;
      return;
    }
    if (drag.drawTool === "pen") {
      const point = clampPointToRect(x, y, selection);
      const last = drag.points[drag.points.length - 1];
      if (!last || Math.hypot(last.x - point.x, last.y - point.y) > 0.5) {
        drag.points.push(point);
      }
    }
    const candidate = buildPreview(x, y);
    drag = null;
    preview = null;
    if (candidate && isValidAnnotation(candidate)) {
      history.add(candidate);
    }
    updateUi();
  }

  function doUndo(): void {
    if (!selection) {
      return;
    }
    if (editing) {
      commitEditing();
    }
    if (history.undo()) {
      preview = null;
      updateUi();
    }
  }

  function doRedo(): void {
    if (!selection) {
      return;
    }
    if (editing) {
      commitEditing();
    }
    if (history.redo()) {
      preview = null;
      updateUi();
    }
  }

  function finish(result: OverlayResult): void {
    if (finished) {
      return;
    }
    finished = true;
    if (editing) {
      editing.textarea.remove();
      editing = null;
    }
    closePopovers();
    resolveResult(result);
  }

  function resolveCancel(): void {
    if (exporting) {
      return;
    }
    finish({ action: "cancel" });
  }

  async function doAction(action: "insert" | "save" | "copy"): Promise<void> {
    if (finished || exporting) {
      return;
    }
    if (editing) {
      commitEditing();
    }
    if (!selection) {
      return;
    }
    exporting = true;
    for (const button of Array.from(toolbar.querySelectorAll<HTMLButtonElement>("button"))) {
      button.disabled = true;
    }
    try {
      const mime = mimeForAction(payload.format, action);
      const blob = await canvasToBlob(annotCanvas, mime, payload.quality / 100);
      const dataUrl = await blobToDataUrl(blob);
      finish({
        action: action === "copy" ? "clipboard" : action,
        dataUrl,
        mime,
        width: annotCanvas.width,
        height: annotCanvas.height,
      });
    } catch (error) {
      exporting = false;
      updateUi();
      finish({ action: "cancel", error: error instanceof Error ? error.message : String(error) });
    }
  }

  toolbar.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = targetElement(event);
    const button = target?.closest<HTMLButtonElement>("button");
    if (!button || button.disabled) {
      return;
    }
    const toolName = button.dataset.tool as DrawTool | undefined;
    if (toolName) {
      setTool(tool === toolName ? null : toolName);
      return;
    }
    const action = button.dataset.action;
    switch (action) {
      case "undo":
        doUndo();
        return;
      case "redo":
        doRedo();
        return;
      case "clear":
        if (editing) {
          commitEditing();
        }
        history.clear();
        preview = null;
        updateUi();
        return;
      case "reselect":
        if (editing) {
          cancelEditing();
        }
        if (!selection || history.isLocked) {
          return;
        }
        drag = null;
        activePointerId = null;
        preview = null;
        selection = null;
        document.body.classList.remove("moving", "resizing");
        closePopovers();
        updateUi();
        return;
      case "color": {
        const wasHidden = palette.classList.contains("hidden");
        closePopovers();
        if (wasHidden) {
          syncColorUi();
          positionPopover(palette, colorBtn);
        }
        return;
      }
      case "width": {
        const wasHidden = widths.classList.contains("hidden");
        closePopovers();
        if (wasHidden) {
          syncWidthUi();
          positionPopover(widths, widthBtn);
        }
        return;
      }
      case "insert":
        void doAction("insert");
        return;
      case "save":
        void doAction("save");
        return;
      case "copy":
        void doAction("copy");
        return;
      case "cancel":
        resolveCancel();
        return;
    }
  });

  palette.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = targetElement(event);
    const swatch = target?.closest<HTMLElement>(".qs-swatch");
    if (!swatch?.dataset.color) {
      return;
    }
    color = swatch.dataset.color.toLowerCase();
    closePopovers();
    syncColorUi();
  });

  widths.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = targetElement(event);
    const option = target?.closest<HTMLElement>(".qs-width-option");
    if (!option?.dataset.width) {
      return;
    }
    width = clamp(Number(option.dataset.width), 1, 12);
    closePopovers();
    syncWidthUi();
  });

  window.addEventListener("pointerdown", (event) => {
    if (finished || exporting) {
      return;
    }
    if (!event.isPrimary) {
      return;
    }
    const target = targetElement(event);
    if (target && (target.closest(".qs-ui") || target.closest(".qs-textarea"))) {
      return;
    }
    if (editing) {
      commitEditing();
      return;
    }
    if (event.button !== 0) {
      return;
    }
    closePopovers();
    const x = clamp(event.clientX, 0, viewW());
    const y = clamp(event.clientY, 0, viewH());

    const handleEl = target?.closest<HTMLElement>(".qs-handle") ?? null;
    if (handleEl && selection && !history.isLocked) {
      const handle = handleEl.dataset.handle as Handle | undefined;
      if (handle) {
        event.preventDefault();
        drag = { kind: "resize", startX: x, startY: y, handle, orig: { ...selection } };
        activePointerId = event.pointerId;
        document.body.classList.add("resizing");
        return;
      }
    }

    if (selection && pointInRect(x, y, selection)) {
      if (tool === "text") {
        event.preventDefault();
        startTextEditing(x, y);
        return;
      }
      if (tool) {
        event.preventDefault();
        drag = { kind: "draw", drawTool: tool, startX: x, startY: y, points: [{ x, y }] };
        activePointerId = event.pointerId;
        preview = null;
        if (selection) {
          preview = buildPreview(x, y);
          renderNow(selection);
        }
        return;
      }
      if (history.isLocked) {
        return;
      }
      event.preventDefault();
      drag = { kind: "move", startX: x, startY: y, orig: { ...selection } };
      activePointerId = event.pointerId;
      document.body.classList.add("moving");
      return;
    }

    if (history.isLocked) {
      return;
    }
    event.preventDefault();
    selection = normalizeRect(x, y, x, y);
    preview = null;
    drag = { kind: "select", startX: x, startY: y };
    activePointerId = event.pointerId;
    updateUi();
  });

  window.addEventListener("pointermove", (event) => {
    if (!drag || finished || (activePointerId !== null && event.pointerId !== activePointerId)) {
      return;
    }
    const x = clamp(event.clientX, 0, viewW());
    const y = clamp(event.clientY, 0, viewH());

    if (drag.kind === "select") {
      selection = normalizeRect(drag.startX, drag.startY, x, y);
      updateUi();
      return;
    }
    if (drag.kind === "move" && selection) {
      selection = moveRect(drag.orig, x - drag.startX, y - drag.startY, activeSize().width, activeSize().height);
      updateUi();
      return;
    }
    if (drag.kind === "resize" && selection) {
      selection = resizeRect(
        drag.orig,
        drag.handle,
        x - drag.startX,
        y - drag.startY,
        4,
        activeSize().width,
        activeSize().height,
      );
      updateUi();
      return;
    }
    if (drag.kind === "draw" && selection) {
      if (drag.drawTool === "pen") {
        drag.points.push(clampPointToRect(x, y, selection));
      }
      preview = buildPreview(x, y);
      renderNow(selection);
    }
  });

  window.addEventListener("pointerup", (event) => {
    if (!drag || finished || (activePointerId !== null && event.pointerId !== activePointerId)) {
      return;
    }
    activePointerId = null;
    const x = clamp(event.clientX, 0, viewW());
    const y = clamp(event.clientY, 0, viewH());

    if (drag.kind === "draw") {
      finishDraw(x, y);
      return;
    }
    if (drag.kind === "select") {
      const final = normalizeRect(drag.startX, drag.startY, x, y);
      drag = null;
      selection = final.width >= 4 && final.height >= 4 ? final : null;
      preview = null;
      updateUi();
      return;
    }
    if (drag.kind === "move" && selection) {
      selection = moveRect(drag.orig, x - drag.startX, y - drag.startY, activeSize().width, activeSize().height);
      drag = null;
      document.body.classList.remove("moving");
      updateUi();
      return;
    }
    if (drag.kind === "resize" && selection) {
      selection = resizeRect(
        drag.orig,
        drag.handle,
        x - drag.startX,
        y - drag.startY,
        4,
        activeSize().width,
        activeSize().height,
      );
      drag = null;
      document.body.classList.remove("resizing");
      updateUi();
    }
  });

  window.addEventListener("pointercancel", (event) => {
    if (!drag || (activePointerId !== null && event.pointerId !== activePointerId)) {
      return;
    }
    drag = null;
    activePointerId = null;
    preview = null;
    document.body.classList.remove("moving", "resizing");
    updateUi();
  });

  window.addEventListener("keydown", (event) => {
    if (finished || editing) {
      return;
    }
    const key = event.key;
    const lower = key.toLowerCase();
    const mod = event.ctrlKey || event.metaKey;

    if (key === "Escape") {
      event.preventDefault();
      resolveCancel();
      return;
    }
    if (key === "Enter") {
      event.preventDefault();
      if (!event.repeat) {
        const action = payload.defaultAction === "clipboard" ? "copy" : payload.defaultAction;
        void doAction(action);
      }
      return;
    }
    if (mod && lower === "c") {
      event.preventDefault();
      if (!event.repeat) {
        void doAction("copy");
      }
      return;
    }
    if (mod && lower === "s") {
      event.preventDefault();
      if (!event.repeat) {
        void doAction("save");
      }
      return;
    }
    if (mod && lower === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        doRedo();
      } else {
        doUndo();
      }
      return;
    }
    if (mod && lower === "y") {
      event.preventDefault();
      doRedo();
      return;
    }
    if (mod || event.altKey) {
      return;
    }
    switch (lower) {
      case "r":
        setTool(tool === "rect" ? null : "rect");
        return;
      case "o":
        setTool(tool === "ellipse" ? null : "ellipse");
        return;
      case "a":
        setTool(tool === "arrow" ? null : "arrow");
        return;
      case "p":
        setTool(tool === "pen" ? null : "pen");
        return;
      case "t":
        setTool(tool === "text" ? null : "text");
        return;
      case "m":
        setTool(tool === "mosaic" ? null : "mosaic");
        return;
      default:
        break;
    }
    if (!selection) {
      return;
    }
    switch (lower) {
      case "delete":
      case "backspace":
        if (!history.canUndo && !history.canRedo) {
          event.preventDefault();
          selection = null;
          preview = null;
          updateUi();
        }
        return;
      default:
        return;
    }
  });

  window.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (finished || exporting) {
      return;
    }
    if (editing) {
      cancelEditing();
      return;
    }
    resolveCancel();
  });

  window.addEventListener("dragstart", (event) => event.preventDefault());

  updateUi();
  return resultPromise;
}

window.__qsStart = startOverlay;
