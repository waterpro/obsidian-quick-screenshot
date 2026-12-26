# Quick Screenshot

English | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Quick Screenshot is a lightweight Obsidian desktop plugin for taking screenshots with a global hotkey. Press the hotkey from any application, select a region on the screen, optionally annotate it, then insert it into the current note, save it, or copy it to the clipboard.

## Features

- **Two global hotkeys** — configurable, and they work while Obsidian is in the background. One keeps Obsidian visible (`Alt+Shift+S` by default); the other hides Obsidian windows before capturing (`Alt+Shift+H` by default). You can also bind the Obsidian commands in Settings → Hotkeys.
- **Any window** — capture the display under the cursor, including Obsidian itself or the windows behind it when using the hide-Obsidian hotkey. The full-screen frame opens on top of other applications.
- **Region selection** — drag to select, move the selection, resize with handles, or select again. Multi-monitor setups are supported (the display under the cursor is captured).
- **Annotation** — rectangle, ellipse, arrow, pen, text and mosaic; color palette and line width; undo, redo and clear. A toolbar at the top center of the screen shows every tool, highlights the active one, and each tool has its own cursor.
- **Flexible output** — insert into the active Markdown note, save only, or copy to the clipboard. The default action runs when you press Enter.
- **Configurable storage** — follow Obsidian's attachment settings, use a custom folder inside the vault, or save to an absolute system folder. File name pattern, image format (PNG / JPEG / WebP), quality and embed link format are configurable.
- **Bilingual UI** — English and Chinese, following Obsidian's interface language by default.
- **Local and private** — no network access or telemetry.

## Requirements

