import { App, getLanguage, Modal, Notice, Platform, Plugin, requireApiVersion } from "obsidian";
import { CaptureError, captureDisplay, type CaptureSession } from "./capture";
import {
  getElectronRemote,
  getScreenPermissionStatus,
  openScreenPermissionSettings,
  type ElectronBrowserWindowInstance,
} from "./electron";
import { createTranslator, resolveLanguage, type MessageKey, type Translator } from "./i18n";
import { ImageImportError, pickImageFile, readImportedImage } from "./mobile/import-image";
import { removeMobileOverlays, showMobileOverlay } from "./mobile/overlay";
import { showOverlayWindow } from "./overlay-window";
import { deliverScreenshot } from "./output/deliver";
import { getProcessPlatform } from "./platform";
import { QuickScreenshotSettingTab } from "./settings";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type QuickScreenshotSettings,
} from "./settings-data";
import type { OverlayPayload, OverlayResult } from "./types/overlay";
import { parseDataUrl } from "./utils/format";

interface HotkeyBinding {
  accelerator: string;
  hideObsidian: boolean;
}

export default class QuickScreenshotPlugin extends Plugin {
  settings: QuickScreenshotSettings = { ...DEFAULT_SETTINGS };

  private translator: Translator = createTranslator("en");
  private capturing = false;
  private registeredHotkeys: HotkeyBinding[] = [];
  private captureSession: CaptureSession | null = null;
  private overlayWindow: ElectronBrowserWindowInstance | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.applyLanguage();
    this.addSettingTab(new QuickScreenshotSettingTab(this.app, this));
    if (Platform.isDesktopApp) {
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
      this.applyGlobalHotkeys(false);
    } else {
      this.addCommand({
        id: "import-image",
        name: this.t("command.importImage"),
        callback: () => {
          void this.importImageFlow();
        },
      });
    }
  }

  onunload(): void {
    try {
      removeMobileOverlays();
    } catch {
      // Ignore cleanup errors during unload.
    }
    try {
      this.releaseHotkeys();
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
    const obsidianLanguage = requireApiVersion("1.8.7") ? getLanguage() : "en";
    const language = resolveLanguage(this.settings.uiLanguage, obsidianLanguage);
    this.translator = createTranslator(language);
  }

  async loadSettings(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  applyGlobalHotkeys(announce: boolean): void {
    if (!Platform.isDesktopApp) {
      this.releaseHotkeys();
      return;
    }
    const desired: HotkeyBinding[] = [];
    if (this.settings.globalHotkeyEnabled) {
      const keepVisible = this.settings.globalHotkey.trim();
      const hideObsidian = this.settings.globalHotkeyHide.trim();
      if (keepVisible) {
        desired.push({ accelerator: keepVisible, hideObsidian: false });
      }
      if (hideObsidian) {
        desired.push({ accelerator: hideObsidian, hideObsidian: true });
      }
    }
    const unchanged =
      desired.length === this.registeredHotkeys.length &&
      desired.every(
        (binding, index) =>
          this.registeredHotkeys[index].accelerator === binding.accelerator &&
          this.registeredHotkeys[index].hideObsidian === binding.hideObsidian,
      );
    if (unchanged) {
      return;
    }

    this.releaseHotkeys();
    if (desired.length === 0) {
      return;
    }
    const remote = getElectronRemote();
    if (!remote) {
      if (announce) {
        new Notice(this.t("notice.electronUnavailable"), 8000);
      }
      return;
    }

    const registered: HotkeyBinding[] = [];
    for (const binding of desired) {
      let success = false;
      try {
        success = remote.globalShortcut.register(binding.accelerator, () => {
          void this.captureFlow(binding.hideObsidian);
        });
      } catch {
        success = false;
      }
      if (success) {
        registered.push(binding);
      } else if (announce) {
        new Notice(this.t("notice.hotkeyFailed", { accelerator: binding.accelerator }), 8000);
      }
    }
    this.registeredHotkeys = registered;
  }

  private releaseHotkeys(): void {
    const bindings = this.registeredHotkeys;
    this.registeredHotkeys = [];
    if (bindings.length === 0) {
      return;
    }
    const remote = getElectronRemote();
    if (!remote) {
      return;
    }
    for (const binding of bindings) {
      try {
        remote.globalShortcut.unregister(binding.accelerator);
      } catch {
        // Shortcut may have been unregistered externally.
      }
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

  private buildOverlayPayload(
    dataUrl: string,
    fallbackMime: string,
    imageWidth: number,
    imageHeight: number,
  ): OverlayPayload {
    const parsed = parseDataUrl(dataUrl);
    const obsidianLanguage = requireApiVersion("1.8.7") ? getLanguage() : "en";
    const language = resolveLanguage(this.settings.uiLanguage, obsidianLanguage);
    return {
      base64: parsed.base64,
      mime: parsed.mime || fallbackMime,
      imageWidth,
      imageHeight,
      language,
      defaultAction: this.settings.defaultAction,
      format: this.settings.imageFormat,
      quality: this.settings.imageQuality,
      color: this.settings.annotColor,
      width: this.settings.annotWidth,
    };
  }

  async captureFlow(hideObsidian: boolean): Promise<void> {
    if (this.capturing) {
      new Notice(this.t("notice.busy"));
      return;
    }
    if (!Platform.isDesktopApp) {
      new Notice(this.t("notice.electronUnavailable"), 8000);
      return;
    }
    if (!getElectronRemote()) {
      new Notice(this.t("notice.electronUnavailable"), 8000);
      return;
    }
    if (getProcessPlatform() === "darwin") {
      const status = getScreenPermissionStatus();
      if (status === "denied" || status === "restricted") {
        new PermissionModal(this.app, this).open();
        return;
      }
    }

    this.capturing = true;
    try {
      const session = await captureDisplay({
        hideObsidianWindows: hideObsidian,
        delayMs: this.settings.captureDelayMs,
      });
      this.captureSession = session;

      let result: OverlayResult | null = null;
      try {
        result = await showOverlayWindow(
          session.display.bounds,
          this.buildOverlayPayload(session.dataUrl, session.mime, session.imageWidth, session.imageHeight),
          {
          onCreated: (win) => {
            this.overlayWindow = win;
          },
          onClosed: () => {
            if (this.overlayWindow && this.overlayWindow.isDestroyed()) {
              this.overlayWindow = null;
            }
          },
          },
        );
      } finally {
        this.restoreCaptureSession();
      }

      await this.handleOverlayResult(result);
    } catch (error) {
      if (error instanceof CaptureError) {
        if (error.code === "capture-empty" && getProcessPlatform() === "darwin") {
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

  async importImageFlow(): Promise<void> {
    if (this.capturing) {
      new Notice(this.t("notice.busy"));
      return;
    }
    if (!Platform.isMobileApp) {
      new Notice(this.t("notice.electronUnavailable"), 8000);
      return;
    }
    this.capturing = true;
    try {
      const file = await pickImageFile();
      if (!file) {
        return;
      }
      const image = await readImportedImage(file);
      const payload: OverlayPayload = {
        ...this.buildOverlayPayload(image.dataUrl, image.mime, image.width, image.height),
        initialSelection: "full",
        showReselect: true,
        touch: true,
      };
      const result = await showMobileOverlay(payload);
      await this.handleOverlayResult(result);
    } catch (error) {
      if (error instanceof ImageImportError) {
        if (error.code === "not-an-image") {
          new Notice(this.t("notice.importNotImage"), 8000);
        } else {
          new Notice(this.t("notice.importFailed", { reason: error.code }), 8000);
        }
      } else {
        new Notice(
          this.t("notice.importFailed", { reason: error instanceof Error ? error.message : String(error) }),
          8000,
        );
      }
    } finally {
      this.capturing = false;
    }
  }

  private async handleOverlayResult(result: OverlayResult | null): Promise<void> {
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
