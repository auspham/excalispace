import { describe, expect, it } from "vitest";
import {
  RETENTION_TIERS,
  type RetentionCandidate,
  selectExpiredCheckpoints,
} from "../src/domain/checkpointRetention";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 10, 22, 12, 0, 0);

const at = (id: string, agoMs: number): RetentionCandidate => ({ id, createdAt: NOW - agoMs });

describe("selectExpiredCheckpoints", () => {
  it("keeps every version from the last hour", () => {
    const recent = Array.from({ length: 60 }, (_, index) => at(`r${index}`, index * MINUTE));
    expect(selectExpiredCheckpoints(recent, NOW)).toEqual([]);
  });

  it("keeps one version per 15 minutes for the rest of the first day", () => {
    const base = NOW - 2 * HOUR;
    const bucketStart = Math.floor(base / (15 * MINUTE)) * 15 * MINUTE;
    const sameBucket = [0, 3, 7, 14].map((offset) => ({
      id: `b${offset}`,
      createdAt: bucketStart + offset * MINUTE,
    }));
    const expired = selectExpiredCheckpoints([at("newest", 0), ...sameBucket], NOW);
    expect(expired.sort()).toEqual(["b0", "b3", "b7"]);
  });

  it("keeps the newest version of each bucket, not the oldest", () => {
    const bucketStart = Math.floor((NOW - 3 * HOUR) / (15 * MINUTE)) * 15 * MINUTE;
    const older = { id: "older", createdAt: bucketStart + MINUTE };
    const newer = { id: "newer", createdAt: bucketStart + 10 * MINUTE };
    expect(selectExpiredCheckpoints([at("now", 0), older, newer], NOW)).toEqual(["older"]);
  });

  it("keeps one version per day for the first month", () => {
    const dayStart = Math.floor((NOW - 5 * DAY) / DAY) * DAY;
    const morning = { id: "morning", createdAt: dayStart + 8 * HOUR };
    const evening = { id: "evening", createdAt: dayStart + 20 * HOUR };
    expect(selectExpiredCheckpoints([at("now", 0), morning, evening], NOW)).toEqual(["morning"]);
  });

  it("drops versions older than 30 days", () => {
    expect(selectExpiredCheckpoints([at("now", 0), at("ancient", 31 * DAY)], NOW)).toEqual([
      "ancient",
    ]);
  });

  it("always keeps the newest version, however old it is", () => {
    expect(selectExpiredCheckpoints([at("only", 90 * DAY)], NOW)).toEqual([]);
    expect(selectExpiredCheckpoints([at("a", 90 * DAY), at("b", 100 * DAY)], NOW)).toEqual(["b"]);
  });

  it("bounds a long editing history to a small number of versions", () => {
    const minutesInTwoDays = 2 * 24 * 60;
    const all = Array.from({ length: minutesInTwoDays }, (_, index) =>
      at(`v${index}`, index * MINUTE),
    );
    const expired = new Set(selectExpiredCheckpoints(all, NOW));
    const kept = all.length - expired.size;
    expect(kept).toBeLessThan(60 + 4 * 23 + 2 + 2);
    expect(all.slice(0, 60).every((c) => !expired.has(c.id))).toBe(true);
  });

  it("does not depend on the order of its input", () => {
    const items = [at("a", 0), at("b", 5 * HOUR), at("c", 5 * HOUR + MINUTE), at("d", 40 * DAY)];
    const forward = selectExpiredCheckpoints(items, NOW).sort();
    const reversed = selectExpiredCheckpoints([...items].reverse(), NOW).sort();
    expect(forward).toEqual(reversed);
  });
});

describe("RETENTION_TIERS", () => {
  it("is listed from the newest tier to the oldest, since the first match wins", () => {
    const limits = RETENTION_TIERS.map((tier) => tier.maxAgeMs);
    expect(limits).toEqual([...limits].sort((a, b) => a - b));
  });

  it("keeps everything in the first tier and thins every later one", () => {
    expect(RETENTION_TIERS[0]?.slotLengthMs).toBeNull();
    for (const tier of RETENTION_TIERS.slice(1)) expect(tier.slotLengthMs).toBeGreaterThan(0);
  });

  it("uses slots that get longer as history ages", () => {
    const slots = RETENTION_TIERS.slice(1).map((tier) => tier.slotLengthMs ?? 0);
    expect(slots).toEqual([...slots].sort((a, b) => a - b));
  });
});
