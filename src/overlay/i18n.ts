import type { OverlayLanguage } from "../types/overlay";

const zh = {
  hintSelect: "拖动鼠标框选截图区域 · Esc 取消",
  hintSelected: "Enter 确认 · Esc 取消 · 再次点击空白可重选",
  hintSelectTouch: "拖动框选截图区域",
  hintSelectedTouch: "点工具栏按钮完成 · 可拖动选区调整",
  toolRect: "矩形",
  toolEllipse: "椭圆",
  toolArrow: "箭头",
  toolPen: "画笔",
  toolText: "文字",
  toolMosaic: "马赛克",
  undo: "撤销",
  redo: "重做",
  clear: "清空标注",
  reselect: "重新框选",
  color: "颜色",
  width: "线宽",
  insert: "插入笔记",
  save: "仅保存",
  copy: "复制",
  cancel: "取消",
  textPlaceholder: "输入文字，Enter 确认",
} as const;

export type OverlayKey = keyof typeof zh;

const en: Record<OverlayKey, string> = {
  hintSelect: "Drag to select a region · Esc to cancel",
  hintSelected: "Enter to confirm · Esc to cancel · Click outside to select again",
  hintSelectTouch: "Drag to select a region",
  hintSelectedTouch: "Use the toolbar to finish · Drag inside to adjust the selection",
  toolRect: "Rectangle",
  toolEllipse: "Ellipse",
  toolArrow: "Arrow",
  toolPen: "Pen",
  toolText: "Text",
  toolMosaic: "Mosaic",
  undo: "Undo",
  redo: "Redo",
  clear: "Clear annotations",
  reselect: "Select region again",
  color: "Color",
  width: "Line width",
  insert: "Insert into note",
  save: "Save only",
  copy: "Copy",
  cancel: "Cancel",
  textPlaceholder: "Type text, Enter to confirm",
};

export function overlayT(language: OverlayLanguage, key: OverlayKey): string {
  return (language === "zh" ? zh : en)[key];
}
