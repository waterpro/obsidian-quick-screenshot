# Quick Screenshot

[English](README.md) | 简体中文

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Quick Screenshot 是一个轻量的 Obsidian 桌面端截图插件。在任意应用中按全局快捷键即可截屏，框选区域、按需涂鸦标注，然后插入当前笔记、保存到文件或复制到剪贴板。

## 功能

- **两个全局快捷键** — 可自定义，Obsidian 在后台时也可使用。一个保留 Obsidian 窗口（默认 `Alt+Shift+S`），另一个在截图前隐藏 Obsidian 窗口（默认 `Alt+Shift+H`）；也可在 Obsidian 的“快捷键”设置中为命令绑定快捷键。
- **跨应用截图** — 截取鼠标所在显示器，包括 Obsidian 自身，或使用“隐藏 Obsidian”快捷键截取其后方的窗口；全屏截图框会置顶显示在其他应用之上。
- **区域选择** — 拖动框选、移动选区、拖动控制点调整大小或重新选择。支持多显示器（截取鼠标所在显示器）。
- **涂鸦标注** — 矩形、椭圆、箭头、画笔、文字、马赛克；颜色面板和线宽；撤销、重做、清空。截图页面顶部中央有工具栏显示全部工具并高亮当前工具，每个工具都有对应鼠标指针。
- **多种输出** — 插入活动 Markdown 笔记、仅保存、复制到剪贴板；按 Enter 执行默认动作。
- **可配置保存位置** — 跟随 Obsidian 附件设置、自定义库内目录或绝对路径的系统目录；可配置文件名模板、图片格式（PNG / JPEG / WebP）、质量、嵌入链接格式。
- **中文/英文界面** — 默认跟随 Obsidian 界面语言。
- **本地隐私** — 不联网、不收集数据。

## 环境要求

