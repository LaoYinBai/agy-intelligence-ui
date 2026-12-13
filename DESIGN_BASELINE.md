# Antigravity Intelligence UI — Component Style Baseline (`v2.4`)

A model-agnostic design & authoring baseline so **Gemini, GPT, Claude**, or any other model produces the same calm, native, seamless Antigravity visual rhythm.

---

## 1. Core Principles

1. **Default Frameless (`frameless: true`)**: Every ```` ```openui ```` block renders directly on Antigravity's conversation canvas with zero plugin outer frame, zero watermark, and zero visible footer toolbar (source view & copy live exclusively in the right-click menu).
2. **100% Host Theme Inheritance**: Never hardcode light/dark backgrounds, text colors, or brand accents. Use OpenUI semantic colors (`ink`, `muted`, `faint`, `info`, `success`, `warning`, `danger`) so components automatically track Antigravity's live CSS tokens (`--background`, `--foreground`, `--primary`, `--card`, `--card-border`, `--secondary`, `--muted-foreground`).
3. **Markdown Is the Backbone**: Headings (`##` / `###`), explanatory prose, bullet lists, inline/display LaTeX math, and static comparison tables MUST stay in native Markdown. Never wrap an entire multi-section report inside one monolithic ```` ```openui ```` block.
4. **High Capability, Restrained Chrome ("功能可以强，存在感要克制")**: Only include action buttons (`Button`, `@SendToChat`, `@CopyToClipboard`) when the user genuinely benefits from triggering a follow-up action. Do not add decorative "Copy" or "Export" buttons to static KPI grids, charts, or photo galleries.

---

## 2. Component Selection Matrix

| Use Case | Required Format | Why |
| :--- | :--- | :--- |
| Section headings, prose, math formulas, lists, plain static tables | **Native Markdown** | Keeps reading flow natural, selectable, and zero-overhead |
| 2–4 headline metrics with YoY/status subtitles | **`Grid([Card(..., "outline", 1, 3), ...], 2, 170, 3)`** | High-density scannable KPIs without double-boxing |
| 2–6 real-world photos with titles & subtitles (attractions, products, landmarks) | **`search_images` → `PhotoGrid(items, 2, 1.55)`** | Uniform rounded gallery + click-to-zoom lightbox; **never invent URLs** |
| Editorial visual highlight / city nightscapes / mood showcase (3+ photos) | **`search_images` → `PhotoCollage(items, 330)`** | Magazine 1-hero + 2-stacked layout with `+N` overflow badge |
| Locations, travel itineraries, landmarks, or venue directions | **`MapView(query, zoom?, mode?, height?, label?)`** | Zero-key interactive Google Maps with auto dark-mode roadmap & satellite toggle |
| Quantitative trend / breakdown chart | **`Col([Title(...), Caption(...), Chart(...)], 2)`** | Frameless chart directly on chat canvas |
| Study checkpoint, milestone progress, or interactive checklist | **`Card([..., ProgressBar(...), ...], "outline", 3, 4)`** | Cohesive single card grouping title, progress bar, and toggleable items |
| Circuit, architecture, physics, or feedback-loop diagram | **`Card([..., Svg(...), ...], "outline", 3, 4)`** | Interactive `$variable`-driven SVG beats static ASCII art |
| Budget calculator, parameter simulator, filterable table, quiz form | **`Card` / `Col` with `Slider`, `SegmentedControl`, `Table`, `@SendToChat`** | Real-time client-side reactivity |

---

## 3. Spatial & Typographic Rhythm

- **Paragraph ↔ Component**: Managed automatically by runtime (`16px` vertical breathing room; collapses to `4px` at message edges).
- **Component ↔ Component**: Adjacent ```` ```openui ```` blocks tighten automatically to `12px`.
- **Internal Card Padding & Gap**:
  - KPI micro-cards: `Card([...], "outline", 1, 3)` (`gap: 4px`, `padding: 12px`).
  - Standalone interactive cards (Checkpoint, SVG schematic, calculator): `Card([...], "outline", 3, 4)` (`gap: 12px`, `padding: 16px`).
  - Avoid double-boxing: never wrap `Grid([Card, ...])`, `PhotoGrid`, `PhotoCollage`, or standalone `Chart` in an extra outer `Card`.
- **Heading Hierarchy**:
  - Use Markdown `##` / `###` for section structure.
  - Inside a component, reserve `Title(..., "md")` for widget headers and `Title(..., "xl" | "2xl")` exclusively for hero KPI numbers or percentages.
- **Max Width**: Always fluid (`width: 100%`) matching Antigravity's native conversation column width; never force fixed pixel widths that overflow narrow split panes.

---

## 4. Real Web Images Rule (Zero Broken Images)

1. Whenever real-world photos elevate the answer (travel, architecture, hardware, geography, art), call **`search_images`** first (`queries: [...]` supports up to 6 concurrent lookups in 1 call).
2. Pass the verified `url` as `src`, `fallbackUrl` as `fallbackSrc`, and `pageUrl` as `sourceUrl` into `PhotoGrid` or `PhotoCollage`.
3. Never fabricate or guess an image URL from memory. If `search_images` returns empty for a niche term, simplify the keyword or fall back cleanly to Markdown/SVG.
