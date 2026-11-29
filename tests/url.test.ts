import { describe, expect, it } from "vitest";
import {
  getDisplayHostname,
  getLinkInitial,
  normalizeShortcutUrlInput,
  resolveSearchDestination,
  validateQuickLinkUrl,
} from "@/utils/url";

describe("validateQuickLinkUrl", () => {
  it("accepts valid https and http URLs", () => {
    expect(validateQuickLinkUrl("https://quran.com/2/255")).toEqual({
      valid: true,
      normalizedUrl: "https://quran.com/2/255",
    });
    expect(validateQuickLinkUrl("http://localhost:3000")).toEqual({
      valid: true,
      normalizedUrl: "http://localhost:3000/",
    });
  });

  it("rejects empty strings and malformed URLs", () => {
    expect(validateQuickLinkUrl("   ")).toEqual({ valid: false, reason: "empty" });
    expect(validateQuickLinkUrl("not a url")).toEqual({ valid: false, reason: "invalid" });
  });

  it("rejects dangerous non-http protocols", () => {
    expect(validateQuickLinkUrl("javascript:alert(1)")).toEqual({
      valid: false,
      reason: "protocol",
    });
    expect(validateQuickLinkUrl("data:text/html,<script>alert(1)</script>")).toEqual({
      valid: false,
      reason: "protocol",
    });
    expect(validateQuickLinkUrl("ftp://example.com")).toEqual({
      valid: false,
      reason: "protocol",
    });
  });
});

describe("URL display helpers", () => {
  it("strips leading www from hostnames", () => {
    expect(getDisplayHostname("https://www.sunnah.com/bukhari")).toBe("sunnah.com");
  });

  it("computes initials safely", () => {
    expect(getLinkInitial("Quran", "https://quran.com")).toBe("Q");
    expect(getLinkInitial("", "https://www.sunnah.com")).toBe("S");
  });
});

describe("resolveSearchDestination", () => {
  it("routes text queries to the selected search engine", () => {
    expect(resolveSearchDestination("surah mulk", "google")).toBe(
      "https://www.google.com/search?q=surah%20mulk",
    );
    expect(resolveSearchDestination("prayer times", "duckduckgo")).toBe(
      "https://duckduckgo.com/?q=prayer%20times",
    );
    expect(resolveSearchDestination("hadith", "bing")).toBe("https://www.bing.com/search?q=hadith");
  });

  it("navigates directly for explicit URLs or bare domains and rejects unsafe schemes", () => {
    expect(resolveSearchDestination("quran.com", "google")).toBe("https://quran.com/");
    expect(resolveSearchDestination("https://sunnah.com/bukhari", "google")).toBe(
      "https://sunnah.com/bukhari",
    );
    expect(resolveSearchDestination("javascript:alert(1)", "google")).toBeNull();
    expect(resolveSearchDestination("   ", "google")).toBeNull();
  });
});

describe("normalizeShortcutUrlInput", () => {
  it("normalizes bare domains to https and rejects unsafe protocols", () => {
    expect(normalizeShortcutUrlInput("youtube.com")).toEqual({
      valid: true,
      normalizedUrl: "https://youtube.com/",
    });
    expect(normalizeShortcutUrlInput("https://islamqa.info/en")).toEqual({
      valid: true,
      normalizedUrl: "https://islamqa.info/en",
    });
    expect(normalizeShortcutUrlInput("javascript:alert(1)")).toEqual({
      valid: false,
      reason: "protocol",
    });
    expect(normalizeShortcutUrlInput("   ")).toEqual({
      valid: false,
      reason: "empty",
    });
  });
});
