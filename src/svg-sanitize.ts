/**
 * Strict XSS sanitizer for raw `<svg>...</svg>` strings passed into OpenUI `Svg(markup)`.
 * Preserves standard vector primitives, `<defs>`, `<marker>` arrowheads, gradients, and internal
 * `#id` references while stripping scripts, foreignObject, iframes, event handlers, and external/JS URLs.
 */

const BLOCKED_PAIR_TAGS = [
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "applet",
  "audio",
  "video",
  "canvas",
  "form",
  "input",
  "textarea",
  "button",
  "link",
  "meta",
  "base",
  "style",
];

const BLOCKED_PAIR_RE = new RegExp(
  `<\\s*(?:${BLOCKED_PAIR_TAGS.join("|")})\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*(?:${BLOCKED_PAIR_TAGS.join("|")})\\s*>`,
  "gi"
);

const BLOCKED_SELF_CLOSING_RE = new RegExp(
  `<\\s*(?:${BLOCKED_PAIR_TAGS.join("|")})\\b[^>]*\\/?>`,
  "gi"
);

// Strip inline event handlers like onload="...", onclick='...', onmouseover=...
const EVENT_HANDLER_RE = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

// Match href / xlink:href / src so callback keeps ONLY safe internal #fragment refs
const HREF_OR_SRC_RE =
  /\s+(?:xlink:)?(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;

// Strip dangerous CSS constructs inside style="..."
const DANGEROUS_STYLE_RE =
  /\s+style\s*=\s*(?:"[^"]*(?:javascript:|expression\s*\(|url\s*\(\s*['"]?(?:https?:|data:|javascript:))[^"]*"|'[^']*(?:javascript:|expression\s*\(|url\s*\(\s*['"]?(?:https?:|data:|javascript:))[^']*')/gi;

// Strip <animate>/<set> attempting to mutate href/xlink:href/src
const ANIM_HREF_RE =
  /<\s*(?:animate|set)\b[^>]*attributeName\s*=\s*["']?(?:xlink:)?(?:href|src)[^>]*\/?>/gi;

export function sanitizeRawSvg(raw: string, fallbackViewBox?: string): string | null {
  if (typeof raw !== "string") return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;

  // Extract <svg>...</svg> if wrapped in extra whitespace/text
  const svgMatch = trimmed.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (svgMatch) {
    trimmed = svgMatch[0];
  } else if (/^<(?:g|path|line|circle|rect|ellipse|polygon|polyline|text|defs)\b/i.test(trimmed)) {
    const vb = fallbackViewBox && /^[\d.\s-]+$/.test(fallbackViewBox) ? fallbackViewBox : "0 0 480 220";
    trimmed = `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${trimmed}</svg>`;
  } else {
    return null;
  }

  let clean = trimmed
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(BLOCKED_PAIR_RE, "")
    .replace(BLOCKED_SELF_CLOSING_RE, "")
    .replace(ANIM_HREF_RE, "")
    .replace(EVENT_HANDLER_RE, "")
    .replace(HREF_OR_SRC_RE, (full, dVal?: string, sVal?: string, uVal?: string) => {
      const val = (dVal ?? sVal ?? uVal ?? "").trim();
      return /^#[a-zA-Z0-9_-]+$/.test(val) ? full : "";
    })
    .replace(DANGEROUS_STYLE_RE, "");

  // Ensure root <svg> has responsive sizing
  clean = clean.replace(/^<svg\b([^>]*)>/i, (_full, attrs: string) => {
    const hasViewBox = /\bviewBox\s*=/i.test(attrs);
    const vbAttr =
      !hasViewBox && fallbackViewBox && /^[\d.\s-]+$/.test(fallbackViewBox)
        ? ` viewBox="${fallbackViewBox}"`
        : "";
    const strippedDims = attrs.replace(/\s+(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, "");
    return `<svg${strippedDims}${vbAttr} style="width:100%;height:auto;display:block;max-width:100%;">`;
  });

  if (!/^<svg\b/i.test(clean) || !/<\/svg>\s*$/i.test(clean)) return null;
  return clean;
}
