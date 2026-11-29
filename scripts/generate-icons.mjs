import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

const SIZES = [16, 32, 48, 128];
const svgPath = resolve("public/icons/icon.svg");
const svgContent = readFileSync(svgPath, "utf-8");

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  for (const size of SIZES) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;padding:0;background:transparent;overflow:hidden;width:${size}px;height:${size}px;">${svgContent.replace(
        "<svg ",
        `<svg width="${size}" height="${size}" `,
      )}</body></html>`,
    );
    const buffer = await page.screenshot({
      type: "png",
      omitBackground: true,
      clip: { x: 0, y: 0, width: size, height: size },
    });
    const outPath = resolve(`public/icons/icon${size}.png`);
    writeFileSync(outPath, buffer);
    console.log(`Generated ${outPath} (${buffer.byteLength} bytes)`);
  }
} finally {
  await browser.close();
}
