export type ApiErrorCode =
  | "TIMEOUT"
  | "NETWORK"
  | "RATE_LIMIT"
  | "SERVER_ERROR"
  | "HTTP_ERROR"
  | "INVALID_JSON"
  | "INVALID_RESPONSE"
  | "ABORTED";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly url: string;
  readonly status?: number;
  readonly retryAfterMs?: number;

  constructor(
    message: string,
    options: {
      code: ApiErrorCode;
      url: string;
      status?: number;
      retryAfterMs?: number;
      cause?: unknown;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.code = options.code;
    this.url = options.url;
    this.status = options.status;
    this.retryAfterMs = options.retryAfterMs;
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BACKOFF_MS = 450;

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 10_000);
  }
  const targetMs = Date.parse(headerValue);
  if (!Number.isNaN(targetMs)) {
    return Math.max(0, Math.min(targetMs - Date.now(), 10_000));
  }
  return undefined;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    const timer = globalThis.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function fetchJson<T>(
  url: string,
  validate: (payload: unknown) => T,
  options: FetchJsonOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const baseBackoffMs = options.baseBackoffMs ?? DEFAULT_BACKOFF_MS;

  let lastError: ApiError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.signal?.aborted) {
      throw new ApiError("Request aborted by caller", { code: "ABORTED", url });
    }

    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    const timeoutId = globalThis.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });

      if (!response.ok) {
        const retryAfterMs =
          response.status === 429
            ? parseRetryAfterMs(response.headers.get("retry-after"))
            : undefined;
        const code: ApiErrorCode =
          response.status === 429
            ? "RATE_LIMIT"
            : response.status >= 500
              ? "SERVER_ERROR"
              : "HTTP_ERROR";

        const err = new ApiError(`API request failed with HTTP ${response.status}`, {
          code,
          url,
          status: response.status,
          retryAfterMs,
        });

        if (isRetryableStatus(response.status) && attempt < maxRetries) {
          lastError = err;
          const waitMs = retryAfterMs ?? baseBackoffMs * 2 ** attempt;
          await sleep(waitMs, options.signal);
          continue;
        }
        throw err;
      }

      let parsed: unknown;
      try {
        parsed = (await response.json()) as unknown;
      } catch (jsonErr) {
        throw new ApiError("API returned invalid JSON", {
          code: "INVALID_JSON",
          url,
          status: response.status,
          cause: jsonErr,
        });
      }

      try {
        return validate(parsed);
      } catch (validationErr) {
        if (validationErr instanceof ApiError) {
          throw validationErr;
        }
        const message =
          validationErr instanceof Error ? validationErr.message : "API response failed validation";
        throw new ApiError(message, {
          code: "INVALID_RESPONSE",
          url,
          status: response.status,
          cause: validationErr,
        });
      }
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        if (options.signal?.aborted && !timedOut) {
          throw new ApiError("Request aborted by caller", {
            code: "ABORTED",
            url,
            cause: error,
          });
        }

        const timeoutError = new ApiError(`API request timed out after ${timeoutMs}ms`, {
          code: "TIMEOUT",
          url,
          cause: error,
        });
        if (attempt < maxRetries) {
          lastError = timeoutError;
          await sleep(baseBackoffMs * 2 ** attempt, options.signal);
          continue;
        }
        throw timeoutError;
      }

      const networkError = new ApiError(
        error instanceof Error ? error.message : "Network request failed",
        {
          code: "NETWORK",
          url,
          cause: error,
        },
      );
      if (attempt < maxRetries) {
        lastError = networkError;
        await sleep(baseBackoffMs * 2 ** attempt, options.signal);
        continue;
      }
      throw networkError;
    } finally {
      globalThis.clearTimeout(timeoutId);
      options.signal?.removeEventListener("abort", onExternalAbort);
    }
  }

  throw (
    lastError ??
    new ApiError("API request failed after retries", {
      code: "NETWORK",
      url,
    })
  );
}
