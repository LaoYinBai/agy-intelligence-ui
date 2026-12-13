import type { Theme } from "@openuidev/intelligent-ui-library";

/**
 * Direct 1:1 mapping from OpenUI Intelligent UI tokens & react-components tokens
 * onto Antigravity MCP App host style variables (--color-background-*, --color-text-*,
 * --color-border-*, --color-ring-*, --font-sans).
 *
 * No GPT palette, no hardcoded light/dark brand colors — adapts natively to any
 * Antigravity light/dark/custom seed theme.
 */
function buildAntigravityTheme(mode: "light" | "dark"): Theme {
  const isDark = mode === "dark";
  const fbBgPrimary = isDark ? "#1e2030" : "#ffffff";
  const fbBgSecondary = isDark ? "#24273a" : "#f5f5f7";
  const fbBgTertiary = isDark ? "#2d3148" : "#ebebef";
  const fbTextPrimary = isDark ? "#cad3f5" : "#1f1f1f";
  const fbTextSecondary = isDark ? "#a5adcb" : "#5f6368";
  const fbTextInverse = isDark ? "#181926" : "#ffffff";
  const fbBorder = isDark ? "rgba(202, 211, 245, 0.14)" : "rgba(31, 31, 31, 0.12)";
  const fbBorderStrong = isDark ? "rgba(202, 211, 245, 0.24)" : "rgba(31, 31, 31, 0.22)";
  const fbRing = isDark ? "#c6a0f6" : "#4c8bf5";

  return {
    // react-components base tokens mapped to Antigravity host vars
    fontBody: `var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)`,
    foreground: `var(--color-background-primary, ${fbBgPrimary})`,
    background: `var(--color-background-secondary, ${fbBgSecondary})`,
    textNeutralPrimary: `var(--color-text-primary, ${fbTextPrimary})`,
    textNeutralSecondary: `var(--color-text-secondary, ${fbTextSecondary})`,
    textNeutralTertiary: `var(--color-text-tertiary, var(--color-text-secondary, ${fbTextSecondary}))`,

    // Intelligent UI design tokens mapped directly to Antigravity host vars
    intelligentFont: `var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)`,
    intelligentMono: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`,
    intelligentCanvas: `var(--color-background-primary, ${fbBgPrimary})`,
    intelligentSurface: `var(--color-background-secondary, ${fbBgSecondary})`,
    intelligentSurfaceStrong: `var(--color-background-tertiary, ${fbBgTertiary})`,
    intelligentHover: `var(--color-background-tertiary, color-mix(in srgb, var(--color-text-primary, ${fbTextPrimary}) 6%, transparent))`,
    intelligentPressed: `var(--color-background-tertiary, color-mix(in srgb, var(--color-text-primary, ${fbTextPrimary}) 10%, transparent))`,
    intelligentInk: `var(--color-text-primary, ${fbTextPrimary})`,
    intelligentOnInk: `var(--color-text-inverse, ${fbTextInverse})`,
    intelligentMuted: `var(--color-text-secondary, ${fbTextSecondary})`,
    intelligentFaint: `var(--color-text-tertiary, var(--color-text-secondary, ${fbTextSecondary}))`,
    intelligentBorder: `var(--color-border-secondary, var(--color-border-primary, ${fbBorder}))`,
    intelligentBorderStrong: `var(--color-border-primary, ${fbBorderStrong})`,
    intelligentRangeTrack: `var(--color-background-tertiary, ${fbBgTertiary})`,
    intelligentRangeThumb: `var(--color-ring-primary, var(--color-text-primary, ${fbRing}))`,
    intelligentFocus: `var(--color-ring-primary, ${fbRing})`,
    intelligentGlass: `color-mix(in srgb, var(--color-background-secondary, ${fbBgSecondary}) 82%, transparent)`,
    intelligentGlassHover: `color-mix(in srgb, var(--color-background-tertiary, ${fbBgTertiary}) 92%, transparent)`,
    intelligentInfo: `var(--color-text-info, var(--color-ring-primary, ${fbRing}))`,
    intelligentInfoSoft: `var(--color-background-info, color-mix(in srgb, var(--color-ring-primary, ${fbRing}) 14%, transparent))`,
    intelligentSuccess: `var(--color-text-success, #22c55e)`,
    intelligentSuccessSoft: `var(--color-background-success, color-mix(in srgb, var(--color-text-success, #22c55e) 14%, transparent))`,
    intelligentWarning: `var(--color-text-warning, #f59e0b)`,
    intelligentWarningSoft: `var(--color-background-warning, color-mix(in srgb, var(--color-text-warning, #f59e0b) 15%, transparent))`,
    intelligentDanger: `var(--color-text-danger, #ef4444)`,
    intelligentDangerSoft: `var(--color-background-danger, color-mix(in srgb, var(--color-text-danger, #ef4444) 14%, transparent))`,
    intelligentBadgeNeutralSoft: `var(--color-background-tertiary, ${fbBgTertiary})`,
    intelligentBadgeSuccess: `var(--color-text-success, #22c55e)`,
    intelligentBadgeSuccessSoft: `var(--color-background-success, color-mix(in srgb, var(--color-text-success, #22c55e) 14%, transparent))`,
    intelligentBadgeWarning: `var(--color-text-warning, #f59e0b)`,
    intelligentBadgeWarningSoft: `var(--color-background-warning, color-mix(in srgb, var(--color-text-warning, #f59e0b) 15%, transparent))`,
    intelligentBadgeDanger: `var(--color-text-danger, #ef4444)`,
    intelligentBadgeDangerSoft: `var(--color-background-danger, color-mix(in srgb, var(--color-text-danger, #ef4444) 14%, transparent))`,
    intelligentChart1: `var(--color-ring-primary, ${fbRing})`,
    intelligentChart2: `var(--color-text-info, #3b82f6)`,
    intelligentChart3: `var(--color-text-success, #22c55e)`,
    intelligentChart4: `var(--color-text-warning, #f59e0b)`,
    intelligentChart5: `var(--color-text-danger, #ef4444)`,
    intelligentChart6: `var(--color-text-secondary, ${fbTextSecondary})`,
    intelligentRadiusSm: "6px",
    intelligentRadiusMd: "8px",
    intelligentRadiusLg: "10px",
    intelligentRadiusXl: "12px",
    intelligentSpaceSection: "18px",
    intelligentFieldGap: "16px",
    intelligentActionGap: "20px",
  } as Theme;
}

export const agyLightTheme = buildAntigravityTheme("light");
export const agyDarkTheme = buildAntigravityTheme("dark");
