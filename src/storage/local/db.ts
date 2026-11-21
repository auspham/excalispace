import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { DB_NAME } from "../../shared/constants";

export interface StoredFile {
  drawingId: DrawingId;
  fileId: string;
  data: BinaryFileData;
}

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
  files: {
    key: [DrawingId, string];
    value: StoredFile;
    indexes: { "by-drawing": DrawingId };
  };
}

export type ManagerDatabase = IDBPDatabase<ManagerDB>;

export const DB_VERSION = 2;

export const openManagerDb = (name: string = DB_NAME): Promise<ManagerDatabase> =>
  openDB<ManagerDB>(name, DB_VERSION, {
    async upgrade(db, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        const meta = db.createObjectStore("meta", { keyPath: "id" });
        meta.createIndex("by-updatedAt", "updatedAt");
        db.createObjectStore("scenes");
        const files = db.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
        files.createIndex("by-drawing", "drawingId");
      }
      if (oldVersion < 2) {
        db.createObjectStore("folders", { keyPath: "id" });
        let cursor = await transaction.objectStore("meta").openCursor();
        while (cursor) {
          if (cursor.value.folderId === undefined) {
            await cursor.update({ ...cursor.value, folderId: null });
          }
          cursor = await cursor.continue();
        }
      }
    },
  });
