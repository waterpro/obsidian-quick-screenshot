import type { UiLanguageSetting } from "./settings-data";

export type PluginLanguage = "zh" | "en";

const en = {
  "command.capture": "Take screenshot",
  "command.captureHide": "Take screenshot (hide Obsidian first)",
  "notice.electronUnavailable":
    "Quick Screenshot needs the Electron capture APIs provided by Obsidian desktop.",
  "notice.busy": "A screenshot is already in progress.",
  "notice.captureFailed": "Screenshot failed: {reason}",
  "notice.exportFailed": "Could not export the screenshot: {reason}",
  "notice.hotkeyFailed":
    'Could not register the global hotkey "{accelerator}". It may be used by another application.',
  "notice.copied": "Screenshot copied to clipboard.",
  "notice.saved": "Screenshot saved to {path}.",
  "notice.inserted": "Screenshot inserted into {note}.",
  "notice.noActiveNote":
    "No active Markdown note. The screenshot was saved and copied to the clipboard.",
  "notice.systemFolderNotEmbedded":
    "Saved to {path} and copied to the clipboard. Images outside the vault cannot be embedded in notes.",
  "notice.saveFailed": "Could not save the screenshot: {reason}",
  "notice.insertFailed": "Could not insert the screenshot: {reason}",
  "notice.clipboardFailed": "Could not copy the screenshot: {reason}",
  "notice.invalidVaultFolder":
    "The custom vault folder must be a relative path inside the vault (no leading /, drive letter, or ..).",
  "modal.permissionTitle": "Screen Recording permission required",
  "modal.permissionBody":
    "macOS requires Screen Recording permission to capture the screen. Open System Settings → Privacy & Security → Screen Recording, enable Obsidian, and restart Obsidian if the permission does not take effect immediately.",
  "modal.permissionOpen": "Open System Settings",
  "modal.permissionClose": "Close",
  "settings.trigger": "Capture",
  "settings.globalHotkeyEnabled": "Global hotkeys",
  "settings.globalHotkeyEnabledDesc":
    "Register two system-wide shortcuts that also work while Obsidian is running in the background.",
  "settings.globalHotkeyShow": "Shortcut — keep Obsidian visible",
  "settings.globalHotkeyShowDesc":
    "Electron accelerator syntax, for example Alt+Shift+S. Takes a screenshot with Obsidian windows still visible. Leave empty to disable this shortcut.",
  "settings.globalHotkeyHide": "Shortcut — hide Obsidian",
  "settings.globalHotkeyHideDesc":
    "Electron accelerator syntax, for example Alt+Shift+H. Temporarily hides Obsidian windows so the windows behind them can be captured. Leave empty to disable this shortcut.",
  "settings.captureDelay": "Capture delay",
  "settings.captureDelayDesc":
    "Wait this long (in milliseconds) before capturing the screen. 0 captures immediately and is the default.",
  "settings.output": "Output",
  "settings.defaultAction": "Default action",
  "settings.defaultActionDesc": "What happens when you confirm a screenshot with Enter.",
  "settings.actionInsert": "Save and insert into note",
  "settings.actionSave": "Save only",
  "settings.actionCopy": "Copy to clipboard",
  "settings.saveMode": "Save destination",
  "settings.saveModeDesc": "Where screenshot files are written.",
  "settings.saveModeObsidian": "Follow Obsidian attachment settings",
  "settings.saveModeVault": "Custom folder in vault",
  "settings.saveModeSystem": "System folder (save/copy only)",
  "settings.vaultFolder": "Vault folder",
  "settings.vaultFolderDesc":
    "Vault-relative folder, created automatically. Leave empty for the vault root.",
  "settings.systemFolder": "System folder",
  "settings.systemFolderDesc":
    "Absolute path or ~ path. Images outside the vault cannot be embedded, so insert falls back to save + copy.",
  "settings.filenamePattern": "File name pattern",
  "settings.filenamePatternDesc": "Tokens: YYYY MM DD HH mm ss.",
  "settings.imageFormat": "Image format",
  "settings.imageFormatDesc": "PNG is lossless; JPEG and WebP are smaller.",
  "settings.formatPng": "PNG",
  "settings.formatJpeg": "JPEG",
  "settings.formatWebp": "WebP",
  "settings.imageQuality": "Image quality",
  "settings.imageQualityDesc": "Quality for JPEG and WebP (10–100).",
  "settings.linkFormat": "Embed link format",
  "settings.linkFormatDesc": "How the saved image is linked in a note.",
  "settings.linkWiki": "Wiki link: ![[...]]",
  "settings.linkMarkdown": "Markdown: ![...](...)",
  "settings.annotation": "Annotation",
  "settings.annotColor": "Default color",
  "settings.annotColorDesc":
    "Color used for new rectangles, ellipses, arrows, pen strokes, and text.",
  "settings.annotWidth": "Default line width",
  "settings.annotWidthDesc": "Line width in pixels (1–12).",
  "settings.interface": "Interface",
  "settings.uiLanguage": "Language",
  "settings.uiLanguageDesc":
    "Language of the settings page, notices, and the screenshot toolbar.",
  "settings.uiAuto": "Follow Obsidian",
  "settings.uiZh": "中文",
  "settings.uiEn": "English",
} as const;

export type MessageKey = keyof typeof en;

