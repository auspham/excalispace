import type { DrawingMeta } from "../domain/drawing";
import type { FolderMeta } from "../domain/folder";
import type { ManagerDatabase } from "../storage/local/db";
import { type SyncRecord, parseSyncKey, syncKey } from "../storage/syncRecords";
import type { DrawingRecord, FolderRecord, LibraryDocument, Tombstone } from "./libraryDocument";

/**
 * A drawing as the library document sees it. With no sync record it was never synced, so its
 * canvas counts as not uploaded. A canvas with edits still to upload has no sha.
 */
export const drawingRecordOf = (
  meta: DrawingMeta,
  state: SyncRecord | undefined,
): DrawingRecord => ({
  id: meta.id,
  name: meta.name,
  folderId: meta.folderId,
  favorite: meta.favorite,
  deletedAt: meta.deletedAt,
  createdAt: meta.createdAt,
  updatedAt: meta.updatedAt,
  changedAt: state?.changedAt ?? meta.updatedAt,
  sceneSha: state && !state.sceneDirty ? state.remoteSceneSha : null,
  fileIds: state?.remoteFileIds ?? [],
});

export const folderRecordOf = (
  folder: FolderMeta,
  state: SyncRecord | undefined,
): FolderRecord => ({
  id: folder.id,
  name: folder.name,
  parentId: folder.parentId,
  createdAt: folder.createdAt,
  changedAt: state?.changedAt ?? folder.createdAt,
});

const tombstonesOf = (states: readonly SyncRecord[]): Tombstone[] =>
  states.flatMap((state) => {
    if (state.removedAt === null) return [];
    const { kind, id } = parseSyncKey(state.key);
    return [{ id, kind, removedAt: state.removedAt }];
  });

/** The local library in the same form as the remote's `library.json`, so the two can be merged. */
export async function buildLocalDocument(db: ManagerDatabase): Promise<LibraryDocument> {
  const [metas, folders, states] = await Promise.all([
    db.getAll("meta"),
    db.getAll("folders"),
    db.getAll("syncState"),
  ]);
  const stateOf = new Map(states.map((state) => [state.key, state]));
  return {
    version: 1,
    folders: folders.map((folder) =>
      folderRecordOf(folder, stateOf.get(syncKey("folder", folder.id))),
    ),
    drawings: metas.map((meta) => drawingRecordOf(meta, stateOf.get(syncKey("drawing", meta.id)))),
    tombstones: tombstonesOf(states),
  };
}
