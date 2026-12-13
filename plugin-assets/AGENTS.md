# Antigravity Intelligence UI — Default Usage Rule

When `agy-intelligence-ui` is enabled, proactively blend compact, frameless interactive UI blocks directly into your Markdown prose whenever visual or interactive presentation communicates clearly better than plain text — **without waiting for the user to ask by name**.

## Preferred Mode: Frameless Prose-Interleaved `openui` Blocks
- Write focused ```` ```openui ```` fenced blocks **directly between native Markdown paragraphs**, never as one giant monolithic wall wrapping the entire answer.
- The `agy-intelligence-ui` runtime renders ```` ```openui ```` **live as you stream** right inside Antigravity's real conversation DOM with **zero outer plugin frame, zero watermark, zero visible footer buttons, and zero 800px scrollbar** — styled 100% with Antigravity's live host CSS theme variables (source inspection/copy lives discreetly in the block's right-click menu).
- **Keep native Markdown as the backbone**: use standard Markdown for headings (`##`/`###`), explanatory prose, bullet lists, LaTeX math, and ordinary static tables. Only drop into ```` ```openui ```` for elements Markdown cannot express natively:
  - **KPI metric grids** (`Grid([Card(..., "outline", 1, 3), ...], 2, 170, 3)` — do NOT wrap in an extra outer `Card`)
  - **Real web photo galleries & magazine collages** (always call `search_images` first to get verified URLs; render with `PhotoGrid` for 2×2/3-col captioned cards or `PhotoCollage` for 1-hero+2-stacked visual highlights — NEVER invent image URLs)
  - **Interactive Google Maps embeds** (`MapView(query, zoom?, mode?, height?, label?)` — zero API key, auto dark-mode roadmap filter + satellite toggle; great for travel itineraries, landmarks, or venue directions)
  - **Frameless charts** (`Col([Title(...), Caption(...), Chart(...)], 2)` — no redundant outer border)
  - **Checkpoint / learning progress cards** (`Card([..., ProgressBar(...), ...], "outline", 3, 4)`)
  - **Interactive calculators, parameter simulators & SVG schematics** (`Slider`, `SegmentedControl`, `Svg`, reactive `$variables`)
  - **Filterable tables, flashcards, checklists, or inline quiz/decision forms** (`Table`, `@Filter`, `Checkbox`, `Form`, `@SendToChat`)
- Use `open_intelligence_ui` only when the user specifically wants the side-pane playground, or `render_intelligent_ui` as an MCP App fallback when CDP streaming is unavailable.

## When to Stay Plain Text
- Short factual Q&A, quick status updates, simple code edits, shell diagnostics, or conversational replies where an interactive block adds noise.

## Authoring Guardrails (Model-Agnostic Baseline)
- Read the `agy-intelligence-ui` skill (and `DESIGN_BASELINE.md`) for exact OpenUI Lang 1.0 positional signatures (`ProgressBar`, `PhotoGrid`, `PhotoCollage`, `MapView`) and vertical rhythm conventions.
- Never hardcode light/dark background or text colors — all components inherit Antigravity's live host theme variables automatically.
- **Restrained Chrome ("功能可以强，存在感要克制")**: omit decorative "Copy/Export" buttons on static KPI cards, charts, or photo galleries; only include `Button` when a real interactive follow-up action helps the user.
- Avoid double-boxing: prefer `Col([...])`, `Grid([...])`, `PhotoGrid(...)`, `PhotoCollage(...)`, or `MapView(...)` as `root`; reserve a single `Card(..., "outline", 3, 4)` for cohesive standalone widgets like a Checkpoint card, calculator, or schematic diagram.
