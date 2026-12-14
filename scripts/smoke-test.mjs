import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

const deployedServer = path.join(
  os.homedir(),
  ".gemini",
  "config",
  "plugins",
  "agy-intelligence-ui",
  "bin",
  "server.mjs"
);

const sampleCode = `root = Card([header, slider, summary])
$workers = 8
header = Row([Title("并发吞吐测算", "md"), Badge($workers + " 线程", "info")], 2, "center", "between")
slider = Slider($workers, 1, 32, 1, "Worker 数量")
summary = Grid([Card([Caption("预估 QPS"), Title(@Round($workers * 42.5) + "", "xl")], "soft")], 1, 140, 3)`;

console.log("=== DEPLOYED MCP SERVER STDIO SMOKE TEST ===");
const child = spawn(process.execPath, [deployedServer], {
  stdio: ["pipe", "pipe", "pipe"],
});

let buffer = "";
const pending = new Map();
let nextId = 1;

child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const msg = JSON.parse(line);
      if (typeof msg.id === "number" && pending.has(msg.id)) {
        const resolve = pending.get(msg.id);
        pending.delete(msg.id);
        resolve(msg);
      }
    } catch {
      // ignore non-json
    }
  }
});

let stderrBuf = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (d) => {
  stderrBuf += d;
});

function rpc(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for ${method}`));
    }, 8000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      if (msg.error) reject(new Error(`${method} error: ${JSON.stringify(msg.error)}`));
      else resolve(msg.result);
    });
    const req = JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n";
    child.stdin.write(req);
  });
}

try {
  const init = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "smoke-test", version: "1.0.0" },
  });
  if (typeof init.instructions !== "string" || !init.instructions.includes("search_images")) {
    throw new Error(`Missing MCP server instructions on initialize: ${JSON.stringify(init)}`);
  }
  console.log("[PASS] initialize:", JSON.stringify(init.capabilities), `(instructions: ${init.instructions.length} chars)`);

  child.stdin.write(
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n"
  );

  const toolsRes = await rpc("tools/list", {});
  const names = toolsRes.tools.map((t) => t.name);
  if (
    !names.includes("search_images") ||
    !names.includes("render_intelligent_ui") ||
    !names.includes("open_intelligence_ui")
  ) {
    throw new Error(`Unexpected tools: ${names.join(", ")}`);
  }
  const renderTool = toolsRes.tools.find((t) => t.name === "render_intelligent_ui");
  const openTool = toolsRes.tools.find((t) => t.name === "open_intelligence_ui");
  if (renderTool._meta?.ui?.resourceUri !== "ui://agy-intelligence-ui/app.html") {
    throw new Error("Missing _meta.ui.resourceUri on render_intelligent_ui");
  }
  if (!openTool._meta?.["com.google.antigravity/ui"]?.entrypoints?.length) {
    throw new Error("Missing com.google.antigravity/ui entrypoints on open_intelligence_ui");
  }
  console.log("[PASS] tools/list:", names.join(", "));

  const resList = await rpc("resources/list", {});
  const appRes = resList.resources.find((r) => r.uri === "ui://agy-intelligence-ui/app.html");
  if (!appRes || appRes.mimeType !== "text/html;profile=mcp-app") {
    throw new Error(`Invalid resource entry: ${JSON.stringify(appRes)}`);
  }
  console.log("[PASS] resources/list:", appRes.uri, appRes.mimeType);

  const readRes = await rpc("resources/read", { uri: "ui://agy-intelligence-ui/app.html" });
  const html = readRes.contents?.[0]?.text ?? "";
  const bytes = Buffer.byteLength(html, "utf8");
  if (bytes === 0 || bytes >= 10 * 1024 * 1024) {
    throw new Error(`HTML size out of range: ${bytes}`);
  }
  if (!html.includes('<div id="root">') || /<script[^>]+src=["']https?:/i.test(html)) {
    throw new Error("HTML failed single-file offline check");
  }
  console.log(`[PASS] resources/read: ${(bytes / 1024).toFixed(1)} KB offline single-file HTML`);

  const emptyCall = await rpc("tools/call", { name: "open_intelligence_ui", arguments: {} });
  if (emptyCall.structuredContent?.mode !== "gallery") {
    throw new Error(`Expected gallery mode for {}, got ${JSON.stringify(emptyCall.structuredContent)}`);
  }
  console.log("[PASS] tools/call open_intelligence_ui({}) -> gallery mode");

  const inlineCall = await rpc("tools/call", {
    name: "render_intelligent_ui",
    arguments: {
      title: "Smoke Test",
      code: sampleCode,
    },
  });
  if (inlineCall.structuredContent?.mode !== "inline" || !inlineCall.structuredContent?.code) {
    throw new Error("Expected inline mode with OpenUI code");
  }
  console.log("[PASS] tools/call render_intelligent_ui(code) -> inline mode");

  if (stderrBuf.trim()) {
    console.log("[INFO] server stderr:", stderrBuf.trim());
  }
  console.log("ALL SMOKE CHECKS PASSED!");
} finally {
  child.kill();
}
