/** Where a folder or drawing stands with the remote copy. One record per item, keyed by `syncKey`. */
export interface SyncRecord {
  key: string;
  /** When the item last changed on this device, or when it was last brought in line with the remote. */
  changedAt: number;
  /** True while the canvas has edits the remote does not have. */
  sceneDirty: boolean;
  /** Goes up with every canvas edit, so an upload can tell if the canvas changed while it ran. */
  sceneVersion: number;
  /** The remote scene this device last saw, or null if the drawing was never uploaded. */
  remoteSceneSha: string | null;
  remoteFileIds: string[];
  /** Set when the item was deleted for good. The record is kept so the deletion reaches the remote. */
  removedAt: number | null;
}

/** The remote state both sides last agreed on: its commit and the `library.json` text at that commit. */
export interface SyncHead {
  commit: string;
  library: string;
}

export type SyncKind = "drawing" | "folder";

export const syncKey = (kind: SyncKind, id: string): string => `${kind}:${id}`;

/** The kind and id a key stands for. */
export const parseSyncKey = (key: string): { kind: SyncKind; id: string } => {
  const separator = key.indexOf(":");
  return { kind: key.slice(0, separator) as SyncKind, id: key.slice(separator + 1) };
};

/** A record for an item never synced, before any change is applied to it. */
export const freshSyncRecord = (key: string, now: number): SyncRecord => ({
  key,
  changedAt: now,
  sceneDirty: false,
  sceneVersion: 0,
  remoteSceneSha: null,
  remoteFileIds: [],
  removedAt: null,
});
