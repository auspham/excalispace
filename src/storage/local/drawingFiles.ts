import type { BinaryFileData, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { DrawingId } from "../../domain/drawing";
import type { StoredFile } from "./db";
import type { HistoryTx } from "./history";

/**
 * Brings a drawing's stored images in step with its scene: images the scene no longer uses are
 * removed and new ones are added. Returns what was stored before the change.
 */
export async function syncDrawingFiles(
  tx: HistoryTx,
  drawingId: DrawingId,
  liveFiles: BinaryFiles,
  referenced: ReadonlySet<string>,
): Promise<StoredFile[]> {
  const store = tx.objectStore("files");
  const stored = await store.index("by-drawing").getAll(drawingId);
  const storedIds = new Set(stored.map((file) => file.fileId));

  const removals = stored
    .filter((file) => !referenced.has(file.fileId))
    .map((file) => store.delete([drawingId, file.fileId]));
  const additions = Object.values(liveFiles)
    .filter((file) => referenced.has(file.id) && !storedIds.has(file.id))
    .map((file) => store.put({ drawingId, fileId: file.id, data: file }));

  await Promise.all([...removals, ...additions]);
  return stored;
}

/**
 * The images a version needs: those already stored plus any just added, limited to the ones the
 * scene still uses.
 */
export const filesUsedByScene = (
  stored: readonly StoredFile[],
  liveFiles: BinaryFiles,
  referenced: ReadonlySet<string>,
): BinaryFileData[] => {
  const byId = new Map<string, BinaryFileData>();
  for (const file of stored) byId.set(file.fileId, file.data);
  for (const file of Object.values(liveFiles)) byId.set(file.id, file);
  return [...byId.values()].filter((file) => referenced.has(file.id));
};
