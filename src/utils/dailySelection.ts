export const TOTAL_QURAN_AYAHS = 6236;

export function hashStringDeterministic(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Computes a stable global Ayah number (1..6236) seeded by local YYYY-MM-DD date.
 */
export function getDailyAyahGlobalNumber(localDateYmd: string): number {
  const hash = hashStringDeterministic(`deentab-daily-ayah-${localDateYmd}`);
  return 1 + (hash % TOTAL_QURAN_AYAHS);
}

/**
 * Computes a stable Dua index (0..totalCount-1) seeded by local YYYY-MM-DD date.
 */
export function getDailyDuaIndex(localDateYmd: string, totalCount: number): number {
  if (totalCount <= 0) return 0;
  const hash = hashStringDeterministic(`deentab-daily-dua-${localDateYmd}`);
  return hash % totalCount;
}