- Obsidian 桌面版 **1.5.7** 及以上（Windows、macOS、Linux）。
- macOS 需要给 Obsidian 授予“屏幕录制”权限（见[平台说明](#平台说明)）。

## 安装

### 手动安装

1. 准备 `main.js`、`manifest.json` 和 `styles.css` 三个文件。
2. 在库的 `.obsidian/plugins/` 目录下新建名为 `quick-screenshot` 的文件夹。
3. 将三个文件复制进去。
4. 重启 Obsidian，在“设置 → 第三方插件/社区插件”中启用 **Quick Screenshot**。

### 从源码构建

```bash
git clone https://github.com/waterpro/obsidian-quick-screenshot.git
cd obsidian-quick-screenshot
npm install
npm run build
```

然后按上面步骤把 `main.js`、`manifest.json`、`styles.css` 复制到库中。`npm test` 运行单元测试。

## 使用

1. 按全局快捷键（`Alt+Shift+S` 保留 Obsidian 窗口；`Alt+Shift+H` 先隐藏 Obsidian 窗口），或在命令面板运行 **Quick Screenshot: 截屏**（英文界面为 **Take screenshot**）。
2. 鼠标所在屏幕被截图并显示选区窗口，拖动选择区域。
3. 如需标注可先涂鸦，然后按 **Enter** 执行默认动作（默认插入当前笔记）。

### 选区与标注快捷键

| 按键 | 功能 |
| --- | --- |
| `Enter` | 完成并执行默认动作 |
| `Ctrl/Cmd+C` | 复制结果到剪贴板 |
| `Ctrl/Cmd+S` | 保存结果 |
| `Ctrl/Cmd+Z` | 撤销标注 |
| `Ctrl/Cmd+Shift+Z` 或 `Ctrl/Cmd+Y` | 重做标注 |
| `R` / `O` / `A` / `P` / `T` / `M` | 矩形 / 椭圆 / 箭头 / 画笔 / 文字 / 马赛克 |
| `Delete` / `Backspace` | 清空选区（仅在没有标注时） |
| `Esc` 或右键 | 取消截图（或取消文字编辑） |

在选区内拖动可移动选区，拖动控制点可调整大小，点击选区外可重新框选。存在标注时无法重新框选，需先清空标注。

文字标注：`Enter` 确认，`Shift+Enter` 换行，`Esc` 取消。

标注工具栏位于截图窗口顶部中央，显示所有工具图标并高亮当前工具，鼠标指针也会切换为对应工具的小指针。在框选区域之前也可以点击工具按钮或按工具快捷键。

### 命令

可在“设置 → 快捷键”中为两个 Obsidian 命令绑定快捷键：

- **截屏**（英文界面：Take screenshot）
- **截屏（先隐藏 Obsidian，截取其他窗口）**（英文界面：Take screenshot (hide Obsidian first)）— 截图前隐藏所有 Obsidian 窗口，以便截取其后方的窗口。

插件级的两个全局快捷键独立于 Obsidian 命令快捷键：第一个默认 `Alt+Shift+S` 并保留 Obsidian 窗口，第二个默认 `Alt+Shift+H` 并先隐藏 Obsidian 窗口。两者都可以在插件设置中修改或清空。

### 输出行为

- **默认动作：插入当前笔记** — 保存图片并在活动 Markdown 编辑器光标处插入嵌入链接。
  - 若保存位置是**系统目录**（库外），图片无法被插入笔记：会保存并复制到剪贴板，同时给出提示。
  - 若**没有活动 Markdown 笔记/编辑器**：能保存则保存，并复制到剪贴板，同时给出提示。
- **仅保存** — 保存到配置的位置。
- **复制到剪贴板** — 以 PNG 格式复制到系统剪贴板。
- 保存失败时会自动复制到剪贴板并显示错误提示。

文件名会自动去重，不会覆盖已有文件。默认文件名模板 `Screenshot-YYYYMMDD-HHmmss`，支持 `YYYY`、`MM`、`DD`、`HH`、`mm`、`ss`；非法字符会自动替换。

### 设置项

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| 启用全局快捷键 | 开 | 注册插件级的两个全局快捷键 |
| 快捷键（保留 Obsidian 窗口） | `Alt+Shift+S` | Electron 加速键格式；保持 Obsidian 窗口可见；修改后立即生效 |
| 快捷键（隐藏 Obsidian 窗口） | `Alt+Shift+H` | Electron 加速键格式；截图前隐藏 Obsidian 窗口；修改后立即生效 |
| 截图延迟 | 0 毫秒 | 截图前等待（0–5000 毫秒，步进 50 毫秒）；0 表示立即截图 |
| 默认动作 | 插入当前笔记 | 插入 / 仅保存 / 复制到剪贴板 |
| 保存位置 | 跟随 Obsidian 附件设置 | 使用 Obsidian 附件目录与唯一文件名 |
| 库内目录 | `Screenshots` | 相对库根目录；“自定义库内目录”模式使用 |
| 系统目录 | 空 | 绝对路径（支持 `~`）；“系统目录”模式必填 |
| 文件名模板 | `Screenshot-YYYYMMDD-HHmmss` | 支持 `YYYY`、`MM`、`DD`、`HH`、`mm`、`ss` |
| 图片格式 | PNG | PNG、JPEG、WebP；复制到剪贴板始终为 PNG |
| 图片质量 | 90 | 作用于 JPEG/WebP（10–100） |
| 链接格式 | Wiki 链接 | 插入时使用 `![[...]]` 或 `![...](...)` |
| 标注颜色 | `#ff3b30` | 新标注颜色 |
| 线宽 | 4 | 新标注线宽（1–12） |
| 语言 | 跟随 Obsidian | 英文 / 中文 |

## 平台说明

- **Windows**：开箱即用。
- **macOS**：首次截图会请求“屏幕录制”权限。授权后需重启 Obsidian（系统设置 → 隐私与安全性 → 录屏与系统录音）。选区窗口会显示在所有 Spaces 包括全屏应用之上。
- **Linux**：支持 X11 会话；Wayland 合成器可能根据桌面环境和 portal 支持限制截屏或全局快捷键注册。
- 快捷键必须是有效的 Electron 加速键，且未被系统或其他应用占用；注册失败会弹出提示，请更换组合键。

## 已知限制

- 截取鼠标所在显示器后再框选，不提供按窗口选择或滚动截图。
- 保存到库外（系统目录）的图片无法嵌入笔记。

## 隐私

- 只有在你按下快捷键或运行命令时才会截图，插件不会在后台录制屏幕。
- 图片完全在本地处理，只会写入你选择的位置：Obsidian 附件目录、库内目录、你配置的系统目录或系统剪贴板。
- 选择**系统目录**时，插件会按你设置的绝对路径写入库外。它只会写入截图文件，并检查所选文件名是否已存在，不会读取或列出该目录中的其他文件。
- 插件不会发起任何网络请求，不收集遥测数据，也不会读取剪贴板；剪贴板只会被用于写入（复制截图）。
- 截图覆盖窗口禁用了 JavaScript 的 Node.js 集成、启用了上下文隔离，并应用了严格的 Content Security Policy。
- 插件设置由 Obsidian 保存在库内插件的 `data.json` 中。
- 在 macOS 上，截图功能需要 Obsidian 拥有“屏幕录制”权限。

## 开发

参见 [CONTRIBUTING.md](CONTRIBUTING.md)。常用命令：

```bash
npm install
npm test
npm run typecheck
npm run build
```

入口为 `src/main.ts`；标注渲染在 `src/annotation/`，选区界面在 `src/overlay/`，输出逻辑在 `src/output/`，Electron 与截图辅助在 `src/electron.ts`、`src/capture.ts`。

## 许可证

MIT，见 [LICENSE](LICENSE)。
