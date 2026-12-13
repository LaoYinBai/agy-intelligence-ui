<div align="center">

<img src="./plugin-assets/logo.png" alt="agy-intelligence-ui logo" width="108" height="108" />

# agy-intelligence-ui

**让 Google Antigravity 原生拥有无感融入对话流的 Intelligence UI**

> Antigravity-native frameless streaming Intelligence UI (OpenUI Lang), verified web photo galleries & lightbox, zero-key Google Maps embed, native file/image right-click menu & user Markdown auto-render.

[![Version](https://img.shields.io/badge/version-2.4.2-8b5cf6?style=flat-square)](https://github.com/LaoYinBai/agy-intelligence-ui/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](./LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-38bdf8?style=flat-square)](https://nodejs.org/)
[![Antigravity 2.x](https://img.shields.io/badge/Google%20Antigravity-2.x-a78bfa?style=flat-square)](#)
[![Zero app.asar Patch](https://img.shields.io/badge/app.asar-0%20patch-10b981?style=flat-square)](#设计哲学为什么不卡电脑不怕更新)

[核心能力](#-核心能力) · [实际效果预览](#-实际效果预览) · [小白 10 秒装机](#-安装指南推荐小白一句话装机) · [内置组件](#-支持的交互组件) · [跨模型风格基线](./DESIGN_BASELINE.md) · [卸载](#-卸载)

</div>

---

## ✨ 核心能力

`agy-intelligence-ui` 是一套专为 **Google Antigravity 2.x** 打造的原生视觉增强插件——**不照搬 ChatGPT 外观**，而是 **100% 绑定 Antigravity 实时宿主主题变量**，把四大高频体验无感揉进真实对话流：

| 模块 | 解决什么痛点 | 核心体验 |
| :--- | :--- | :--- |
| **1. 无感流式 Intelligence UI** | 告别 800px 限高小窗口、内部滚动条与厚重外框 | 模型在正常 Markdown 正文中直接穿插输出 ```` ```openui ````，边生成边平滑生长（骨架占位 + 高度高水位锁防跳动），**零插件外框、零水印、零底部工具栏**；右键任意组件即可查看/复制源码 |
| **2. 联网实景画廊 + 灯箱 + 本机网络拉取** | 内置搜索只给文字不给图，外链易裂图或绕浏览器代理变慢 | 内置免 Key `search_images` 工具（支持 6 路并发搜图、自动过滤水印图库域名与 HTTP 存活校验）；提供 `PhotoGrid`（2×2 画廊）与 `PhotoCollage`（1+2 杂志拼贴墙）；**所有图片经本机 Node 网络环境直接拉取（自动适配直连、系统路由及 TUN 虚拟网卡）**，支持全屏灯箱翻页与**右键直接复制图片 / 链接 / 另存** |
| **3. 免 Key Google Maps 交互地图** | 旅游攻略、路线与地标定位只能干看纯文字 | 内置 `MapView` 组件，免 API Key 直接在对话流内嵌可缩放拖拽的 Google Maps（地点查询发往 Google Maps 服务），**深色模式下路线图自动暗黑适配**，一键切换 **地图 / 卫星实景** 或外链跳转，并可与 `$变量` 联动切换地标 |
| **4. 聊天区文件右键增强** | 对话里点文件只能进编辑器，不方便直接打开或定位 | 在任意文件引用胶囊、`file:///` 链接或本地绝对路径上右键，弹出原生主题菜单：**用默认应用打开** / **打开文件所在位置** / **复制完整路径** |
| **5. 用户消息 Markdown 自动渲染** | 自己发给 AI 的长篇 Markdown 需求/笔记只显示纯源码 | 自动识别并原地渲染标题、表格、代码块、列表与引用；普通短句零打扰；气泡右上角提供悬停浮现的极简 **`源码 / MD`** 切换 |

---

## 📸 实际效果预览

以下全部为 **Google Antigravity 真实对话流直出截屏**（100% 绑定宿主主题变量，无任何外部框体或后期修饰）：

### 1. 无外框 KPI 指标网格 & 动态筛选表 / 实时预算测算器
<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/kpi-grid.png" alt="无外框 2x2 KPI 网格" /></td>
    <td width="50%"><img src="./docs/screenshots/table-and-calculator.jpg" alt="动态筛选表与交互预算测算器" /></td>
  </tr>
  <tr>
    <td align="center"><sub>2×2 无外框 KPI 指标卡直接落于对话背景</sub></td>
    <td align="center"><sub>实时业态筛选表 + 滑块/单选档位联动测算 + 一键回发对话</sub></td>
  </tr>
</table>

### 2. 多维交互图表（柱状图 / 折线图 / 面积图 / 环形占比图）
<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/chart-bar.png" alt="分组柱状图" /></td>
    <td width="50%"><img src="./docs/screenshots/chart-line.png" alt="动态折线图与悬浮提示" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="./docs/screenshots/chart-area.png" alt="渐变面积图" /></td>
    <td width="50%"><img src="./docs/screenshots/chart-donut.png" alt="消费结构环形图" /></td>
  </tr>
</table>

### 3. 联网实景画廊（`PhotoGrid` 2×2）& 杂志拼贴墙（`PhotoCollage` 1+2）
<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/photo-grid.jpg" alt="PhotoGrid 2x2 实景画廊" /></td>
    <td width="50%"><img src="./docs/screenshots/photo-collage.jpg" alt="PhotoCollage 1+2 杂志拼贴墙" /></td>
  </tr>
  <tr>
    <td align="center"><sub>免 Key 并发搜图 + 本机网络直拉秒开 + 点击全屏灯箱</sub></td>
    <td align="center"><sub>1+2 无缝圆角拼贴 + 右下角 <code>+N</code> 角标灯箱翻阅</sub></td>
  </tr>
</table>

### 4. 免 Key 交互式 Google Maps 地图（`MapView` 深色模式自动适配 + 地标联动）
<p align="center">
  <img src="./docs/screenshots/google-maps.jpg" alt="MapView 深色模式 Google Maps 交互地图" width="88%" />
  <br />
  <sub>免 API Key 直嵌 Google Maps · 深色主题自动暗黑路网 · 一键切换 <code>地图 / 卫星 / 外链</code> 与 <code>$变量</code> 地标联动</sub>
</p>

### 5. AI 伴学场景：Checkpoint 进度卡 · 交互 SVG 原理图 · 翻页闪卡 · 随堂验收
<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/checkpoint-progress.png" alt="Checkpoint ProgressBar 学习进度卡" /></td>
    <td width="50%"><img src="./docs/screenshots/svg-interactive.png" alt="交互式晶体管 Y 参数 SVG 原理图" /></td>
  </tr>
  <tr>
    <td align="center"><sub>内置 <code>ProgressBar</code> + 可勾选模块实时重算覆盖率</sub></td>
    <td align="center"><sub><code>$变量</code> 实时驱动 SVG 高亮通路与电流条变化</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="./docs/screenshots/flashcards-front.png" alt="交互翻页闪卡正面" /></td>
    <td width="50%"><img src="./docs/screenshots/flashcards-back.png" alt="交互翻页闪卡背面" /></td>
  </tr>
  <tr>
    <td align="center"><sub>横向 <code>Carousel + Flashcard</code> 考点记忆闪卡（正面）</sub></td>
    <td align="center"><sub>点击卡片原位翻面查看标准解析（背面）</sub></td>
  </tr>
</table>

<p align="center">
  <img src="./docs/screenshots/quiz-form.png" alt="随堂闭卷验收答题卡" width="78%" />
  <br />
  <sub>闭卷随堂验收卡：卡片式单选 + 推导输入框 + <code>@SendToChat</code> 一键交卷给 AI 批改</sub>
</p>

### 6. 原生主题右键菜单（图片直接复制 PNG 位图 / 文件直接打开定位）
<table>
  <tr>
    <td width="50%" align="center"><img src="./docs/screenshots/context-menu-image.png" alt="图片原生右键菜单" /></td>
    <td width="50%" align="center"><img src="./docs/screenshots/context-menu-file.png" alt="文件原生右键菜单" /></td>
  </tr>
  <tr>
    <td align="center"><sub>图片右键：复制 PNG 位图 / 复制直链 / 另存图片 / 查看源码</sub></td>
    <td align="center"><sub>文件右键：用默认应用打开 / 打开所在位置 / 复制完整路径</sub></td>
  </tr>
</table>

---

## 🚀 安装指南（推荐：小白一句话装机）

### 环境前提
- 已安装 **Node.js >= 22**（[官网下载 LTS](https://nodejs.org/)）与 **Google Antigravity 2.x**（Windows / macOS / Linux 均支持）。

---

### 方式一：一句话让你的 Antigravity 自己装（最适合小白）

不用敲任何命令！直接打开你的 **Google Antigravity**，把下面这段话原封不动复制发给它即可：

```text
请帮我安装这个 Antigravity 插件：https://github.com/LaoYinBai/agy-intelligence-ui
步骤：
1. 把仓库克隆到本地合适目录并运行 `node scripts/install.mjs` 完成构建与部署；
2. 检查我当前的 Antigravity 启动方式是否已开启 `--remote-debugging-port=0`（不要修改 app.asar，仅在快捷方式或启动参数中追加即可），如果没开请帮我安全配置好；
3. 跑一下 `npm run verify` 确认 MCP 自检全部通过，完成后告诉我重启一次 Antigravity 即可生效。
```

等它执行完毕后，**重启一次 Antigravity**，新建对话随便问一句：
> *"帮我调研一下成都旅游业，配 KPI 指标、趋势图和景点实景图"*

就能直接看到无感融入对话流的 Intelligence UI 与实景画廊！

---

### 方式二：手动命令行安装（开发者）

```bash
git clone https://github.com/LaoYinBai/agy-intelligence-ui.git
cd agy-intelligence-ui
node scripts/install.mjs
```

安装脚本会自动检测 `Node >= 22`、按需安装依赖并构建三端产物，然后部署到：
`~/.gemini/config/plugins/agy-intelligence-ui`

> **关于 `--remote-debugging-port=0`**：
> - 对话流内联流式渲染、联网画廊灯箱、文件/图片右键菜单与用户消息 MD 自动渲染通过 CDP 注入实现，需要 Antigravity 以 `--remote-debugging-port=0` 启动（与社区主流无损汉化插件共用同一端口，互不冲突，**绝不改动 `app.asar`**）。
> - Windows 用户可直接右键 Antigravity 桌面快捷方式 → **属性** → 在 **目标 (T)** 末尾加一个空格并追加 `--remote-debugging-port=0` 后确定。
> - 安装脚本结束后会自动检测该端口是否已就绪并给出明确提示。

**后续拉取更新：**
```bash
git pull
node scripts/install.mjs
```
（脚本会自动对比源码与产物时间戳，有更新时自动重新构建并部署；也可加 `--force` 强制重编。）

---

## 🧩 支持的交互组件

除 `@openuidev/intelligent-ui-library` 全部标准组件（`Grid`、`Card`、`Chart`、`Table`、`Slider`、`SegmentedControl`、`Checkbox`、`RadioGroup`、`Form`、`Flashcard`、`Svg`、`Math` 等）外，本插件内置了以下面向 Antigravity 深度定制的扩展：

| 扩展能力 | 语法 / 工具名 | 说明 |
| :--- | :--- | :--- |
| **联网搜图工具** | `search_images({ query?, queries?, count? })` | 零 Key 搜图，支持单次或 6 路并发，自动过滤水印图库与死链 |
| **2×2 / 3 列画廊** | `PhotoGrid(items, columns?, aspectRatio?)` | 圆角实景图 + 粗体标题 + 灰色副标题 + 悬停微缩放 + 灯箱预览 |
| **1+2 杂志拼贴墙** | `PhotoCollage(items, height?)` | 左 1 大图 + 右 2 小图无缝拼接，超 3 张自动显示 `+N` 角标 |
| **交互 Google Maps** | `MapView(query, zoom?, mode?, height?, label?)` | 免 API Key 内嵌地图，深色模式自动暗黑路线图 + 卫星图切换 + 外链跳转 |
| **Checkpoint 进度条** | `ProgressBar(value, max?, label?, caption?, color?)` | 绑定宿主语义色，适配学习进度/任务验收/配额展示 |
| **直发对话动作** | `@SendToChat(text)` / `@CopyToClipboard(text)` | 表单提交、测算结论或错题验收一键回发至当前 Antigravity 对话 |
| **侧栏互动画廊** | `+ → Intelligence UI`（`open_intelligence_ui`） | 官方 MCP App 侧边栏入口，内置交互计算器 / 方案对比 / 清单范例 |

> 所有组件遵循统一的跨模型视觉规范 [`DESIGN_BASELINE.md`](./DESIGN_BASELINE.md)，确保 Gemini / GPT / Claude 输出一致的纵向节奏与克制感（**功能可以强，存在感要克制**）。

---

## 🛡️ 安全边界与设计哲学（为什么不卡电脑、不改安装包）

- **100% 继承 Antigravity 宿主主题**：所有卡片、图表、右键菜单、灯箱与 Markdown 样式直连 `--background`、`--foreground`、`--primary`、`--card`、`--card-border`、`--secondary`、`--muted-foreground`、`--glass-shadow`、`--font-sans`，浅色 / 深色 / 自定义色板无缝贴合。
- **零 `app.asar` 补丁**：不修改官方安装包与数字签名，常规版本更新不会覆盖插件（仅当宿主内部 DOM 结构大改时需随插件同步更新选择器）。
- **DOM 事件驱动 + 轻量本地发现**：复用 Antigravity 自身托管的 MCP 进程（随客户端启动、关闭即销毁）；DOM 监听为纯事件驱动 `MutationObserver`（空闲 CPU 占用 **0%**），仅每 6 秒做一次本地 loopback CDP 窗口发现（零子进程、零 `powershell.exe`/WMI 轮询），并在切换对话时自动回收断连的 React Root。
- **严格权限隔离与 SSRF 防护**：
  - **CDP Origin 白名单 + 随机会话 Token**：仅向受信任的本机 Antigravity 宿主页面（`127.0.0.1` / `localhost` / `vscode-file:`）注入桥接，拒绝一切外部 `https://` 网页目标；每次注入附带随机 24 字节闭包 Token 校验；
  - **文件操作安全降级**：高危可执行后缀（`.exe/.bat/.cmd/.ps1/.vbs/.lnk/.sh` 等）禁止直接执行，自动降级为打开所在目录高亮选中（Windows 直调 `explorer.exe`，绝不经 `cmd.exe`）；
  - **图片代理逐跳防 SSRF + 3 MB 流式硬截断**：手动跟随重定向（最多 3 跳），每跳经 DNS 解析校验所有 IP 均非内网/回环/保留段，并通过流式读取在超 3 MB 时立即中止连接，不缓冲超大响应。

---

## 🏗️ 仓库结构

```text
agy-intelligence-ui/
├── src/                  # MCP App 渲染器、自定义 OpenUI 组件库 (PhotoGrid / PhotoCollage / ProgressBar)
├── runtime/              # 注入对话流的轻量化运行时 (流式渲染、灯箱、图片/文件右键菜单、用户 MD)
├── server/               # MCP 服务端 + CDP 桥接 + 免 Key 联网搜图与 SSRF 安全图片代理
├── plugin-assets/        # 插件默认启用规则 (AGENTS.md)、Skill 文档与图标
├── scripts/              # 一键安装、构建部署、卸载与 MCP stdio 冒烟测试脚本
├── docs/screenshots/     # README 实际效果截图目录
└── DESIGN_BASELINE.md    # 跨模型组件风格与纵向节奏基线规范
```

---

## 🧹 卸载

```bash
node scripts/uninstall.mjs
```

或在 Antigravity 界面打开 **自定义 → 插件 → `agy-intelligence-ui`** 直接关闭/移除即可，无任何残留项。

---

## 🙏 上游项目与致谢（Upstream & Credits）

本项目基于以下优秀开源项目的组件体系与语言引擎，面向 **Google Antigravity 2.x** 进行了深度二次开发与原生化适配（新增零外框对话流流式注入、Antigravity 主题变量全量映射、免 Key 联网搜图与 TUN 本地分流画廊/灯箱、文件与图片原生右键菜单、以及用户消息 Markdown 自动渲染）：

- **核心组件库上游**：[`thesysdev/open-intelligent-ui`](https://github.com/thesysdev/open-intelligent-ui)（`@openuidev/intelligent-ui-library`）—— 衷心感谢 Thesys 团队开源了这套高质量的 Intelligent UI 组件与设计语言，为本项目提供了坚实底座。
- **流式语言引擎上游**：[`thesysdev/openui`](https://github.com/thesysdev/openui)（`@openuidev/react-lang` / `@openuidev/lang-core`）—— 感谢提供 OpenUI Lang 1.0 流式解析与响应式渲染能力。
- **MCP App 协议支持**：[`modelcontextprotocol/ext-apps`](https://github.com/modelcontextprotocol/ext-apps)（`@modelcontextprotocol/ext-apps`）与 [`modelcontextprotocol/typescript-sdk`](https://github.com/modelcontextprotocol/typescript-sdk) —— 提供标准化 MCP 工具与侧边栏应用协议。

<div align="center">
  <sub>Released under the <a href="./LICENSE">MIT License</a>. Built natively for Google Antigravity on top of <a href="https://github.com/thesysdev/open-intelligent-ui">Open Intelligent UI</a>.</sub>
</div>
