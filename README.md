# agy-intelligence-ui

> Antigravity-native frameless streaming Intelligence UI (OpenUI Lang), verified web photo galleries/lightbox, chat file right-click menu & user Markdown auto-render.

面向 **Google Antigravity 2.x** 的原生主题增强插件，集三项高频体验于一身：

1. **无感融入对话流的流式 Intelligence UI（OpenUI Lang 1.0）**
   - 模型在正常 Markdown 回复中直接穿插输出 ```` ```openui ```` 代码块，插件通过 `MutationObserver` + `@openuidev/react-lang` 实时流式渲染 KPI 指标卡、无框图表、`ProgressBar` 学习进度/Checkpoint 卡片、`PhotoGrid` / `PhotoCollage` 联网实景画廊、交互参数滑块、筛选表、答题表单与 SVG 原理图；
   - **完全去框、平滑防跳动生长**：无插件外框、无水印、无底部按钮栏；流式生成期间自动骨架占位 + 高度高水位锁防抖；如需查看或复用源码，直接右键任意渲染块即可；
   - **免 Key 联网搜图 + 全屏灯箱 + 防盗链兜底**：内置 `search_images` 工具（支持批量并发检索、自动过滤水印图库域名与 HTTP 存活校验），点击任意嵌入图片支持全屏灯箱翻页预览与来源跳转，遇严格防盗链自动走本地 CDP 代理转内联图兜底；
   - 随仓附带跨模型风格规范 [`DESIGN_BASELINE.md`](./DESIGN_BASELINE.md)，确保 Gemini / GPT / Claude 输出统一的克制视觉节奏。
2. **聊天区文件右键菜单（原生主题风格）**
   - 在对话中任意文件引用胶囊（`data-uri="file://..."`）、`file:///` 链接或本地绝对路径上右键，弹出与当前 Antigravity 主题完全一致的快捷菜单：
     - **用默认应用打开**
     - **打开文件所在位置**（资源管理器 / Finder 高亮选中）
     - **复制完整路径**
3. **用户消息 Markdown 自动渲染**
   - 当你发出的消息包含 Markdown 源码（标题、代码块、表格、列表、引用、粗体、链接等）时自动原地渲染为清晰富文本，并在气泡右上角提供 **`源码 / MD 渲染`** 一键切换按钮；普通短文本消息保持原样不打扰。

---

## 设计原则（为什么不卡电脑、不怕更新）

- **100% 直连 Antigravity 宿主主题变量**：所有卡片、图表、右键菜单与 Markdown 样式均绑定 Antigravity 实时变量（`--background`、`--foreground`、`--primary`、`--card`、`--card-border`、`--secondary`、`--muted-foreground`、`--glass-shadow`、`--font-sans`），自动适配浅色、深色及任意自定义主题种子。
- **零 `app.asar` 改动**：不碰官方安装包与签名，官方自动更新永久不失效。
- **零开机自启 / 零 PowerShell 轮询**：直接复用 Antigravity 自身拉起的插件 MCP 进程（随 Antigravity 启动、退出即销毁），不调用 `powershell.exe` / `tasklist` / WMI，不触发 Windows Defender 行为监控抽风。
- **零额外本地端口**：右键打开/定位文件通过 CDP 原生 `Runtime.addBinding` 通道回传，并在本机严格校验路径存在性后直接调用系统文件管理器（Windows 下直调 `explorer.exe`，不经过 `cmd.exe`）。

---

## 环境要求

- **Node.js >= 22**（使用内置 `WebSocket` 与 `fetch`）
- **Google Antigravity 2.x**（Windows / macOS / Linux）
- 如需启用对话流内联流式渲染、右键菜单与用户消息 MD 渲染，请为 Antigravity 启动快捷方式添加参数 `--remote-debugging-port=0`（与常见无损汉化插件共用同一调试端口，互不冲突）。

---

## 快速安装

```bash
git clone https://github.com/LaoYinBai/agy-intelligence-ui.git
cd agy-intelligence-ui
node scripts/install.mjs
```

安装脚本会自动完成构建，并将插件部署到：
`~/.gemini/config/plugins/agy-intelligence-ui`

若 Antigravity 之前已经打开，重启一次（或在新对话中）即可自动生效。

---

## 卸载

```bash
node scripts/uninstall.mjs
```

或直接在 Antigravity 的 **自定义 → 插件 → `agy-intelligence-ui`** 页面中一键关闭/卸载。

---

## 致谢

- OpenUI 交互组件库与语言引擎：[`@openuidev/intelligent-ui-library`](https://github.com/thesysdev/open-intelligent-ui) / [`@openuidev/react-lang`](https://github.com/thesysdev/openui)
- MCP Apps SDK：[`@modelcontextprotocol/ext-apps`](https://github.com/modelcontextprotocol/ext-apps)
