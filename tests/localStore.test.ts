import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildBackupPayload,
  parseAndValidateBackupPayload,
  readStorageItem,
  subscribeStorageChanges,
  writeStorageItem,
} from "@/services/storage/localStore";
import { DEFAULT_SETTINGS } from "@/types/settings";

describe("localStore and Chrome storage persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses chrome.storage.local when available and migrates legacy localStorage keys", async () => {
    const store: Record<string, unknown> = {};
    const listeners: Array<
      (changes: Record<string, { newValue?: unknown }>, areaName: string) => void
    > = [];

    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn(async (key: string) => (key in store ? { [key]: store[key] } : {})),
          set: vi.fn(async (obj: Record<string, unknown>) => {
            Object.assign(store, obj);
          }),
        },
        onChanged: {
          addListener: vi.fn((fn) => listeners.push(fn)),
          removeListener: vi.fn(),
        },
      },
    });

    window.localStorage.setItem("legacy-key", JSON.stringify({ theme: "light" }));
    const migrated = await readStorageItem<{ theme: string }>("legacy-key");
    expect(migrated).toEqual({ theme: "light" });
    expect(store["legacy-key"]).toEqual({ theme: "light" });

    await writeStorageItem("deentab:settings:v1", { ...DEFAULT_SETTINGS, language: "bn" });
    expect((store["deentab:settings:v1"] as { language: string }).language).toBe("bn");

    const received: Record<string, unknown>[] = [];
    const unsubscribe = subscribeStorageChanges((changes) => received.push(changes));
    listeners[0]?.({ "deentab:settings:v1": { newValue: { language: "en" } } }, "local");
    expect(received).toEqual([{ "deentab:settings:v1": { language: "en" } }]);
    unsubscribe();
  });

  it("validates JSON backup payloads and rejects unsafe quick link protocols", () => {
    const validJson = JSON.stringify(
      buildBackupPayload({ ...DEFAULT_SETTINGS, language: "bn", theme: "light" }, [
        {
          id: "1",
          title: "Quran",
          url: "https://quran.com/",
          sortOrder: 0,
          createdAt: 100,
        },
      ]),
    );

    const okResult = parseAndValidateBackupPayload(validJson);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.settings.language).toBe("bn");
      expect(okResult.settings.theme).toBe("light");
      expect(okResult.quickLinks[0]?.url).toBe("https://quran.com/");
    }

    const maliciousJson = JSON.stringify({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      settings: DEFAULT_SETTINGS,
      quickLinks: [
        { id: "1", title: "XSS", url: "javascript:alert(1)", sortOrder: 0, createdAt: 1 },
      ],
    });
    const rejected = parseAndValidateBackupPayload(maliciousJson);
    expect(rejected.ok).toBe(false);
  });
});
