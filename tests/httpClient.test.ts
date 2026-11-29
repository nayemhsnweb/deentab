import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchJson } from "@/services/api/httpClient";

describe("httpClient fetchJson", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("returns validated data when fetch succeeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true, count: 5 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const result = await fetchJson("https://example.test/data", (payload) => {
      const obj = payload as { ok: boolean; count: number };
      if (!obj.ok) throw new Error("Not ok");
      return obj.count;
    });

    expect(result).toBe(5);
  });

  it("retries on HTTP 429 and throws RATE_LIMIT when exhausted", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ error: "rate limit" }), {
          status: 429,
          headers: { "Retry-After": "0" },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchJson("https://example.test/429", (p) => p, { maxRetries: 1, baseBackoffMs: 1 }),
    ).rejects.toMatchObject({
      code: "RATE_LIMIT",
      status: 429,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries 5xx errors and recovers on subsequent success", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Service Unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: 42 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchJson(
      "https://example.test/503",
      (p) => (p as { value: number }).value,
      { maxRetries: 1, baseBackoffMs: 1 },
    );

    expect(result).toBe(42);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry HTTP 404 client errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("Not Found", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchJson("https://example.test/404", (p) => p, { maxRetries: 2, baseBackoffMs: 1 }),
    ).rejects.toMatchObject({
      code: "HTTP_ERROR",
      status: 404,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws INVALID_JSON when response body is not valid JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>bad</html>", { status: 200 })),
    );

    await expect(fetchJson("https://example.test/bad-json", (p) => p)).rejects.toMatchObject({
      code: "INVALID_JSON",
    });
  });

  it("throws TIMEOUT when request exceeds timeoutMs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          }),
      ),
    );

    await expect(
      fetchJson("https://example.test/slow", (p) => p, {
        timeoutMs: 15,
        maxRetries: 0,
      }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
