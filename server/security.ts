import dns from "node:dns/promises";
import net from "node:net";
import path from "node:path";

/**
 * Only allow attaching CDP bridge to trusted local Antigravity host UI pages.
 * Strictly blocks external https:// / non-loopback http:// webviews, OAuth popups,
 * data:, blob:, file://, and devtools:// targets.
 */
export function isTrustedAntigravityTargetUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return false;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol === "vscode-file:") return true;
    if (u.protocol === "http:") {
      const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
      return host === "127.0.0.1" || host === "localhost" || host === "::1";
    }
    return false;
  } catch {
    return false;
  }
}

const DANGEROUS_OPEN_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".msi",
  ".msp",
  ".ps1",
  ".psm1",
  ".psd1",
  ".vbs",
  ".vbe",
  ".js",
  ".jse",
  ".wsf",
  ".wsh",
  ".scr",
  ".pif",
  ".lnk",
  ".hta",
  ".reg",
  ".cpl",
  ".jar",
  ".sh",
  ".bash",
  ".zsh",
  ".command",
  ".app",
  ".dmg",
  ".pkg",
  ".appimage",
]);

/**
 * Returns true if opening this file via OS default handler could execute code.
 * Callers downgrade `open` -> `reveal` (highlight in Explorer/Finder) for these files.
 */
export function isDangerousExecutablePath(filePath: string): boolean {
  const ext = path.extname(filePath.trim()).toLowerCase();
  return DANGEROUS_OPEN_EXTENSIONS.has(ext);
}

export function isPrivateIpAddress(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!ip) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (ip.startsWith("::ffff:")) {
    const tail = ip.slice(7);
    if (net.isIPv4(tail)) return isPrivateIpAddress(tail);
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (hexMatch) {
      const hi = Number.parseInt(hexMatch[1], 16);
      const lo = Number.parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateIpAddress(ipv4);
    }
    return true;
  }

  const ver = net.isIP(ip);
  if (ver === 4) {
    const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT RFC6598
    if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true;
    // Note: 198.18.0.0/15 is intentionally NOT blocked on DNS lookup because
    // Clash/Mihomo/Sing-box/Surge TUN Fake-IP mode maps public domains into 198.18.0.0/15.
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (ver === 6) {
    if (ip === "::" || ip === "::1") return true;
    // Unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
    if (/^(fc|fd|fe8|fe9|fea|feb|ff)/i.test(ip)) return true;
    // Discard / documentation prefixes
    if (/^(100::|2001:db8:)/i.test(ip)) return true;
    return false;
  }

  return true;
}

export function isUnsafeHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return true;
  if (
    h === "localhost" ||
    h === "ip6-localhost" ||
    h === "ip6-loopback" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".localhost") ||
    h.endsWith(".arpa")
  ) {
    return true;
  }
  if (net.isIP(h)) return isPrivateIpAddress(h);
  return false;
}

export function parseSafeHttpUrl(rawUrl: string): URL | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password) return null;
    if (isUnsafeHostname(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

export type LookupFn = (
  hostname: string
) => Promise<Array<{ address: string; family: number }>>;

const defaultLookup: LookupFn = async (hostname) =>
  dns.lookup(hostname, { all: true, verbatim: true });

/**
 * Validates URL syntax, hostname rules, AND every DNS-resolved IP address
 * to prevent SSRF via private IPs, IPv6-mapped loopback, or DNS rebinding.
 */
export async function validatePublicUrlWithDns(
  rawUrl: string,
  lookupFn: LookupFn = defaultLookup
): Promise<URL | null> {
  const parsed = parseSafeHttpUrl(rawUrl);
  if (!parsed) return null;
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    return isPrivateIpAddress(host) ? null : parsed;
  }
  try {
    const records = await lookupFn(host);
    if (!records || records.length === 0) return null;
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Streams a fetch Response body and aborts immediately if cumulative bytes exceed maxBytes,
 * preventing unbounded memory consumption when Content-Length is missing or spoofed.
 */
export async function readResponseStreamWithLimit(
  res: Response,
  maxBytes: number
): Promise<Buffer | null> {
  const declared = Number(res.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    await res.body?.cancel?.().catch(() => {});
    return null;
  }
  if (!res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    if (total === 0) return null;
    return Buffer.concat(chunks, total);
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  } finally {
    reader.releaseLock();
  }
}
