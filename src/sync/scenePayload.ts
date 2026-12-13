import type { DrawingId } from "../domain/drawing";
import type { LibraryDatabase } from "../storage/local/db";
import { syncKey } from "../storage/syncRecords";
import type { ScenePayload, UploadReceipt } from "./LocalPort";

/** A drawing's stored canvas, images and edit counter, or null if it no longer exists. */
export async function readScenePayload(
  db: LibraryDatabase,
  id: string,
): Promise<ScenePayload | null> {
  const [scene, stored, state] = await Promise.all([
    db.get("scenes", id as DrawingId),
    db.getAllFromIndex("files", "by-drawing", id as DrawingId),
    db.get("syncState", syncKey("drawing", id)),
  ]);
  if (scene === undefined) return null;
  return { scene, files: stored.map((file) => file.data), version: state?.sceneVersion ?? 0 };
}

/** The ids of the images stored locally for a drawing. */
export async function storedFileIds(db: LibraryDatabase, id: string): Promise<Set<string>> {
  const stored = await db.getAllFromIndex("files", "by-drawing", id as DrawingId);
  return new Set(stored.map((file) => file.fileId));
}

/** Notes that scenes are stored remotely under these shas. A canvas edited meanwhile stays marked as not uploaded. */
async function applyReceipts(db: LibraryDatabase, receipts: readonly UploadReceipt[]) {
  const tx = db.transaction("syncState", "readwrite");
  for (const receipt of receipts) {
    const state = await tx.store.get(syncKey("drawing", receipt.id));
    if (!state) continue;
    await tx.store.put({
      ...state,
      remoteSceneSha: receipt.sha,
      remoteFileIds: receipt.fileIds,
      sceneDirty: state.sceneVersion !== receipt.version,
    });
  }
  return tx;
}

/** Records that local canvases turned out to be the same as the remote's, so they need no upload. */
export async function recordSettled(
  db: LibraryDatabase,
  receipts: readonly UploadReceipt[],
): Promise<void> {
  await (
    await applyReceipts(db, receipts)
  ).done;
}

/**
 * Records that scenes were uploaded. Items deleted for good are now in the remote's list of
 * deletions, so their local reminders can go.
 */
export async function recordUploads(
  db: LibraryDatabase,
  receipts: readonly UploadReceipt[],
): Promise<void> {
  const tx = await applyReceipts(db, receipts);
  for (const state of await tx.store.getAll()) {
    if (state.removedAt !== null) await tx.store.delete(state.key);
  }
  await tx.done;
}