const zh: Record<MessageKey, string> = {
  "command.capture": "截屏",
  "command.captureHide": "截屏（先隐藏 Obsidian，截取其他窗口）",
  "notice.electronUnavailable": "Quick Screenshot 需要 Obsidian 桌面端提供的 Electron 截屏接口。",
  "notice.busy": "已有一次截图流程正在进行。",
  "notice.captureFailed": "截图失败：{reason}",
  "notice.exportFailed": "截图导出失败：{reason}",
  "notice.hotkeyFailed": "无法注册全局快捷键“{accelerator}”，可能已被其他应用占用。",
  "notice.copied": "截图已复制到剪贴板。",
  "notice.saved": "截图已保存到 {path}。",
  "notice.inserted": "截图已插入到《{note}》。",
  "notice.noActiveNote": "未找到活动的 Markdown 笔记，截图已保存并复制到剪贴板。",
  "notice.systemFolderNotEmbedded":
    "已保存到 {path} 并复制到剪贴板；系统目录中的图片无法嵌入笔记。",
  "notice.saveFailed": "保存截图失败：{reason}",
  "notice.insertFailed": "插入截图失败：{reason}",
  "notice.clipboardFailed": "复制截图到剪贴板失败：{reason}",
  "notice.invalidVaultFolder": "自定义库内目录必须是库内相对路径（不能以 / 开头，不能含盘符或 ..）。",
  "modal.permissionTitle": "需要“屏幕录制”权限",
  "modal.permissionBody":
    "macOS 需要“屏幕录制”权限才能截屏。请打开 系统设置 → 隐私与安全性 → 屏幕录制，启用 Obsidian；如果权限没有立即生效，请重启 Obsidian。",
  "modal.permissionOpen": "打开系统设置",
  "modal.permissionClose": "关闭",
  "settings.trigger": "触发方式",
  "settings.globalHotkeyEnabled": "全局快捷键",
  "settings.globalHotkeyEnabledDesc": "注册两个系统级快捷键，Obsidian 在后台运行时也可触发。",
  "settings.globalHotkeyShow": "快捷键（保留 Obsidian 窗口）",
  "settings.globalHotkeyShowDesc":
    "使用 Electron accelerator 格式，例如 Alt+Shift+S。截图时保持 Obsidian 窗口可见；留空则禁用此快捷键。",
  "settings.globalHotkeyHide": "快捷键（隐藏 Obsidian 窗口）",
  "settings.globalHotkeyHideDesc":
    "使用 Electron accelerator 格式，例如 Alt+Shift+H。截图前临时隐藏 Obsidian 窗口，以便截取被遮挡的其他窗口；留空则禁用此快捷键。",
  "settings.captureDelay": "截图延迟",
  "settings.captureDelayDesc": "截屏前等待的时间（毫秒）。0 表示立即截图，也是默认值。",
  "settings.output": "输出",
  "settings.defaultAction": "默认动作",
  "settings.defaultActionDesc": "按 Enter 确认截图时执行的动作。",
  "settings.actionInsert": "保存并插入笔记",
  "settings.actionSave": "仅保存",
  "settings.actionCopy": "复制到剪贴板",
  "settings.saveMode": "保存位置",
  "settings.saveModeDesc": "截图文件的写入位置。",
  "settings.saveModeObsidian": "跟随 Obsidian 附件设置",
  "settings.saveModeVault": "库内自定义文件夹",
  "settings.saveModeSystem": "系统文件夹（仅保存/复制）",
  "settings.vaultFolder": "库内文件夹",
  "settings.vaultFolderDesc": "库内相对路径，会自动创建；留空表示库根目录。",
  "settings.systemFolder": "系统文件夹",
  "settings.systemFolderDesc":
    "绝对路径或以 ~ 开头。库外图片无法嵌入笔记，因此“插入”会退化为保存并复制。",
  "settings.filenamePattern": "文件名模板",
  "settings.filenamePatternDesc": "可用变量：YYYY MM DD HH mm ss。",
  "settings.imageFormat": "图片格式",
  "settings.imageFormatDesc": "PNG 无损；JPEG 和 WebP 体积更小。",
  "settings.formatPng": "PNG",
  "settings.formatJpeg": "JPEG",
  "settings.formatWebp": "WebP",
  "settings.imageQuality": "图片质量",
  "settings.imageQualityDesc": "JPEG 和 WebP 的质量（10–100）。",
  "settings.linkFormat": "嵌入链接格式",
  "settings.linkFormatDesc": "保存后的图片在笔记中的链接写法。",
  "settings.linkWiki": "Wiki 链接：![[...]]",
  "settings.linkMarkdown": "Markdown：![...](...)",
  "settings.annotation": "标注",
  "settings.annotColor": "默认颜色",
  "settings.annotColorDesc": "新建矩形、椭圆、箭头、画笔和文字时使用的颜色。",
  "settings.annotWidth": "默认线宽",
  "settings.annotWidthDesc": "线条宽度（像素，1–12）。",
  "settings.interface": "界面",
  "settings.uiLanguage": "语言",
  "settings.uiLanguageDesc": "设置页、提示和截图工具栏使用的语言。",
  "settings.uiAuto": "跟随 Obsidian",
  "settings.uiZh": "中文",
  "settings.uiEn": "English",
};

export function resolveLanguage(setting: UiLanguageSetting, obsidianLanguage: string): PluginLanguage {
  if (setting === "zh" || setting === "en") {
    return setting;
  }
  return obsidianLanguage.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export type Translator = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function createTranslator(language: PluginLanguage): Translator {
  const dictionary: Record<MessageKey, string> = language === "zh" ? zh : en;
  return (key, vars) => {
    let text = dictionary[key] ?? en[key] ?? key;
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.split(`{${name}}`).join(String(value));
      }
    }
    return text;
  };
}
