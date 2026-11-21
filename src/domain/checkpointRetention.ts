const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const KEEP_EVERYTHING_FOR_MS = HOUR;
export const THIN_TO_QUARTER_HOURS_FOR_MS = DAY;
export const THIN_TO_DAYS_FOR_MS = 30 * DAY;

const QUARTER_HOUR = 15 * MINUTE;

export interface RetentionCandidate {
  id: string;
  createdAt: number;
}

const bucketFor = (createdAt: number, age: number): number | null => {
  if (age < KEEP_EVERYTHING_FOR_MS) return null;
  if (age < THIN_TO_QUARTER_HOURS_FOR_MS) return Math.floor(createdAt / QUARTER_HOUR);
  return Math.floor(createdAt / DAY);
};

export const selectExpiredCheckpoints = (
  candidates: readonly RetentionCandidate[],
  now: number,
): string[] => {
  const newestFirst = [...candidates].sort((a, b) => b.createdAt - a.createdAt);
  const seenBuckets = new Set<string>();
  const expired: string[] = [];

  newestFirst.forEach((candidate, index) => {
    const age = now - candidate.createdAt;
    if (index === 0) return;
    if (age >= THIN_TO_DAYS_FOR_MS) {
      expired.push(candidate.id);
      return;
    }
    const bucket = bucketFor(candidate.createdAt, age);
    if (bucket === null) return;
    const key = `${age < THIN_TO_QUARTER_HOURS_FOR_MS ? "q" : "d"}:${bucket}`;
    if (seenBuckets.has(key)) expired.push(candidate.id);
    else seenBuckets.add(key);
  });

  return expired;
};
