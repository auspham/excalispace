import type { DrawingId, DrawingMeta } from "../domain/drawing";
import type { ManagerDatabase } from "../storage/local/db";
import { freshSyncRecord, syncKey } from "../storage/syncRecords";
import type { ConflictCopy } from "./mergeDrawing";

/**
 * Makes each conflict copy: a new drawing holding our version of the canvas, saved before the
 * remote canvas replaces the original. It starts as not uploaded, so the next push stores it.
 */
export async function applyCopies(
  db: ManagerDatabase,
  copies: readonly ConflictCopy[],
): Promise<void> {
  for (const { sourceId, record } of copies) {
    const [scene, files] = await Promise.all([
      db.get("scenes", sourceId as DrawingId),
      db.getAllFromIndex("files", "by-drawing", sourceId as DrawingId),
    ]);
    if (scene === undefined) continue;
    const id = record.id as DrawingId;
    const meta: DrawingMeta = {
      ...record,
      id,
      folderId: record.folderId as DrawingMeta["folderId"],
      thumbnail: null,
    };
    const tx = db.transaction(["meta", "scenes", "files", "syncState"], "readwrite");
    await Promise.all([
      tx.objectStore("meta").put(meta),
      tx.objectStore("scenes").put(scene, id),
      ...files.map((file) => tx.objectStore("files").put({ ...file, drawingId: id })),
      tx.objectStore("syncState").put({
        ...freshSyncRecord(syncKey("drawing", id), record.changedAt),
        sceneDirty: true,
        sceneVersion: 1,
      }),
      tx.done,
    ]);
  }
}
