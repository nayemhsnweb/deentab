import type { SearchEngine } from "@/types/settings";

export const SEARCH_ENGINE_LABELS: Record<SearchEngine, string> = {
  google: "Google",
  duckduckgo: "DuckDuckGo",
  bing: "Bing",
};

export function resolveSearchDestination(rawInput: string, engine: SearchEngine): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  // Treat explicit http/https URLs (or bare domains without whitespace) as direct navigation
  if (/^https?:\/\//i.test(trimmed)) {
    const check = validateQuickLinkUrl(trimmed);
    return check.valid ? check.normalizedUrl : null;
  }

  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    const check = validateQuickLinkUrl(`https://${trimmed}`);
    if (check.valid) {
      return check.normalizedUrl;
    }
  }

  // Reject dangerous schemes like javascript: or data: if someone types them in the box
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^(http|https):/i.test(trimmed)) {
    const firstWord = trimmed.split(":")[0]?.toLowerCase() ?? "";
    if (["javascript", "data", "vbscript", "file"].includes(firstWord)) {
      return null;
    }
  }

  const encoded = encodeURIComponent(trimmed);
  switch (engine) {
    case "duckduckgo":
      return `https://duckduckgo.com/?q=${encoded}`;
    case "bing":
      return `https://www.bing.com/search?q=${encoded}`;
    case "google":
    default:
      return `https://www.google.com/search?q=${encoded}`;
  }
}

export type UrlValidationResult =
  | { valid: true; normalizedUrl: string }
  | { valid: false; reason: "empty" | "invalid" | "protocol" };

export function validateQuickLinkUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "invalid" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, reason: "protocol" };
  }

  if (!parsed.hostname) {
    return { valid: false, reason: "invalid" };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

/**
 * Convenience helper for Shortcut form submission: allows bare domains like "youtube.com"
 * by prepending "https://" while still rejecting unsafe schemes and invalid strings.
 */
export function normalizeShortcutUrlInput(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }
  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    return validateQuickLinkUrl(`https://${trimmed}`);
  }
  return validateQuickLinkUrl(trimmed);
}

export function getDisplayHostname(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return rawUrl;
  }
}

export function getLinkInitial(title: string, rawUrl: string): string {
  const cleanTitle = title.trim();
  if (cleanTitle.length > 0) {
    return cleanTitle.charAt(0).toUpperCase();
  }
  const host = getDisplayHostname(rawUrl);
  return host.charAt(0).toUpperCase() || "L";
}
