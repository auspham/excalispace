import type { LibraryDatabase } from "../storage/local/db";
import type { PullPayload } from "./LocalPort";
import { applyCopies } from "./applyCopies";
import { applyFolders } from "./applyFolders";
import { applyDrawingMetadata, applyRemovals } from "./applyMetadata";
import { applyPulls } from "./applyPulls";
import type { MergeResult } from "./mergeLibrary";

/**
 * Brings the local library in line with a merge. Conflict copies come first, because they keep our
 * canvas before a pulled one replaces it. Pulled drawings are written whole, and the rest only
 * need their metadata updated.
 */
export async function applyRemote(
  db: LibraryDatabase,
  merge: MergeResult,
  pulls: readonly PullPayload[],
): Promise<void> {
  const pulled = new Set(pulls.map((pull) => pull.record.id));
  const { drawings, folders } = merge.document;
  await applyCopies(db, merge.copies);
  await applyPulls(db, pulls);
  await applyFolders(db, folders);
  await applyDrawingMetadata(
    db,
    drawings.filter((record) => !pulled.has(record.id)),
  );
  await applyRemovals(db, new Set(drawings.map((record) => record.id)));
}
