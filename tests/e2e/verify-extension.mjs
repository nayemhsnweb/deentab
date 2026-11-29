import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const distPath = resolve("dist");
const userDataDir = mkdtempSync(join(tmpdir(), "deentab-ext-"));
const screenshotDir = process.env.DEENTAB_SCREENSHOT_DIR || "";

const consoleErrors = [];
const pageErrors = [];

const context = await chromium.launchPersistentContext(userDataDir, {
  channel: "chromium",
  headless: true,
  args: [`--disable-extensions-except=${distPath}`, `--load-extension=${distPath}`],
});

try {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  // 1. Verify chrome://newtab override loads DeenTab, live prayer times & live Daily Ayah
  await page.goto("chrome://newtab/", { waitUntil: "domcontentloaded", timeout: 15_000 });
  await page.waitForSelector("#daily-ayah-heading", { timeout: 10_000 });
  await page.waitForSelector('[aria-current="step"]', { timeout: 15_000 });
  await page.waitForFunction(() => document.body.innerText.includes("AlQuran.cloud"), undefined, {
    timeout: 15_000,
  });

  if (screenshotDir) {
    mkdirSync(screenshotDir, { recursive: true });
    await page.screenshot({ path: join(screenshotDir, "desktop-dark.png"), fullPage: true });
  }

  const url = page.url();
  const title = await page.title();
  console.log("NewTab URL:", url);
  console.log("Title:", title);

  // 2. Verify Arabic RTL direction and font loading
  const arabicState = await page.evaluate(async () => {
    await document.fonts.ready;
    const ar = document.querySelector('p[lang="ar"]');
    const style = ar ? window.getComputedStyle(ar) : null;
    return {
      dir: ar?.getAttribute("dir"),
      computedDirection: style?.direction,
      fontFamily: style?.fontFamily,
      overflowDesktop: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
  console.log("Desktop Arabic & Layout Check:", JSON.stringify(arabicState));
  if (arabicState.dir !== "rtl" || arabicState.computedDirection !== "rtl") {
    throw new Error(`Expected Arabic RTL direction, got ${JSON.stringify(arabicState)}`);
  }
  if (arabicState.overflowDesktop) {
    throw new Error("Desktop viewport has horizontal overflow");
  }

  // 3. Verify theme toggle (dark -> light)
  await page.getByRole("button", { name: /Cycle theme/i }).click();
  const lightTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (lightTheme !== "light") {
    throw new Error(`Expected data-theme=light after toggle, got ${lightTheme}`);
  }
  if (screenshotDir) {
    await page.screenshot({ path: join(screenshotDir, "desktop-light.png"), fullPage: true });
    await page.keyboard.press("/");
    await page.screenshot({ path: join(screenshotDir, "desktop-light-focused.png") });
  }

  // 4. Verify above-the-fold Search Bar, Quick Shortcuts (+ Add shortcut), and Bengali switch
  const aboveFoldCheck = await page.evaluate(() => {
    const searchEl = document.querySelector('[role="search"]');
    const shortcutBtn = Array.from(document.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Add shortcut"),
    );
    const searchRect = searchEl?.getBoundingClientRect();
    const btnRect = shortcutBtn?.getBoundingClientRect();
    return {
      searchPresent: Boolean(searchRect && searchRect.top >= 0 && searchRect.bottom < 700),
      addShortcutAboveFold: Boolean(btnRect && btnRect.top >= 0 && btnRect.bottom < 700),
    };
  });
  console.log("Above-the-fold Search & Shortcuts:", JSON.stringify(aboveFoldCheck));
  if (!aboveFoldCheck.searchPresent || !aboveFoldCheck.addShortcutAboveFold) {
    throw new Error(`Search bar or Add shortcut not above fold: ${JSON.stringify(aboveFoldCheck)}`);
  }

  await page.getByLabel("Search engine").selectOption("duckduckgo");
  if ((await page.getByLabel("Search engine").inputValue()) !== "duckduckgo") {
    throw new Error("Search engine dropdown did not update to duckduckgo");
  }

  await page.getByRole("button", { name: /Switch to Bengali|বাংলায় পরিবর্তন/i }).click();
  const bnHeading = await page.locator("#daily-ayah-heading").textContent();
  if (!bnHeading || !bnHeading.includes("আজকের আয়াত")) {
    throw new Error(`Expected Bengali heading after language toggle, got ${bnHeading}`);
  }

  // 5. Verify Settings dropdowns work cleanly across >1.5s live clock ticks, then Escape close
  await page.getByRole("button", { name: "সেটিংস" }).click();
  await page.waitForSelector('[role="dialog"]');
  await page.getByRole("tab", { name: "কুরআন" }).click();
  const reciterSelect = page.getByLabel(/তেলাওয়াতকারী/i);
  await reciterSelect.focus();
  await page.waitForTimeout(1500);
  const retainedFocus = await page.evaluate(() => document.activeElement?.tagName === "SELECT");
  if (!retainedFocus) {
    throw new Error("Settings <select> lost focus during live clock tick!");
  }
  await reciterSelect.selectOption("ar.husary");
  if ((await reciterSelect.inputValue()) !== "ar.husary") {
    throw new Error("Audio reciter dropdown selection failed");
  }
  await page.getByLabel(/বাংলা অনুবাদ/i).selectOption("bn.hoque");
  await page.getByLabel(/ইংরেজি অনুবাদ/i).selectOption("en.pickthall");
  if ((await page.getByLabel(/ইংরেজি অনুবাদ/i).inputValue()) !== "en.pickthall") {
    throw new Error("English translation dropdown selection failed");
  }
  if (screenshotDir) {
    await page.screenshot({ path: join(screenshotDir, "settings-quran.png") });
  }

  await page.getByRole("tab", { name: "নামাজ" }).click();
  await page.getByLabel(/দ্রুত শহর নির্বাচন/i).selectOption("london");
  if ((await page.getByLabel(/দ্রুত শহর নির্বাচন/i).inputValue()) !== "london") {
    throw new Error("City preset dropdown selection failed");
  }
  await page.getByLabel(/দ্রুত শহর নির্বাচন/i).selectOption("dhaka");
  if ((await page.getByLabel(/দ্রুত শহর নির্বাচন/i).inputValue()) !== "dhaka") {
    throw new Error("City preset dropdown switch back to dhaka failed");
  }
  await page.getByLabel(/হিসাব পদ্ধতি/i).selectOption("2");
  if ((await page.getByLabel(/হিসাব পদ্ধতি/i).inputValue()) !== "2") {
    throw new Error("Calculation method dropdown selection failed");
  }
  await page.getByLabel(/হিসাব পদ্ধতি/i).selectOption("1");

  await page.keyboard.press("Escape");
  const dialogVisible = await page.locator('[role="dialog"]').count();
  if (dialogVisible !== 0) {
    throw new Error("Settings modal did not close on Escape key");
  }

  // 6. Verify SupportKori link placement & zero remote scripts / button overlap on desktop
  const supportCheck = await page.evaluate(() => {
    const link = document.querySelector('a[href="https://www.supportkori.com/nayemhossain"]');
    const rect = link ? link.getBoundingClientRect() : null;
    const remoteScript = document.querySelector('script[src^="http"]');
    const interactiveButtons = Array.from(document.querySelectorAll("main button, main a")).map(
      (el) => el.getBoundingClientRect(),
    );
    const overlapsInteractive = rect
      ? interactiveButtons.some(
          (b) =>
            rect.left < b.right &&
            rect.right > b.left &&
            rect.top < b.bottom &&
            rect.bottom > b.top,
        )
      : true;
    return {
      present: Boolean(link),
      text: link?.textContent?.trim(),
      rightAnchored: rect
        ? rect.right <= window.innerWidth && rect.bottom <= window.innerHeight
        : false,
      overlapsInteractive,
      hasRemoteScript: Boolean(remoteScript),
    };
  });
  console.log("SupportKori check:", JSON.stringify(supportCheck));
  if (
    !supportCheck.present ||
    !supportCheck.rightAnchored ||
    supportCheck.overlapsInteractive ||
    supportCheck.hasRemoteScript
  ) {
    throw new Error(`SupportKori verification failed: ${JSON.stringify(supportCheck)}`);
  }

  // 7. Verify Tools Drawer (lazy-loaded Quran Reader, Reciter switch, Hadith, Tasbih, Qibla)
  await page.getByRole("button", { name: /Tools|টুলস/i }).click();
  await page.waitForSelector('[aria-labelledby="tools-modal-title"]', { timeout: 10_000 });
  const inlineReciter = page.getByLabel(/তেলাওয়াতকারী নির্বাচন|Select reciter/i);
  await page.waitForTimeout(1200);
  if ((await inlineReciter.inputValue()) !== "ar.husary") {
    throw new Error(
      `Expected synced reciter ar.husary in Quran Reader, got ${await inlineReciter.inputValue()}`,
    );
  }
  await inlineReciter.selectOption("ar.alafasy");
  if ((await inlineReciter.inputValue()) !== "ar.alafasy") {
    throw new Error("Inline Quran Reader reciter dropdown failed to update");
  }
  await page.getByRole("tab", { name: /Tasbih|তাসবিহ/i }).click();
  await page.getByRole("button", { name: /Increment Tasbih|তাসবিহ গণনা/i }).click();
  const tasbihText = await page
    .getByRole("button", { name: /Increment Tasbih|তাসবিহ গণনা/i })
    .textContent();
  if (!tasbihText || !tasbihText.includes("1")) {
    throw new Error(`Tasbih counter did not increment: ${tasbihText}`);
  }
  await page.getByRole("tab", { name: /Qibla|কিবলা/i }).click();
  await page.waitForSelector('svg[role="img"][aria-label*="Qibla bearing"]');
  if (screenshotDir) {
    await page.screenshot({ path: join(screenshotDir, "tools-qibla.png") });
  }
  await page.keyboard.press("Escape");

  // 8. Verify Narrow browser window (390x844) responsiveness, zero horizontal overflow, and SupportKori non-overlap
  await page.setViewportSize({ width: 390, height: 844 });
  const narrowCheck = await page.evaluate(() => {
    const link = document.querySelector('a[href="https://www.supportkori.com/nayemhossain"]');
    const rect = link ? link.getBoundingClientRect() : null;
    const interactiveElements = Array.from(document.querySelectorAll("main button, main a")).map(
      (el) => el.getBoundingClientRect(),
    );
    const overlapsMainInteractive = rect
      ? interactiveElements.some(
          (b) =>
            rect.left < b.right &&
            rect.right > b.left &&
            rect.top < b.bottom &&
            rect.bottom > b.top,
        )
      : true;
    return {
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      overlapsMainInteractive,
      supportBottomRightAligned: rect ? rect.right <= window.innerWidth && rect.left > 0 : false,
    };
  });
  console.log("Narrow viewport check:", JSON.stringify(narrowCheck));
  if (
    narrowCheck.overflow ||
    narrowCheck.overlapsMainInteractive ||
    !narrowCheck.supportBottomRightAligned
  ) {
    throw new Error(`Narrow viewport check failed: ${JSON.stringify(narrowCheck)}`);
  }
  if (screenshotDir) {
    await page.screenshot({ path: join(screenshotDir, "narrow-mobile.png"), fullPage: true });
  }

  // 9. Verify Offline reload serves cached Prayer times and Daily Ayah with 0 uncaught errors
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded", timeout: 15_000 });
  await page.waitForSelector('[aria-current="step"]', { timeout: 10_000 });
  await page.waitForFunction(() => document.body.innerText.includes("AlQuran.cloud"), undefined, {
    timeout: 10_000,
  });

  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected:\n${consoleErrors.join("\n")}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Page errors detected:\n${pageErrors.join("\n")}`);
  }

  console.log(
    "PASS: Full MV3 extension online, Tools, narrow layout, and offline reload verified.",
  );
} finally {
  await context.close();
  rmSync(userDataDir, { recursive: true, force: true });
}
