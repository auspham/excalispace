import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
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
  files: {
    key: [DrawingId, string];
    value: StoredFile;
    indexes: { "by-drawing": DrawingId };
  };
}

export type ManagerDatabase = IDBPDatabase<ManagerDB>;

export const openManagerDb = (name: string = DB_NAME): Promise<ManagerDatabase> =>
  openDB<ManagerDB>(name, 1, {
    upgrade(db) {
      const meta = db.createObjectStore("meta", { keyPath: "id" });
      meta.createIndex("by-updatedAt", "updatedAt");
      db.createObjectStore("scenes");
      const files = db.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
      files.createIndex("by-drawing", "drawingId");
    },
  });
