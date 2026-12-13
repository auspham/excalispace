import type { DrawingId, DrawingMeta } from "../domain/drawing";
import type { LibraryDatabase } from "../storage/local/db";
import { freshSyncRecord, syncKey } from "../storage/syncRecords";
import type { PullPayload } from "./LocalPort";

/**
 * Writes drawings fetched from the remote: the metadata, canvas and images, in one transaction per
 * drawing. It does not go through `saveContent`, which would count the write as a local edit,
 * change the edited time and add a version. The remote's own times are kept.
 */
export async function applyPulls(
  db: LibraryDatabase,
  pulls: readonly PullPayload[],
): Promise<void> {
  for (const { record, scene, files } of pulls) {
    const id = record.id as DrawingId;
    const tx = db.transaction(["meta", "scenes", "files", "syncState"], "readwrite");
    const [existing, stored, state] = await Promise.all([
      tx.objectStore("meta").get(id),
      tx.objectStore("files").index("by-drawing").getAll(id),
      tx.objectStore("syncState").get(syncKey("drawing", id)),
    ]);
    const meta: DrawingMeta = {
      ...record,
      id,
      folderId: record.folderId as DrawingMeta["folderId"],
      thumbnail: existing?.thumbnail ?? null,
    };
    const kept = new Set(record.fileIds);
    await Promise.all([
      tx.objectStore("meta").put(meta),
      tx.objectStore("scenes").put(scene, id),
      ...stored
        .filter((file) => !kept.has(file.fileId))
        .map((file) => tx.objectStore("files").delete([id, file.fileId])),
      ...files.map((file) =>
        tx.objectStore("files").put({ drawingId: id, fileId: file.id, data: file }),
      ),
      tx.objectStore("syncState").put({
        ...(state ?? freshSyncRecord(syncKey("drawing", id), record.changedAt)),
        changedAt: record.changedAt,
        sceneDirty: false,
        remoteSceneSha: record.sceneSha,
        remoteFileIds: record.fileIds,
        removedAt: null,
      }),
      tx.done,
    ]);
  }
}
