import {
  parseSafeHttpUrl,
  readResponseStreamWithLimit,
  validatePublicUrlWithDns,
  type LookupFn,
} from "./security.js";

export interface ImageSearchResult {
  url: string;
  fallbackUrl?: string;
  title: string;
  sourceDomain: string;
  pageUrl?: string;
  width?: number;
  height?: number;
}

const WATERMARK_DOMAINS = [
  "699pic.com",
  "vjshi.com",
  "vcg.com",
  "veer.com",
  "nipic.com",
  "588ku.com",
  "ibaotu.com",
  "shutterstock.com",
  "gettyimages.com",
  "alamy.com",
  "istockphoto.com",
  "dreamstime.com",
  "123rf.com",
  "depositphotos.com",
  "vecteezy.com",
  "pikbest.com",
  "tukuppt.com",
  "ooopic.com",
  "huitu.com",
  "quanjing.com",
  "tuchong.com",
  "hellorf.com",
  "redocn.com",
  "photophoto.cn",
  "zcool.com.cn",
];

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

function isWatermarkCandidate(url: string, pageUrl?: string, title?: string): boolean {
  const lowerUrl = url.toLowerCase();
  if (/watermark|shuiyin|\/wm\/|sample[-_]?img/i.test(lowerUrl)) return true;
  const host = extractDomain(url);
  const pageHost = pageUrl ? extractDomain(pageUrl) : "";
  for (const d of WATERMARK_DOMAINS) {
    if (host === d || host.endsWith("." + d) || pageHost === d || pageHost.endsWith("." + d)) {
      return true;
    }
  }
  if (title && /摄图网|视觉中国|千图网|包图网|昵图网|光厂|VJ师网|正版图片下载/i.test(title)) {
    return true;
  }
  return false;
}

interface RawCandidate {
  url: string;
  fallbackUrl?: string;
  title: string;
  pageUrl?: string;
  width?: number;
  height?: number;
  priority: number;
}

