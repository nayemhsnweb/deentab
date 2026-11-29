import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAllCache,
  getCachedEntry,
  getOrFetchWithCache,
  removeCachedEntry,
  resetCacheForTesting,
  setCachedEntry,
} from "@/services/cache/cacheStore";

describe("cacheStore", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetCacheForTesting();
    await clearAllCache();
  });

  it("returns miss, fresh, and stale based on TTL", async () => {
    expect(await getCachedEntry("k1", 1000)).toEqual({ status: "miss" });

    await setCachedEntry("k1", { hello: "world" }, 5000, 1000);

    const fresh = await getCachedEntry<{ hello: string }>("k1", 3000);
    expect(fresh.status).toBe("fresh");
    if (fresh.status === "fresh") {
      expect(fresh.entry.value).toEqual({ hello: "world" });
    }

    const stale = await getCachedEntry<{ hello: string }>("k1", 7000);
    expect(stale.status).toBe("stale");

    await removeCachedEntry("k1");
    expect(await getCachedEntry("k1", 3000)).toEqual({ status: "miss" });
  });

  it("falls back to stale cache when fetcher fails offline", async () => {
    await setCachedEntry("k2", { items: [1, 2, 3] }, 10, Date.now() - 1000);

    const fetcher = vi.fn().mockRejectedValue(new Error("Offline"));
    const result = await getOrFetchWithCache("k2", 1000, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.fromCache).toBe(true);
    expect(result.isStale).toBe(true);
    expect(result.data).toEqual({ items: [1, 2, 3] });
    expect(result.warning).toBe("Offline");
  });
});
