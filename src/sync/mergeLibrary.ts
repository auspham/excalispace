import { type ConflictCopy, type MergeEnv, mergeDrawing } from "./mergeDrawing";
import type { DrawingRecord, FolderRecord, LibraryDocument } from "./libraryDocument";
import { byId, idsOf, newerOf, unionTombstones, withoutDeleted } from "./mergeRecords";
import { repairFolders } from "./repairFolders";

/** The merged library and what has to happen to make the devices agree with it. */
export interface MergeResult {
  document: LibraryDocument;
  /** Local drawings to copy under a new id before the original is overwritten. */
  copies: ConflictCopy[];
  /** Drawings whose scene must be fetched from the remote. */
  pullScenes: string[];
  /** Drawings whose scene must be uploaded. */
  pushScenes: string[];
}

const mergeFolders = (local: readonly FolderRecord[], remote: readonly FolderRecord[]) => {
  const localById = byId(local);
  const remoteById = byId(remote);
  return idsOf(local, remote).map((id) => {
    const mine = localById.get(id);
    const theirs = remoteById.get(id);
    return mine && theirs ? newerOf(mine, theirs) : (mine ?? theirs);
  }) as FolderRecord[];
};

/** Merges every drawing, collecting conflict copies and the scenes to fetch. */
function mergeDrawings(
  base: LibraryDocument,
  local: LibraryDocument,
  remote: LibraryDocument,
  env: MergeEnv,
) {
  const baseById = byId(base.drawings);
  const localById = byId(local.drawings);
  const remoteById = byId(remote.drawings);
  const records: DrawingRecord[] = [];
  const copies: ConflictCopy[] = [];
  const pullScenes: string[] = [];
  for (const id of idsOf(local.drawings, remote.drawings)) {
    const mine = localById.get(id);
    const theirs = remoteById.get(id);
    if (mine && theirs) {
      const merged = mergeDrawing(mine, theirs, baseById.get(id), env);
      records.push(merged.record);
      if (merged.copy) copies.push(merged.copy);
      if (merged.pull) pullScenes.push(id);
    } else if (theirs) {
      records.push(theirs);
      pullScenes.push(id);
    } else if (mine) {
      records.push(mine);
    }
  }
  return { records, copies, pullScenes };
}

/** A drawing whose folder is gone goes to the top level. */
const placeInFolders = (
  drawings: DrawingRecord[],
  folders: readonly FolderRecord[],
): DrawingRecord[] => {
  const ids = new Set(folders.map((folder) => folder.id));
  return drawings.map((drawing) =>
    drawing.folderId !== null && !ids.has(drawing.folderId)
      ? { ...drawing, folderId: null }
      : drawing,
  );
};

/**
 * Three-way merge of the library: `base` is what both sides last agreed on, `local` and `remote`
 * are the two sides now. It is pure, so every rule can be tested without a browser or a network.
 */
export function mergeLibrary(
  base: LibraryDocument,
  local: LibraryDocument,
  remote: LibraryDocument,
  env: MergeEnv,
): MergeResult {
  const tombstones = unionTombstones(local.tombstones, remote.tombstones);
  const folders = repairFolders(
    withoutDeleted(mergeFolders(local.folders, remote.folders), tombstones),
  );
  const merged = mergeDrawings(base, local, remote, env);
  const copyRecords = merged.copies.map((copy) => copy.record);
  const live = withoutDeleted(merged.records, tombstones);
  const drawings = placeInFolders([...live, ...copyRecords], folders);
  return {
    document: { version: 1, folders, drawings, tombstones },
    copies: merged.copies,
    pullScenes: merged.pullScenes.filter((id) => live.some((drawing) => drawing.id === id)),
    pushScenes: drawings
      .filter((drawing) => drawing.sceneSha === null)
      .map((drawing) => drawing.id),
  };
}
