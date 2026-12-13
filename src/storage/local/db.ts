import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { StoredCheckpoint, CheckpointId } from "../../domain/checkpoint";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { DB_NAME } from "../../shared/constants";
import type { SyncHead, SyncRecord } from "../syncRecords";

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
export interface LibraryDB extends DBSchema {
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
export type LibraryDatabase = IDBPDatabase<LibraryDB>;

/**
 * The history starts at 5 because a development database already exists at that version, and
 * IndexedDB refuses to open a database at a lower one.
 */
const DB_VERSION = 5;

function createSchema(db: LibraryDatabase): void {
  db.createObjectStore("meta", { keyPath: "id" }).createIndex("by-updatedAt", "updatedAt");
  db.createObjectStore("scenes");
  db.createObjectStore("folders", { keyPath: "id" });
  db.createObjectStore("checkpoints", { keyPath: "id" }).createIndex("by-drawing", "drawingId");
  const files = db.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
  files.createIndex("by-drawing", "drawingId");
  const historyFiles = db.createObjectStore("historyFiles", { keyPath: ["drawingId", "fileId"] });
  historyFiles.createIndex("by-drawing", "drawingId");
  db.createObjectStore("syncState", { keyPath: "key" });
  db.createObjectStore("syncHead");
}

/**
 * Opens the database, creating it on first use. No older database can exist under this name, so
 * there is nothing to upgrade yet. A schema change bumps `DB_VERSION` and adds a step for
 * databases that already exist.
 */
export const openLibraryDb = (name: string = DB_NAME): Promise<LibraryDatabase> =>
  openDB<LibraryDB>(name, DB_VERSION, {
    upgrade: (db, oldVersion) => {
      if (oldVersion === 0) createSchema(db);
    },
  });
