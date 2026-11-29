import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const distDir = resolve("dist");

function collectFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

if (!existsSync(distDir)) {
  throw new Error("dist/ folder does not exist. Run `npm run build` first.");
}

// 1. Validate built manifest.json
const manifestPath = join(distDir, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

if (manifest.manifest_version !== 3) {
  throw new Error(`Expected manifest_version 3, got ${manifest.manifest_version}`);
}
if (manifest.chrome_url_overrides?.newtab !== "newtab.html") {
  throw new Error("manifest.chrome_url_overrides.newtab must be newtab.html");
}
if (JSON.stringify(manifest.permissions) !== JSON.stringify(["storage"])) {
  throw new Error(`Unexpected manifest permissions: ${JSON.stringify(manifest.permissions)}`);
}
const expectedHosts = [
  "https://api.alquran.cloud/*",
  "https://cdn.islamic.network/*",
  "https://api.aladhan.com/*",
  "https://api.kafela.net/*",
];
if (JSON.stringify(manifest.host_permissions) !== JSON.stringify(expectedHosts)) {
  throw new Error(`Unexpected host_permissions: ${JSON.stringify(manifest.host_permissions)}`);
}
const csp = manifest.content_security_policy?.extension_pages ?? "";
if (!csp.includes("script-src 'self'") || !csp.includes("object-src 'self'")) {
  throw new Error(`Invalid MV3 extension CSP: ${csp}`);
}

// 2. Verify newtab.html & all declared icons exist in dist/
const newtabHtmlPath = join(distDir, "newtab.html");
if (!existsSync(newtabHtmlPath)) {
  throw new Error("dist/newtab.html is missing");
}
for (const iconRel of Object.values(manifest.icons ?? {})) {
  const iconFull = join(distDir, String(iconRel));
  if (!existsSync(iconFull)) {
    throw new Error(`Declared manifest icon missing from dist/: ${iconRel}`);
  }
}

// 3. Audit HTML, CSS, and JS bundles for forbidden remote code, Google Fonts CDNs, and secret patterns
const newtabHtml = readFileSync(newtabHtmlPath, "utf8");
if (
  /https?:\/\/fonts\.(googleapis|gstatic)\.com/i.test(newtabHtml) ||
  /supportkori\.com\/widget\.js/i.test(newtabHtml) ||
  /<script[^>]+src=["']https?:/i.test(newtabHtml)
) {
  throw new Error("dist/newtab.html contains disallowed remote scripts or external font links");
}

const files = collectFiles(distDir);
let totalBytes = 0;
const secretPatterns = [
  /\bsk_live_[A-Za-z0-9]{16,}/,
  /\bsk_test_[A-Za-z0-9]{16,}/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /\bghp_[A-Za-z0-9]{30,}\b/,
  /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

for (const file of files) {
  totalBytes += statSync(file).size;
  if (file.endsWith(".js") || file.endsWith(".css")) {
    const content = readFileSync(file, "utf8");
    if (/fonts\.(googleapis|gstatic)\.com/i.test(content)) {
      throw new Error(`Bundled asset references external Google Fonts CDN: ${file}`);
    }
    if (/supportkori\.com\/widget\.js/i.test(content)) {
      throw new Error(`Bundled asset references remote supportkori widget.js: ${file}`);
    }
    for (const pattern of secretPatterns) {
      if (pattern.test(content)) {
        throw new Error(`Potential secret matched (${pattern}) in ${file}`);
      }
    }
  }
}

console.log(
  JSON.stringify({
    status: "PASS",
    manifestVersion: manifest.manifest_version,
    permissions: manifest.permissions,
    hostCount: manifest.host_permissions.length,
    csp,
    totalFiles: files.length,
    totalSizeKB: Number((totalBytes / 1024).toFixed(1)),
  }),
);
