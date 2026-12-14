export const RUNTIME_CSS = `
/* =========================================================
   agy-intelligence-ui v2.2 — Frameless Native Antigravity Styles
   Unified vertical rhythm, zero outer chrome, smooth streaming
   growth, photo galleries & native theme lightbox.
   ========================================================= */

[data-agy-intel-mount] {
  display: block;
  width: 100%;
  margin: 16px 0;
}

[data-agy-intel-mount]:first-child {
  margin-top: 4px;
}

[data-agy-intel-mount]:last-child {
  margin-bottom: 4px;
}

[data-agy-intel-mount] + [data-agy-intel-mount],
[data-agy-intel-mount] + .agy-intel-hidden-src + [data-agy-intel-mount] {
  margin-top: 12px;
}

.agy-intel-host {
  position: relative;
  margin: 0;
  padding: 0;
  width: 100%;
  min-width: 0;
  background: transparent;
  border: none;
  color: var(--foreground, #e5e7eb);
  font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
  animation: agy-intel-grow 210ms cubic-bezier(0.22, 1, 0.36, 1);
  transition: min-height 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.agy-intel-host[data-streaming="true"] {
  will-change: contents;
}

.agy-intel-host > * {
  animation: agy-intel-grow 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes agy-intel-grow {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes agy-intel-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.agy-intel-skeleton {
  width: 100%;
  height: 92px;
  border-radius: 12px;
  border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.14)));
  background: linear-gradient(
    90deg,
    var(--secondary, rgba(128, 128, 128, 0.08)) 25%,
    color-mix(in srgb, var(--secondary, rgba(128, 128, 128, 0.14)) 55%, var(--card, transparent)) 50%,
    var(--secondary, rgba(128, 128, 128, 0.08)) 75%
  );
  background-size: 200% 100%;
  animation: agy-intel-shimmer 1.5s ease-in-out infinite;
}

/* --- PhotoGrid / PhotoCollage & Native Lightbox --- */
.agy-intel-photo-frame:hover .agy-intel-photo-img {
  transform: scale(1.028);
}

.agy-intel-photo-frame:focus-visible {
  outline: 2px solid var(--primary, #8b5cf6);
  outline-offset: 2px;
}

.agy-intel-photo-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    var(--secondary, rgba(128, 128, 128, 0.08)) 25%,
    color-mix(in srgb, var(--secondary, rgba(128, 128, 128, 0.16)) 55%, var(--card, transparent)) 50%,
    var(--secondary, rgba(128, 128, 128, 0.08)) 75%
  );
  background-size: 200% 100%;
  animation: agy-intel-shimmer 1.4s ease-in-out infinite;
  pointer-events: none;
}

.agy-intel-collage-badge {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(15, 17, 23, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #f9fafb;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

/* --- MapView: Native Theme-Adaptive Google Maps Embed --- */
.agy-intel-map-wrap {
  position: relative;
  width: 100%;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.2)));
  background: var(--secondary, rgba(128, 128, 128, 0.1));
}

.agy-intel-map-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  transition: opacity 220ms ease, filter 220ms ease;
}

.agy-intel-map-iframe[data-dark-road="true"] {
  filter: invert(90%) hue-rotate(180deg) brightness(95%) contrast(92%) saturate(85%);
}

.agy-intel-map-controls {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 9px;
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.16));
  background: color-mix(in srgb, var(--card, #1e2030) 86%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
  opacity: 0.78;
  transition: opacity 150ms ease;
}

.agy-intel-map-wrap:hover .agy-intel-map-controls {
  opacity: 1;
}

.agy-intel-map-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--muted-foreground, #9ca3af);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
  text-decoration: none;
  line-height: 1.3;
  transition: background 120ms ease, color 120ms ease;
}

.agy-intel-map-btn:hover {
  color: var(--foreground, #f3f4f6);
}

.agy-intel-map-btn[data-active="true"] {
  background: var(--secondary, rgba(139, 92, 246, 0.22));
  color: var(--foreground, #f3f4f6);
}

.agy-intel-map-ext {
  padding: 3px 7px;
  font-size: 12px;
}

.agy-intel-map-label {
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 3;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.14));
  background: color-mix(in srgb, var(--card, #1e2030) 86%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--foreground, #f3f4f6);
  font-size: 12px;
  font-weight: 500;
  pointer-events: none;
}

.agy-intel-raw-svg {
  width: 100%;
  border-radius: 12px;
  padding: 12px;
  border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.2)));
  background: var(--card, var(--secondary, rgba(128, 128, 128, 0.06)));
  overflow: hidden;
}

.agy-intel-raw-svg svg {
  width: 100%;
  height: auto;
  display: block;
}

.agy-intel-host img {
  cursor: zoom-in;
}

.agy-intel-lightbox {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 56px;
  background: rgba(10, 12, 18, 0.84);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  animation: agy-intel-grow 150ms ease-out;
}

.agy-intel-lb-stage {
  max-width: min(92vw, 1120px);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.agy-intel-lb-img {
  max-width: 100%;
  max-height: calc(88vh - 68px);
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
  user-select: none;
}

.agy-intel-lb-caption {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.14));
  background: color-mix(in srgb, var(--card, #1e2030) 90%, transparent);
  color: var(--foreground, #f3f4f6);
  font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
}

.agy-intel-lb-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.agy-intel-lb-title {
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.agy-intel-lb-sub {
  font-size: 12px;
  color: var(--muted-foreground, #9ca3af);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.agy-intel-lb-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  font-size: 12px;
}

.agy-intel-lb-counter {
  color: var(--muted-foreground, #9ca3af);
  font-variant-numeric: tabular-nums;
}

.agy-intel-lb-source {
  color: var(--primary, #a78bfa);
  text-decoration: none;
  font-weight: 500;
}

.agy-intel-lb-source:hover {
  text-decoration: underline;
}

.agy-intel-lb-close,
.agy-intel-lb-nav {
  position: fixed;
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(24, 27, 38, 0.72);
  color: #f3f4f6;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 120ms ease, transform 120ms ease;
}

.agy-intel-lb-close:hover,
.agy-intel-lb-nav:hover {
  background: rgba(45, 50, 70, 0.92);
  transform: scale(1.06);
}

.agy-intel-lb-close { top: 20px; right: 20px; }
.agy-intel-lb-prev { left: 20px; top: 50%; transform: translateY(-50%); }
.agy-intel-lb-next { right: 20px; top: 50%; transform: translateY(-50%); }
.agy-intel-lb-prev:hover { transform: translateY(-50%) scale(1.06); }
.agy-intel-lb-next:hover { transform: translateY(-50%) scale(1.06); }

.agy-intel-lb-close svg,
.agy-intel-lb-nav svg {
  width: 18px;
  height: 18px;
}

@media (prefers-reduced-motion: reduce) {
  .agy-intel-host,
  .agy-intel-host > *,
  .agy-intel-skeleton,
  .agy-intel-photo-shimmer,
  .agy-intel-lightbox {
    animation: none !important;
    transition: none !important;
  }
}

.agy-intel-err {
  margin-top: 6px;
  font-size: 11.5px;
  padding: 6px 10px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--rt-color-error, #ef4444) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--rt-color-error, #ef4444) 32%, transparent);
  color: var(--rt-color-error, #f87171);
}

.agy-intel-hidden-src {
  display: none !important;
}

/* Ephemeral floating toast (only shown briefly on Copy / Submit) */
.agy-intel-float-toast {
  position: fixed;
  right: 18px;
  bottom: 72px;
  z-index: 2147483641;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--glass-border, var(--card-border, rgba(128, 128, 128, 0.25)));
  background: color-mix(in srgb, var(--card, var(--background, #24273a)) 95%, var(--background, #24273a));
  box-shadow: var(--glass-shadow, 0 10px 28px rgba(0, 0, 0, 0.35));
  color: var(--foreground, #e5e7eb);
  font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: 12px;
  font-weight: 500;
  pointer-events: none;
  animation: agy-intel-fadein 140ms ease-out;
}

/* --- Feature 2: Antigravity-native Right-Click Context Menu --- */
.agy-intel-ctxmenu {
  position: fixed;
  z-index: 2147483647;
  min-width: 210px;
  max-width: 320px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--glass-border, var(--card-border, rgba(128, 128, 128, 0.24)));
  background: color-mix(in srgb, var(--card, var(--background, #24273a)) 96%, var(--background, #24273a));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: var(--glass-shadow, 0 12px 32px rgba(0, 0, 0, 0.35));
  color: var(--foreground, #e5e7eb);
  font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: 12.5px;
  user-select: none;
}

.agy-intel-ctxpath {
  padding: 4px 8px 6px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--border, rgba(128, 128, 128, 0.15));
  font-size: 11px;
  color: var(--muted-foreground, #9ca3af);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.agy-intel-ctxitem {
  width: 100%;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--foreground, inherit);
  font-family: inherit;
  font-size: 12.5px;
  text-align: left;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: background 100ms ease, color 100ms ease;
}

.agy-intel-ctxitem:hover {
  background: var(--secondary, color-mix(in srgb, var(--primary, #8b5cf6) 15%, transparent));
  color: var(--foreground, inherit);
}

.agy-intel-ctxitem svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  opacity: 0.85;
}

.agy-intel-ctxsep {
  height: 1px;
  margin: 4px 6px;
  background: var(--border, rgba(128, 128, 128, 0.18));
}

/* --- Feature 3: User Sent Message Markdown Auto-Render --- */
.agy-intel-usermd-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.agy-intel-usermd-toolbar {
  position: absolute;
  top: -2px;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  pointer-events: none;
}

.agy-intel-usermd-pill {
  appearance: none;
  border: none;
  background: color-mix(in srgb, var(--card, var(--background, #24273a)) 84%, transparent);
  backdrop-filter: blur(8px);
  color: var(--muted-foreground, #9ca3af);
  font-family: inherit;
  font-size: 10px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 5px;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms ease, color 120ms ease, background 120ms ease;
}

[data-testid="user-message-bubble"]:hover .agy-intel-usermd-pill,
.agy-intel-usermd-wrap[data-raw="true"] .agy-intel-usermd-pill,
.agy-intel-usermd-pill:focus-visible {
  opacity: 0.78;
  pointer-events: auto;
}

.agy-intel-usermd-pill:hover {
  opacity: 1 !important;
  color: var(--foreground, inherit);
  background: var(--secondary, rgba(128, 128, 128, 0.16));
}

.agy-intel-usermd-body {
  color: var(--foreground, inherit);
  font-size: 13.5px;
  line-height: 1.55;
  word-break: break-word;
}

.agy-intel-usermd-body > *:first-child { margin-top: 0; }
.agy-intel-usermd-body > *:last-child { margin-bottom: 0; }

.agy-intel-usermd-body h1,
.agy-intel-usermd-body h2,
.agy-intel-usermd-body h3,
.agy-intel-usermd-body h4 {
  font-weight: 600;
  color: var(--foreground, inherit);
  margin: 0.6em 0 0.3em;
  line-height: 1.3;
}
.agy-intel-usermd-body h1 { font-size: 1.22em; }
.agy-intel-usermd-body h2 { font-size: 1.12em; }
.agy-intel-usermd-body h3 { font-size: 1.04em; }

.agy-intel-usermd-body p { margin: 0.35em 0; }
.agy-intel-usermd-body ul,
.agy-intel-usermd-body ol { margin: 0.35em 0; padding-left: 1.35em; }
.agy-intel-usermd-body li { margin: 0.18em 0; }

.agy-intel-usermd-body blockquote {
  margin: 0.45em 0;
  padding: 2px 0 2px 10px;
  border-left: 3px solid var(--primary, #8b5cf6);
  color: var(--muted-foreground, #9ca3af);
}

.agy-intel-usermd-body code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.88em;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--secondary, rgba(128, 128, 128, 0.14));
  color: var(--code-foreground, var(--foreground, inherit));
}

.agy-intel-usermd-body pre {
  margin: 0.45em 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
  background: var(--background, rgba(0, 0, 0, 0.2));
  overflow-x: auto;
}

.agy-intel-usermd-body pre code {
  padding: 0;
  background: transparent;
  font-size: 12px;
  line-height: 1.48;
}

.agy-intel-usermd-body table {
  border-collapse: collapse;
  width: 100%;
  margin: 0.45em 0;
  font-size: 12.5px;
}

.agy-intel-usermd-body th,
.agy-intel-usermd-body td {
  border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.2)));
  padding: 4px 8px;
  text-align: left;
}

.agy-intel-usermd-body th {
  background: var(--secondary, rgba(128, 128, 128, 0.1));
  font-weight: 600;
}

.agy-intel-usermd-body a {
  color: var(--primary, #8b5cf6);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.agy-intel-usermd-body hr {
  border: none;
  border-top: 1px solid var(--border, rgba(128, 128, 128, 0.2));
  margin: 0.6em 0;
}

.agy-intel-usermd-expanded {
  max-height: none !important;
  overflow: visible !important;
}
`;
