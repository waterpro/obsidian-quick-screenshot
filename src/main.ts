import { App, getLanguage, Modal, Notice, Plugin } from "obsidian";
import { CaptureError, captureDisplay, type CaptureSession } from "./capture";
import {
  getElectronRemote,
  getScreenPermissionStatus,
  openScreenPermissionSettings,
  type ElectronBrowserWindowInstance,
} from "./electron";
import { createTranslator, resolveLanguage, type MessageKey, type Translator } from "./i18n";
import { showOverlayWindow } from "./overlay-window";
import { deliverScreenshot } from "./output/deliver";
import { QuickScreenshotSettingTab } from "./settings";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type QuickScreenshotSettings,
} from "./settings-data";
import type { OverlayPayload, OverlayResult } from "./types/overlay";
import { parseDataUrl } from "./utils/format";

export default class QuickScreenshotPlugin extends Plugin {
  settings: QuickScreenshotSettings = { ...DEFAULT_SETTINGS };

  private translator: Translator = createTranslator("en");
  private capturing = false;
  private registeredHotkey: string | null = null;
  private captureSession: CaptureSession | null = null;
  private overlayWindow: ElectronBrowserWindowInstance | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.applyLanguage();
    this.addSettingTab(new QuickScreenshotSettingTab(this.app, this));
    this.addCommand({
      id: "capture",
      name: this.t("command.capture"),
      callback: () => {
        void this.captureFlow(false);
      },
    });
    this.addCommand({
      id: "capture-hide-obsidian",
      name: this.t("command.captureHide"),
      callback: () => {
        void this.captureFlow(true);
      },
    });
    this.applyGlobalHotkey(false);
  }

  onunload(): void {
    try {
      this.releaseHotkey();
    } catch {
      // Ignore cleanup errors during unload.
    }
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      try {
        this.overlayWindow.destroy();
      } catch {
        // Ignore window cleanup errors.
      }
    }
    this.overlayWindow = null;
    this.restoreCaptureSession();
  }

  t(key: MessageKey, vars?: Record<string, string | number>): string {
    return this.translator(key, vars);
  }

  applyLanguage(): void {
    const language = resolveLanguage(this.settings.uiLanguage, getLanguage());
    this.translator = createTranslator(language);
  }

  async loadSettings(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  applyGlobalHotkey(announce: boolean): void {
    const remote = getElectronRemote();
    const desired = this.settings.globalHotkeyEnabled ? this.settings.globalHotkey.trim() : "";

    if (this.registeredHotkey && this.registeredHotkey !== desired) {
      this.releaseHotkey();
    }
    if (!desired) {
      return;
    }
    if (!remote) {
      if (announce) {
        new Notice(this.t("notice.electronUnavailable"), 8000);
      }
      return;
    }
    if (this.registeredHotkey === desired) {
      return;
    }

    let success = false;
    try {
      success = remote.globalShortcut.register(desired, () => {
        void this.captureFlow(false);
      });
    } catch {
      success = false;
    }
    if (success) {
      this.registeredHotkey = desired;
    } else if (announce) {
      new Notice(this.t("notice.hotkeyFailed", { accelerator: desired }), 8000);
    }
  }

  private releaseHotkey(): void {
    const accelerator = this.registeredHotkey;
    this.registeredHotkey = null;
    if (!accelerator) {
      return;
    }
    const remote = getElectronRemote();
    if (!remote) {
      return;
    }
    try {
      remote.globalShortcut.unregister(accelerator);
    } catch {
      // Shortcut may have been unregistered externally.
    }
  }

  private restoreCaptureSession(): void {
    const session = this.captureSession;
    this.captureSession = null;
    if (!session) {
      return;
    }
    try {
      session.restore();
    } catch {
      // Ignore restore errors.
    }
  }

  private buildOverlayPayload(session: CaptureSession): OverlayPayload {
    const parsed = parseDataUrl(session.dataUrl);
    const language = resolveLanguage(this.settings.uiLanguage, getLanguage());
    return {
      base64: parsed.base64,
      mime: parsed.mime || session.mime,
      imageWidth: session.imageWidth,
      imageHeight: session.imageHeight,
      language,
      defaultAction: this.settings.defaultAction,
      format: this.settings.imageFormat,
      quality: this.settings.imageQuality,
      color: this.settings.annotColor,
      width: this.settings.annotWidth,
    };
  }

  async captureFlow(forceHideObsidian: boolean): Promise<void> {
    if (this.capturing) {
      new Notice(this.t("notice.busy"));
      return;
    }
    if (!getElectronRemote()) {
      new Notice(this.t("notice.electronUnavailable"), 8000);
      return;
    }
    if (process.platform === "darwin") {
      const status = getScreenPermissionStatus();
      if (status === "denied" || status === "restricted") {
        new PermissionModal(this.app, this).open();
        return;
      }
    }

    this.capturing = true;
    try {
      const session = await captureDisplay({
        hideObsidianWindows: forceHideObsidian || this.settings.hideObsidianBeforeCapture,
        delayMs: this.settings.captureDelayMs,
      });
      this.captureSession = session;

      let result: OverlayResult | null = null;
      try {
        result = await showOverlayWindow(session.display.bounds, this.buildOverlayPayload(session), {
          onCreated: (win) => {
            this.overlayWindow = win;
          },
          onClosed: () => {
            if (this.overlayWindow && this.overlayWindow.isDestroyed()) {
              this.overlayWindow = null;
            }
          },
        });
      } finally {
        this.restoreCaptureSession();
      }

      if (!result) {
        return;
      }
      if (result.action === "cancel") {
        if (result.error) {
          new Notice(this.t("notice.exportFailed", { reason: result.error }), 8000);
        }
        return;
      }
      if (!result.dataUrl || !result.mime) {
        new Notice(this.t("notice.exportFailed", { reason: "missing-image" }), 8000);
        return;
      }

      const outcome = await deliverScreenshot({
        app: this.app,
        settings: this.settings,
        action: result.action,
        dataUrl: result.dataUrl,
        mime: result.mime,
        t: this.translator,
      });
      for (const notice of outcome.notices) {
        new Notice(notice.message, notice.error ? 8000 : 4000);
      }
    } catch (error) {
      if (error instanceof CaptureError) {
        if (error.code === "capture-empty" && process.platform === "darwin") {
          new PermissionModal(this.app, this).open();
        } else {
          new Notice(this.t("notice.captureFailed", { reason: error.code }), 8000);
        }
      } else {
        new Notice(
          this.t("notice.captureFailed", { reason: error instanceof Error ? error.message : String(error) }),
          8000,
        );
      }
    } finally {
      this.restoreCaptureSession();
      if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
        try {
          this.overlayWindow.destroy();
        } catch {
          // Ignore window cleanup errors.
        }
      }
      this.overlayWindow = null;
      this.capturing = false;
    }
  }
}

class PermissionModal extends Modal {
  constructor(
    app: App,
    private readonly plugin: QuickScreenshotPlugin,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: this.plugin.t("modal.permissionTitle") });
    contentEl.createEl("p", { text: this.plugin.t("modal.permissionBody") });
    const buttons = contentEl.createDiv({ cls: "quick-screenshot-modal-buttons" });
    const openButton = buttons.createEl("button", {
      text: this.plugin.t("modal.permissionOpen"),
      cls: "mod-cta",
    });
    openButton.addEventListener("click", () => {
      if (!openScreenPermissionSettings()) {
        new Notice(this.plugin.t("notice.electronUnavailable"));
      }
    });
    const closeButton = buttons.createEl("button", { text: this.plugin.t("modal.permissionClose") });
    closeButton.addEventListener("click", () => this.close());
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
