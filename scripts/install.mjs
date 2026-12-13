import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const majorNode = Number.parseInt(process.versions.node.split(".")[0] || "0", 10);
if (majorNode < 22) {
  console.error(
    `[ERROR] Node.js >= 22 is required (detected v${process.versions.node}). Please upgrade Node.js first.`
  );
  process.exit(1);
}

const forceRebuild = process.argv.includes("--force");

const requiredArtifacts = [
  path.join(rootDir, "dist", "server.mjs"),
  path.join(rootDir, "dist", "runtime.iife.js"),
  path.join(rootDir, "dist", "ui", "index.html"),
];

function newestMtimeMs(targetPath) {
  if (!fs.existsSync(targetPath)) return 0;
  const st = fs.statSync(targetPath);
  if (st.isFile()) return st.mtimeMs;
  let newest = st.mtimeMs;
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const child = newestMtimeMs(path.join(targetPath, entry.name));
    if (child > newest) newest = child;
  }
  return newest;
}

const lockfilePath = path.join(rootDir, "package-lock.json");
const installedLockPath = path.join(rootDir, "node_modules", ".package-lock.json");
const needDepsInstall =
  !fs.existsSync(path.join(rootDir, "node_modules")) ||
  (fs.existsSync(lockfilePath) &&
    (!fs.existsSync(installedLockPath) ||
      fs.statSync(lockfilePath).mtimeMs > fs.statSync(installedLockPath).mtimeMs));

const missingArtifact = requiredArtifacts.some((f) => !fs.existsSync(f));
const oldestArtifactMtime = missingArtifact
  ? 0
  : Math.min(...requiredArtifacts.map((f) => fs.statSync(f).mtimeMs));
const latestSourceMtime = Math.max(
  ...["src", "runtime", "server", "package.json", "package-lock.json"].map((p) =>
    newestMtimeMs(path.join(rootDir, p))
  )
);
const needBuild = forceRebuild || needDepsInstall || missingArtifact || latestSourceMtime > oldestArtifactMtime;

if (needDepsInstall) {
  console.log("[agy-intelligence-ui] Syncing dependencies...");
  const installCmd = fs.existsSync(lockfilePath)
    ? "npm ci --no-audit --no-fund"
    : "npm install --no-audit --no-fund";
  execSync(installCmd, { cwd: rootDir, stdio: "inherit" });
}

if (needBuild) {
  console.log("[agy-intelligence-ui] Running typecheck & building bundles...");
  execSync("npm run typecheck", { cwd: rootDir, stdio: "inherit" });
  execSync("npm run build", { cwd: rootDir, stdio: "inherit" });
}

console.log("[agy-intelligence-ui] Deploying plugin into ~/.gemini/config/plugins/agy-intelligence-ui ...");
execSync("node scripts/deploy-plugin.mjs", { cwd: rootDir, stdio: "inherit" });

function hasActiveCdpPortFile() {
  const home = os.homedir();
  const candidates =
    process.platform === "win32"
      ? [path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Antigravity", "DevToolsActivePort")]
      : process.platform === "darwin"
        ? [path.join(home, "Library", "Application Support", "Antigravity", "DevToolsActivePort")]
        : [path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "Antigravity", "DevToolsActivePort")];
  return candidates.some((p) => fs.existsSync(p));
}

console.log("");
console.log("Installation complete!");
console.log("- Antigravity auto-discovers ~/.gemini/config/plugins/agy-intelligence-ui.");
if (hasActiveCdpPortFile()) {
  console.log("- [OK] Active Antigravity DevTools port detected — inline streaming UI, galleries, right-click menu & user Markdown are ready.");
} else {
  console.log("- [TIP] Launch Antigravity with `--remote-debugging-port=0` (zero app.asar modification) to enable inline streaming UI, photo galleries, file/image right-click menu & user Markdown.");
}
console.log("- Restart Antigravity once (or start a new chat after refreshing MCP servers) to activate.");
