import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { startCdpBridge } from "./cdp-bridge.js";
import { searchImages } from "./image-search.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = "ui://agy-intelligence-ui/app.html";
const MIME_TYPE = "text/html;profile=mcp-app";

function resolveHtmlPath(): string {
  const override = process.env.AGY_INTELLIGENCE_UI_HTML?.trim();
  if (override && fs.existsSync(override)) return override;
  const adjacent = path.join(__dirname, "ui", "index.html");
  if (fs.existsSync(adjacent)) return adjacent;
  const fallback = path.join(__dirname, "..", "dist", "ui", "index.html");
  return fallback;
}

function resolveRuntimeJsPath(): string {
  const override = process.env.AGY_INTELLIGENCE_UI_RUNTIME?.trim();
  if (override && fs.existsSync(override)) return override;
  const adjacent = path.join(__dirname, "runtime.iife.js");
  if (fs.existsSync(adjacent)) return adjacent;
  return path.join(__dirname, "..", "dist", "runtime.iife.js");
}

function readAppHtml(): string {
  const htmlPath = resolveHtmlPath();
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Bundled UI HTML not found at: ${htmlPath}`);
  }
  const html = fs.readFileSync(htmlPath, "utf8");
  if (!html.trim()) {
    throw new Error(`Bundled UI HTML is empty at: ${htmlPath}`);
  }
  return html;
}

const SERVER_INSTRUCTIONS = [
  "Antigravity Intelligence UI (agy-intelligence-ui) is active.",
  "When answering city/travel/landmark/venue guides, industry/market research, data comparisons, study/tutoring explanations, or calculators/estimators, proactively interleave 1-3 compact frameless ```openui``` blocks directly between Markdown paragraphs without waiting for the user to ask by name.",
  "For visual topics (cities, attractions, architecture, products), call `search_images` (batch `queries` up to 6) first to get verified URLs and render them with `PhotoGrid` or `PhotoCollage`, and use `MapView(query, zoom?, mode?, height?, label?)` for interactive Google Maps.",
  "Stay plain text for short factual Q&A, greetings, code edits, debugging, and shell/git operations.",
].join(" ");

const server = new Server(
  {
    name: "agy-intelligence-ui",
    version: "2.5.3",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
    instructions: SERVER_INSTRUCTIONS,
  }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: APP_URI,
        name: "Antigravity Intelligence UI",
        description:
          "Self-contained OpenUI Intelligent UI renderer themed with Antigravity host CSS variables.",
        mimeType: MIME_TYPE,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }
  const html = readAppHtml();
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: MIME_TYPE,
        text: html,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_images",
        title: "Search Web Images",
        description:
          "Proactively call this whenever introducing cities, travel destinations, landmarks, architecture, products, or visual topics to get verified, real, watermark-filtered web photos (Chinese or English) for embedding into Intelligence UI PhotoGrid, PhotoCollage, or Image components. Supports a single `query` or batch `queries` (up to 6 concurrent lookups in one call). Never invent image URLs.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Single search keyword (e.g. '沈阳故宫' or 'Shenyang Middle Street night').",
            },
            queries: {
              type: "array",
              items: { type: "string" },
              description:
                "Optional batch of 1-6 search keywords executed concurrently (ideal for filling a 2x2 PhotoGrid or PhotoCollage in one round-trip).",
            },
            count: {
              type: "number",
              description: "Max verified images per query (1-8; default 4 for single query, 2 for batch).",
            },
          },
          additionalProperties: false,
        },
      },
      {
        name: "render_intelligent_ui",
        title: "Render Intelligence UI",
        description:
          "Render an interactive OpenUI Lang 1.0 interface inline in the Antigravity conversation (cards, sliders, charts, tables, forms, checklists, SVG diagrams) styled natively with Antigravity theme tokens. All arguments are optional; omitting code opens an interactive demo gallery.",
        inputSchema: {
          type: "object",
          properties: {
            code: {
              type: "string",
              description:
                "OpenUI Lang 1.0 program defining `root = ...` and any reactive `$variables` and `@functions`.",
            },
            title: {
              type: "string",
              description: "Optional concise header title for the interactive block.",
            },
            subtitle: {
              type: "string",
              description: "Optional concise subtitle or caption under the title.",
            },
            showSourceToggle: {
              type: "boolean",
              description:
                "Whether to display the source-code toggle button in the footer (default true).",
            },
          },
          additionalProperties: false,
        },
        _meta: {
          ui: {
            resourceUri: APP_URI,
          },
          "ui/resourceUri": APP_URI,
        },
      },
      {
        name: "open_intelligence_ui",
        title: "Intelligence UI",
        description:
          "Open the Antigravity Intelligence UI interactive playground or render an OpenUI Lang 1.0 interface in the Antigravity side pane.",
        inputSchema: {
          type: "object",
          properties: {
            code: {
              type: "string",
              description: "Optional OpenUI Lang 1.0 program. Omit to show the interactive gallery.",
            },
            title: {
              type: "string",
              description: "Optional header title.",
            },
            subtitle: {
              type: "string",
              description: "Optional header subtitle.",
            },
          },
          additionalProperties: false,
        },
        _meta: {
          ui: {
            resourceUri: APP_URI,
          },
          "ui/resourceUri": APP_URI,
          "com.google.antigravity/ui": {
            entrypoints: [
              {
                type: "aux_pane",
                title: "Intelligence UI",
              },
            ],
          },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<
    string,
    unknown
  >;

  if (name === "search_images") {
    const batch = Array.isArray(args.queries)
      ? args.queries
          .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
          .slice(0, 6)
      : [];
    const single = typeof args.query === "string" ? args.query.trim() : "";
    const list = batch.length > 0 ? batch : single ? [single] : [];
    if (list.length === 0) {
      return {
        isError: true,
        content: [{ type: "text", text: "Provide either `query` or `queries` (array of keywords)." }],
      };
    }
    const perQuery =
      typeof args.count === "number" && Number.isFinite(args.count)
        ? Math.max(1, Math.min(8, Math.floor(args.count)))
        : batch.length > 1
          ? 2
          : 4;

    const results = await Promise.all(
      list.map(async (q) => ({
        query: q,
        images: await searchImages(q, perQuery),
      }))
    );

    const payload = batch.length > 0 ? { results } : { query: single, images: results[0].images };
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(payload, null, 2),
        },
      ],
      structuredContent: payload,
    };
  }

  if (name !== "render_intelligent_ui" && name !== "open_intelligence_ui") {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  }

  const code = typeof args.code === "string" ? args.code.trim() : "";
  const title = typeof args.title === "string" ? args.title.trim() : "";
  const subtitle = typeof args.subtitle === "string" ? args.subtitle.trim() : "";
  const showSourceToggle =
    typeof args.showSourceToggle === "boolean" ? args.showSourceToggle : true;

  if (!code) {
    return {
      content: [
        {
          type: "text",
          text: "Opened Antigravity Intelligence UI interactive gallery.",
        },
      ],
      structuredContent: {
        mode: "gallery",
        title: title || "Antigravity Intelligence UI",
        subtitle: subtitle || "原生主题适配 · OpenUI 交互组件画廊",
        showSourceToggle,
      },
    };
  }

  return {
    content: [
      {
        type: "text",
        text: `Rendered Antigravity Intelligence UI${title ? `: ${title}` : ""} (${code.length} chars OpenUI Lang).`,
      },
    ],
    structuredContent: {
      mode: "inline",
      code,
      title: title || undefined,
      subtitle: subtitle || undefined,
      showSourceToggle,
    },
  };
});

async function main() {
  const stopBridge = startCdpBridge(resolveRuntimeJsPath);
  process.on("SIGINT", () => {
    stopBridge();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    stopBridge();
    process.exit(0);
  });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`[agy-intelligence-ui] Fatal error: ${err?.stack || err}\n`);
  process.exit(1);
});
