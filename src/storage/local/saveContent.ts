import { type DrawingContent, type DrawingId, type DrawingMeta } from "../../domain/drawing";
import { referencedFileIds, toPersistedScene } from "../scene";
import { recordAutomaticCheckpoint } from "./automaticHistory";
import type { ManagerDatabase } from "./db";
import { filesUsedByScene, syncDrawingFiles } from "./drawingFiles";
import { HISTORY_STORES } from "./history";
import { failTransaction } from "./txErrors";

/**
 * Writes a drawing's canvas and keeps everything derived from it in step, in one transaction: the
 * stored images, the automatic version, and the metadata. A new thumbnail replaces the old one;
 * without one the existing thumbnail is kept.
 */
export async function saveDrawingContent(
  db: ManagerDatabase,
  id: DrawingId,
  content: DrawingContent,
  thumbnail?: Blob,
): Promise<DrawingMeta> {
  const scene = toPersistedScene(content.elements, content.appState);
  const referenced = new Set(referencedFileIds(content.elements));
  const tx = db.transaction(HISTORY_STORES, "readwrite");

  const existing = await tx.objectStore("meta").get(id);
  if (!existing) return failTransaction(tx, `Drawing ${id} does not exist`);

  const now = Date.now();
  const stored = await syncDrawingFiles(tx, id, content.files, referenced);
  await recordAutomaticCheckpoint(tx, {
    drawingId: id,
    scene,
    now,
    elementCount: content.elements.filter((element) => !element.isDeleted).length,
    files: filesUsedByScene(stored, content.files, referenced),
  });

  const updated: DrawingMeta = {
    ...existing,
    updatedAt: now,
    thumbnail: thumbnail ?? existing.thumbnail,
  };
  await Promise.all([
    tx.objectStore("scenes").put(scene, id),
    tx.objectStore("meta").put(updated),
    tx.done,
  ]);
  return updated;
}
