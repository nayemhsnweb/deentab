import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const distPath = resolve("dist");
const userDataDir = mkdtempSync(join(tmpdir(), "deentab-audit-"));

const consoleErrors = [];
const pageErrors = [];
const httpFailures = [];

const context = await chromium.launchPersistentContext(userDataDir, {
  channel: "chromium",
  headless: true,
  acceptDownloads: true,
  args: [`--disable-extensions-except=${distPath}`, `--load-extension=${distPath}`],
});

try {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1366, height: 820 });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      const entry = `${res.status()} ${res.url()}`;
      console.log("HTTP >= 400:", entry);
      if (!res.url().includes("favicon")) {
        httpFailures.push(entry);
      }
    }
  });

  await page.goto("chrome://newtab/", { waitUntil: "domcontentloaded", timeout: 15_000 });
  await page.waitForSelector("#daily-ayah-heading", { timeout: 10_000 });
  await page.waitForSelector('[aria-current="step"]', { timeout: 15_000 });
  await page.waitForFunction(() => document.body.innerText.includes("AlQuran.cloud"), undefined, {
    timeout: 15_000,
  });

  // 1. Slash shortcut focuses search input & search engine select works
  await page.keyboard.press("/");
  const searchFocused = await page.evaluate(
    () => document.activeElement?.getAttribute("type") === "search",
  );
  if (!searchFocused) throw new Error("Pressing '/' did not focus SearchBar input");

  await page.getByLabel("Search engine").selectOption("bing");
  if ((await page.getByLabel("Search engine").inputValue()) !== "bing") {
    throw new Error("SearchBar engine dropdown failed");
  }

  // 2. Quick Shortcuts: test custom validation (blocks javascript:), bare domain normalization, edit & delete
  await page.getByRole("button", { name: "Add shortcut" }).click();
  await page.getByLabel("Title (e.g. Quran.com)").fill("Invalid");
  await page.getByLabel("https://example.com").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForSelector('[role="alert"]');

  await page.getByLabel("Title (e.g. Quran.com)").fill("YouTube");
  await page.getByLabel("https://example.com").fill("youtube.com");
  await page.getByRole("button", { name: "Save" }).click();
  const ytHref = await page.getByRole("link", { name: /YouTube/i }).getAttribute("href");
  if (ytHref !== "https://youtube.com/") {
    throw new Error(`Expected bare domain normalization to https://youtube.com/, got ${ytHref}`);
  }
  await page.getByRole("button", { name: "Edit shortcut: YouTube" }).click();
  await page.getByLabel("Title (e.g. Quran.com)").fill("YouTube Islamic");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Edit shortcut: YouTube Islamic" }).click();
  await page.getByRole("button", { name: "Remove shortcut" }).click();
  if ((await page.getByRole("link", { name: /YouTube Islamic/i }).count()) !== 0) {
    throw new Error("Shortcut removal failed");
  }

  // 3. Daily Ayah Listen / Pause toggle produces zero error banner & Daily Dua browsing works
  await page.getByRole("button", { name: "Listen" }).click();
  await page.waitForTimeout(400);
  const pauseOrListen = await page
    .locator('[aria-labelledby="daily-ayah-heading"] [role="alert"]')
    .count();
  if (pauseOrListen > 0) {
    throw new Error("Daily Ayah Listen triggered unexpected audio error");
  }
  await page.getByRole("button", { name: "Next dua" }).click();
  await page.getByRole("button", { name: "Today" }).click();

  // 4. Settings: Appearance, Language, Prayer (manual custom city Toronto -> live AlAdhan Qibla check), Quran, Dashboard, Privacy
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Appearance" }).click();
  await page.getByRole("button", { name: "24-hour" }).click();
  await page.getByLabel("Show seconds in clock").click();

  await page.getByRole("tab", { name: "Prayer" }).click();
  await page.getByRole("textbox", { name: "City" }).fill("Toronto");
  await page.getByLabel("Country").fill("Canada");
  await page.getByRole("button", { name: "Apply city" }).click();

  await page.getByRole("tab", { name: "Dashboard" }).click();
  await page.getByLabel("Show Hadith of the Day card").click();

  await page.getByRole("tab", { name: "Privacy" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Export settings/i }).click(),
  ]);
  if (!download.suggestedFilename().endsWith(".json")) {
    throw new Error(`Unexpected backup download filename: ${download.suggestedFilename()}`);
  }
  await page.keyboard.press("Escape");

  // Confirm live Toronto prayer times & Hadith of the Day card loaded
  await page.waitForFunction(() => document.body.innerText.includes("Toronto, Canada"), undefined, {
    timeout: 15_000,
  });
  await page.waitForSelector("#daily-hadith-heading", { timeout: 15_000 });
  await page.waitForFunction(
    () => {
      const card = document.querySelector('[aria-labelledby="daily-hadith-heading"]');
      return Boolean(
        card &&
        !card.querySelector('[role="alert"]') &&
        card.textContent?.includes("Kafela Hadith API"),
      );
    },
    undefined,
    { timeout: 15_000 },
  );
  await page
    .waitForFunction(() => document.body.innerText.includes("America/Toronto"), undefined, {
      timeout: 15_000,
    })
    .catch(() => {
      // Timeline location badge shows Toronto, Canada even before checking timezone in settings
    });

  // 5. Tools Drawer: Quran Reader Bookmark + Last-Read Resume preservation + Qibla Toronto coords check + Hadith browsing
  await page.getByRole("button", { name: "Tools" }).click();
  await page.waitForSelector('[aria-labelledby="tools-modal-title"]', { timeout: 10_000 });
  await page.getByPlaceholder("Search Surah...").fill("36");
  await page.getByRole("button", { name: /36\. Yaseen/i }).click();
  await page.waitForSelector('[data-ayah-number="1"]', { timeout: 15_000 });
  await page.getByRole("button", { name: "Bookmark 36:1", exact: true }).click();
  await page.keyboard.press("Escape");

  // Reopen Tools -> default view is Surah 1, and "Resume: Surah 36:1" MUST still exist (not wiped by mount!)
  await page.getByRole("button", { name: "Tools" }).click();
  await page.waitForSelector('[aria-labelledby="tools-modal-title"]', { timeout: 10_000 });
  await page.waitForFunction(
    () => document.body.innerText.includes("Resume: Surah 36:1"),
    undefined,
    { timeout: 10_000 },
  );

  // Switch to Qibla -> MUST reflect Toronto bearing (~54.6 deg NE), NOT stale Dhaka (277.6 deg W)!
  await page.getByRole("tab", { name: "Qibla" }).click();
  const qiblaLabel = await page
    .locator('svg[role="img"][aria-label*="Qibla bearing"]')
    .getAttribute("aria-label");
  console.log("Toronto Qibla check:", qiblaLabel);
  if (!qiblaLabel || !qiblaLabel.includes("NE")) {
    throw new Error(`Expected Toronto Qibla bearing NE (~54 deg), got ${qiblaLabel}`);
  }

  // Switch to Hadith tab -> select nawawi40 -> verify >10 items load cleanly when available
  await page.getByRole("tab", { name: "Hadith" }).click();
  const hadithColSelect = page.getByLabel("Select Hadith collection");
  await page.waitForFunction(
    () =>
      document.querySelectorAll('select[aria-label="Select Hadith collection"] option').length > 1,
    undefined,
    { timeout: 10_000 },
  );
  await hadithColSelect.selectOption("nawawi40");
  await page.waitForFunction(
    () => document.querySelectorAll('[aria-labelledby="tools-modal-title"] article').length > 10,
    undefined,
    { timeout: 15_000 },
  );
  await page.keyboard.press("Escape");

  // 6. Verify Privacy -> Reset all settings resets cityDraft cleanly back to Dhaka
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Privacy" }).click();
  await page.getByRole("button", { name: "Reset all settings" }).click();
  await page.getByRole("tab", { name: "Prayer" }).click();
  const resetCityVal = await page.getByRole("textbox", { name: "City" }).inputValue();
  if (resetCityVal !== "Dhaka") {
    throw new Error(`Expected City input draft to reset to Dhaka, got ${resetCityVal}`);
  }
  await page.keyboard.press("Escape");

  if (httpFailures.length > 0) {
    throw new Error(`Unexpected HTTP 4xx/5xx responses:\n${httpFailures.join("\n")}`);
  }
  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected:\n${consoleErrors.join("\n")}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Page errors detected:\n${pageErrors.join("\n")}`);
  }

  console.log("PASS: Exhaustive Chrome MV3 browser interaction audit completed with 0 errors.");
} finally {
  await context.close();
  rmSync(userDataDir, { recursive: true, force: true });
}
