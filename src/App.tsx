import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import { Renderer } from "@openuidev/react-lang";
import type { OpenUIError } from "@openuidev/react-lang";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { agyLibrary } from "./library";
import { normalizeOpenUICode } from "./preprocess";
import { agyDarkTheme, agyLightTheme } from "./theme";
import { PRESET_DEMOS } from "./presets";

interface StructuredPayload {
  code?: string;
  title?: string;
  subtitle?: string;
  showSourceToggle?: boolean;
  mode?: "inline" | "gallery";
}

async function copyText(text: string): Promise<boolean> {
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

function extractPayload(data: unknown): StructuredPayload | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  const code = typeof obj.code === "string" ? obj.code : undefined;
  const title = typeof obj.title === "string" ? obj.title : undefined;
  const subtitle = typeof obj.subtitle === "string" ? obj.subtitle : undefined;
  const showSourceToggle =
    typeof obj.showSourceToggle === "boolean" ? obj.showSourceToggle : true;
  const mode = obj.mode === "gallery" ? "gallery" : "inline";
  if (!code && mode !== "gallery") return null;
  return { code, title, subtitle, showSourceToggle, mode };
}

export function AppRoot(): React.JSX.Element {
  const appRef = useRef<App | null>(null);
  const [themeMode, setThemeMode] = useState<"light" | "dark">(() =>
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );
  const [payload, setPayload] = useState<StructuredPayload | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>(PRESET_DEMOS[0].id);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showSource, setShowSource] = useState<boolean>(false);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [liveState, setLiveState] = useState<Record<string, unknown> | null>(null);
  const [toast, setToast] = useState<string>("");
  const [caps, setCaps] = useState<{
    message: boolean;
    updateModelContext: boolean;
    openLinks: boolean;
  }>({ message: false, updateModelContext: false, openLinks: false });

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 2400);
  }, []);

  useEffect(() => {
    const app = new App({ name: "agy-intelligence-ui", version: "2.3.2" }, {});
    appRef.current = app;

    const syncHostContext = (ctx: ReturnType<App["getHostContext"]>) => {
      if (!ctx) return;
      if (ctx.theme === "dark" || ctx.theme === "light") {
        setThemeMode(ctx.theme);
        applyDocumentTheme(ctx.theme);
      }
      if (ctx.styles?.variables) {
        applyHostStyleVariables(ctx.styles.variables);
      }
    };

    // Register handlers BEFORE connect() so no tool input/result notification is missed.
    app.ontoolinput = ({ arguments: args }) => {
      const parsed = extractPayload(args);
      if (parsed) {
        setPayload(parsed);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }
    };

    app.ontoolresult = (result) => {
      const fromStructured = extractPayload(result.structuredContent);
      if (fromStructured) {
        setPayload(fromStructured);
        setIsLoading(false);
        return;
      }
      setPayload({ mode: "gallery" });
      setIsLoading(false);
    };

    app.ontoolcancelled = () => {
      setIsLoading(false);
    };

    app.onhostcontextchanged = (ctx) => {
      syncHostContext(ctx);
    };

    let cancelled = false;
    app
      .connect()
      .then(() => {
        if (cancelled) return;
        syncHostContext(app.getHostContext());
        const hostCaps = app.getHostCapabilities();
        setCaps({
          message: Boolean(hostCaps?.message),
          updateModelContext: Boolean(hostCaps?.updateModelContext),
          openLinks: Boolean(hostCaps?.openLinks),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setPayload({ mode: "gallery" });
          setIsLoading(false);
        }
      });

    // If opened standalone in a browser for preview, fall back to gallery quickly.
    const fallbackTimer = window.setTimeout(() => {
      setPayload((cur) => cur ?? { mode: "gallery" });
      setIsLoading(false);
    }, 1200);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const activePreset = useMemo(
    () => PRESET_DEMOS.find((p) => p.id === activePresetId) ?? PRESET_DEMOS[0],
    [activePresetId]
  );

  const isGallery = payload?.mode === "gallery" || !payload?.code;
  const effectiveCode = isGallery ? activePreset.code : payload?.code ?? "";
  const effectiveTitle = isGallery ? activePreset.title : payload?.title;
  const effectiveSubtitle = isGallery ? activePreset.subtitle : payload?.subtitle;

  const handleAction = useCallback(
    async (event: any) => {
      const type = String(event?.type ?? "");
      const params = (event?.params ?? {}) as Record<string, unknown>;
      const app = appRef.current;

      if (type === "CopyToClipboard") {
        const text = String(params.text ?? event?.humanFriendlyMessage ?? "");
        const ok = await copyText(text);
        flashToast(ok ? "已复制到剪贴板" : "复制失败");
        return;
      }

      if (type === "open_url" && typeof params.url === "string") {
        if (app && caps.openLinks) {
          await app.openLink({ url: params.url });
        } else {
          window.open(params.url, "_blank", "noopener,noreferrer");
        }
        return;
      }

      if (type === "SendToChat" || type === "continue_conversation" || event?.humanFriendlyMessage) {
        const text = String(
          params.text ?? params.prompt ?? event?.humanFriendlyMessage ?? ""
        ).trim();
        if (!text) return;

        if (app && caps.message) {
          try {
            await app.sendMessage({
              role: "user",
              content: [{ type: "text", text }],
            });
            flashToast("已发送到当前对话");
            return;
          } catch {
            // Fall back to updateModelContext / clipboard below
          }
        }
        if (app && caps.updateModelContext) {
          try {
            await app.updateModelContext({
              content: [
                {
                  type: "text",
                  text,
                  _meta: {
                    "com.google.antigravity/ui": {
                      label: effectiveTitle || "Intelligence UI",
                    },
                  },
                } as any,
              ],
            });
            flashToast("已附加到下条消息上下文");
            return;
          } catch {
            // Fall back to clipboard
          }
        }
        const ok = await copyText(text);
        flashToast(ok ? "已复制交互指令，可直接粘贴发送" : "无法发送到对话");
      }
    },
    [caps, effectiveTitle, flashToast]
  );

  const handleStateUpdate = useCallback((state: Record<string, unknown>) => {
    setLiveState(state);
  }, []);

  const handleErrors = useCallback((errors: OpenUIError[]) => {
    const fatal = errors
      .filter((e) => e.severity !== "warning")
      .map((e) => e.message);
    setParseErrors(fatal);
  }, []);

  const handleSyncContext = useCallback(async () => {
    const app = appRef.current;
    if (!app || !caps.updateModelContext || !liveState) return;
    const summary = JSON.stringify(liveState, null, 2);
    try {
      await app.updateModelContext({
        content: [
          {
            type: "text",
            text: `用户当前在「${effectiveTitle || "Intelligence UI"}」中选择的交互状态：\n\`\`\`json\n${summary}\n\`\`\``,
            _meta: {
              "com.google.antigravity/ui": {
                label: `${effectiveTitle || "UI"} 状态`,
              },
            },
          } as any,
        ],
      });
      flashToast("已同步当前交互状态到输入框");
    } catch {
      flashToast("同步状态失败");
    }
  }, [caps.updateModelContext, effectiveTitle, flashToast, liveState]);

  return (
    <div className="agy-shell">
      {(effectiveTitle || isGallery) && (
        <div className="agy-header">
          <div className="agy-header-left">
            <span className="agy-dot" />
            <div style={{ minWidth: 0 }}>
              {effectiveTitle && <div className="agy-title">{effectiveTitle}</div>}
              {effectiveSubtitle && <div className="agy-subtitle">{effectiveSubtitle}</div>}
            </div>
          </div>
          {isGallery && (
            <div className="agy-preset-tabs">
              {PRESET_DEMOS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="agy-tab"
                  data-active={preset.id === activePreset.id ? "true" : "false"}
                  onClick={() => {
                    setActivePresetId(preset.id);
                    setLiveState(null);
                    setParseErrors([]);
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="agy-loading">
          <span className="agy-dot" />
          正在渲染 Intelligence UI…
        </div>
      ) : (
        <div className="agy-canvas">
          <ThemeProvider
            mode={themeMode}
            lightTheme={agyLightTheme}
            darkTheme={agyDarkTheme}
          >
            <Renderer
              response={normalizeOpenUICode(effectiveCode)}
              library={agyLibrary}
              onAction={handleAction}
              onStateUpdate={handleStateUpdate}
              onError={handleErrors}
            />
          </ThemeProvider>
        </div>
      )}

      {parseErrors.length > 0 && (
        <div className="agy-error">
          OpenUI 解析提示：{parseErrors[0]}
        </div>
      )}

      {showSource && effectiveCode && (
        <pre className="agy-code">{effectiveCode}</pre>
      )}

      <div className="agy-footer">
        <span>
          agy-intelligence-ui
          {toast ? (
            <>
              {" · "}
              <span className="agy-toast">{toast}</span>
            </>
          ) : null}
        </span>
        <div className="agy-actions">
          {caps.updateModelContext && liveState && Object.keys(liveState).length > 0 && (
            <button
              type="button"
              className="agy-btn agy-btn-accent"
              onClick={handleSyncContext}
            >
              同步状态到下条消息
            </button>
          )}
          {(payload?.showSourceToggle ?? true) && (
            <button
              type="button"
              className="agy-btn"
              onClick={() => setShowSource((v) => !v)}
            >
              {showSource ? "隐藏源码" : "查看源码"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
