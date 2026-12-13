import { postHostBridge } from "./bridge-token";
import {
  copyToClipboard,
  showFloatingToast,
  showNativeContextMenu,
  type ContextMenuItem,
} from "./file-context-menu";

export interface LightboxItem {
  src: string;
  title?: string;
  subtitle?: string;
  sourceUrl?: string;
}

declare global {
  interface Window {
    __agyIntelBridge?: (payload: string) => void;
    __agyIntelResolveImg?: (reqId: string, dataUrl: string | null) => void;
    __agyIntelFetchImage?: (url: string) => Promise<string | null>;
    __agyIntelOpenLightbox?: (items: LightboxItem[], startIndex?: number) => void;
  }
}

const IMAGE_CACHE_MAX = 40;
const imageCache = new Map<string, string | null>();
const pendingFetches = new Map<string, Array<(dataUrl: string | null) => void>>();
let reqSeq = 1;

function fetchImageViaBridge(url: string): Promise<string | null> {
  if (!url || typeof url !== "string") return Promise.resolve(null);
  if (imageCache.has(url)) return Promise.resolve(imageCache.get(url) ?? null);
  if (typeof window.__agyIntelBridge !== "function") return Promise.resolve(null);

  const existing = pendingFetches.get(url);
  if (existing) {
    return new Promise((resolve) => existing.push(resolve));
  }

  return new Promise((resolve) => {
    const reqId = `img_${Date.now()}_${reqSeq++}`;
    const waiters: Array<(d: string | null) => void> = [resolve];
    pendingFetches.set(url, waiters);

    const finish = (dataUrl: string | null) => {
      pendingFetches.delete(url);
      if (imageCache.size >= IMAGE_CACHE_MAX) {
        const firstKey = imageCache.keys().next().value;
        if (firstKey !== undefined) imageCache.delete(firstKey);
      }
      imageCache.set(url, dataUrl);
      for (const fn of waiters) fn(dataUrl);
    };

    const timer = window.setTimeout(() => {
      if (reqResolvers.has(reqId)) {
        reqResolvers.delete(reqId);
        finish(null);
      }
    }, 7500);

    reqResolvers.set(reqId, (dataUrl) => {
      window.clearTimeout(timer);
      finish(dataUrl);
    });

    try {
      if (!postHostBridge({ action: "fetch-image", reqId, url })) {
        window.clearTimeout(timer);
        reqResolvers.delete(reqId);
        finish(null);
      }
    } catch {
      window.clearTimeout(timer);
      reqResolvers.delete(reqId);
      finish(null);
    }
  });
}

const reqResolvers = new Map<string, (dataUrl: string | null) => void>();

