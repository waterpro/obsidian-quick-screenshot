import { Notice, PluginSettingTab, Setting, type App } from "obsidian";
import type QuickScreenshotPlugin from "./main";
import { validateVaultFolder } from "./utils/paths";
import type {
  DefaultAction,
  ImageFormat,
  LinkFormat,
  SaveMode,
  UiLanguageSetting,
} from "./settings-data";

export class QuickScreenshotSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: QuickScreenshotPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    const t = this.plugin.t.bind(this.plugin);
    const settings = this.plugin.settings;

    containerEl.empty();
    containerEl.addClass("quick-screenshot-settings");

    new Setting(containerEl).setName(t("settings.trigger")).setHeading();

    new Setting(containerEl)
      .setName(t("settings.globalHotkeyEnabled"))
      .setDesc(t("settings.globalHotkeyEnabledDesc"))
      .addToggle((toggle) =>
        toggle.setValue(settings.globalHotkeyEnabled).onChange(async (value) => {
          settings.globalHotkeyEnabled = value;
          await this.plugin.saveSettings();
          this.plugin.applyGlobalHotkeys(true);
        }),
      );

    new Setting(containerEl)
      .setName(t("settings.globalHotkeyShow"))
      .setDesc(t("settings.globalHotkeyShowDesc"))
      .addText((text) => {
        text.setPlaceholder("Alt+Shift+S").setValue(settings.globalHotkey);
        text.onChange(async (value) => {
          settings.globalHotkey = value.trim();
          await this.plugin.saveSettings();
        });
        text.inputEl.addEventListener("blur", () => {
          this.plugin.applyGlobalHotkeys(true);
        });
      });

    new Setting(containerEl)
      .setName(t("settings.globalHotkeyHide"))
      .setDesc(t("settings.globalHotkeyHideDesc"))
      .addText((text) => {
        text.setPlaceholder("Alt+Shift+H").setValue(settings.globalHotkeyHide);
        text.onChange(async (value) => {
          settings.globalHotkeyHide = value.trim();
          await this.plugin.saveSettings();
        });
        text.inputEl.addEventListener("blur", () => {
          this.plugin.applyGlobalHotkeys(true);
        });
      });

    new Setting(containerEl)
      .setName(t("settings.captureDelay"))
      .setDesc(t("settings.captureDelayDesc"))
      .addSlider((slider) =>
        slider
          .setLimits(0, 5000, 50)
          .setValue(settings.captureDelayMs)
          .setDynamicTooltip()
          .onChange(async (value) => {
            settings.captureDelayMs = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl).setName(t("settings.output")).setHeading();

    new Setting(containerEl)
      .setName(t("settings.defaultAction"))
      .setDesc(t("settings.defaultActionDesc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("insert", t("settings.actionInsert"))
          .addOption("save", t("settings.actionSave"))
          .addOption("clipboard", t("settings.actionCopy"))
          .setValue(settings.defaultAction)
          .onChange(async (value) => {
            settings.defaultAction = value as DefaultAction;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName(t("settings.saveMode"))
      .setDesc(t("settings.saveModeDesc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("obsidian-attachment", t("settings.saveModeObsidian"))
          .addOption("vault-folder", t("settings.saveModeVault"))
          .addOption("system-folder", t("settings.saveModeSystem"))
          .setValue(settings.saveMode)
          .onChange(async (value) => {
            settings.saveMode = value as SaveMode;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName(t("settings.vaultFolder"))
      .setDesc(t("settings.vaultFolderDesc"))
      .addText((text) => {
        text.setPlaceholder("Screenshots").setValue(settings.vaultFolder);
        text.onChange(async (value) => {
          const trimmed = value.trim();
          if (trimmed.length > 0 && !validateVaultFolder(trimmed).ok) {
            new Notice(t("notice.invalidVaultFolder"), 6000);
            return;
          }
          settings.vaultFolder = trimmed;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(t("settings.systemFolder"))
      .setDesc(t("settings.systemFolderDesc"))
      .addText((text) => {
        text.setPlaceholder("D:\\Screenshots or ~/Pictures/Screenshots").setValue(settings.systemFolder);
        text.onChange(async (value) => {
          settings.systemFolder = value.trim();
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(t("settings.filenamePattern"))
      .setDesc(t("settings.filenamePatternDesc"))
      .addText((text) => {
        text.setPlaceholder("Screenshot-YYYYMMDD-HHmmss").setValue(settings.filenamePattern);
        text.onChange(async (value) => {
          settings.filenamePattern = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(t("settings.imageFormat"))
      .setDesc(t("settings.imageFormatDesc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("png", t("settings.formatPng"))
          .addOption("jpeg", t("settings.formatJpeg"))
          .addOption("webp", t("settings.formatWebp"))
          .setValue(settings.imageFormat)
          .onChange(async (value) => {
            settings.imageFormat = value as ImageFormat;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName(t("settings.imageQuality"))
      .setDesc(t("settings.imageQualityDesc"))
      .addSlider((slider) =>
        slider
          .setLimits(10, 100, 1)
          .setValue(settings.imageQuality)
          .setDynamicTooltip()
          .onChange(async (value) => {
            settings.imageQuality = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName(t("settings.linkFormat"))
      .setDesc(t("settings.linkFormatDesc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("wiki", t("settings.linkWiki"))
          .addOption("markdown", t("settings.linkMarkdown"))
          .setValue(settings.linkFormat)
          .onChange(async (value) => {
            settings.linkFormat = value as LinkFormat;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl).setName(t("settings.annotation")).setHeading();

    new Setting(containerEl)
      .setName(t("settings.annotColor"))
      .setDesc(t("settings.annotColorDesc"))
      .addColorPicker((picker) =>
        picker.setValue(settings.annotColor).onChange(async (value) => {
          if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
            return;
          }
          settings.annotColor = value.toLowerCase();
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName(t("settings.annotWidth"))
      .setDesc(t("settings.annotWidthDesc"))
      .addSlider((slider) =>
        slider
          .setLimits(1, 12, 1)
          .setValue(settings.annotWidth)
          .setDynamicTooltip()
          .onChange(async (value) => {
            settings.annotWidth = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl).setName(t("settings.interface")).setHeading();

    new Setting(containerEl)
      .setName(t("settings.uiLanguage"))
      .setDesc(t("settings.uiLanguageDesc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("auto", t("settings.uiAuto"))
          .addOption("zh", t("settings.uiZh"))
          .addOption("en", t("settings.uiEn"))
          .setValue(settings.uiLanguage)
          .onChange(async (value) => {
            settings.uiLanguage = value as UiLanguageSetting;
            await this.plugin.saveSettings();
            this.plugin.applyLanguage();
            this.display();
          }),
      );
  }
}
