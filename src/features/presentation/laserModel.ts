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

/** A moving laser dot position, in canvas pixels. */
export interface LaserPoint {
  x: number;
  y: number;
}

/** Consecutive pairs of points in a stroke, which are the line segments to draw. */
export const segmentsOf = (stroke: Stroke): [TrailPoint, TrailPoint][] =>
  stroke.slice(1).map((to, index) => [stroke[index] as TrailPoint, to]);

/**
 * What the laser pointer has done: the strokes still fading, where the dot is, and whether a drag is
 * in progress. A plain object with no browser APIs, so its rules can be tested directly.
 */
export class LaserState {
  strokes: Stroke[] = [];
  pointer: LaserPoint | null = null;
  drawing = false;

  begin(x: number, y: number, t: number): void {
    this.drawing = true;
    this.pointer = { x, y };
    this.strokes.push([{ x, y, t }]);
  }

  move(x: number, y: number, t: number): void {
    this.pointer = { x, y };
    if (this.drawing) this.strokes.at(-1)?.push({ x, y, t });
  }

  end(): void {
    this.drawing = false;
  }

  /** The dot disappears when the cursor leaves, unless a drag is still going. */
  leave(): void {
    if (!this.drawing) this.pointer = null;
  }

  /** Forgets points that have faded out completely. */
  prune(now: number): void {
    this.strokes = pruneStrokes(this.strokes, now);
  }
}
