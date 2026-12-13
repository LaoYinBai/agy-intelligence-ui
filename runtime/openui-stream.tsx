import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Renderer } from "@openuidev/react-lang";
import type { OpenUIError } from "@openuidev/react-lang";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { agyLibrary } from "../src/library";
import { normalizeOpenUICode } from "../src/preprocess";
import { agyHostTheme, detectAntigravityMode } from "./host-theme";
import {
  copyToClipboard,
  sendOrFillComposer,
  showFloatingToast,
  showNativeContextMenu,
  type ContextMenuItem,
} from "./file-context-menu";
import { buildImageContextItems } from "./lightbox";

const OPENUI_ROOT_RE =
  /^\s*root\s*=\s*(?:Col|Row|Card|Grid|Box|Table|Chart|List|Title|Text|Form|Carousel|Svg|Markdown|ProgressBar|PhotoGrid|PhotoCollage|Image|MapView)\s*\(/m;

interface OpenUISlotProps {
  code: string;
  isStreaming: boolean;
  themeMode: "light" | "dark";
  sourceContainer: HTMLElement;
}

/**
 * Frameless, zero-chrome OpenUI renderer embedded seamlessly in chat prose.
 * Source inspection & copy live discreetly inside right-click context menu.
 */
function OpenUISlot({ code, isStreaming, themeMode, sourceContainer }: OpenUISlotProps) {
  const [showSource, setShowSource] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [lockedMinHeight, setLockedMinHeight] = useState<number>(0);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const hasRootStmt = OPENUI_ROOT_RE.test(code);

  // Smooth zero-jump streaming: hold height high-water mark while tokens stream in,
  // then release smoothly once settled so partial lines never cause layout bounce.
  useEffect(() => {
    if (!isStreaming) {
      setLockedMinHeight(0);
      return;
    }
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const h = Math.round(entries[0]?.contentRect?.height || 0);
      if (h > 0) {
        setLockedMinHeight((prev) => (h > prev ? h : prev));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isStreaming]);

  useEffect(() => {
    if (showSource) {
      sourceContainer.classList.remove("agy-intel-hidden-src");
    } else {
      sourceContainer.classList.add("agy-intel-hidden-src");
    }
    return () => {
      sourceContainer.classList.remove("agy-intel-hidden-src");
    };
  }, [showSource, sourceContainer]);

  const handleAction = useCallback(async (event: any) => {
    const type = String(event?.type ?? "");
    const params = (event?.params ?? {}) as Record<string, unknown>;

    if (type === "CopyToClipboard") {
      const text = String(params.text ?? event?.humanFriendlyMessage ?? "");
      const ok = await copyToClipboard(text);
      showFloatingToast(ok ? "已复制到剪贴板" : "复制失败");
      return;
    }

    if (type === "open_url" && typeof params.url === "string") {
      window.open(params.url, "_blank", "noopener,noreferrer");
      return;
    }

    if (type === "SendToChat" || type === "continue_conversation" || event?.humanFriendlyMessage) {
      const text = String(
        params.text ?? params.prompt ?? event?.humanFriendlyMessage ?? ""
      ).trim();
      if (!text) return;
      const mode = sendOrFillComposer(text, true);
      if (mode === "copied") {
        showFloatingToast("已复制指令，可粘贴发送");
      } else if (mode === "filled") {
        showFloatingToast("已填入输入框，按回车发送");
      }
    }
  }, []);

  const handleError = useCallback((errs: OpenUIError[]) => {
    const fatal = errs.filter((e) => e.severity !== "warning").map((e) => e.message);
    setErrors(fatal);
  }, []);

  const handleContextMenu = useCallback(
    (ev: React.MouseEvent<HTMLDivElement>) => {
      // Let file links / inputs keep their own context menus
      const el = ev.target as HTMLElement | null;
      if (el?.closest('[data-uri], a[href^="file://"], input, textarea')) return;
      ev.preventDefault();
      ev.stopPropagation();

      const photoFrame = el?.closest(".agy-intel-photo-frame");
      const targetImg =
        el?.tagName === "IMG"
          ? (el as HTMLImageElement)
          : (photoFrame?.querySelector("img") as HTMLImageElement | null);
      const imgSrc = targetImg?.currentSrc || targetImg?.src || "";
      const origSrc = targetImg?.getAttribute("data-orig-src") || imgSrc;
      const imgItems: ContextMenuItem[] = imgSrc
        ? buildImageContextItems(origSrc, targetImg?.alt || undefined)
        : [];

      const sourceItems: ContextMenuItem[] = [
        {
          label: showSource ? "隐藏 OpenUI 源码" : "查看 OpenUI 源码",
          iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
          separatorBefore: imgItems.length > 0,
          onClick: () => setShowSource((v) => !v),
        },
        {
          label: "复制 OpenUI 源码",
          iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
          onClick: () => {
            void copyToClipboard(code).then((ok) =>
              showFloatingToast(ok ? "已复制 OpenUI 源码" : "复制失败")
            );
          },
        },
      ];

      showNativeContextMenu(ev.clientX, ev.clientY, null, [...imgItems, ...sourceItems]);
    },
    [code, showSource]
  );

  return (
    <div
      ref={hostRef}
      className="agy-intel-host"
      data-agy-intel-block="1"
      data-streaming={isStreaming ? "true" : "false"}
      style={isStreaming && lockedMinHeight > 0 ? { minHeight: `${lockedMinHeight}px` } : undefined}
      onContextMenu={handleContextMenu}
    >
      {!hasRootStmt && isStreaming ? (
        <div className="agy-intel-skeleton" aria-busy="true" aria-label="正在生成交互组件" />
      ) : (
        <ThemeProvider
          mode={themeMode}
          lightTheme={agyHostTheme}
          darkTheme={agyHostTheme}
        >
          <Renderer
            response={normalizeOpenUICode(code)}
            library={agyLibrary}
            isStreaming={isStreaming}
            onAction={handleAction}
            onError={handleError}
          />
        </ThemeProvider>
      )}
      {!isStreaming && errors.length > 0 && (
        <div className="agy-intel-err">UI 解析异常：{errors[0]}</div>
      )}
    </div>
  );
}

interface MountedOpenUI {
  code: string;
  isStreaming: boolean;
  settleTimer: number | null;
  mountEl: HTMLDivElement;
  root: Root;
  sourceContainer: HTMLElement;
}

const mountedBlocks = new WeakMap<HTMLElement, MountedOpenUI>();
const allOpenUIBlocks = new Set<MountedOpenUI>();

function extractCodeFromPre(pre: HTMLElement): { lang: string; code: string } {
  const surface = pre.querySelector<HTMLElement>(".md-code-surface");
  const lineNodes = pre.querySelectorAll<HTMLElement>(".code-block .line-content");

  let lang = "";
  if (surface && surface.firstElementChild) {
    const headerRaw = (surface.firstElementChild.textContent || "").trim().toLowerCase();
    const firstWord = headerRaw.split(/\s+/)[0] || "";
    lang = firstWord;
  }

  if (lineNodes.length > 0) {
    const lines = Array.from(lineNodes).map((el) => el.textContent ?? "");
    return { lang, code: lines.join("\n").trim() };
  }

  const codeEl = pre.querySelector<HTMLElement>("code");
  if (codeEl) {
    const cls = `${pre.className || ""} ${codeEl.className || ""}`;
    const m = cls.match(/\blanguage-([a-z0-9_-]+)/i);
    if (m && !lang) lang = m[1].toLowerCase();
    return { lang, code: (codeEl.textContent || "").trim() };
  }

  return { lang, code: (pre.textContent || "").trim() };
}

function findOpenUICodeBlocks(): Array<{ pre: HTMLElement; container: HTMLElement; code: string }> {
  const results: Array<{ pre: HTMLElement; container: HTMLElement; code: string }> = [];
  const roots = document.querySelectorAll<HTMLElement>("[data-markdown-root]");

  for (const mdRoot of roots) {
    if (mdRoot.closest('[data-testid="user-message-bubble"], [data-agy-intel-block]')) continue;

    const pres = mdRoot.querySelectorAll<HTMLElement>("pre");
    for (const pre of pres) {
      if (pre.closest("[data-agy-intel-block]")) continue;

      const { lang, code } = extractCodeFromPre(pre);
      const isExplicitLang =
        lang === "openui" || lang === "openui-lang" || lang.startsWith("openui");

      // Immediately hide explicit ```openui blocks even on their first streaming token to avoid code-flash!
      if (isExplicitLang && !pre.classList.contains("agy-intel-hidden-src") && !mountedBlocks.has(pre)) {
        pre.classList.add("agy-intel-hidden-src");
      }

      if (!code && !isExplicitLang) continue;
      const isRootSnippet = code ? OPENUI_ROOT_RE.test(code) : false;

      if (isExplicitLang || isRootSnippet) {
        results.push({ pre, container: pre, code });
      }
    }
  }
  return results;
}

export function scanOpenUIBlocks(themeMode?: "light" | "dark") {
  // Prune detached React roots (e.g. after conversation switches or DOM virtualization)
  for (const entry of Array.from(allOpenUIBlocks)) {
    if (!entry.mountEl.isConnected || !entry.sourceContainer.isConnected) {
      try {
        if (entry.settleTimer !== null) window.clearTimeout(entry.settleTimer);
        entry.root.unmount();
        entry.mountEl.remove();
      } catch {
        // ignore
      }
      allOpenUIBlocks.delete(entry);
    }
  }

  const mode = themeMode ?? detectAntigravityMode();
  const candidates = findOpenUICodeBlocks();

  for (const { pre, container, code } of candidates) {
    const existing = mountedBlocks.get(pre);

    if (existing) {
      if (existing.code === code && existing.mountEl.isConnected) {
        if (themeMode) {
          existing.root.render(
            <OpenUISlot
              code={existing.code}
              isStreaming={existing.isStreaming}
              themeMode={mode}
              sourceContainer={existing.sourceContainer}
            />
          );
        }
        continue;
      }

      existing.code = code;
      existing.isStreaming = true;
      if (existing.settleTimer !== null) window.clearTimeout(existing.settleTimer);
      existing.settleTimer = window.setTimeout(() => {
        existing.isStreaming = false;
        existing.settleTimer = null;
        if (existing.mountEl.isConnected) {
          existing.root.render(
            <OpenUISlot
              code={existing.code}
              isStreaming={false}
              themeMode={detectAntigravityMode()}
              sourceContainer={existing.sourceContainer}
            />
          );
        }
      }, 650);

      existing.root.render(
        <OpenUISlot
          code={existing.code}
          isStreaming={true}
          themeMode={mode}
          sourceContainer={existing.sourceContainer}
        />
      );
      continue;
    }

    const mountEl = document.createElement("div");
    mountEl.setAttribute("data-agy-intel-mount", "1");
    container.parentElement?.insertBefore(mountEl, container);
    const root = createRoot(mountEl);

    const startsStreaming = !OPENUI_ROOT_RE.test(code);
    const entry: MountedOpenUI = {
      code,
      isStreaming: startsStreaming,
      settleTimer: null,
      mountEl,
      root,
      sourceContainer: container,
    };
    if (startsStreaming) {
      entry.settleTimer = window.setTimeout(() => {
        entry.isStreaming = false;
        entry.settleTimer = null;
        if (entry.mountEl.isConnected) {
          entry.root.render(
            <OpenUISlot
              code={entry.code}
              isStreaming={false}
              themeMode={detectAntigravityMode()}
              sourceContainer={entry.sourceContainer}
            />
          );
        }
      }, 650);
    }
    mountedBlocks.set(pre, entry);
    allOpenUIBlocks.add(entry);

    root.render(
      <OpenUISlot
        code={code}
        isStreaming={startsStreaming}
        themeMode={mode}
        sourceContainer={container}
      />
    );
  }
}

export function cleanupOpenUIBlocks() {
  for (const entry of Array.from(allOpenUIBlocks)) {
    try {
      if (entry.settleTimer !== null) window.clearTimeout(entry.settleTimer);
      entry.root.unmount();
      entry.mountEl.remove();
      entry.sourceContainer.classList.remove("agy-intel-hidden-src");
    } catch {
      // ignore
    }
    allOpenUIBlocks.delete(entry);
  }
}
