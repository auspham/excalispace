/** A point of the laser trail with the time it was drawn. */
export interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

/** One continuous drag of the laser. */
export type Stroke = TrailPoint[];

/** How long a laser trail point takes to fade out completely. */
export const TRAIL_LIFETIME_MS = 900;

/** Brightness and thickness of a trail point from its age: 1 when new, 0 once expired. */
export const trailStrength = (age: number, lifetime: number = TRAIL_LIFETIME_MS): number =>
  Math.min(1, Math.max(0, 1 - age / lifetime));

/**
 * Drops expired points and any stroke left empty. Returns new lists and leaves its input alone.
 */
export const pruneStrokes = (
  strokes: readonly Stroke[],
  now: number,
  lifetime: number = TRAIL_LIFETIME_MS,
): Stroke[] =>
  strokes
    .map((stroke) => stroke.filter((point) => now - point.t < lifetime))
    .filter((stroke) => stroke.length > 0);
