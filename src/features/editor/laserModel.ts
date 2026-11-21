export interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

export type Stroke = TrailPoint[];

export const TRAIL_LIFETIME_MS = 900;

export const trailStrength = (age: number, lifetime: number = TRAIL_LIFETIME_MS): number =>
  Math.min(1, Math.max(0, 1 - age / lifetime));

export const pruneStrokes = (
  strokes: readonly Stroke[],
  now: number,
  lifetime: number = TRAIL_LIFETIME_MS,
): Stroke[] =>
  strokes
    .map((stroke) => stroke.filter((point) => now - point.t < lifetime))
    .filter((stroke) => stroke.length > 0);