async function resolveCleanDataUrl(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith("data:image/")) return src;
  // Fetch through CDP Node bridge first to avoid browser CORS canvas taint
  const viaBridge = await fetchImageViaBridge(src);
  if (viaBridge && viaBridge.startsWith("data:image/")) return viaBridge;
  try {
    const res = await fetch(src, { mode: "cors", credentials: "omit" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function dataUrlToPngBlob(dataUrl: string): Promise<Blob | null> {
  return await new Promise<Blob | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx || canvas.width === 0 || canvas.height === 0) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => resolve(blob), "image/png");
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function copyImageToClipboard(src: string): Promise<boolean> {
  try {
    const dataUrl = await resolveCleanDataUrl(src);
    if (!dataUrl) return false;
    const pngBlob = await dataUrlToPngBlob(dataUrl);
    if (!pngBlob) return false;
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) return false;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

export async function saveImageToDisk(src: string, suggestedTitle?: string): Promise<boolean> {
  try {
    const dataUrl = await resolveCleanDataUrl(src);
    if (!dataUrl) return false;
    const extMatch = dataUrl.match(/^data:image\/([a-z0-9+.-]+);/i);
    let ext = (extMatch?.[1] || "png").toLowerCase().replace("jpeg", "jpg");
    if (ext.includes("+")) ext = ext.split("+")[0];
    const safeName = (suggestedTitle || "image")
      .replace(/[\\/:*?"<>|\r\n]+/g, "_")
      .trim()
      .slice(0, 48);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${safeName || "image"}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}

export function buildImageContextItems(src: string, title?: string): ContextMenuItem[] {
  const isHttp = /^https?:\/\//i.test(src);
  const items: ContextMenuItem[] = [
    {
      label: "复制图片",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
      onClick: () => {
        showFloatingToast("正在复制图片…");
        void copyImageToClipboard(src).then((ok) =>
          showFloatingToast(ok ? "已复制图片到剪贴板" : "复制图片失败")
        );
      },
    },
  ];
  if (isHttp) {
    items.push({
      label: "复制图片链接",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
      onClick: () => {
        void copyToClipboard(src).then((ok) =>
          showFloatingToast(ok ? "已复制图片链接" : "复制失败")
        );
      },
    });
  }
  items.push({
    label: "另存图片",
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    onClick: () => {
      void saveImageToDisk(src, title).then((ok) => {
        if (!ok) showFloatingToast("保存图片失败");
      });
    },
  });
  return items;
}

let activeOverlay: HTMLDivElement | null = null;
let keyHandler: ((e: KeyboardEvent) => void) | null = null;

function closeLightbox() {
  if (activeOverlay) {
    activeOverlay.remove();
    activeOverlay = null;
  }
  if (keyHandler) {
    window.removeEventListener("keydown", keyHandler, true);
    keyHandler = null;
  }
}

function openLightbox(items: LightboxItem[], startIndex = 0) {
  const valid = items.filter((i) => i && typeof i.src === "string" && i.src.trim().length > 0);
  if (valid.length === 0) return;

  closeLightbox();
  let idx = Math.max(0, Math.min(valid.length - 1, startIndex));

  const overlay = document.createElement("div");
  overlay.className = "agy-intel-lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeLightbox();
  });

  const stage = document.createElement("div");
  stage.className = "agy-intel-lb-stage";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "agy-intel-lb-close";
  closeBtn.setAttribute("aria-label", "关闭预览");
  closeBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  closeBtn.addEventListener("click", closeLightbox);

  const imgEl = document.createElement("img");
  imgEl.className = "agy-intel-lb-img";
  imgEl.referrerPolicy = "no-referrer";
  imgEl.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const cur = valid[idx];
    const targetSrc = cur?.src || imgEl.currentSrc || imgEl.src;
    if (!targetSrc) return;
    showNativeContextMenu(ev.clientX, ev.clientY, null, buildImageContextItems(targetSrc, cur?.title));
  });

  const captionBar = document.createElement("div");
  captionBar.className = "agy-intel-lb-caption";

  const metaCol = document.createElement("div");
  metaCol.className = "agy-intel-lb-meta";
  const titleEl = document.createElement("div");
  titleEl.className = "agy-intel-lb-title";
  const subEl = document.createElement("div");
  subEl.className = "agy-intel-lb-sub";
  metaCol.append(titleEl, subEl);

  const rightCol = document.createElement("div");
  rightCol.className = "agy-intel-lb-right";
  const counterEl = document.createElement("span");
  counterEl.className = "agy-intel-lb-counter";
  const sourceLink = document.createElement("a");
  sourceLink.className = "agy-intel-lb-source";
  sourceLink.target = "_blank";
  sourceLink.rel = "noopener noreferrer";
  sourceLink.textContent = "查看来源";
  rightCol.append(counterEl, sourceLink);
  captionBar.append(metaCol, rightCol);

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "agy-intel-lb-nav agy-intel-lb-prev";
  prevBtn.setAttribute("aria-label", "上一张");
  prevBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "agy-intel-lb-nav agy-intel-lb-next";
  nextBtn.setAttribute("aria-label", "下一张");
  nextBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

  let renderGen = 0;
  const renderCurrent = () => {
    const gen = ++renderGen;
    const cur = valid[idx];
    const cached = imageCache.get(cur.src);
    imgEl.setAttribute("data-orig-src", cur.src);
    imgEl.alt = cur.title || cur.subtitle || "图片预览";
    if (cached) {
      imgEl.src = cached;
    } else if (/^https?:\/\//i.test(cur.src) && typeof window.__agyIntelBridge === "function") {
      imgEl.removeAttribute("src");
      void fetchImageViaBridge(cur.src).then((dataUrl) => {
        if (gen !== renderGen) return;
        imgEl.src = dataUrl || cur.src;
      });
    } else {
      imgEl.src = cur.src;
    }
    titleEl.textContent = cur.title || "";
    titleEl.style.display = cur.title ? "" : "none";
    subEl.textContent = cur.subtitle || "";
    subEl.style.display = cur.subtitle ? "" : "none";
    counterEl.textContent = valid.length > 1 ? `${idx + 1} / ${valid.length}` : "";
    counterEl.style.display = valid.length > 1 ? "" : "none";
    if (cur.sourceUrl && /^https?:\/\//i.test(cur.sourceUrl)) {
      sourceLink.href = cur.sourceUrl;
      sourceLink.style.display = "";
    } else {
      sourceLink.style.display = "none";
    }
    const showNav = valid.length > 1;
    prevBtn.style.display = showNav ? "" : "none";
    nextBtn.style.display = showNav ? "" : "none";
    const hasFooter = !!(cur.title || cur.subtitle || valid.length > 1 || cur.sourceUrl);
    captionBar.style.display = hasFooter ? "" : "none";
  };

  prevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    idx = (idx - 1 + valid.length) % valid.length;
    renderCurrent();
  });
  nextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    idx = (idx + 1) % valid.length;
    renderCurrent();
  });

  stage.append(imgEl, captionBar);
  overlay.append(closeBtn, prevBtn, stage, nextBtn);
  document.body.appendChild(overlay);
  activeOverlay = overlay;
  renderCurrent();

  keyHandler = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === "ArrowLeft" && valid.length > 1) {
      e.preventDefault();
      idx = (idx - 1 + valid.length) % valid.length;
      renderCurrent();
    } else if (e.key === "ArrowRight" && valid.length > 1) {
      e.preventDefault();
      idx = (idx + 1) % valid.length;
      renderCurrent();
    }
  };
  window.addEventListener("keydown", keyHandler, true);
}

