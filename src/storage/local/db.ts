import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { StoredCheckpoint, CheckpointId } from "../../domain/checkpoint";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { DB_NAME } from "../../shared/constants";
import type { SyncHead, SyncRecord } from "../syncRecords";
import { migrate } from "./migrations";

/** An image file stored for a drawing, keyed by drawing and file id. */
export interface StoredFile {
  drawingId: DrawingId;
  fileId: string;
  data: BinaryFileData;
}

/**
 * Schema of the browser database. `meta` is one small record per drawing, `scenes` the
 * serialized canvas, `files` the live images, `folders` the tree, `checkpoints` the saved
 * versions, `historyFiles` the images those versions share, `syncState` where each item stands with
 * the remote copy, and `syncHead` the remote state both sides last agreed on.
 */
export interface ManagerDB extends DBSchema {
  meta: {
    key: DrawingId;
    value: DrawingMeta;
    indexes: { "by-updatedAt": number };
  };
  scenes: {
    key: DrawingId;
    value: string;
  };
  folders: {
    key: FolderId;
    value: FolderMeta;
  };
  checkpoints: {
    key: CheckpointId;
    value: StoredCheckpoint;
    indexes: { "by-drawing": DrawingId };
  };
  files: {
    key: [DrawingId, string];
    value: StoredFile;
    indexes: { "by-drawing": DrawingId };
  };
  historyFiles: {
    key: [DrawingId, string];
    value: StoredFile;
    indexes: { "by-drawing": DrawingId };
  };
  syncState: {
    key: string;
    value: SyncRecord;
  };
  syncHead: {
    key: string;
    value: SyncHead;
  };
}

/** The opened, typed database. */
export type ManagerDatabase = IDBPDatabase<ManagerDB>;

/**
 * Bump this when the schema changes and add a matching step to `upgrade` below.
 * History: 1 drawings, 2 folders, 3 favorites, trash and versions, 4 shared version images, 5 sync state.
 */
export const DB_VERSION = 5;

/**
 * Opens the database, upgrading it in place if needed. Each migration runs only for databases older
 * than it, so existing data is migrated rather than recreated.
 */
export const openManagerDb = (name: string = DB_NAME): Promise<ManagerDatabase> =>
  openDB<ManagerDB>(name, DB_VERSION, {
    upgrade: (db, oldVersion, _newVersion, transaction) => migrate(db, oldVersion, transaction),
  });
