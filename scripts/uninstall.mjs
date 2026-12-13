import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const pluginDir = path.join(os.homedir(), ".gemini", "config", "plugins", "agy-intelligence-ui");

if (fs.existsSync(pluginDir)) {
  fs.rmSync(pluginDir, { recursive: true, force: true });
  console.log(`[OK] Removed plugin directory: ${pluginDir}`);
} else {
  console.log(`[SKIP] Plugin directory not found: ${pluginDir}`);
}
console.log("Restart Antigravity (or toggle Customizations) to finish unloading.");
