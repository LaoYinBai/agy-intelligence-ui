import { postHostBridge } from "./bridge-token";

export interface BridgePayload {
  action: "open" | "reveal";
  path: string;
}

export interface ContextMenuItem {
  label: string;
  iconSvg: string;
  onClick: () => void;
  separatorBefore?: boolean;
}

export function callHostBridge(payload: BridgePayload): boolean {
  return postHostBridge({ action: payload.action, path: payload.path });
}

let toastTimer: number | null = null;
let activeToast: HTMLDivElement | null = null;

export function showFloatingToast(msg: string) {
  if (activeToast) {
    activeToast.remove();
    activeToast = null;
  }
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  const el = document.createElement("div");
  el.className = "agy-intel-float-toast";
  el.textContent = msg;
  document.body.appendChild(el);
  activeToast = el;
  toastTimer = window.setTimeout(() => {
    el.remove();
    if (activeToast === el) activeToast = null;
    toastTimer = null;
  }, 2000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Inserts text into Antigravity's composer box and optionally triggers Enter/Submit
 * so interactive quiz/form submissions feel truly native.
 */
export function sendOrFillComposer(text: string, autoSubmit = true): "sent" | "filled" | "copied" {
  try {
    const box = document.querySelector('[data-testid="agent-input-box"]');
    const editable = (box?.querySelector('[contenteditable="true"], textarea') ??
      document.querySelector('[data-testid="agent-input-box"] [contenteditable="true"]')) as HTMLElement | null;
    if (editable) {
      editable.focus();
      if (editable instanceof HTMLTextAreaElement) {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value"
        )?.set;
        setter?.call(editable, text);
        editable.dispatchEvent(new Event("input", { bubbles: true }));
      } else {
        document.execCommand("selectAll", false);
        document.execCommand("insertText", false, text);
      }

      if (autoSubmit && box) {
        window.setTimeout(() => {
          const submitBtn = box.querySelector<HTMLButtonElement>(
            'button[type="submit"]:not(:disabled), button[data-testid*="send"]:not(:disabled), button[aria-label*="Send"]:not(:disabled), button[aria-label*="发送"]:not(:disabled)'
          );
          if (submitBtn) {
            submitBtn.click();
          }
        }, 60);
        return "sent";
      }
      return "filled";
    }
  } catch {
    // fallback below
  }
  void copyToClipboard(text);
  return "copied";
}

function decodeFileUriToPath(uri: string): string | null {
  try {
    const clean = uri.split("#")[0].split("?")[0];
    if (!/^file:\/\//i.test(clean)) return null;
    let p = decodeURIComponent(clean.replace(/^file:\/\/(?:localhost)?/i, ""));
    if (/^\/[A-Za-z]:\//.test(p)) {
      p = p.slice(1).replace(/\//g, "\\");
    } else if (/^[A-Za-z]:\//.test(p)) {
      p = p.replace(/\//g, "\\");
    }
    return p || null;
  } catch {
    return null;
  }
}

function looksLikeLocalPath(raw: string): string | null {
  const s = raw.trim().replace(/^["'`(<[]+|["'`>)\],;。，]+$/g, "");
  if (!s || s.length > 320 || /\r|\n/.test(s)) return null;
  if (/^file:\/\//i.test(s)) return decodeFileUriToPath(s);
  // Strip trailing :line or :line:col or #L10-L20
  const stripped = s.split("#")[0].replace(/:\d+(?::\d+)?$/, "");
  if (/^[A-Za-z]:[\\/][^<>:"|?*]+$/.test(stripped)) {
    return stripped.replace(/\//g, "\\");
  }
  if (/^\/(?:Users|home|opt|etc|var|tmp|mnt|Volumes|Applications|Library)\/[^\s]+$/.test(stripped)) {
    return stripped;
  }
  return null;
}

function resolveFilePathFromTarget(target: EventTarget | null): string | null {
  if (!(target instanceof HTMLElement)) return null;

  const uriEl = target.closest("[data-uri]") as HTMLElement | null;
  if (uriEl) {
    const uri = uriEl.getAttribute("data-uri") || "";
    const decoded = decodeFileUriToPath(uri);
    if (decoded) return decoded;
    const title = uriEl.getAttribute("title") || "";
    const fromTitle = looksLikeLocalPath(title);
    if (fromTitle) return fromTitle;
  }

  const linkEl = target.closest('a[href^="file://"]') as HTMLAnchorElement | null;
  if (linkEl) {
    const decoded = decodeFileUriToPath(linkEl.getAttribute("href") || "");
    if (decoded) return decoded;
  }

  const codeEl = target.closest("code, [title]") as HTMLElement | null;
  if (codeEl && codeEl.closest('[data-markdown-root], [data-testid="user-message-bubble"]')) {
    const fromTitle = looksLikeLocalPath(codeEl.getAttribute("title") || "");
    if (fromTitle) return fromTitle;
    const fromText = looksLikeLocalPath(codeEl.textContent || "");
    if (fromText) return fromText;
  }

  const sel = window.getSelection()?.toString() || "";
  const fromSel = looksLikeLocalPath(sel);
  if (fromSel) return fromSel;

  return null;
}

let activeMenu: HTMLDivElement | null = null;

export function closeContextMenu() {
  if (activeMenu) {
    activeMenu.remove();
    activeMenu = null;
  }
}

export function showNativeContextMenu(
  x: number,
  y: number,
  headerText: string | null,
  items: ContextMenuItem[]
) {
  closeContextMenu();
  const menu = document.createElement("div");
  menu.className = "agy-intel-ctxmenu";
  menu.setAttribute("role", "menu");

  if (headerText) {
    const pathBar = document.createElement("div");
    pathBar.className = "agy-intel-ctxpath";
    pathBar.title = headerText;
    pathBar.textContent = headerText;
    menu.appendChild(pathBar);
  }

  for (const item of items) {
    if (item.separatorBefore) {
      const sep = document.createElement("div");
      sep.className = "agy-intel-ctxsep";
      menu.appendChild(sep);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "agy-intel-ctxitem";
    btn.setAttribute("role", "menuitem");
    btn.innerHTML = `${item.iconSvg}<span></span>`;
    const span = btn.querySelector("span");
    if (span) span.textContent = item.label;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      closeContextMenu();
      item.onClick();
    });
    menu.appendChild(btn);
  }

  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const left = Math.min(x, window.innerWidth - rect.width - 8);
  const top = Math.min(y, window.innerHeight - rect.height - 8);
  menu.style.left = `${Math.max(8, left)}px`;
  menu.style.top = `${Math.max(8, top)}px`;
  activeMenu = menu;
}

export function installFileContextMenu(): () => void {
  const onContextMenu = (ev: MouseEvent) => {
    const filePath = resolveFilePathFromTarget(ev.target);
    if (!filePath) return;
    ev.preventDefault();
    ev.stopPropagation();
    showNativeContextMenu(ev.clientX, ev.clientY, filePath, [
      {
        label: "用默认应用打开",
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
        onClick: () => {
          callHostBridge({ action: "open", path: filePath });
        },
      },
      {
        label: "打开文件所在位置",
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
        onClick: () => {
          callHostBridge({ action: "reveal", path: filePath });
        },
      },
      {
        label: "复制完整路径",
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
        onClick: () => {
          void copyToClipboard(filePath).then((ok) => {
            if (ok) showFloatingToast("已复制路径");
          });
        },
      },
    ]);
  };

  const onPointerDown = (ev: MouseEvent) => {
    if (activeMenu && ev.target instanceof Node && !activeMenu.contains(ev.target)) {
      closeContextMenu();
    }
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") closeContextMenu();
  };

  const onScroll = () => closeContextMenu();

  document.addEventListener("contextmenu", onContextMenu, true);
  document.addEventListener("mousedown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("scroll", onScroll, true);
  (window as any).__agyIntelToast = showFloatingToast;

  return () => {
    closeContextMenu();
    delete (window as any).__agyIntelToast;
    if (activeToast) {
      activeToast.remove();
      activeToast = null;
    }
    document.removeEventListener("contextmenu", onContextMenu, true);
    document.removeEventListener("mousedown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("scroll", onScroll, true);
  };
}
