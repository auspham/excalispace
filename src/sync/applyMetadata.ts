import type { DrawingId, DrawingMeta } from "../domain/drawing";
import type { LibraryDatabase } from "../storage/local/db";
import { TrashStore } from "../storage/local/TrashStore";
import { freshSyncRecord, syncKey } from "../storage/syncRecords";
import type { DrawingRecord } from "./libraryDocument";

/** Applies a merged record to a drawing that is already stored: name, folder, flags and times. */
export async function applyDrawingMetadata(
  db: LibraryDatabase,
  records: readonly DrawingRecord[],
): Promise<void> {
  const tx = db.transaction(["meta", "syncState"], "readwrite");
  const operations: Promise<unknown>[] = [tx.done];
  for (const record of records) {
    const id = record.id as DrawingId;
    const existing = await tx.objectStore("meta").get(id);
    if (!existing) continue;
    const meta: DrawingMeta = {
      ...existing,
      name: record.name,
      folderId: record.folderId as DrawingMeta["folderId"],
      favorite: record.favorite,
      deletedAt: record.deletedAt,
      updatedAt: record.updatedAt,
    };
    const key = syncKey("drawing", id);
    const state = (await tx.objectStore("syncState").get(key)) ?? {
      ...freshSyncRecord(key, record.changedAt),
      sceneDirty: record.sceneSha === null,
      sceneVersion: 1,
      remoteSceneSha: record.sceneSha,
      remoteFileIds: record.fileIds,
    };
    operations.push(
      tx.objectStore("meta").put(meta),
      tx.objectStore("syncState").put({ ...state, changedAt: record.changedAt, removedAt: null }),
    );
  }
  await Promise.all(operations);
}

/** Removes drawings that the merge dropped, because they were deleted for good on another device. */
export async function applyRemovals(db: LibraryDatabase, keep: ReadonlySet<string>): Promise<void> {
  const doomed = (await db.getAllKeys("meta")).filter((id) => !keep.has(id));
  await new TrashStore(db).deleteMany(doomed);
  const tx = db.transaction("syncState", "readwrite");
  await Promise.all([...doomed.map((id) => tx.store.delete(syncKey("drawing", id))), tx.done]);
}
