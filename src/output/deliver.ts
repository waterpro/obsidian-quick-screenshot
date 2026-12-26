import type { App } from "obsidian";
import type { Translator } from "../i18n";
import type { QuickScreenshotSettings } from "../settings-data";
import { copyImageToClipboard } from "./clipboard";
import { getActiveMarkdownFile, insertImageLink } from "./insert";
import { saveScreenshot, type SaveOutcome } from "./save";

export type DeliverAction = "insert" | "save" | "clipboard";

export interface DeliverNotice {
  message: string;
  error?: boolean;
}

export interface DeliverOutcome {
  notices: DeliverNotice[];
  saved?: SaveOutcome;
  inserted?: boolean;
  copied?: boolean;
}

export interface DeliverOptions {
  app: App;
  settings: QuickScreenshotSettings;
  action: DeliverAction;
  dataUrl: string;
  mime: string;
  t: Translator;
}

export async function deliverScreenshot(options: DeliverOptions): Promise<DeliverOutcome> {
  const { app, settings, action, dataUrl, mime, t } = options;
  const notices: DeliverNotice[] = [];
  const outcome: DeliverOutcome = { notices };

  const copy = async (): Promise<boolean> => {
    const ok = await copyImageToClipboard(dataUrl, mime);
    outcome.copied = ok;
    return ok;
  };

  if (action === "clipboard") {
    const ok = await copy();
    notices.push({
      message: ok ? t("notice.copied") : t("notice.clipboardFailed", { reason: "unavailable" }),
      error: !ok,
    });
    return outcome;
  }

  const activeFile = getActiveMarkdownFile(app);
  let saved: SaveOutcome;
  try {
    saved = await saveScreenshot({
      app,
      settings,
      format: settings.imageFormat,
      dataUrl,
      sourcePath: activeFile?.path,
    });
    outcome.saved = saved;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    notices.push({ message: t("notice.saveFailed", { reason }), error: true });
    if (await copy()) {
      notices.push({ message: t("notice.copied") });
    }
    return outcome;
  }

  const savedPathLabel = saved.vaultPath ?? saved.absolutePath ?? saved.filename;

  if (action === "save") {
    notices.push({ message: t("notice.saved", { path: savedPathLabel }) });
    return outcome;
  }

  if (settings.saveMode === "system-folder" || !saved.vaultPath) {
    const copied = await copy();
    notices.push({
      message: copied
        ? t("notice.systemFolderNotEmbedded", { path: savedPathLabel })
        : t("notice.saved", { path: savedPathLabel }),
    });
    if (!copied) {
      notices.push({ message: t("notice.clipboardFailed", { reason: "unavailable" }), error: true });
    }
    return outcome;
  }

  if (!activeFile) {
    notices.push({ message: t("notice.noActiveNote") });
    if (!(await copy())) {
      notices.push({ message: t("notice.clipboardFailed", { reason: "unavailable" }), error: true });
    }
    return outcome;
  }

  const inserted = insertImageLink(app, saved.vaultPath, settings.linkFormat);
  outcome.inserted = inserted;
  if (inserted) {
    notices.push({ message: t("notice.inserted", { note: activeFile.basename }) });
    return outcome;
  }

  notices.push({ message: t("notice.insertFailed", { reason: "no active editor" }), error: true });
  if (await copy()) {
    notices.push({ message: t("notice.copied") });
  }
  return outcome;
}
