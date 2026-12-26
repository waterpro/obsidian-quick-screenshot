import esbuild from "esbuild";
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import process from "node:process";

const prod = process.argv[2] === "production";
const overlayFiles = [
  "src/overlay/picker-entry.ts",
  "src/overlay/picker.css",
  "src/overlay/picker.html",
  "src/overlay/i18n.ts",
  "src/annotation/model.ts",
  "src/annotation/render.ts",
  "src/utils/coords.ts",
];

/** Bundles the sandboxed overlay page and returns the complete HTML document. */
async function buildOverlayPage() {
  const result = await esbuild.build({
    entryPoints: [path.resolve("src/overlay/picker-entry.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "chrome100",
    minify: prod,
    write: false,
    logLevel: "silent",
  });
  const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const css = fs.readFileSync("src/overlay/picker.css", "utf8");
  const html = fs.readFileSync("src/overlay/picker.html", "utf8");
  return html
    .replace("/*__QS_CSS__*/", () => css)
    .replace("/*__QS_JS__*/", () => js);
}

const inlineOverlayPlugin = {
  name: "inline-overlay",
  setup(build) {
    build.onResolve({ filter: /^virtual:overlay-page$/ }, () => ({
      path: "overlay-page",
      namespace: "overlay",
    }));
    build.onLoad({ filter: /.*/, namespace: "overlay" }, async () => {
      const page = await buildOverlayPage();
      return {
        contents: `export const PICKER_PAGE = ${JSON.stringify(page)};`,
        loader: "js",
        watchFiles: overlayFiles.map((f) => path.resolve(f)),
      };
    });
  },
};

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@electron/remote",
    "@codemirror/*",
    "@lezer/*",
    ...builtinModules,
    ...builtinModules.map((name) => `node:${name}`),
  ],
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  minify: prod,
  outfile: "main.js",
  plugins: [inlineOverlayPlugin],
});

if (prod) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
  console.log("Watching src/ (Ctrl+C to stop)...");
}
