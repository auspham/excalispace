import type { DrawingRecord } from "./libraryDocument";
import { newerOf } from "./mergeRecords";

/** How the merge learns the time and makes ids. Passed in so tests are exact. */
export interface MergeEnv {
  now: number;
  newId: () => string;
}

/** A conflict copy: the local drawing as it was, kept under a new id. Its scene still has to be uploaded. */
export interface ConflictCopy {
  sourceId: string;
  record: DrawingRecord;
}

/** The merged record, the conflict copy if there is one, and whether the remote scene must be fetched. */
export interface DrawingMerge {
  record: DrawingRecord;
  copy: ConflictCopy | null;
  pull: boolean;
}

/** Both sides edited the canvas since the last sync: ours is not uploaded and theirs changed. */
const isSceneConflict = (
  local: DrawingRecord,
  remote: DrawingRecord,
  base: DrawingRecord | undefined,
): boolean =>
  local.sceneSha === null &&
  remote.sceneSha !== null &&
  remote.sceneSha !== (base?.sceneSha ?? null);

const withScene = (meta: DrawingRecord, scene: DrawingRecord): DrawingRecord => ({
  ...meta,
  updatedAt: scene.updatedAt,
  sceneSha: scene.sceneSha,
  fileIds: scene.fileIds,
});

const conflictCopyOf = (local: DrawingRecord, env: MergeEnv): ConflictCopy => ({
  sourceId: local.id,
  record: {
    ...local,
    id: env.newId(),
    name: `${local.name} (conflict copy)`,
    createdAt: env.now,
    changedAt: env.now,
    sceneSha: null,
  },
});

/**
 * Merges the two versions of a drawing that both sides have. Name, folder, favorite and trash state
 * come from whichever changed last. The canvas is never merged: an edit that is not uploaded yet is
 * kept and uploaded, a remote edit is fetched, and if both edited, the remote canvas stays under
 * the original id and our edit survives as a conflict copy, so nothing is lost.
 */
export function mergeDrawing(
  local: DrawingRecord,
  remote: DrawingRecord,
  base: DrawingRecord | undefined,
  env: MergeEnv,
): DrawingMerge {
  const meta = newerOf(local, remote);
  if (isSceneConflict(local, remote, base)) {
    return { record: withScene(meta, remote), copy: conflictCopyOf(local, env), pull: true };
  }
  const keepLocal = local.sceneSha === null;
  const scene = keepLocal ? local : remote;
  return {
    record: withScene(meta, scene),
    copy: null,
    pull: !keepLocal && remote.sceneSha !== local.sceneSha,
  };
}
