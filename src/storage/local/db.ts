import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { StoredCheckpoint, CheckpointId } from "../../domain/checkpoint";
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
}

export type ManagerDatabase = IDBPDatabase<ManagerDB>;

export const DB_VERSION = 4;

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
      if (oldVersion < 3) {
        const checkpoints = db.createObjectStore("checkpoints", { keyPath: "id" });
        checkpoints.createIndex("by-drawing", "drawingId");
        let cursor = await transaction.objectStore("meta").openCursor();
        while (cursor) {
          const value = cursor.value as Partial<DrawingMeta>;
          if (value.favorite === undefined || value.deletedAt === undefined) {
            await cursor.update({
              ...cursor.value,
              favorite: value.favorite ?? false,
              deletedAt: value.deletedAt ?? null,
            });
          }
          cursor = await cursor.continue();
        }
      }
      if (oldVersion < 4) {
        const historyFiles = db.createObjectStore("historyFiles", {
          keyPath: ["drawingId", "fileId"],
        });
        historyFiles.createIndex("by-drawing", "drawingId");
        let cursor = await transaction.objectStore("checkpoints").openCursor();
        while (cursor) {
          const legacy = cursor.value as unknown as {
            files?: BinaryFileData[];
            fileIds?: string[];
          };
          if (legacy.files) {
            const { files, ...rest } = legacy as { files: BinaryFileData[] } & Record<
              string,
              unknown
            >;
            for (const file of files) {
              await historyFiles.put({
                drawingId: cursor.value.drawingId,
                fileId: file.id,
                data: file,
              });
            }
            await cursor.update({ ...rest, fileIds: files.map((file) => file.id) } as never);
          }
          cursor = await cursor.continue();
        }
      }
    },
  });
