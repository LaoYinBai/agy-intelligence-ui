---
name: agy-intelligence-ui
description: Render native Antigravity-themed streaming Intelligence UI blocks directly in the conversation stream using ```openui fenced blocks (or side-pane MCP App), plus chat file right-click Open/Reveal and automatic user Markdown rendering. Use whenever an interactive calculator, comparison, parameter simulator, dashboard, checklist, or visual walkthrough communicates better than plain text.
---

# Antigravity Intelligence UI (`agy-intelligence-ui` v2.4 — Frameless Seamless Mode + Live Web Photos & Google Maps)

## Two Ways to Render Intelligence UI

1. **Frameless Streaming Inline in Chat (Recommended — Zero Chrome, Zero Scrollbar)**:
   Emit compact ```` ```openui ```` blocks directly between native Markdown paragraphs. There is **no outer plugin box, no watermark, and no visible toolbar** (right-click any rendered block to inspect or copy its OpenUI source):
   ````markdown
   ```openui
   root = Grid([k1, k2], 2, 160, 3)
   k1 = Card([Caption("2025 接待游客"), Title("2.25 亿+", "xl"), Text("同比增长 ~12%", "xs", "success")], "outline", 1, 3)
   k2 = Card([Caption("2025 旅游总花费"), Title("2300 亿+", "xl"), Text("提前完成三年倍增目标", "xs", "success")], "outline", 1, 3)
   ```
   ````
   - **Avoid double-boxing**: use `Grid(...)` or `Col(...)` directly as `root` for KPI grids and charts so they sit seamlessly on the chat background; reserve a single `Card(..., "outline")` for cohesive standalone widgets (e.g. a Checkpoint `ProgressBar` card, interactive simulator, or SVG schematic).
   - **Keep native Markdown** for headings, narrative text, LaTeX math, bullet lists, and plain tables — interleave focused ```` ```openui ```` blocks naturally where visual/interactive structure shines.

2. **MCP App Tools (Side Pane / Fallback)**:
   - `open_intelligence_ui({ code?, title?, subtitle? })`: Opens the interactive playground or custom OpenUI program in Antigravity's side pane.
   - `render_intelligent_ui({ code?, title?, subtitle?, showSourceToggle? })`: Renders inside an isolated MCP App inline iframe (max 800px height; keep blocks compact if using this tool).

## OpenUI Lang 1.0 Rules (Strict)

1. One statement per line: `name = Expression`. Must define `root = Col(...)`, `root = Grid(...)`, `root = Row(...)`, `root = Card(...)`, `root = ProgressBar(...)`, `root = PhotoGrid(...)`, `root = PhotoCollage(...)`, or `root = MapView(...)`.
2. **Positional arguments ONLY** (never `key: value` named args in component calls). Omit trailing optional args or pass `null` for skipped middle args.
3. Every defined identifier (except `root` and `$vars`) MUST be referenced by another statement, or it will be dropped.
4. Mutable reactive state: `$var = defaultValue`. Components with `$binding` read/write `$var` automatically.
5. Expressions support `+ - * / %`, `== != > < >= <=`, `&& || !`, ternary `cond ? a : b`, dot access `obj.field`, and index `arr[0]`.
6. Quote non-ASCII / Chinese object keys in `{...}` literals (e.g. `{"旅游总花费": 2320}`), though the runtime also auto-quotes them as a safety net.

## Core Component Signatures

### Layout
- `Col(children: Node[], gap?: number, align?: "start"|"center"|"end"|"stretch")`
- `Row(children: Node[], gap?: number, align?, justify?: "start"|"center"|"end"|"between", wrap?: boolean)`
- `Grid(children: Node[], columns?: number, minChildWidth?: number, gap?: number)`
- `Card(children: Node[], variant?: "outline"|"soft", gap?: number, padding?: number)`
- `Box(children?, direction?: "row"|"col", gap?, padding?, background?: Color, radius?: Radius, border?: boolean, width?, height?)`
- `Carousel(children: Node[], itemWidth?: number, gap?: number)`
- `Popover(trigger: string | Node[], content: string | Node[])`, `Divider()`, `Spacer()`

### Text & Media
- `Title(text, size?: "sm"|"md"|"lg"|"xl"|"2xl", color?)`
- `Text(text: string | Node[], size?: "xs"|"sm"|"md"|"lg", color?: "ink"|"muted"|"faint"|"info"|"success"|"warning"|"danger", weight?: "normal"|"medium"|"semibold", italic?, lineThrough?, tabularNums?)`
- `Caption(text, color?)`, `Label(text)`, `Badge(text, color?: "neutral"|"info"|"success"|"warning"|"danger"|"purple"|"pink", icon?)`
- `List(items: (string | ListItem)[], marker?: "bullet"|"number"|"none", timeline?: boolean)`
- `ListItem(title, description?, marker?, children?)`
- `Markdown(text)`, `Quote(text, cite?)`, `Code(code, language?)`, `Math(tex, inline?)`, `Icon(name, size?: "sm"|"md"|"lg"|"xl", color?)`

### Interactive Inputs (first arg is `$var`)
- `Slider($var, min, max, step?, label?, unit?, marks?)`
- `SegmentedControl($var, options: (string | {value, label})[], block?)`
- `Select($var, options, label?, placeholder?)`
- `Input($var, label?, type?: "text"|"number", placeholder?)`, `TextArea($var, label?, placeholder?, rows?)`
- `Checkbox($var, label, lineThrough?)`, `RadioGroup($var, options, label?, variant?: "list"|"pills"|"cards")`
- `DatePicker($var, label?, min?, max?)`, `Timer($seconds, label?)`, `Form(children)`
- `Button(label, action?, variant?: "solid"|"outline"|"soft"|"ghost", color?: "primary"|"danger"|"success", size?: "sm"|"md"|"lg", icon?, disabled?, block?)`
- `IconButton(icon, action, label?, variant?)`, `Pressable(children, action, selected?, padding?, background?, radius?)`

### Data, Photos, Visuals & Drawing
- `search_images({ query?, queries?, count? })` (MCP tool): Call BEFORE embedding web photos to obtain verified, watermark-filtered `url`, `fallbackUrl`, and `pageUrl` values (supports up to 6 concurrent `queries` in one call). Never invent image URLs.
- `PhotoGrid(items: {src, title?, subtitle?, fallbackSrc?, sourceUrl?}[], columns?: number, aspectRatio?: number)` — frameless 2×2 / 3-col rounded photo gallery with title/subtitle, anti-hotlink fallback, and click-to-zoom lightbox
- `PhotoCollage(items: {src, title?, subtitle?, fallbackSrc?, sourceUrl?}[], height?: number)` — seamless magazine collage (1 large hero left + 2 stacked right + `+N` badge) with click-to-zoom lightbox
- `MapView(query: string, zoom?: number, mode?: "roadmap"|"satellite", height?: number, label?: string)` — zero-key interactive Google Maps embed with auto dark-mode roadmap filter, satellite layer toggle, and external Google Maps link
- `Image(src: string, alt: string, aspectRatio?: number, radius?: Radius, fit?: "cover"|"contain")` — standalone photo with click-to-zoom lightbox
- `ProgressBar(value: number, max?: number, label?: string, caption?: string, color?: "primary"|"success"|"warning"|"danger"|"info")` — sleek theme-bound progress bar for learning checkpoints, coverage meters, or quotas
- `Table(columns: string[], rows: any[][])`
- `Chart(type: "bar"|"line"|"area"|"pie"|"donut"|"scatter", data: object[], x?: string, series?: string[], format?: "number"|"percent", stacked?: boolean, height?: number)`
- `Flashcard(front, back, hint?)`, `Celebration(when: boolean)`
- `Svg(children, viewBox, label?, width?, height?)` with `G`, `Circle`, `Ellipse`, `Rect`, `Line`, `Path`, `Polyline`, `Polygon`, `SvgText`

### Actions & Built-in `@functions`
- Actions: `@Set($var, value)`, `@Reset($var)`, `@CopyToClipboard(text)`, `@SendToChat(text)` (auto-fills and submits directly in Antigravity chat), `@ToAssistant(text)`, `@OpenUrl(url)`, `Action([@step1, @step2])`
- List/Data: `@Each(arr, "x", expr)`, `@Filter(arr, "field", "==", val)`, `@Sort(arr, "field", "desc")`, `@Top(arr, "field", n)`, `@GroupBy(arr, "key", "val")`, `@Count(arr)`, `@Sum(arr)`, `@Avg(arr)`, `@Toggle(arr, item)`, `@Includes(arr, item)`, `@Join(arr, sep)`
- Math/Format: `@Round(n, digits?)`, `@Clamp(n, min, max)`, `@Percent(part, total)`, `@Format(n, "number"|"currency"|"compact"|"percent", decimals?, currency?)`, `@Payment(rate, nper, pv)`
