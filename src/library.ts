import React, { useEffect, useRef, useState } from "react";
import { library as intelligentUiLibrary } from "@openuidev/intelligent-ui-library";
import { defineAction, defineComponent } from "@openuidev/react-lang";
import { z } from "zod";

interface GalleryPhotoItem {
  src: string;
  title?: string;
  subtitle?: string;
  fallbackSrc?: string;
  sourceUrl?: string;
}

const GalleryPhotoSchema = z.object({
  src: z.string().describe("Verified https:// image URL from search_images"),
  title: z.string().optional().describe("Concise bold caption under the photo"),
  subtitle: z.string().optional().describe("Concise secondary caption"),
  fallbackSrc: z.string().optional().describe("Optional fallback thumbnail URL"),
  sourceUrl: z.string().optional().describe("Optional source webpage URL shown in lightbox"),
});

function isHttpImageUrl(rawUrl: string): boolean {
  return /^https?:\/\//i.test(rawUrl.trim());
}

function ResilientPhoto({
  item,
  aspectRatio,
  fillBox,
  radius,
  onClick,
  badgeText,
}: {
  item: GalleryPhotoItem;
  aspectRatio?: number;
  fillBox?: boolean;
  radius: string;
  onClick: (resolvedSrc: string) => void;
  badgeText?: string;
}) {
  const canBridge = typeof (window as any).__agyIntelFetchImage === "function";
  const preferLocalNode = canBridge && isHttpImageUrl(item.src || "");

  const [stage, setStage] = useState<"local-node" | "primary" | "fallback" | "failed">(
    preferLocalNode ? "local-node" : "primary"
  );
  const [activeSrc, setActiveSrc] = useState<string>(preferLocalNode ? "" : item.src || "");
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fallbackRef = useRef<string | undefined>(item.fallbackSrc);
  fallbackRef.current = item.fallbackSrc;

  useEffect(() => {
    let cancelled = false;
    const fetcher = (window as any).__agyIntelFetchImage as
      | ((url: string) => Promise<string | null>)
      | undefined;
    const useLocalNode = typeof fetcher === "function" && isHttpImageUrl(item.src || "");

    setLoaded(false);

    if (useLocalNode && item.src) {
      setStage("local-node");
      setActiveSrc("");
      void (async () => {
        const primaryData = await fetcher!(item.src);
        if (cancelled) return;
        if (primaryData) {
          setActiveSrc(primaryData);
          return;
        }
        const fb = fallbackRef.current;
        if (fb && fb !== item.src && isHttpImageUrl(fb)) {
          const fallbackData = await fetcher!(fb);
          if (cancelled) return;
          if (fallbackData) {
            setActiveSrc(fallbackData);
            return;
          }
        }
        // Last resort: let browser try directly
        setStage("fallback");
        setActiveSrc(fb || item.src);
      })();
    } else {
      setStage("primary");
      setActiveSrc(item.src || "");
    }

    return () => {
      cancelled = true;
    };
  }, [item.src]);

  // Guard against cached/instant images where browser won't re-fire onLoad
  useEffect(() => {
    const el = imgRef.current;
    if (activeSrc && el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  // Fast watchdog only when running outside CDP runtime (e.g. standalone MCP App iframe)
  useEffect(() => {
    if (loaded || stage !== "primary" || !item.fallbackSrc || item.fallbackSrc === activeSrc) return;
    const timer = window.setTimeout(() => {
      setStage("fallback");
      setActiveSrc(item.fallbackSrc || "");
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [loaded, stage, activeSrc, item.fallbackSrc]);

  const isVisible = loaded || activeSrc.startsWith("data:image/");

  const handleError = () => {
    if (stage === "primary" && item.fallbackSrc && item.fallbackSrc !== item.src) {
      setStage("fallback");
      setActiveSrc(item.fallbackSrc);
      return;
    }
    setStage("failed");
  };

  return React.createElement(
    "div",
    {
      className: "agy-intel-photo-frame",
      "data-agy-gallery-item": "1",
      role: "button",
      tabIndex: 0,
      onClick: () => {
        if (stage !== "failed" && activeSrc) onClick(activeSrc);
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if ((e.key === "Enter" || e.key === " ") && stage !== "failed" && activeSrc) {
          e.preventDefault();
          onClick(activeSrc);
        }
      },
      style: {
        position: "relative",
        width: "100%",
        height: fillBox ? "100%" : undefined,
        aspectRatio: fillBox ? undefined : String(aspectRatio ?? 1.5),
        borderRadius: radius,
        overflow: "hidden",
        background: "var(--secondary, rgba(128,128,128,0.12))",
        cursor: stage !== "failed" ? "zoom-in" : "default",
      },
    },
    stage !== "failed" && activeSrc
      ? React.createElement("img", {
          ref: imgRef,
          src: activeSrc,
          "data-orig-src": item.src || undefined,
          alt: item.title || item.subtitle || "图片",
          loading: "eager",
          decoding: "async",
          referrerPolicy: "no-referrer",
          onLoad: () => setLoaded(true),
          onError: handleError,
          className: "agy-intel-photo-img",
          style: {
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            opacity: isVisible ? 1 : 0,
            transition: "opacity 200ms ease, transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          },
        })
      : stage === "failed"
        ? React.createElement(
            "div",
            {
              style: {
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                color: "var(--muted-foreground, #9ca3af)",
                padding: "12px",
                textAlign: "center",
              },
            },
            item.title || "图片暂不可用"
          )
        : null,
    !isVisible && stage !== "failed"
      ? React.createElement("div", { className: "agy-intel-photo-shimmer" })
      : null,
    badgeText
      ? React.createElement("div", { className: "agy-intel-collage-badge" }, badgeText)
      : null
  );
}

function openGalleryLightbox(items: GalleryPhotoItem[], index: number, resolvedOverride?: string) {
  const opener = (window as any).__agyIntelOpenLightbox as
    | ((items: Array<{ src: string; title?: string; subtitle?: string; sourceUrl?: string }>, idx: number) => void)
    | undefined;
  const list = items.map((it, i) => ({
    src: i === index && resolvedOverride ? resolvedOverride : it.src,
    title: it.title,
    subtitle: it.subtitle,
    sourceUrl: it.sourceUrl,
  }));
  if (typeof opener === "function") {
    opener(list, index);
  }
}

const CopyToClipboard = defineAction({
  name: "CopyToClipboard",
  params: z.object({
    text: z.string().describe("Text to copy to clipboard"),
  }),
  description: "Copies the provided text to the user's clipboard.",
});

const SendToChat = defineAction({
  name: "SendToChat",
  params: z.object({
    text: z
      .string()
      .describe("Message to send directly into the active Antigravity conversation"),
  }),
  description:
    "Submits a follow-up message or quiz answer directly into the active Antigravity conversation.",
});

const ProgressBar = defineComponent({
  name: "ProgressBar",
  description:
    "Sleek inline progress bar styled with Antigravity theme tokens for learning checkpoints, completion status, or quota meters.",
  props: z.object({
    value: z.number().describe("Current value (e.g. 74.5 or 4)"),
    max: z.number().optional().describe("Maximum value (default 100)"),
    label: z.string().optional().describe("Optional left label above the bar"),
    caption: z.string().optional().describe("Optional right value/status label above the bar"),
    color: z
      .enum(["primary", "success", "warning", "danger", "info"])
      .optional()
      .describe("Semantic fill color (default 'success')"),
  }),
  component: ({ props }) => {
    const max = typeof props.max === "number" && props.max > 0 ? props.max : 100;
    const rawVal = typeof props.value === "number" && Number.isFinite(props.value) ? props.value : 0;
    const pct = Math.max(0, Math.min(100, (rawVal / max) * 100));
    const colorMap: Record<string, string> = {
      primary: "var(--primary, var(--color-ring-primary, #8b5cf6))",
      success: "var(--rt-color-success, var(--color-text-success, #22c55e))",
      warning: "var(--rt-color-warning, var(--color-text-warning, #f59e0b))",
      danger: "var(--rt-color-error, var(--color-text-danger, #ef4444))",
      info: "var(--rt-color-info, var(--color-text-info, #3b82f6))",
    };
    const fill = colorMap[props.color || "success"] || colorMap.success;

    return React.createElement(
      "div",
      {
        style: {
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        },
      },
      props.label || props.caption
        ? React.createElement(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: "8px",
                fontSize: "12.5px",
              },
            },
            React.createElement(
              "span",
              {
                style: {
                  color: "var(--foreground, var(--color-text-primary, inherit))",
                  fontWeight: 500,
                },
              },
              props.label ?? ""
            ),
            React.createElement(
              "span",
              {
                style: {
                  color: "var(--muted-foreground, var(--color-text-secondary, #9ca3af))",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "12px",
                },
              },
              props.caption ?? ""
            )
          )
        : null,
      React.createElement(
        "div",
        {
          style: {
            width: "100%",
            height: "7px",
            borderRadius: "999px",
            overflow: "hidden",
            background: "var(--secondary, var(--color-background-tertiary, rgba(128,128,128,0.18)))",
          },
        },
        React.createElement("div", {
          style: {
            width: `${pct}%`,
            height: "100%",
            borderRadius: "999px",
            background: fill,
            transition: "width 240ms ease",
          },
        })
      )
    );
  },
});

const PhotoGrid = defineComponent({
  name: "PhotoGrid",
  description:
    "Frameless multi-column photo gallery with rounded corners, bold title, muted subtitle, anti-hotlink fallback, and click-to-zoom lightbox.",
  props: z.object({
    items: z.array(GalleryPhotoSchema).describe("List of verified photos from search_images"),
    columns: z.number().optional().describe("Grid columns (1-4, default 2)"),
    aspectRatio: z.number().optional().describe("Width/height ratio (default 1.55)"),
  }),
  component: ({ props }) => {
    const items = Array.isArray(props.items) ? props.items.filter((x) => x && x.src) : [];
    if (items.length === 0) return null;
    const cols =
      typeof props.columns === "number" && props.columns >= 1 && props.columns <= 4
        ? Math.round(props.columns)
        : items.length === 1
          ? 1
          : 2;
    const ratio =
      typeof props.aspectRatio === "number" && props.aspectRatio >= 0.5 && props.aspectRatio <= 3
        ? props.aspectRatio
        : 1.55;

    return React.createElement(
      "div",
      {
        className: "agy-intel-photogrid",
        style: {
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: "14px 12px",
          width: "100%",
        },
      },
      items.map((item, idx) =>
        React.createElement(
          "div",
          {
            key: `${item.src}-${idx}`,
            style: { display: "flex", flexDirection: "column", minWidth: 0 },
          },
          React.createElement(ResilientPhoto, {
            item,
            aspectRatio: ratio,
            radius: "12px",
            onClick: (resolvedSrc) => openGalleryLightbox(items, idx, resolvedSrc),
          }),
          item.title
            ? React.createElement(
                "div",
                {
                  style: {
                    marginTop: "8px",
                    fontSize: "13.5px",
                    fontWeight: 600,
                    lineHeight: 1.35,
                    color: "var(--foreground, inherit)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                },
                item.title
              )
            : null,
          item.subtitle
            ? React.createElement(
                "div",
                {
                  style: {
                    marginTop: "2px",
                    fontSize: "12px",
                    lineHeight: 1.4,
                    color: "var(--muted-foreground, #9ca3af)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                },
                item.subtitle
              )
            : null
        )
      )
    );
  },
});

const PhotoCollage = defineComponent({
  name: "PhotoCollage",
  description:
    "Seamless magazine-style photo collage (1 large hero left + 2 stacked right, with +N badge for extra photos) and click-to-zoom lightbox.",
  props: z.object({
    items: z.array(GalleryPhotoSchema).describe("3+ verified photos from search_images"),
    height: z.number().optional().describe("Total collage height in px (default 330)"),
  }),
  component: ({ props }) => {
    const items = Array.isArray(props.items) ? props.items.filter((x) => x && x.src) : [];
    if (items.length === 0) return null;
    const h =
      typeof props.height === "number" && props.height >= 180 && props.height <= 560
        ? Math.round(props.height)
        : 330;

    if (items.length === 1) {
      return React.createElement(
        "div",
        { style: { width: "100%", height: `${h}px`, borderRadius: "14px", overflow: "hidden" } },
        React.createElement(ResilientPhoto, {
          item: items[0],
          fillBox: true,
          radius: "0px",
          onClick: (resolvedSrc) => openGalleryLightbox(items, 0, resolvedSrc),
        })
      );
    }

    if (items.length === 2) {
      return React.createElement(
        "div",
        {
          style: {
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "4px",
            width: "100%",
            height: `${h}px`,
            borderRadius: "14px",
            overflow: "hidden",
          },
        },
        items.map((item, idx) =>
          React.createElement(ResilientPhoto, {
            key: `${item.src}-${idx}`,
            item,
            fillBox: true,
            radius: "0px",
            onClick: (resolvedSrc) => openGalleryLightbox(items, idx, resolvedSrc),
          })
        )
      );
    }

    const extraCount = items.length > 3 ? `+${items.length - 3}` : undefined;

    return React.createElement(
      "div",
      {
        className: "agy-intel-collage",
        style: {
          display: "grid",
          gridTemplateColumns: "1.55fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: "4px",
          width: "100%",
          height: `${h}px`,
          borderRadius: "14px",
          overflow: "hidden",
        },
      },
      React.createElement(
        "div",
        { style: { gridRow: "1 / 3", minHeight: 0 } },
        React.createElement(ResilientPhoto, {
          item: items[0],
          fillBox: true,
          radius: "0px",
          onClick: (resolvedSrc) => openGalleryLightbox(items, 0, resolvedSrc),
        })
      ),
      React.createElement(
        "div",
        { style: { minHeight: 0 } },
        React.createElement(ResilientPhoto, {
          item: items[1],
          fillBox: true,
          radius: "0px",
          onClick: (resolvedSrc) => openGalleryLightbox(items, 1, resolvedSrc),
        })
      ),
      React.createElement(
        "div",
        { style: { minHeight: 0 } },
        React.createElement(ResilientPhoto, {
          item: items[2],
          fillBox: true,
          radius: "0px",
          badgeText: extraCount,
          onClick: (resolvedSrc) => openGalleryLightbox(items, 2, resolvedSrc),
        })
      )
    );
  },
});

export const agyLibrary = intelligentUiLibrary.extend({
  components: {
    add: [ProgressBar, PhotoGrid, PhotoCollage],
  },
  actions: {
    add: [CopyToClipboard, SendToChat],
  },
});