export function installLightboxAndImageBridge(): () => void {
  window.__agyIntelResolveImg = (reqId: string, dataUrl: string | null) => {
    const fn = reqResolvers.get(reqId);
    if (fn) {
      reqResolvers.delete(reqId);
      fn(dataUrl);
    }
  };
  window.__agyIntelFetchImage = fetchImageViaBridge;
  window.__agyIntelOpenLightbox = openLightbox;

  // Delegated click-to-lightbox for standalone OpenUI Image(...) elements
  const onClick = (ev: MouseEvent) => {
    const target = ev.target as HTMLElement | null;
    if (!target || target.tagName !== "IMG") return;
    if (target.closest("[data-agy-gallery-item], .agy-intel-lightbox")) return;
    const block = target.closest("[data-agy-intel-block]");
    if (!block) return;
    const img = target as HTMLImageElement;
    if (!img.src || img.naturalWidth < 40) return;
    openLightbox([{ src: img.currentSrc || img.src, title: img.alt || undefined }], 0);
  };

  document.addEventListener("click", onClick);

  return () => {
    document.removeEventListener("click", onClick);
    closeLightbox();
    delete window.__agyIntelResolveImg;
    delete window.__agyIntelFetchImage;
    delete window.__agyIntelOpenLightbox;
    reqResolvers.clear();
  };
}
