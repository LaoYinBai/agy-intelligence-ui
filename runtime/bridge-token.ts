declare global {
  interface Window {
    __AGY_INTEL_BRIDGE_TOKEN__?: string;
    __agyIntelBridge?: (payloadJson: string) => void;
  }
}

let capturedToken = "";

/**
 * Captures the per-session CDP bridge token injected by the host bridge into a
 * private closure and removes it from `window` immediately so untrusted page scripts
 * cannot read or replay it.
 */
export function captureBridgeToken(): void {
  if (typeof window.__AGY_INTEL_BRIDGE_TOKEN__ === "string" && window.__AGY_INTEL_BRIDGE_TOKEN__) {
    capturedToken = window.__AGY_INTEL_BRIDGE_TOKEN__;
    try {
      delete window.__AGY_INTEL_BRIDGE_TOKEN__;
    } catch {
      window.__AGY_INTEL_BRIDGE_TOKEN__ = undefined;
    }
  }
}

export function postHostBridge(payload: Record<string, unknown>): boolean {
  if (typeof window.__agyIntelBridge !== "function") return false;
  try {
    window.__agyIntelBridge(JSON.stringify({ ...payload, token: capturedToken }));
    return true;
  } catch {
    return false;
  }
}
