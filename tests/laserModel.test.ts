import { describe, expect, it } from "vitest";
import {
  type Stroke,
  TRAIL_LIFETIME_MS,
  pruneStrokes,
  trailStrength,
} from "../src/features/presentation/laserModel";

describe("trailStrength", () => {
  it("is full for a fresh point and zero once expired", () => {
    expect(trailStrength(0)).toBe(1);
    expect(trailStrength(TRAIL_LIFETIME_MS)).toBe(0);
    expect(trailStrength(TRAIL_LIFETIME_MS * 3)).toBe(0);
  });

  it("fades linearly in between and never goes negative or above one", () => {
    expect(trailStrength(TRAIL_LIFETIME_MS / 2)).toBeCloseTo(0.5);
    expect(trailStrength(-50)).toBe(1);
  });
});

describe("pruneStrokes", () => {
  const stroke = (...times: number[]): Stroke => times.map((t) => ({ x: t, y: t, t }));

  it("drops points older than the lifetime and keeps the rest in order", () => {
    const result = pruneStrokes([stroke(0, 500, 1000)], 1200, 900);
    expect(result).toEqual([stroke(500, 1000)]);
  });

  it("removes strokes that have fully faded", () => {
    expect(pruneStrokes([stroke(0, 100), stroke(2000)], 2100, 900)).toEqual([stroke(2000)]);
    expect(pruneStrokes([stroke(0)], 5000, 900)).toEqual([]);
  });

  it("does not mutate its input", () => {
    const input = [stroke(0, 1000)];
    pruneStrokes(input, 1500, 900);
    expect(input[0]).toHaveLength(2);
  });
});
