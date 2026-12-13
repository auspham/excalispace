import {
  type CheckpointId,
  type CheckpointKind,
  type CheckpointMeta,
  type StoredCheckpoint,
  newCheckpointId,
} from "../../domain/checkpoint";
import type { DrawingContent, DrawingId } from "../../domain/drawing";
import { fromPersistedScene } from "../scene";
import type { LibraryDatabase } from "./db";
import {
  HISTORY_STORES,
  type HistoryTx,
  collectGarbageHistoryFiles,
  putHistoryFiles,
  readHistoryFiles,
} from "./history";
import { countLiveElements, referencedInScene } from "./sceneJson";
import { failTransaction } from "./txErrors";

/** The list entry for a version: everything except the heavy scene data. */
const toMeta = (checkpoint: StoredCheckpoint): CheckpointMeta => ({
  id: checkpoint.id,
  drawingId: checkpoint.drawingId,
  createdAt: checkpoint.createdAt,
  updatedAt: checkpoint.updatedAt ?? checkpoint.createdAt,
  kind: checkpoint.kind,
  label: checkpoint.label,
  elementCount: checkpoint.elementCount,
});

/**
 * Saves the drawing as it is stored right now as a new version, and returns it, or null if the
 * drawing has no scene. Used for manual checkpoints and the Before restore safety snapshot.
 */
async function snapshotCurrent(
  tx: HistoryTx,
  drawingId: DrawingId,
  kind: CheckpointKind,
  label: string | null,
): Promise<StoredCheckpoint | null> {
  const scene = await tx.objectStore("scenes").get(drawingId);
  if (scene === undefined) return null;
  const referenced = referencedInScene(scene);
  const stored = await tx.objectStore("files").index("by-drawing").getAll(drawingId);
  const used = stored.filter((file) => referenced.has(file.fileId)).map((file) => file.data);
  const createdAt = Date.now();
  const checkpoint: StoredCheckpoint = {
    id: newCheckpointId(),
    drawingId,
    createdAt,
    updatedAt: createdAt,
    kind,
    label,
    elementCount: countLiveElements(scene),
    scene,
    fileIds: used.map((file) => file.id),
  };
  await putHistoryFiles(tx, drawingId, used);
  await tx.objectStore("checkpoints").put(checkpoint);
  return checkpoint;
}

/** Reads, creates, restores and deletes the saved versions of drawings. */
export class HistoryStore {
  constructor(private readonly db: LibraryDatabase) {}

  async listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]> {
    const all = await this.db.getAllFromIndex("checkpoints", "by-drawing", drawingId);
    return all.sort((a, b) => b.createdAt - a.createdAt).map(toMeta);
  }

  async getCheckpoint(id: CheckpointId): Promise<DrawingContent | null> {
    const tx = this.db.transaction(["checkpoints", "historyFiles"]);
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (!checkpoint) return null;
    const files = await readHistoryFiles(tx, checkpoint.drawingId, checkpoint.fileIds);
    return fromPersistedScene(checkpoint.scene, files);
  }

  async createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await snapshotCurrent(tx, drawingId, "manual", label ?? null);
    if (!checkpoint) return failTransaction(tx, `Drawing ${drawingId} does not exist`);
    await tx.done;
    return toMeta(checkpoint);
  }

  async restoreCheckpoint(id: CheckpointId): Promise<DrawingId> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (!checkpoint) return failTransaction(tx, "Checkpoint does not exist");
    const drawingId = checkpoint.drawingId;

    // Keep the current state reachable before replacing it. Skipped when nothing would be lost.
    const currentScene = await tx.objectStore("scenes").get(drawingId);
    if (currentScene !== undefined && currentScene !== checkpoint.scene) {
      await snapshotCurrent(tx, drawingId, "auto", "Before restore");
    }
    await replaceDrawingWith(tx, checkpoint);
    await tx.done;
    return drawingId;
  }

  async deleteCheckpoint(id: CheckpointId): Promise<void> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (checkpoint) {
      await tx.objectStore("checkpoints").delete(id);
      await collectGarbageHistoryFiles(tx, checkpoint.drawingId);
    }
    await tx.done;
  }
}

/**
 * Makes the stored drawing match a version: its scene, its images, and a cleared thumbnail. The
 * thumbnail is cleared because it no longer matches, and is regenerated when the drawing is opened.
 */
async function replaceDrawingWith(tx: HistoryTx, checkpoint: StoredCheckpoint): Promise<void> {
  const drawingId = checkpoint.drawingId;
  const restored = await readHistoryFiles(tx, drawingId, checkpoint.fileIds);
  const files = tx.objectStore("files");
  const oldKeys = await files.index("by-drawing").getAllKeys(drawingId);
  const meta = await tx.objectStore("meta").get(drawingId);

  await Promise.all([
    tx.objectStore("scenes").put(checkpoint.scene, drawingId),
    ...oldKeys.map((key) => files.delete(key)),
    ...Object.values(restored).map((file) => files.put({ drawingId, fileId: file.id, data: file })),
    meta ? tx.objectStore("meta").put({ ...meta, updatedAt: Date.now(), thumbnail: null }) : null,
  ]);
}
