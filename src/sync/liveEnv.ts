import type { MergeEnv } from "./mergeDrawing";

/** The real clock and id source, read afresh for every round of syncing. */
export const liveMergeEnv = (): MergeEnv => ({ now: Date.now(), newId: () => crypto.randomUUID() });