- Obsidian desktop **1.5.7** or newer (Windows, macOS, or Linux).
- macOS requires Screen Recording permission for Obsidian (see [Platform notes](#platform-notes)).

## Installation

### Manual installation

1. Download or build `main.js`, `manifest.json` and `styles.css`.
2. Create a folder named `quick-screenshot` inside your vault's `.obsidian/plugins/` folder.
3. Copy the three files into that folder.
4. Restart Obsidian, then enable **Quick Screenshot** in Settings → Community plugins.

### Build from source

```bash
git clone https://github.com/waterpro/obsidian-quick-screenshot.git
cd obsidian-quick-screenshot
npm install
npm run build
```

Copy `main.js`, `manifest.json` and `styles.css` to your vault as described above. `npm test` runs the unit tests.

## Usage

1. Press a global hotkey (`Alt+Shift+S` keeps Obsidian visible; `Alt+Shift+H` hides Obsidian windows first) or run the command **Quick Screenshot: Take screenshot** from the command palette.
2. The screen under the cursor is captured and shown in a selection window. Drag to choose a region.
3. Add annotations if needed, then press **Enter** to run the default action (insert into the active note by default).

### Selection and annotation shortcuts

| Key | Action |
| --- | --- |
| `Enter` | Finish and run the default action |
| `Ctrl/Cmd+C` | Copy the result to the clipboard |
| `Ctrl/Cmd+S` | Save the result |
| `Ctrl/Cmd+Z` | Undo annotation |
| `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` | Redo annotation |
| `R` / `O` / `A` / `P` / `T` / `M` | Rectangle / Ellipse / Arrow / Pen / Text / Mosaic |
| `Delete` / `Backspace` | Clear the selected region (when there are no annotations) |
| `Esc` or right-click | Cancel capture (or cancel text editing) |

You can also drag inside the selection to move it, drag the handles to resize it, and click outside the selection to select a new region. Dropping a new selection is only possible while there are no annotations; clear annotations first.

Text annotations: press `Enter` to commit, `Shift+Enter` for a new line, `Esc` to cancel.

The annotation toolbar sits at the top center of the capture window. All tool icons are shown, the active tool is highlighted, and the cursor changes to that tool's pointer. Tool buttons and tool shortcuts also work before you drag out a region.

### Commands

Open Settings → Hotkeys to assign regular Obsidian hotkeys to:

- **Take screenshot**
- **Take screenshot (hide Obsidian first)** — hides all Obsidian windows before capturing, so the screenshot shows what is behind them.

The two plugin-level global hotkeys are independent from Obsidian's command hotkeys: the first defaults to `Alt+Shift+S` and keeps Obsidian visible, the second defaults to `Alt+Shift+H` and hides Obsidian windows first. Both can be changed or cleared in the plugin settings.

### Output behavior

- **Default action: Insert into active note** — saves the image and inserts an embed link at the cursor of the active Markdown editor.
  - If the save destination is a **system folder** (outside the vault), the image cannot be embedded. The screenshot is saved and copied to the clipboard, and a notice explains this.
  - If there is **no active Markdown note** (or no active Markdown view), the screenshot is saved when possible and copied to the clipboard, with a notice.
- **Save only** — saves the image to the configured storage location.
- **Copy to clipboard** — copies the image as PNG to the system clipboard.
- If saving fails, the screenshot is copied to the clipboard and an error notice is shown.

Saved files get a unique name so existing files are never overwritten. The default file name pattern is `Screenshot-YYYYMMDD-HHmmss`; supported tokens are `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`. Illegal file name characters are replaced automatically.

### Settings

| Setting | Default | Notes |
| --- | --- | --- |
| Enable global hotkeys | On | Register both plugin-level global hotkeys |
| Shortcut — keep Obsidian visible | `Alt+Shift+S` | Electron accelerator syntax; keeps Obsidian windows visible; applies immediately |
| Shortcut — hide Obsidian | `Alt+Shift+H` | Electron accelerator syntax; hides Obsidian windows before capture; applies immediately |
| Capture delay | 0 ms | Wait before capture (0–5000 ms, step 50 ms); 0 captures immediately |
| Default action | Insert into active note | Insert / Save only / Copy to clipboard |
| Save location | Follow Obsidian attachment settings | Uses Obsidian's attachment folder and unique naming |
| Custom vault folder | `Screenshots` | Relative to the vault root; used with "Custom vault folder" mode |
| System folder | empty | Absolute path (supports `~`); required for "System folder" mode |
| File name pattern | `Screenshot-YYYYMMDD-HHmmss` | Supports `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss` |
| Image format | PNG | PNG, JPEG, WebP; clipboard output is always PNG |
| Image quality | 90 | Applies to JPEG/WebP (10–100) |
| Link format | Wiki link | `![[...]]` or `![...](...)` for insertion |
| Annotation color | `#ff3b30` | Color for new annotations |
| Line width | 4 | Width for new annotations (1–12) |
| Language | Follow Obsidian | English / Chinese |

## Platform notes

- **Windows**: works out of the box.
- **macOS**: the first capture asks for Screen Recording permission. After granting it in System Settings → Privacy & Security → Screen & System Audio Recording, restart Obsidian. The capture window appears on all Spaces including full-screen applications.
- **Linux**: X11 sessions are supported. Wayland compositors may restrict screen capture or global shortcut registration depending on the desktop environment and portal support.
- The hotkey must be a valid Electron accelerator and must not be intercepted by the operating system or another application. If registration fails, a notice is shown; choose another combination.

## Limitations

- Captures the display under the cursor and then lets you select a region; there is no per-window picker or scrolling capture.
- Images saved outside the vault (system folder) cannot be embedded into notes.

## Privacy

- Screenshots are captured only when you press a hotkey or run a command. The plugin does not record the screen in the background.
- Images are processed locally and are written only to the destination you select: Obsidian's attachment folder, a folder inside the vault, a system folder you configure, or the system clipboard.
- Saving to a **system folder** writes outside the vault to the exact absolute path you configure. The plugin writes only the screenshot file there and checks that its chosen file name does not already exist; it does not read or list other files.
- The plugin makes no network requests, sends no telemetry, and does not read the clipboard. Clipboard access is write-only (copying a screenshot).
- The capture overlay runs with JavaScript Node.js integration disabled, context isolation enabled, and a restrictive Content Security Policy.
- The plugin's settings are stored by Obsidian in the vault's plugin `data.json`.
- On macOS, Obsidian needs Screen Recording permission for capture to work.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). In short:

```bash
npm install
npm test
npm run typecheck
npm run build
```

`src/main.ts` is the plugin entry point. Annotation rendering lives in `src/annotation/`, the selection UI in `src/overlay/`, output handling in `src/output/`, and Electron/remote capture helpers in `src/electron.ts` and `src/capture.ts`.

## License

MIT — see [LICENSE](LICENSE).
