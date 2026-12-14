import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fetchImageAsDataUrl } from "./image-search.js";
import { isDangerousExecutablePath, isTrustedAntigravityTargetUrl } from "./security.js";

interface DevToolsTarget {
  id: string;
  type: string;
  title?: string;
  url?: string;
  webSocketDebuggerUrl?: string;
}

interface AttachedPage {
  id: string;
  ws: WebSocket;
  nextId: number;
  close: () => void;
}

function getPortFileCandidates(): string[] {
  const home = os.homedir();
  if (process.platform === "win32") {
    const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
    return [
      path.join(appData, "Antigravity", "DevToolsActivePort"),
      path.join(appData, "Antigravity - Insiders", "DevToolsActivePort"),
    ];
  }
  if (process.platform === "darwin") {
    return [
      path.join(home, "Library", "Application Support", "Antigravity", "DevToolsActivePort"),
      path.join(
        home,
        "Library",
        "Application Support",
        "Antigravity - Insiders",
        "DevToolsActivePort"
      ),
    ];
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
  return [
    path.join(xdg, "Antigravity", "DevToolsActivePort"),
    path.join(xdg, "Antigravity - Insiders", "DevToolsActivePort"),
  ];
}

function readActiveCdpPorts(): number[] {
  const ports = new Set<number>();
  for (const filePath of getPortFileCandidates()) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const firstLine = fs.readFileSync(filePath, "utf8").trim().split(/\r?\n/)[0]?.trim();
      const port = Number.parseInt(firstLine || "", 10);
      if (Number.isInteger(port) && port > 0 && port < 65536) {
        ports.add(port);
      }
    } catch {
      // ignore unreadable port file
    }
  }
  return Array.from(ports);
}

