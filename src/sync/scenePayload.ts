import type { DrawingId } from "../domain/drawing";
import type { ManagerDatabase } from "../storage/local/db";
import { syncKey } from "../storage/syncRecords";
import type { ScenePayload, UploadReceipt } from "./LocalPort";

/** A drawing's stored canvas, images and edit counter, or null if it no longer exists. */
export async function readScenePayload(
  db: ManagerDatabase,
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
export async function storedFileIds(db: ManagerDatabase, id: string): Promise<Set<string>> {
  const stored = await db.getAllFromIndex("files", "by-drawing", id as DrawingId);
  return new Set(stored.map((file) => file.fileId));
}

/**
 * Records that scenes were uploaded. A canvas edited while the upload ran keeps its edits marked
 * as not uploaded, since its version moved on. Items deleted for good are now in the remote's
 * list of deletions, so their local reminders can go.
 */
export async function recordUploads(
  db: ManagerDatabase,
  receipts: readonly UploadReceipt[],
): Promise<void> {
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
  for (const state of await tx.store.getAll()) {
    if (state.removedAt !== null) await tx.store.delete(state.key);
  }
  await tx.done;
}
