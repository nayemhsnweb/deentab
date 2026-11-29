import { CACHE_TTL_MS, getOrFetchWithCache } from "@/services/cache/cacheStore";
import type { HadithCollectionMeta, HadithRecord, ServiceResult } from "@/types/api";
import { ApiError, fetchJson } from "./httpClient";

const BASE_URLS = ["https://api.kafela.net/v1", "https://api.kafela.net/v2"] as const;

const DAILY_FEATURED_COLLECTIONS: ReadonlyArray<{
  name: string;
  title: string;
}> = [
  { name: "nawawi40", title: "40 Hadith Nawawi" },
  { name: "riyadussalihin", title: "Riyad as-Salihin" },
  { name: "bukhari", title: "Sahih al-Bukhari" },
  { name: "muslim", title: "Sahih Muslim" },
  { name: "tirmidhi", title: "Jami` at-Tirmidhi" },
  { name: "abudawud", title: "Sunan Abi Dawud" },
];

interface RawKafelaLangEntry {
  lang?: string;
  title?: string;
  body?: string;
  chapterTitle?: string;
  grades?: Array<{ grade?: string; name?: string }>;
}

interface RawKafelaHadith {
  hadithNumber?: string | number;
  bookNumber?: string | number;
  chapterTitle?: string;
  narrator?: string;
  hadith?: RawKafelaLangEntry[];
  reference?: Array<{ label?: string; value?: string }>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function fetchWithBackupBase<T>(
  path: string,
  validate: (payload: unknown, url: string) => T,
  signal?: AbortSignal,
): Promise<T> {
  let lastError: unknown;
  for (const base of BASE_URLS) {
    const url = `${base}${path}`;
    try {
      return await fetchJson(url, (payload) => validate(payload, url), {
        signal,
        maxRetries: 1,
      });
    } catch (error) {
      if (error instanceof ApiError && error.code === "ABORTED") {
        throw error;
      }
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Kafela Hadith API request failed");
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function normalizeHadithText(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = stripHtmlTags(raw)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || undefined;
}

function extractGrade(entries: RawKafelaLangEntry[]): string | undefined {
  for (const entry of entries) {
    if (!Array.isArray(entry.grades) || entry.grades.length === 0) continue;
    const formatted = entry.grades
      .map((g) => {
        const grade = typeof g.grade === "string" ? g.grade.trim() : "";
        const grader = typeof g.name === "string" ? g.name.trim() : "";
        if (!grade) return "";
        return grader ? `${grade} (${grader})` : grade;
      })
      .filter(Boolean);
    if (formatted.length > 0) {
      return formatted.join("; ");
    }
  }
  return undefined;
}

function hashStringDeterministic(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export async function fetchHadithCollections(
  signal?: AbortSignal,
): Promise<HadithCollectionMeta[]> {
  return fetchWithBackupBase(
    "/collections",
    (payload, url) => {
      if (!isObject(payload) || !Array.isArray(payload.data)) {
        throw new ApiError("Invalid Kafela collections response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      const collections: HadithCollectionMeta[] = [];
      for (const item of payload.data) {
        if (!isObject(item) || typeof item.name !== "string") continue;
        const langList = Array.isArray(item.collection)
          ? (item.collection as RawKafelaLangEntry[])
          : [];
        const enTitle = langList.find((x) => x.lang === "en")?.title ?? item.name;
        const arTitle = langList.find((x) => x.lang === "ar")?.title;
        const total = typeof item.totalAvailableHadith === "number" ? item.totalAvailableHadith : 0;

        collections.push({
          name: item.name,
          englishTitle: enTitle,
          arabicTitle: arTitle,
          totalAvailableHadith: total,
        });
      }

      if (collections.length === 0) {
        throw new ApiError("Empty Kafela collections list", {
          code: "INVALID_RESPONSE",
          url,
        });
      }
      return collections;
    },
    signal,
  );
}

export async function fetchHadithsPage(
  collectionName: string,
  page: number,
  collectionTitle: string,
  localDate: string,
  signal?: AbortSignal,
): Promise<{ items: HadithRecord[]; totalPages: number }> {
  const path = `/collections/${encodeURIComponent(collectionName)}/hadiths?page=${page}`;
  return fetchWithBackupBase(
    path,
    (payload, url) => {
      if (!isObject(payload) || !Array.isArray(payload.data)) {
        throw new ApiError("Invalid Kafela hadiths page response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      const totalItems = typeof payload.total === "number" && payload.total > 0 ? payload.total : 1;
      const pageLimit = typeof payload.limit === "number" && payload.limit > 0 ? payload.limit : 50;
      const totalPages = Math.max(1, Math.ceil(totalItems / pageLimit));
      const items: HadithRecord[] = [];

      for (const rawItem of payload.data as RawKafelaHadith[]) {
        if (!isObject(rawItem) || !Array.isArray(rawItem.hadith)) continue;

        const enEntry = rawItem.hadith.find((h) => h.lang === "en");
        const arEntry = rawItem.hadith.find((h) => h.lang === "ar");

        const englishText = normalizeHadithText(enEntry?.body);
        const arabicText = arEntry?.body
          ? stripHtmlTags(arEntry.body).trim() || undefined
          : undefined;
        if (!englishText && !arabicText) continue;

        const hadithNumber =
          rawItem.hadithNumber !== undefined ? String(rawItem.hadithNumber) : "Unknown";
        const refEntry = Array.isArray(rawItem.reference)
          ? rawItem.reference.find((r) => typeof r.value === "string" && r.value.trim())
          : undefined;
        const referenceText = refEntry?.value?.trim() || `${collectionTitle} ${hadithNumber}`;

        items.push({
          id: `${collectionName}:${hadithNumber}:${localDate}`,
          date: localDate,
          collection: collectionName,
          collectionTitle,
          bookNumber: rawItem.bookNumber !== undefined ? String(rawItem.bookNumber) : undefined,
          chapterTitle:
            typeof rawItem.chapterTitle === "string"
              ? rawItem.chapterTitle.trim()
              : enEntry?.chapterTitle?.trim(),
          hadithNumber,
          narrator:
            typeof rawItem.narrator === "string" && rawItem.narrator.trim()
              ? rawItem.narrator.trim()
              : undefined,
          arabicText,
          englishText,
          grade: extractGrade(rawItem.hadith),
          referenceText,
          sourceName: "Kafela Hadith API",
          fetchedAt: Date.now(),
        });
      }

      if (items.length === 0) {
        throw new ApiError("Kafela page contained no valid hadith entries", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      return { items, totalPages };
    },
    signal,
  );
}

export async function fetchDailyHadithSeeded(
  localDateYmd: string,
  signal?: AbortSignal,
): Promise<HadithRecord> {
  const seed = hashStringDeterministic(`deentab-hadith-${localDateYmd}`);
  const collection =
    DAILY_FEATURED_COLLECTIONS[seed % DAILY_FEATURED_COLLECTIONS.length] ??
    DAILY_FEATURED_COLLECTIONS[0]!;

  // Note: Kafela /v1/hadiths/random returns 404; fetch page 1 reliably and pick deterministically
  // across items, or probe a bounded page within totalPages.
  const page1 = await fetchHadithsPage(collection.name, 1, collection.title, localDateYmd, signal);

  let targetItems = page1.items;
  if (page1.totalPages > 1) {
    const maxSafePage = Math.min(page1.totalPages, 10);
    const chosenPage = 1 + ((seed >>> 3) % maxSafePage);
    if (chosenPage > 1) {
      try {
        const pageN = await fetchHadithsPage(
          collection.name,
          chosenPage,
          collection.title,
          localDateYmd,
          signal,
        );
        targetItems = pageN.items;
      } catch (error) {
        if (error instanceof ApiError && error.code === "ABORTED") {
          throw error;
        }
        // Fallback to page 1 items if upstream pagination skips a sparse page
      }
    }
  }

  const picked = targetItems[(seed >>> 7) % targetItems.length] ?? targetItems[0]!;
  return picked;
}

export function getDailyHadithWithCache(
  localDateYmd: string,
  signal?: AbortSignal,
): Promise<ServiceResult<HadithRecord>> {
  const key = `kafela:daily:${localDateYmd}`;
  return getOrFetchWithCache(key, CACHE_TTL_MS.DAILY_HADITH, () =>
    fetchDailyHadithSeeded(localDateYmd, signal),
  );
}

export function getHadithCollectionsWithCache(
  signal?: AbortSignal,
): Promise<ServiceResult<HadithCollectionMeta[]>> {
  return getOrFetchWithCache("kafela:collections", CACHE_TTL_MS.HADITH_COLLECTIONS, () =>
    fetchHadithCollections(signal),
  );
}
