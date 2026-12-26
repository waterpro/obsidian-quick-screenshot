import { MarkdownView, type App, type TFile } from "obsidian";
import type { LinkFormat } from "../settings-data";

export function getActiveMarkdownFile(app: App): TFile | null {
  const file = app.workspace.getActiveFile();
  if (!file || file.extension !== "md") {
    return null;
  }
  return file;
}

/** Builds the embed syntax for a vault-relative image path. */
export function buildEmbedLink(vaultPath: string, linkFormat: LinkFormat): string {
  const normalized = vaultPath.replace(/\\/g, "/");
  if (linkFormat === "wiki") {
    return `![[${normalized}]]`;
  }
  const filename = normalized.slice(normalized.lastIndexOf("/") + 1);
  const label = filename.replace(/\.[^.]+$/, "");
  const encoded = encodeURI(normalized).replace(
    /[()#?]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `![${label}](${encoded})`;
}

/** Inserts the embed link at the caret (or replaces the current selection). */
export function insertImageLink(app: App, vaultPath: string, linkFormat: LinkFormat): boolean {
  const view = app.workspace.getActiveViewOfType(MarkdownView);
  if (!view || !view.editor) {
    return false;
  }
  view.editor.replaceSelection(buildEmbedLink(vaultPath, linkFormat));
  return true;
}
