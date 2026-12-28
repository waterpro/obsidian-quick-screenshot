# Changelog

## 0.3.0 — 2026-12-28

- Added automatic device detection (computer, phone or tablet) and a settings page that adapts to the current device.
- Added mobile support (`isDesktopOnly` is now `false`): take a screenshot with the device's own screenshot feature, run **Import screenshot from device**, pick the image, annotate it, then insert it into the current note, save it, or copy it.
- Mobile entry points are entirely opt-in. The plugin adds a single import command and does not assign a default hotkey; users can add it to the editor toolbar, the pull-down command, or an external-keyboard hotkey in Obsidian's own settings.
- The selection/annotation overlay now runs inside an iframe on mobile, preselects the whole image, provides a reselect button, uses touch-friendly toolbar/handles/text input, and supports touch-safe selection handles.
- Node.js modules and Electron APIs are only loaded on desktop (Node `fs`/`os`/`path` are lazily required), so the same bundle loads on mobile; mobile screenshots are saved only inside the vault (the system folder destination falls back to Obsidian's attachment settings).
- Updated English/Chinese documentation and added unit tests for device detection and image utilities.

## 0.2.1 — 2026-12-26

- Privacy and security review fixes: the clipboard fallback now decodes the image locally instead of using `fetch`; the capture toolbar no longer uses `innerHTML`; the capture window has a restrictive Content Security Policy; regular expressions no longer contain raw control characters.
- Guarded the Obsidian 1.8.7 `getLanguage` API with `requireApiVersion` so the minimum supported version remains 1.5.7.
- Expanded the privacy and data-handling disclosures in both READMEs.

## 0.2.0 — 2026-12-26

- Replaced the "Hide Obsidian before capture" setting with a second global hotkey.
- The two global hotkeys default to `Alt+Shift+S` (keep Obsidian visible) and `Alt+Shift+H` (hide Obsidian windows before capture); both are configurable.
- Added a persistent toolbar at the top center of the capture window with all annotation tool icons and active-tool highlighting.
- Each annotation tool now shows its own cursor while active.
- Tool selection now works before selecting a region.
- Capture delay defaults to 0 ms and is adjustable from 0–5000 ms in 50 ms steps.
- Fixed the capture toolbar missing its styling class.

## 0.1.0 — 2026-12-26

Initial release.

- Global hotkey (configurable, enabled by default with `Alt+Shift+S`).
- Obsidian commands for quick capture and capture with Obsidian windows hidden.
- Full-screen frame of the display under the cursor, with region selection, move and resize.
- Annotation tools: rectangle, ellipse, arrow, pen, text, mosaic; color and width controls; undo, redo and clear.
- Insert the screenshot into the active Markdown note, save it only, or copy it to the clipboard.
- Save destinations: follow Obsidian attachment settings, custom vault folder, or system folder.
- File name pattern, image format (PNG / JPEG / WebP), quality and embed link format settings.
- macOS screen recording permission flow; English and Chinese interface.
- Unit tests for geometry, file naming, settings normalization, annotation history and embed links.
