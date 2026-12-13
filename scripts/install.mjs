import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const requiredArtifacts = [
  path.join(rootDir, "dist", "server.mjs"),
  path.join(rootDir, "dist", "runtime.iife.js"),
  path.join(rootDir, "dist", "ui", "index.html"),
];

const needBuild = requiredArtifacts.some((f) => !fs.existsSync(f));

if (needBuild) {
  if (!fs.existsSync(path.join(rootDir, "node_modules"))) {
    console.log("[agy-intelligence-ui] Installing dependencies...");
    execSync("npm install --no-audit --no-fund", { cwd: rootDir, stdio: "inherit" });
  }
  console.log("[agy-intelligence-ui] Building bundles...");
  execSync("npm run build", { cwd: rootDir, stdio: "inherit" });
}

console.log("[agy-intelligence-ui] Deploying plugin into ~/.gemini/config/plugins/agy-intelligence-ui ...");
execSync("node scripts/deploy-plugin.mjs", { cwd: rootDir, stdio: "inherit" });

console.log("");
console.log("Installation complete!");
console.log("- Antigravity auto-discovers ~/.gemini/config/plugins/agy-intelligence-ui.");
console.log("- For streaming inline ```openui```, file right-click menu, and user Markdown rendering,");
console.log("  launch Antigravity with `--remote-debugging-port=0` (zero app.asar modification).");
console.log("- Restart Antigravity once if it was already open before installing.");
