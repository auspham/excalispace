import type { DrawingId } from "./drawing";

/** Branded string so a version id cannot be mixed up with a drawing id. */
export type CheckpointId = string & { readonly __brand: "CheckpointId" };

/** Creates a fresh random id for a new version. */
export const newCheckpointId = (): CheckpointId => crypto.randomUUID() as CheckpointId;

/**
 * `auto` versions are created by the app while you edit. `manual` ones are named by you and are
 * never pruned.
 */
export type CheckpointKind = "auto" | "manual";

/**
 * A saved version as shown in the history list, without the heavy scene data. For an automatic
 * version `createdAt` is when its time window started and `updatedAt` is when it was last
 * brought up to date with a save.
 */
export interface CheckpointMeta {
  id: CheckpointId;
  drawingId: DrawingId;
  createdAt: number;
  updatedAt: number;
  kind: CheckpointKind;
  label: string | null;
  elementCount: number;
}

/**
 * The persisted record: the metadata, the serialized scene, and the ids of the images it uses.
 * The images live once per drawing in `historyFiles`, shared by every version. `updatedAt` is
 * optional because versions saved before it existed do not have it.
 */
export interface StoredCheckpoint extends Omit<CheckpointMeta, "updatedAt"> {
  updatedAt?: number;
  scene: string;
  fileIds: string[];
}
