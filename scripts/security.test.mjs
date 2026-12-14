import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import {
  isTrustedAntigravityTargetUrl,
  isDangerousExecutablePath,
  isPrivateIpAddress,
  parseSafeHttpUrl,
  validatePublicUrlWithDns,
  readResponseStreamWithLimit,
} from "../dist/test-lib/server/security.js";
import { fetchImageAsDataUrl } from "../dist/test-lib/server/image-search.js";
import { normalizeOpenUICode } from "../dist/test-lib/src/preprocess.js";
import { sanitizeRawSvg } from "../dist/test-lib/src/svg-sanitize.js";

test("CDP target Origin whitelist allows only local Antigravity host pages", () => {
  assert.equal(isTrustedAntigravityTargetUrl("http://127.0.0.1:64667/c/abc"), true);
  assert.equal(isTrustedAntigravityTargetUrl("http://localhost:5387/index.html"), true);
  assert.equal(isTrustedAntigravityTargetUrl("http://[::1]:64667/"), true);
  assert.equal(isTrustedAntigravityTargetUrl("vscode-file://vscode-app/index.html"), true);

  // Must strictly reject external websites, webviews, data/blob/devtools/file targets
  assert.equal(isTrustedAntigravityTargetUrl("https://evil.example.com/"), false);
  assert.equal(isTrustedAntigravityTargetUrl("https://127.0.0.1:64667/"), false);
  assert.equal(isTrustedAntigravityTargetUrl("http://192.168.1.10:8080/"), false);
  assert.equal(isTrustedAntigravityTargetUrl("http://example.com/"), false);
  assert.equal(isTrustedAntigravityTargetUrl("devtools://devtools/bundled/inspector.html"), false);
  assert.equal(isTrustedAntigravityTargetUrl("data:text/html,<h1>x</h1>"), false);
  assert.equal(isTrustedAntigravityTargetUrl("blob:https://example.com/uuid"), false);
  assert.equal(isTrustedAntigravityTargetUrl("file:///C:/Users/test/a.html"), false);
});

test("Dangerous executable extensions are flagged for open -> reveal downgrade", () => {
  for (const p of [
    "C:\\Windows\\System32\\calc.exe",
    "C:\\temp\\run.bat",
    "C:\\temp\\script.PS1",
    "C:\\temp\\link.lnk",
    "/tmp/install.sh",
    "/Applications/Foo.app",
    "C:\\temp\\payload.vbs",
  ]) {
    assert.equal(isDangerousExecutablePath(p), true, `expected dangerous: ${p}`);
  }
  for (const safe of [
    "D:\\agy-intelligence-ui\\README.md",
    "D:\\agy-intelligence-ui\\src\\library.ts",
    "D:\\photo.png",
    "/tmp/report.pdf",
  ]) {
    assert.equal(isDangerousExecutablePath(safe), false, `expected safe: ${safe}`);
  }
});

test("Private IPv4, IPv6, IPv4-mapped IPv6, and DNS rebinding are blocked", async () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12::34",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
  ]) {
    assert.equal(isPrivateIpAddress(ip), true, `expected private: ${ip}`);
  }

  for (const pub of ["93.184.216.34", "1.1.1.1", "8.8.8.8", "2606:2800:220:1:248:1893:25c8:1946"]) {
    assert.equal(isPrivateIpAddress(pub), false, `expected public: ${pub}`);
  }

  assert.equal(parseSafeHttpUrl("http://user:pass@example.com/a.png"), null);
  assert.equal(parseSafeHttpUrl("http://localhost:8080/a.png"), null);
  assert.equal(parseSafeHttpUrl("file:///etc/passwd"), null);

  // DNS rebinding defense: public-looking hostname resolving to loopback must be blocked
  const rebindLookup = async () => [{ address: "127.0.0.1", family: 4 }];
  assert.equal(await validatePublicUrlWithDns("https://rebind.example.com/img.png", rebindLookup), null);

  // Public DNS resolution must pass
  const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
  const ok = await validatePublicUrlWithDns("https://cdn.example.com/img.png", publicLookup);
  assert.equal(ok?.href, "https://cdn.example.com/img.png");

  // Clash / Mihomo / Sing-box TUN Fake-IP DNS resolution (198.18.0.0/15, 2001:2::) must pass
  const fakeIpLookup = async () => [
    { address: "198.18.0.119", family: 4 },
    { address: "2001:2::66", family: 6 },
  ];
  const fakeOk = await validatePublicUrlWithDns("https://raw.githubusercontent.com/a.png", fakeIpLookup);
  assert.equal(fakeOk?.href, "https://raw.githubusercontent.com/a.png");
});

test("Stream size limiter aborts chunked responses exceeding maxBytes without full buffering", async () => {
  let chunksEmitted = 0;
  const server = http.createServer((_req, res) => {
    // Deliberately omit Content-Length and stream 20 chunks of 16 KB = 320 KB
    res.writeHead(200, { "Content-Type": "image/png" });
    const chunk = Buffer.alloc(16 * 1024, 0x41);
    let sent = 0;
    const pump = () => {
      if (res.destroyed || sent >= 20) {
        res.end();
        return;
      }
      sent += 1;
      chunksEmitted = sent;
      res.write(chunk, () => setTimeout(pump, 2));
    };
    pump();
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/big.png`);
    const buf = await readResponseStreamWithLimit(res, 64 * 1024); // 64 KB limit
    assert.equal(buf, null, "stream exceeding limit must return null");
    assert.ok(chunksEmitted < 20, `stream should abort early (emitted ${chunksEmitted}/20 chunks)`);
  } finally {
    server.close();
  }
});

test("fetchImageAsDataUrl blocks redirect to loopback/private targets", async () => {
  const result = await fetchImageAsDataUrl("http://127.0.0.1:1/secret.png");
  assert.equal(result, null);
});

test("normalizeOpenUICode auto-quotes unquoted Unicode object keys while preserving strings", () => {
  const raw = 'rows = [{year: "2025", 旅游总花费: 2320, 占比: 29, note: "中文: 不应改动"}]';
  const normalized = normalizeOpenUICode(raw);
  assert.equal(
    normalized,
    'rows = [{year: "2025", "旅游总花费": 2320, "占比": 29, note: "中文: 不应改动"}]'
  );
});

test("sanitizeRawSvg preserves safe vector diagrams and strips XSS payloads", () => {
  const legit = `<svg viewBox="0 0 460 200" xmlns="http://www.w3.org/2000/svg"><defs><marker id="arrE" markerWidth="8" markerHeight="8"><path d="M0,0 L8,4 L0,8 Z" fill="#3b82f6"/></marker></defs><use href="#arrE"/><line x1="10" y1="100" x2="200" y2="100" stroke="#3b82f6" marker-end="url(#arrE)"/></svg>`;
  const safe = sanitizeRawSvg(legit);
  assert.ok(safe && safe.includes('id="arrE"') && safe.includes('href="#arrE"') && safe.includes("marker-end"));

  const xss = `<svg viewBox="0 0 100 100" onload="alert(1)"><script>alert(2)</script><foreignObject><body><img src=x onerror=alert(3)></body></foreignObject><a href="javascript:alert(4)"><circle cx="50" cy="50" r="20" onclick="alert(5)"/></a><image xlink:href="https://evil.example/x.png"/></svg>`;
  const cleaned = sanitizeRawSvg(xss);
  assert.ok(cleaned);
  assert.equal(/<script|foreignObject|onload|onclick|javascript:|evil\.example/i.test(cleaned), false);
  assert.ok(cleaned.includes("<circle"));
});
