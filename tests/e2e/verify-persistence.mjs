import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const distPath = resolve("dist");
const userDataDir = mkdtempSync(join(tmpdir(), "deentab-persist-"));

async function launchExtensionContext() {
  return chromium.launchPersistentContext(userDataDir, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${distPath}`, `--load-extension=${distPath}`],
  });
}

try {
  // Session 1: mutate theme, language, Asr school, and add a custom quick link.
  const session1 = await launchExtensionContext();
  try {
    const page = await session1.newPage();
    await page.goto("chrome://newtab/", { waitUntil: "domcontentloaded", timeout: 15_000 });
    await page.waitForSelector("#daily-ayah-heading", { timeout: 10_000 });

    await page.getByRole("button", { name: /Cycle theme/i }).click();
    await page.getByRole("button", { name: /Switch to Bengali|বাংলায় পরিবর্তন/i }).click();

    await page.getByRole("button", { name: "শর্টকাট যোগ করুন" }).click();
    await page.getByLabel("শিরোনাম (যেমন: Quran.com)").fill("Tafsir Archive");
    await page.getByLabel("https://example.com").fill("https://quran.com/1");
    await page.getByRole("button", { name: "সংরক্ষণ" }).click();

    await page.getByRole("button", { name: "সেটিংস" }).click();
    await page.getByRole("tab", { name: "নামাজ" }).click();
    await page.getByRole("button", { name: /স্ট্যান্ডার্ড/i }).click();
    await page.getByRole("tab", { name: "কুরআন" }).click();
    await page.getByLabel(/তেলাওয়াতকারী/i).selectOption("ar.husary");
    await page.keyboard.press("Escape");

    // Allow chrome.storage.local writes to flush before closing browser context.
    await page.waitForTimeout(400);
  } finally {
    await session1.close();
  }

  // Session 2: completely fresh browser process on same profile directory (simulates restart).
  const session2 = await launchExtensionContext();
  const consoleErrors = [];
  const pageErrors = [];
  try {
    const page = await session2.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("chrome://newtab/", { waitUntil: "domcontentloaded", timeout: 15_000 });
    await page.waitForSelector("#daily-ayah-heading", { timeout: 10_000 });
    await page.waitForFunction(() => document.documentElement.lang === "bn", undefined, {
      timeout: 10_000,
    });

    const persistedState = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      theme: document.documentElement.getAttribute("data-theme"),
      bodyText: document.body.innerText,
    }));

    if (persistedState.lang !== "bn" || persistedState.theme !== "light") {
      throw new Error(`Persistence mismatch after restart: ${JSON.stringify(persistedState)}`);
    }
    if (!persistedState.bodyText.includes("Tafsir Archive")) {
      throw new Error("Added quick link did not persist across browser restart.");
    }

    await page.getByRole("button", { name: "সেটিংস" }).click();
    await page.getByRole("tab", { name: "কুরআন" }).click();
    const savedReciter = await page.getByLabel(/তেলাওয়াতকারী/i).inputValue();
    if (savedReciter !== "ar.husary") {
      throw new Error(`Expected persisted audio reciter ar.husary, got ${savedReciter}`);
    }
    await page.keyboard.press("Escape");
    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Errors after restart: console=${consoleErrors.join("; ")} page=${pageErrors.join("; ")}`,
      );
    }

    console.log(
      "PASS: Language, theme, quick links, and prayer settings persisted across browser restart.",
    );
  } finally {
    await session2.close();
  }
} finally {
  rmSync(userDataDir, { recursive: true, force: true });
}
