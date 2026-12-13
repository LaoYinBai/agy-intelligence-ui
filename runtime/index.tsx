import katexCss from "katex/dist/katex.min.css?inline";
import { captureBridgeToken } from "./bridge-token";
import { RUNTIME_CSS } from "./styles";
import { detectAntigravityMode } from "./host-theme";
import { installFileContextMenu } from "./file-context-menu";
import { installLightboxAndImageBridge } from "./lightbox";
import { cleanupUserMarkdownBubbles, scanUserMarkdownBubbles } from "./user-markdown";
import { cleanupOpenUIBlocks, scanOpenUIBlocks } from "./openui-stream";

const RUNTIME_VERSION = "2.4.1";
const STYLE_ID = "agy-intelligence-ui-runtime-styles";

declare global {
  interface Window {
    __AGY_INTEL_RUNTIME__?: {
      version: string;
      dispose: () => void;
      rescan: () => void;
    };
  }
}

function injectStyles(): () => void {
  const existing = document.getElementById(STYLE_ID);
  if (existing) existing.remove();
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `${katexCss}\n${RUNTIME_CSS}`;
  document.head.appendChild(style);
  return () => style.remove();
}

function bootstrap() {
  captureBridgeToken();

  // Cleanly dispose previous instance on hot reload / re-injection
  if (window.__AGY_INTEL_RUNTIME__?.dispose) {
    try {
      window.__AGY_INTEL_RUNTIME__.dispose();
    } catch {
      // ignore
    }
  }

  const removeStyles = injectStyles();
  const removeContextMenu = installFileContextMenu();
  const removeLightbox = installLightboxAndImageBridge();

  let currentMode = detectAntigravityMode();
  let scheduled = false;

  const runScan = (forceThemeRefresh = false) => {
    const nextMode = detectAntigravityMode();
    const themeChanged = nextMode !== currentMode;
    if (themeChanged) currentMode = nextMode;
    scanOpenUIBlocks(themeChanged || forceThemeRefresh ? currentMode : undefined);
    scanUserMarkdownBubbles();
  };

  const scheduleScan = () => {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(() => {
      scheduled = false;
      runScan(false);
    }, 65);
  };

  // Pure event-driven MutationObserver — 0% CPU when idle, zero setInterval polling!
  const domObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (
        m.target instanceof HTMLElement &&
        m.target.closest(
          "[data-agy-intel-block], [data-agy-intel-usermd], .agy-intel-ctxmenu, .agy-intel-lightbox"
        )
      ) {
        continue;
      }
      scheduleScan();
      break;
    }
  });

  domObserver.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  // Watch live Antigravity theme switches on <html> / <body>
  const themeObserver = new MutationObserver(() => {
    const nextMode = detectAntigravityMode();
    if (nextMode !== currentMode) {
      currentMode = nextMode;
      runScan(true);
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style", "data-theme"],
  });
  themeObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class", "style", "data-theme"],
  });

  // Initial scan on mount
  runScan(true);

  window.__AGY_INTEL_RUNTIME__ = {
    version: RUNTIME_VERSION,
    rescan: () => runScan(true),
    dispose: () => {
      domObserver.disconnect();
      themeObserver.disconnect();
      removeContextMenu();
      removeLightbox();
      cleanupOpenUIBlocks();
      cleanupUserMarkdownBubbles();
      removeStyles();
      delete window.__AGY_INTEL_RUNTIME__;
    },
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
