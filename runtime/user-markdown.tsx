import React, { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Heuristic to detect genuine Markdown syntax in user-sent messages,
 * leaving normal short plain-text chat messages 100% untouched.
 */
export function looksLikeMarkdown(raw: string): boolean {
  const text = raw.trim();
  if (text.length < 4) return false;
  // 1. Fenced code block
  if (/```[\s\S]*```/.test(text)) return true;
  // 2. Markdown heading
  if (/^#{1,6}\s+\S/m.test(text)) return true;
  // 3. Markdown table
  if (/\|.+\|\r?\n\|[\s:|-]+\|/m.test(text)) return true;
  // 4. Blockquote
  if (/^>\s+\S/m.test(text)) return true;
  // 5. Task list or 2+ list items
  if (/^\s*[-*+]\s+\[[ xX]\]\s+/m.test(text)) return true;
  const bulletLines = text.match(/^\s*(?:[-*+]|\d+\.)\s+\S/gm);
  if (bulletLines && bulletLines.length >= 2) return true;
  // 6. Bold / link / inline code
  if (/\*\*[^*\n]{1,120}\*\*/.test(text)) return true;
  if (/\[[^\]\n]{1,80}\]\((?:https?:\/\/|file:\/\/\/)[^)\s]+\)/.test(text)) return true;
  if (/`[^`\n]{2,100}`/.test(text)) return true;
  return false;
}

interface UserMdProps {
  markdown: string;
  rawEl: HTMLElement;
  contentContainer: HTMLElement;
}

function UserMarkdownView({ markdown, rawEl, contentContainer }: UserMdProps) {
  const [showRaw, setShowRaw] = useState(false);

  React.useEffect(() => {
    if (showRaw) {
      rawEl.classList.remove("agy-intel-hidden-src");
      contentContainer.classList.remove("agy-intel-usermd-expanded");
    } else {
      rawEl.classList.add("agy-intel-hidden-src");
      contentContainer.classList.add("agy-intel-usermd-expanded");
    }
    return () => {
      rawEl.classList.remove("agy-intel-hidden-src");
      contentContainer.classList.remove("agy-intel-usermd-expanded");
    };
  }, [showRaw, rawEl, contentContainer]);

  return (
    <div className="agy-intel-usermd-wrap" data-raw={showRaw ? "true" : "false"}>
      <div className="agy-intel-usermd-toolbar">
        <button
          type="button"
          className="agy-intel-usermd-pill"
          onClick={(e) => {
            e.stopPropagation();
            setShowRaw((v) => !v);
          }}
          title={showRaw ? "切换为 Markdown 渲染视图" : "查看原始 Markdown 文本"}
        >
          {showRaw ? "MD" : "源码"}
        </button>
      </div>
      {!showRaw && (
        <div className="agy-intel-usermd-body select-text">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

interface MountedUserMd {
  rawText: string;
  mountEl: HTMLDivElement;
  root: Root;
  rawEl: HTMLElement;
  contentContainer: HTMLElement;
}

const mountedMap = new WeakMap<HTMLElement, MountedUserMd>();
const allMounted = new Set<MountedUserMd>();

export function scanUserMarkdownBubbles() {
  // Prune detached React roots when user switches conversations or deletes messages
  for (const entry of Array.from(allMounted)) {
    if (!entry.mountEl.isConnected || !entry.rawEl.isConnected) {
      try {
        entry.root.unmount();
        entry.mountEl.remove();
      } catch {
        // ignore
      }
      allMounted.delete(entry);
    }
  }

  const contents = document.querySelectorAll<HTMLElement>(
    '[data-testid="user-message-bubble"] [data-testid="user-message-content"]'
  );
  for (const contentContainer of contents) {
    const rawEl = contentContainer.querySelector<HTMLElement>('[data-quotable="true"]');
    if (!rawEl) continue;
    const rawText = rawEl.textContent || "";
    const existing = mountedMap.get(rawEl);

    if (!looksLikeMarkdown(rawText)) {
      if (existing) {
        existing.root.unmount();
        existing.mountEl.remove();
        rawEl.classList.remove("agy-intel-hidden-src");
        contentContainer.classList.remove("agy-intel-usermd-expanded");
        mountedMap.delete(rawEl);
        allMounted.delete(existing);
      }
      continue;
    }

    if (existing && existing.rawText === rawText && existing.mountEl.isConnected) {
      continue;
    }

    if (existing) {
      existing.rawText = rawText;
      existing.root.render(
        <UserMarkdownView
          markdown={rawText}
          rawEl={rawEl}
          contentContainer={contentContainer}
        />
      );
      continue;
    }

    const mountEl = document.createElement("div");
    mountEl.setAttribute("data-agy-intel-usermd", "1");
    contentContainer.insertBefore(mountEl, rawEl);
    const root = createRoot(mountEl);
    const entry: MountedUserMd = {
      rawText,
      mountEl,
      root,
      rawEl,
      contentContainer,
    };
    mountedMap.set(rawEl, entry);
    allMounted.add(entry);
    root.render(
      <UserMarkdownView
        markdown={rawText}
        rawEl={rawEl}
        contentContainer={contentContainer}
      />
    );
  }
}

export function cleanupUserMarkdownBubbles() {
  for (const entry of Array.from(allMounted)) {
    try {
      entry.root.unmount();
      entry.mountEl.remove();
      entry.rawEl.classList.remove("agy-intel-hidden-src");
      entry.contentContainer.classList.remove("agy-intel-usermd-expanded");
    } catch {
      // ignore
    }
    allMounted.delete(entry);
  }
}
