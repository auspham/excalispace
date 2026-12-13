import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { LibraryDatabase } from "./db";
import { failTransaction } from "./txErrors";

/**
 * Reads and rewrites a drawing's metadata in one transaction. Doing both steps together stops a
 * concurrent save from being overwritten by stale data, which used to wipe thumbnails on rename.
 */
export async function updateDrawingMeta(
  db: LibraryDatabase,
  id: DrawingId,
  change: (existing: DrawingMeta) => DrawingMeta,
): Promise<DrawingMeta> {
  const tx = db.transaction("meta", "readwrite");
  const existing = await tx.store.get(id);
  if (!existing) return failTransaction(tx, `Drawing ${id} does not exist`);
  const updated = change(existing);
  await Promise.all([tx.store.put(updated), tx.done]);
  return updated;
}
