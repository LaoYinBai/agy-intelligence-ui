import type { Theme } from "@openuidev/intelligent-ui-library";

/**
 * Computes light vs dark directly from Antigravity's live document.body backgroundColor.
 */
export function detectAntigravityMode(): "light" | "dark" {
  try {
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) {
      const r = Number(m[1]) / 255;
      const g = Number(m[2]) / 255;
      const b = Number(m[3]) / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      return lum < 0.5 ? "dark" : "light";
    }
  } catch {
    // fallback below
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Frameless native Antigravity token mapping:
 * - intelligentCanvas is transparent so charts/grids sit directly on chat background.
 * - intelligentSurface uses var(--card) so individual cards have clean single-layer elevation.
 */
export function buildHostDomTheme(): Theme {
  return {
    fontBody: `var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)`,
    foreground: `var(--background)`,
    background: `var(--card, var(--background))`,
    textNeutralPrimary: `var(--foreground)`,
    textNeutralSecondary: `var(--muted-foreground)`,
    textNeutralTertiary: `var(--muted-foreground)`,

    intelligentFont: `var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)`,
    intelligentMono: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`,
    intelligentCanvas: `transparent`,
    intelligentSurface: `var(--card, var(--muted))`,
    intelligentSurfaceStrong: `var(--secondary)`,
    intelligentHover: `var(--secondary)`,
    intelligentPressed: `var(--secondary)`,
    intelligentInk: `var(--foreground)`,
    intelligentOnInk: `var(--primary-foreground, var(--background))`,
    intelligentMuted: `var(--muted-foreground)`,
    intelligentFaint: `var(--muted-foreground)`,
    intelligentBorder: `var(--card-border, var(--border))`,
    intelligentBorderStrong: `color-mix(in srgb, var(--foreground) 18%, transparent)`,
    intelligentRangeTrack: `var(--secondary)`,
    intelligentRangeThumb: `var(--primary, var(--foreground))`,
    intelligentFocus: `var(--primary, var(--foreground))`,
    intelligentGlass: `color-mix(in srgb, var(--card, var(--background)) 88%, transparent)`,
    intelligentGlassHover: `color-mix(in srgb, var(--secondary, var(--card)) 94%, transparent)`,
    intelligentInfo: `var(--primary, #60a5fa)`,
    intelligentInfoSoft: `color-mix(in srgb, var(--primary, #60a5fa) 14%, transparent)`,
    intelligentSuccess: `var(--rt-color-success, #4ade80)`,
    intelligentSuccessSoft: `color-mix(in srgb, var(--rt-color-success, #4ade80) 14%, transparent)`,
    intelligentWarning: `var(--rt-color-warning, #f59e0b)`,
    intelligentWarningSoft: `color-mix(in srgb, var(--rt-color-warning, #f59e0b) 15%, transparent)`,
    intelligentDanger: `var(--rt-color-error, #f87171)`,
    intelligentDangerSoft: `color-mix(in srgb, var(--rt-color-error, #f87171) 14%, transparent)`,
    intelligentBadgeNeutralSoft: `var(--secondary)`,
    intelligentBadgeSuccess: `var(--rt-color-success, #4ade80)`,
    intelligentBadgeSuccessSoft: `color-mix(in srgb, var(--rt-color-success, #4ade80) 14%, transparent)`,
    intelligentBadgeWarning: `var(--rt-color-warning, #f59e0b)`,
    intelligentBadgeWarningSoft: `color-mix(in srgb, var(--rt-color-warning, #f59e0b) 15%, transparent)`,
    intelligentBadgeDanger: `var(--rt-color-error, #f87171)`,
    intelligentBadgeDangerSoft: `color-mix(in srgb, var(--rt-color-error, #f87171) 14%, transparent)`,
    intelligentChart1: `var(--primary, #8b5cf6)`,
    intelligentChart2: `var(--rt-color-success, #4ade80)`,
    intelligentChart3: `var(--rt-color-info, #3b82f6)`,
    intelligentChart4: `var(--rt-color-warning, #f59e0b)`,
    intelligentChart5: `var(--rt-color-error, #ef4444)`,
    intelligentChart6: `var(--muted-foreground, #94a3b8)`,
    intelligentRadiusSm: "6px",
    intelligentRadiusMd: "10px",
    intelligentRadiusLg: "12px",
    intelligentRadiusXl: "14px",
    intelligentSpaceSection: "16px",
    intelligentFieldGap: "14px",
    intelligentActionGap: "16px",
  } as Theme;
}

export const agyHostTheme = buildHostDomTheme();
