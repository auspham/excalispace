import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { type StoredCheckpoint, newCheckpointId } from "../../domain/checkpoint";
import { selectExpiredCheckpoints } from "../../domain/checkpointRetention";
import type { DrawingId } from "../../domain/drawing";
import { AUTO_CHECKPOINT_INTERVAL_MS, MAX_SAFETY_SNAPSHOTS } from "../../shared/constants";
import { type HistoryTx, collectGarbageHistoryFiles, putHistoryFiles } from "./history";

/** What a save tells automatic history about the drawing it just wrote. */
export interface AutomaticSave {
  drawingId: DrawingId;
  scene: string;
  elementCount: number;
  files: BinaryFileData[];
  now: number;
}

/**
 * The 'rolling' kind: the automatic version the app keeps current within its time window.
 * Automatic versions that carry a label (Before restore) are safety snapshots and are never
 * rewritten.
 */
export const isRollingCheckpoint = (checkpoint: StoredCheckpoint): boolean =>
  checkpoint.kind === "auto" && checkpoint.label === null;

/** The most recently created version that satisfies `predicate`, if any. */
export const latestBy = (
  checkpoints: readonly StoredCheckpoint[],
  predicate: (checkpoint: StoredCheckpoint) => boolean,
): StoredCheckpoint | undefined =>
  checkpoints
    .filter(predicate)
    .reduce<StoredCheckpoint | undefined>(
      (best, candidate) => (!best || candidate.createdAt > best.createdAt ? candidate : best),
      undefined,
    );

/**
 * Versions to delete after a new automatic one is added: rolling versions thinned by the
 * retention tiers, plus safety snapshots beyond their cap. Manual versions are never included.
 */
export const expiredCheckpointIds = (
  checkpoints: readonly StoredCheckpoint[],
  now: number,
): string[] => {
  const tiered = selectExpiredCheckpoints(checkpoints.filter(isRollingCheckpoint), now);
  const safetyOverflow = checkpoints
    .filter((checkpoint) => checkpoint.kind === "auto" && checkpoint.label !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(MAX_SAFETY_SNAPSHOTS)
    .map((checkpoint) => checkpoint.id);
  return [...tiered, ...safetyOverflow];
};

const isWindowOpen = (rolling: StoredCheckpoint | undefined, now: number): boolean =>
  rolling !== undefined && now - rolling.createdAt < AUTO_CHECKPOINT_INTERVAL_MS;

async function rewriteRolling(tx: HistoryTx, rolling: StoredCheckpoint, save: AutomaticSave) {
  await putHistoryFiles(tx, save.drawingId, save.files);
  await tx.objectStore("checkpoints").put({
    ...rolling,
    updatedAt: save.now,
    elementCount: save.elementCount,
    scene: save.scene,
    fileIds: save.files.map((file) => file.id),
  });
}

async function startWindow(tx: HistoryTx, existing: StoredCheckpoint[], save: AutomaticSave) {
  const created: StoredCheckpoint = {
    id: newCheckpointId(),
    drawingId: save.drawingId,
    createdAt: save.now,
    updatedAt: save.now,
    kind: "auto",
    label: null,
    elementCount: save.elementCount,
    scene: save.scene,
    fileIds: save.files.map((file) => file.id),
  };
  const store = tx.objectStore("checkpoints");
  await putHistoryFiles(tx, save.drawingId, save.files);
  await store.put(created);
  for (const expiredId of expiredCheckpointIds([...existing, created], save.now)) {
    await store.delete(expiredId as StoredCheckpoint["id"]);
  }
}

/**
 * Automatic history keeps one 'rolling' version per time window. It is created by the first save
 * in a window and rewritten by every later save in it, so the newest automatic version always
 * matches the saved drawing. When the window passes it freezes and the next save starts a new one.
 */
export async function recordAutomaticCheckpoint(tx: HistoryTx, save: AutomaticSave): Promise<void> {
  const existing = await tx.objectStore("checkpoints").index("by-drawing").getAll(save.drawingId);
  const rolling = latestBy(existing, isRollingCheckpoint);

  if (rolling && isWindowOpen(rolling, save.now)) {
    // Only rewrite when the scene really changed, so a save that changes nothing leaves it alone.
    if (rolling.scene === save.scene) return;
    await rewriteRolling(tx, rolling, save);
  } else {
    // A new window, unless the newest version of any kind already holds this exact scene, so a
    // manual checkpoint is not duplicated by an automatic one.
    if (latestBy(existing, () => true)?.scene === save.scene) return;
    await startWindow(tx, existing, save);
  }
  // Images no longer used by any version, for example after pruning, are removed.
  await collectGarbageHistoryFiles(tx, save.drawingId);
}
