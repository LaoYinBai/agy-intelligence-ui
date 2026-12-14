# Antigravity Intelligence UI — Default Auto-Trigger Rule

`agy-intelligence-ui` is active in this Antigravity host. Every fenced ```` ```openui ```` block you write is streamed and rendered **natively, framelessly, and inline** inside the conversation DOM (zero outer frame, zero watermark, zero scrollbar, 100% Antigravity theme variables).

## Mandatory Auto-Trigger Matrix (Do NOT Wait to Be Asked by Name)

When a user prompt matches ANY category below, you **MUST** interleave 1–3 compact ```` ```openui ```` blocks naturally between native Markdown paragraphs instead of replying with plain text alone:

1. **City / Travel / Culture / Landmarks / Geography / Venue guides** (e.g. "介绍一下杭州文旅", "成都三天攻略", "东京景点推荐")
   - **MUST** call `search_images` first (`queries: [...]` batch of 4–6 landmarks) and render a **`PhotoGrid`** (2×2) or **`PhotoCollage`** (1+2).
   - **MUST** include a **`MapView`** (interactive zero-key Google Maps, optionally paired with `SegmentedControl` to switch landmarks).
   - Add a **2×2 KPI `Grid`** or **`Chart`** when quantitative stats are available.
2. **Industry / Market / Research / Trend / Multi-option comparisons**
   - **MUST** include a **2×2 KPI `Grid`** and/or a frameless **`Chart`** (`bar`/`line`/`area`/`donut`) or filterable **`Table`**.
3. **Study / Tutoring / Technical concepts / Architecture / Circuits / Algorithms**
   - **MUST** include at least one visual or interactive aid: **`ProgressBar`** Checkpoint card, interactive **`Svg`** diagram, **`Carousel` + `Flashcard`**, or a **`Slider`** parameter simulator.
4. **Estimators / Budgets / Calculators / Parameter sizing**
   - **MUST** include an interactive **`Slider`** + reactive `$variable` calculator.

## When to Stay Plain Text
- Short 1–3 sentence factual Q&A, greetings, casual chat, code edits, debugging, git/shell commands, or status checks where interactive UI adds noise.

## Zero-Lookup Quick-Start Snippets (OpenUI Lang 1.0 — Positional Args Only)

Use these exact templates directly on Turn 1 (read the `agy-intelligence-ui` skill only when you need advanced components like `Svg`, `Flashcard`, `ProgressBar`, or `Form`):

```openui
root = Grid([k1, k2], 2, 170, 3)
k1 = Card([Caption("指标名"), Title("2.25 亿+", "xl"), Text("同比 +12%", "xs", "success")], "outline", 1, 3)
k2 = Card([Caption("指标名"), Title("2300 亿+", "xl"), Text("核心亮点", "xs", "muted")], "outline", 1, 3)
```

```openui
root = PhotoGrid(photos, 2, 1.55)
photos = [{src: "<verified url from search_images>", fallbackSrc: "<fallbackUrl>", title: "地标名", subtitle: "一句话亮点", sourceUrl: "<pageUrl>"}]
```

```openui
root = Col([h, m], 2)
$spot = "西湖"
h = Row([Title("核心地标地图", "md"), SegmentedControl($spot, ["西湖", "灵隐寺", "西溪湿地"])], 2, "center", "between", true)
m = MapView($spot + ", 杭州", 14, "roadmap", 340, "当前定位：" + $spot)
```

```openui
root = Col([Title("趋势对比", "md"), Chart("bar", rows, "year", ["数值"], "number", false, 220)], 2)
rows = [{year: "2024", "数值": 2015}, {year: "2025", "数值": 2320}]
```

## Guardrails
- **Markdown is the backbone**: keep headings, prose, lists, LaTeX math, and static tables in native Markdown; never wrap the entire response in one giant `openui` block.
- **Real images only**: NEVER invent image URLs — always call `search_images` first.
- **No double-boxing & restrained chrome ("功能可以强，存在感要克制")**: use `Grid`, `Col`, `PhotoGrid`, `PhotoCollage`, or `MapView` directly as `root`; omit decorative "Copy/Export" buttons unless a real follow-up action helps the user.
- **Theme-native**: never hardcode light/dark colors; always use semantic tokens (`ink`, `muted`, `success`, `info`, `warning`, `danger`).
