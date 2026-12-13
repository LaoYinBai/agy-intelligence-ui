import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const pluginDir = path.join(os.homedir(), ".gemini", "config", "plugins", "agy-intelligence-ui");

const distServer = path.join(rootDir, "dist", "server.mjs");
const distRuntime = path.join(rootDir, "dist", "runtime.iife.js");
const distUiHtml = path.join(rootDir, "dist", "ui", "index.html");
const logoSrc = path.join(rootDir, "plugin-assets", "logo.svg");
const skillSrc = path.join(rootDir, "plugin-assets", "SKILL.md");
const ruleSrc = path.join(rootDir, "plugin-assets", "AGENTS.md");
const baselineSrc = path.join(rootDir, "DESIGN_BASELINE.md");

for (const reqFile of [distServer, distRuntime, distUiHtml, logoSrc, skillSrc, ruleSrc, baselineSrc]) {
  if (!fs.existsSync(reqFile)) {
    throw new Error(`Missing build artifact: ${reqFile}. Run "npm run build" first.`);
  }
}

fs.mkdirSync(path.join(pluginDir, "bin", "ui"), { recursive: true });
fs.mkdirSync(path.join(pluginDir, "assets"), { recursive: true });
fs.mkdirSync(path.join(pluginDir, "skills", "agy-intelligence-ui"), { recursive: true });
fs.mkdirSync(path.join(pluginDir, "rules"), { recursive: true });

fs.copyFileSync(distServer, path.join(pluginDir, "bin", "server.mjs"));
fs.copyFileSync(distRuntime, path.join(pluginDir, "bin", "runtime.iife.js"));
fs.copyFileSync(distUiHtml, path.join(pluginDir, "bin", "ui", "index.html"));
fs.copyFileSync(logoSrc, path.join(pluginDir, "assets", "logo.svg"));
fs.copyFileSync(skillSrc, path.join(pluginDir, "skills", "agy-intelligence-ui", "SKILL.md"));
fs.copyFileSync(baselineSrc, path.join(pluginDir, "skills", "agy-intelligence-ui", "DESIGN_BASELINE.md"));
fs.copyFileSync(ruleSrc, path.join(pluginDir, "rules", "AGENTS.md"));

const pluginJson = {
  name: "agy-intelligence-ui",
  displayName: "Antigravity Intelligence UI",
  version: "2.2.0",
  description:
    "Antigravity-native frameless streaming Intelligence UI (OpenUI Lang), verified web image search & photo galleries/lightbox, chat file right-click Open/Reveal menu, and auto-rendered user Markdown.",
  logo: "assets/logo.svg",
  license: "MIT",
  keywords: ["intelligence-ui", "openui", "streaming", "markdown", "context-menu", "mcp-app"],
  suggestedPrompts: [
    "帮我做一个交互式方案对比与预算测算看板",
    "用可交互组件演示算法或架构原理",
  ],
};

const mcpConfigJson = {
  mcpServers: {
    ui: {
      command: "node",
      args: ["${PLUGIN_ROOT}/bin/server.mjs"],
      tools: {
        search_images: {
          eager: true,
        },
        render_intelligent_ui: {
          eager: true,
        },
      },
    },
  },
};

fs.writeFileSync(
  path.join(pluginDir, "plugin.json"),
  JSON.stringify(pluginJson, null, 2) + "\n",
  "utf8"
);
fs.writeFileSync(
  path.join(pluginDir, "mcp_config.json"),
  JSON.stringify(mcpConfigJson, null, 2) + "\n",
  "utf8"
);

const htmlSizeKB = (fs.statSync(path.join(pluginDir, "bin", "ui", "index.html")).size / 1024).toFixed(1);
const rtSizeKB = (fs.statSync(path.join(pluginDir, "bin", "runtime.iife.js")).size / 1024).toFixed(1);
const srvSizeKB = (fs.statSync(path.join(pluginDir, "bin", "server.mjs")).size / 1024).toFixed(1);
console.log(`[OK] Deployed agy-intelligence-ui v2.2.0 to: ${pluginDir}`);
console.log(`     server.mjs: ${srvSizeKB} KB | runtime.iife.js: ${rtSizeKB} KB | ui/index.html: ${htmlSizeKB} KB`);