async function queryBingImages(query: string): Promise<RawCandidate[]> {
  const endpoint = `https://www.bing.com/images/async?q=${encodeURIComponent(
    query
  )}&first=1&count=18&adlt=moderate&qft=+filterui:imagesize-large`;
  try {
    const res = await fetch(endpoint, {
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/m="(\{[^"]*?murl[^"]*?\})"/g)];
    const out: RawCandidate[] = [];
    for (const m of matches) {
      try {
        const jsonStr = m[1]
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, "&")
          .replace(/&#39;/g, "'");
        const obj = JSON.parse(jsonStr) as {
          murl?: string;
          turl?: string;
          t?: string;
          purl?: string;
        };
        if (!obj.murl) continue;
        const parsed = parseSafeHttpUrl(obj.murl);
        if (!parsed) continue;
        const watermarked = isWatermarkCandidate(obj.murl, obj.purl, obj.t);
        const isHttps = parsed.protocol === "https:";
        const rawThumb = obj.turl && parseSafeHttpUrl(obj.turl) ? obj.turl : undefined;
        // Request crisp 900px HD edge-cached copy from Bing CDN when falling back
        const thumbUrl =
          rawThumb && /mm\.bing\.net\/th\?/i.test(rawThumb) && !/[?&]w=\d+/i.test(rawThumb)
            ? `${rawThumb}&w=900&c=7&rs=1&p=0`
            : rawThumb;
        out.push({
          url: obj.murl,
          fallbackUrl: thumbUrl,
          title: (obj.t || query).trim().slice(0, 120),
          pageUrl: obj.purl,
          priority: (watermarked ? -10 : 5) + (isHttps ? 3 : 0),
        });
      } catch {
        // skip malformed entry
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function queryWikimediaImages(query: string): Promise<RawCandidate[]> {
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=6&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json`;
  try {
    const res = await fetch(endpoint, {
      headers: {
        "User-Agent": "agy-intelligence-ui/2.2 (Antigravity plugin; read-only image lookup)",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              descriptionurl?: string;
              width?: number;
              height?: number;
              thumbwidth?: number;
              thumbheight?: number;
              mime?: string;
            }>;
          }
        >;
      };
    };
    const pages = Object.values(data?.query?.pages || {});
    const out: RawCandidate[] = [];
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info || !/^image\/(jpeg|png|webp)$/i.test(info.mime || "")) continue;
      const w = info.thumbwidth || info.width || 0;
      const h = info.thumbheight || info.height || 0;
      if (w > 0 && w < 360) continue;
      const url = info.thumburl || info.url;
      if (!url || !parseSafeHttpUrl(url)) continue;
      out.push({
        url,
        fallbackUrl: info.url && info.url !== url ? info.url : undefined,
        title: (p.title || query).replace(/^File:/i, "").replace(/\.[^.]+$/, "").slice(0, 120),
        pageUrl: info.descriptionurl,
        width: w || undefined,
        height: h || undefined,
        // Prefer landscape photos slightly for 3:2 grids
        priority: w >= h ? 7 : 5,
      });
    }
    return out;
  } catch {
    return [];
  }
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECT_HOPS = 3;

export async function fetchWithSafeRedirects(
  rawUrl: string,
  init: {
    method: "GET" | "HEAD";
    headers?: Record<string, string>;
    timeoutMs: number;
    lookupFn?: LookupFn;
  }
): Promise<{ res: Response; finalUrl: URL } | null> {
  let currentHref = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const validated = await validatePublicUrlWithDns(currentHref, init.lookupFn);
    if (!validated) return null;

    const headers: Record<string, string> = {
      "User-Agent": BROWSER_UA,
      ...(init.headers || {}),
    };
    if (!headers.Referer) {
      headers.Referer = `${validated.origin}/`;
    }

    const res = await fetch(validated.href, {
      method: init.method,
      redirect: "manual",
      headers,
      signal: AbortSignal.timeout(init.timeoutMs),
    });

    if (REDIRECT_STATUSES.has(res.status)) {
      res.body?.cancel?.().catch(() => {});
      const loc = res.headers.get("location");
      if (!loc || hop === MAX_REDIRECT_HOPS) return null;
      try {
        currentHref = new URL(loc, validated.href).href;
      } catch {
        return null;
      }
      continue;
    }

    return { res, finalUrl: validated };
  }
  return null;
}

async function verifyImageReachable(url: string): Promise<boolean> {
  try {
    let result = await fetchWithSafeRedirects(url, {
      method: "HEAD",
      timeoutMs: 2200,
    });
    if (!result) return false;
    let { res } = result;
    if (res.status === 405 || res.status === 403) {
      res.body?.cancel?.().catch(() => {});
      result = await fetchWithSafeRedirects(url, {
        method: "GET",
        headers: { Range: "bytes=0-127" },
        timeoutMs: 2400,
      });
      if (!result) return false;
      res = result.res;
    }
    res.body?.cancel?.().catch(() => {});
    if (!res.ok && res.status !== 206) return false;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    return ct.startsWith("image/") || ct === "application/octet-stream";
  } catch {
    return false;
  }
}

export async function searchImages(query: string, count = 4): Promise<ImageSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  const limit = Math.max(1, Math.min(8, Math.floor(count) || 4));

  const [bingList, wikiList] = await Promise.all([
    queryBingImages(q),
    queryWikimediaImages(q),
  ]);

  // Deduplicate and sort by quality priority (clean non-watermark HTTPS first)
  const seen = new Set<string>();
  const merged = [...bingList, ...wikiList]
    .filter((item) => {
      const key = item.url.split("?")[0];
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.priority - a.priority);

  // Drop watermarked candidates unless we have almost nothing else
  const cleanPool = merged.filter((c) => c.priority >= 0);
  const pool = (cleanPool.length >= limit ? cleanPool : merged).slice(0, Math.max(limit * 3, 8));

  // Verify reachability concurrently
  const checks = await Promise.all(
    pool.map(async (c) => ({
      candidate: c,
      ok: await verifyImageReachable(c.url),
    }))
  );

  const verified: ImageSearchResult[] = [];
  for (const { candidate, ok } of checks) {
    if (verified.length >= limit) break;
    if (ok) {
      verified.push({
        url: candidate.url,
        fallbackUrl: candidate.fallbackUrl,
        title: candidate.title,
        sourceDomain: extractDomain(candidate.pageUrl || candidate.url),
        pageUrl: candidate.pageUrl,
        width: candidate.width,
        height: candidate.height,
      });
    }
  }

  // If strict origin verification left fewer than requested, fall back to reliable Bing thumbnails
  if (verified.length < limit) {
    for (const { candidate, ok } of checks) {
      if (verified.length >= limit) break;
      if (!ok && candidate.fallbackUrl) {
        verified.push({
          url: candidate.fallbackUrl,
          title: candidate.title,
          sourceDomain: extractDomain(candidate.pageUrl || candidate.url),
          pageUrl: candidate.pageUrl,
          width: candidate.width,
          height: candidate.height,
        });
      }
    }
  }

  return verified;
}

export const MAX_PROXY_BYTES = 3 * 1024 * 1024; // 3 MB hard streaming cap

export async function fetchImageAsDataUrl(
  rawUrl: string,
  options?: { maxBytes?: number; timeoutMs?: number; lookupFn?: LookupFn }
): Promise<string | null> {
  const maxBytes = options?.maxBytes ?? MAX_PROXY_BYTES;
  const timeoutMs = options?.timeoutMs ?? 3800;
  try {
    const result = await fetchWithSafeRedirects(rawUrl, {
      method: "GET",
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      timeoutMs,
      lookupFn: options?.lookupFn,
    });
    if (!result) return null;
    const { res } = result;
    if (!res.ok) {
      res.body?.cancel?.().catch(() => {});
      return null;
    }
    const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!ct.startsWith("image/")) {
      res.body?.cancel?.().catch(() => {});
      return null;
    }

    const buf = await readResponseStreamWithLimit(res, maxBytes);
    if (!buf || buf.byteLength === 0) return null;
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}
