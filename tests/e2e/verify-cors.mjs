import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const distPath = resolve("dist");
const userDataDir = mkdtempSync(join(tmpdir(), "deentab-cors-"));

const context = await chromium.launchPersistentContext(userDataDir, {
  channel: "chromium",
  headless: true,
  args: [`--disable-extensions-except=${distPath}`, `--load-extension=${distPath}`],
});

try {
  const page = await context.newPage();
  await page.goto("chrome://newtab/", { waitUntil: "domcontentloaded", timeout: 15_000 });
  const pageUrl = page.url();
  const browserOrigin = await page.evaluate(() => window.location.origin);
  console.log("Testing live API CORS from URL:", pageUrl, "origin:", browserOrigin);
  if (!browserOrigin.startsWith("chrome-extension://")) {
    throw new Error(`Expected chrome-extension:// origin, got ${browserOrigin}`);
  }

  const checks = [
    [
      "AlQuran.cloud Ayah",
      "https://api.alquran.cloud/v1/ayah/2:255/editions/quran-uthmani,bn.bengali,en.sahih",
    ],
    [
      "AlQuran.cloud Bengali editions",
      "https://api.alquran.cloud/v1/edition?format=text&language=bn",
    ],
    [
      "AlAdhan timingsByCity",
      "https://api.aladhan.com/v1/timingsByCity/29-11-2026?city=Dhaka&country=Bangladesh&method=1&school=1",
    ],
    ["AlAdhan methods", "https://api.aladhan.com/v1/methods"],
    ["Kafela collections", "https://api.kafela.net/v1/collections"],
    ["Kafela nawawi40 page 1", "https://api.kafela.net/v1/collections/nawawi40/hadiths?page=1"],
  ];

  const results = await page.evaluate(async (endpoints) => {
    const out = [];
    for (const [label, url] of endpoints) {
      try {
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        const json = await res.json();
        out.push({ label, ok: res.ok, status: res.status, hasData: Boolean(json?.data) });
      } catch (err) {
        out.push({
          label,
          ok: false,
          status: 0,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    return out;
  }, checks);

  for (const row of results) {
    console.log(JSON.stringify(row));
    if (!row.ok || !row.hasData) {
      throw new Error(`Extension CORS/API check failed for ${row.label}: ${JSON.stringify(row)}`);
    }
  }

  console.log("PASS: All 6 public API endpoints verified from chrome-extension:// origin.");
} finally {
  await context.close();
  rmSync(userDataDir, { recursive: true, force: true });
}
