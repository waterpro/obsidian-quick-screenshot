# Contributing

Thanks for improving Quick Screenshot.

## Development

Requirements: Node.js 20+ (22 recommended) and npm.

```bash
npm install
npm test
npm run build
```

`npm run build` type-checks the project and writes `main.js` (the plugin bundle, including the inlined overlay page). `npm run dev` rebuilds on change.

## Project layout

- `src/main.ts` — plugin lifecycle, commands, global hotkey, capture flow.
- `src/electron.ts` — typed access to Electron's remote APIs exposed by Obsidian.
- `src/capture.ts` — screen capture and Obsidian window hiding/restoration.
- `src/overlay-window.ts` — creates the full-display selection window.
- `src/overlay/` — selection and annotation UI (HTML/CSS/TS).
- `src/annotation/` — annotation model, history and canvas renderer.
- `src/output/` — saving, clipboard copy and note insertion.
- `src/settings.ts` — settings tab; `src/settings-data.ts` — settings schema/defaults.
- `tests/` — Vitest unit tests.

## Guidelines

- Keep the plugin lightweight: avoid adding runtime dependencies to the shipped bundle.
- Pure logic (geometry, formatting, settings normalization) should stay testable without Obsidian and get unit tests.
- Do not introduce network requests or telemetry.
- Update `CHANGELOG.md` and `versions.json` when releasing a new version.
- Run `npm test` and `npm run build` before opening a pull request.