function handleSafeFileAction(
  action: string,
  rawPath: string
): { ok: boolean; status: "opened" | "revealed" | "downgraded" | "not_found" | "invalid" } {
  if (typeof rawPath !== "string" || !rawPath.trim() || rawPath.length > 512) {
    return { ok: false, status: "invalid" };
  }
  const cleaned = rawPath.trim().replace(/^["']+|["']+$/g, "");
  if (!cleaned || cleaned.includes('"') || cleaned.includes("\0")) {
    return { ok: false, status: "invalid" };
  }
  const resolved = path.resolve(cleaned);
  if (!fs.existsSync(resolved)) {
    return { ok: false, status: "not_found" };
  }

  // Never directly execute potentially dangerous scripts/binaries via OS default handler;
  // downgrade `open` -> `reveal` (highlight in Explorer/Finder) for safety.
  const downgraded = action === "open" && isDangerousExecutablePath(resolved);
  const effectiveAction = downgraded ? "reveal" : action;

  if (process.platform === "win32") {
    // Explorer is a GUI app: windowsHide MUST be false, and `/select,"<path>"` MUST use
    // windowsVerbatimArguments so Node doesn't wrap `/select,` itself inside quotes on paths with spaces.
    const winOpts = {
      detached: true,
      stdio: "ignore" as const,
      windowsHide: false,
      windowsVerbatimArguments: true,
    };
    if (effectiveAction === "reveal") {
      const child = spawn("explorer.exe", [`/select,"${resolved}"`], winOpts);
      child.unref();
      return { ok: true, status: downgraded ? "downgraded" : "revealed" };
    } else if (effectiveAction === "open") {
      const child = spawn("explorer.exe", [`"${resolved}"`], winOpts);
      child.unref();
      return { ok: true, status: "opened" };
    }
    return { ok: false, status: "invalid" };
  }

  const opts = { detached: true, stdio: "ignore" as const, windowsHide: false };

  if (process.platform === "darwin") {
    const args = effectiveAction === "reveal" ? ["-R", resolved] : [resolved];
    const child = spawn("open", args, opts);
    child.unref();
    return { ok: true, status: downgraded ? "downgraded" : effectiveAction === "reveal" ? "revealed" : "opened" };
  }

  // Linux
  const target =
    effectiveAction === "reveal" && fs.statSync(resolved).isFile()
      ? path.dirname(resolved)
      : resolved;
  const child = spawn("xdg-open", [target], opts);
  child.unref();
  return { ok: true, status: downgraded ? "downgraded" : effectiveAction === "reveal" ? "revealed" : "opened" };
}

export function startCdpBridge(resolveRuntimeJsPath: () => string): () => void {
  const attached = new Map<string, AttachedPage>();
  let stopped = false;
  let cachedScript = "";
  let cachedMtimeMs = 0;

  function loadRuntimeScript(): string | null {
    const p = resolveRuntimeJsPath();
    try {
      if (!fs.existsSync(p)) return null;
      const st = fs.statSync(p);
      if (st.mtimeMs !== cachedMtimeMs || !cachedScript) {
        cachedScript = fs.readFileSync(p, "utf8");
        cachedMtimeMs = st.mtimeMs;
      }
      return cachedScript || null;
    } catch {
      return null;
    }
  }

  function attachToTarget(target: DevToolsTarget, scriptSource: string) {
    if (!target.webSocketDebuggerUrl || attached.has(target.id)) return;
    let ws: WebSocket;
    try {
      ws = new WebSocket(target.webSocketDebuggerUrl);
    } catch {
      return;
    }

    const session: AttachedPage = {
      id: target.id,
      ws,
      nextId: 1,
      close: () => {
        try {
          ws.close();
        } catch {
          // ignore
        }
      },
    };
    attached.set(target.id, session);

    const send = (method: string, params?: Record<string, unknown>) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const id = session.nextId++;
      ws.send(JSON.stringify({ id, method, params }));
    };

    const bridgeToken = crypto.randomBytes(24).toString("hex");
    const wrappedScript = `window.__AGY_INTEL_BRIDGE_TOKEN__=${JSON.stringify(bridgeToken)};\n${scriptSource}`;

    ws.addEventListener("open", () => {
      if (stopped) {
        session.close();
        return;
      }
      send("Runtime.enable");
      send("Page.enable");
      send("Runtime.addBinding", { name: "__agyIntelBridge" });
      send("Page.addScriptToEvaluateOnNewDocument", { source: wrappedScript });
      send("Runtime.evaluate", {
        expression: wrappedScript,
        awaitPromise: false,
        returnByValue: false,
      });
    });

    ws.addEventListener("message", (ev) => {
      try {
        const msg = JSON.parse(String(ev.data));
        if (
          msg.method === "Runtime.bindingCalled" &&
          msg.params?.name === "__agyIntelBridge" &&
          typeof msg.params?.payload === "string"
        ) {
          const payload = JSON.parse(msg.params.payload);
          // Defense-in-depth: verify per-session random bridge token on every call
          if (!payload || typeof payload.token !== "string" || payload.token !== bridgeToken) {
            return;
          }
          if (payload.action === "open" || payload.action === "reveal") {
            const res = handleSafeFileAction(payload.action, payload.path);
            const toastMsg =
              res.status === "downgraded"
                ? "安全提示：可执行文件已改为打开所在位置"
                : res.status === "not_found"
                  ? "未找到该本地文件"
                  : null;
            if (toastMsg) {
              send("Runtime.evaluate", {
                expression: `window.__agyIntelToast && window.__agyIntelToast(${JSON.stringify(toastMsg)})`,
                awaitPromise: false,
                returnByValue: false,
              });
            }
          } else if (
            payload.action === "fetch-image" &&
            typeof payload.reqId === "string" &&
            typeof payload.url === "string"
          ) {
            const reqId = payload.reqId.slice(0, 64);
            const targetUrl = payload.url;
            void fetchImageAsDataUrl(targetUrl).then((dataUrl) => {
              send("Runtime.evaluate", {
                expression: `window.__agyIntelResolveImg && window.__agyIntelResolveImg(${JSON.stringify(
                  reqId
                )}, ${JSON.stringify(dataUrl)})`,
                awaitPromise: false,
                returnByValue: false,
              });
            });
          }
        }
      } catch {
        // ignore malformed message
      }
    });

    const detach = () => {
      if (attached.get(target.id) === session) {
        attached.delete(target.id);
      }
    };
    ws.addEventListener("close", detach);
    ws.addEventListener("error", detach);
  }

  async function discoverAndAttach() {
    if (stopped) return;
    const scriptSource = loadRuntimeScript();
    if (!scriptSource) return;

    const ports = readActiveCdpPorts();
    if (ports.length === 0) return;

    const seenIds = new Set<string>();
    for (const port of ports) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 1500);
        const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const targets = (await res.json()) as DevToolsTarget[];
        for (const t of targets) {
          if (
            t.type === "page" &&
            t.webSocketDebuggerUrl &&
            t.url &&
            isTrustedAntigravityTargetUrl(t.url)
          ) {
            seenIds.add(t.id);
            if (!attached.has(t.id)) {
              attachToTarget(t, scriptSource);
            }
          }
        }
      } catch {
        // port not listening right now
      }
    }

    for (const [id, session] of attached.entries()) {
      if (!seenIds.has(id)) {
        session.close();
        attached.delete(id);
      }
    }
  }

  // Initial attach + ultra-lightweight 6s loopback JSON discovery (zero subprocesses, zero WMI)
  void discoverAndAttach();
  const interval = setInterval(() => {
    void discoverAndAttach();
  }, 6000);
  interval.unref?.();

  return () => {
    stopped = true;
    clearInterval(interval);
    for (const session of attached.values()) {
      session.close();
    }
    attached.clear();
  };
}
