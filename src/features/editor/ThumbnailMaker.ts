import type { SceneSnapshot } from "./sceneSnapshot";

export type ThumbnailGenerator = (snapshot: SceneSnapshot) => Promise<Blob | undefined>;

/**
 * Produces preview images, but not too often. Exporting is expensive, so autosaves are throttled to
 * one preview per interval, while an explicit save or request always gets a fresh one. A failure is
 * swallowed: a missing preview must never block a save.
 */
export class ThumbnailMaker {
  private lastMadeAt = 0;

  constructor(
    private readonly generate: ThumbnailGenerator | undefined,
    private readonly intervalMs: number,
    private readonly now: () => number,
  ) {}

  async maybeMake(snapshot: SceneSnapshot, force: boolean): Promise<Blob | undefined> {
    if (!this.generate) return undefined;
    if (!force && this.now() - this.lastMadeAt < this.intervalMs) return undefined;
    try {
      return await this.generate(snapshot);
    } catch {
      return undefined;
    }
  }

  /** Remembers that a preview was just stored, which starts the throttle interval. */
  recordMade(): void {
    this.lastMadeAt = this.now();
  }
}
