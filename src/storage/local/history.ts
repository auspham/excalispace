import type { BinaryFileData, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { IDBPTransaction } from "idb";
import type { DrawingId } from "../../domain/drawing";
import type { ManagerDB, StoredFile } from "./db";

export type HistoryTx = IDBPTransaction<
  ManagerDB,
  ["meta", "scenes", "files", "checkpoints", "historyFiles"],
  "readwrite"
>;

export async function putHistoryFiles(
  tx: HistoryTx,
  drawingId: DrawingId,
  files: readonly BinaryFileData[],
): Promise<void> {
  const store = tx.objectStore("historyFiles");
  for (const file of files) {
    if (!(await store.get([drawingId, file.id]))) {
      await store.put({ drawingId, fileId: file.id, data: file });
    }
  }
}

interface HistoryFileReader {
  objectStore(name: "historyFiles"): {
    get(key: [DrawingId, string]): Promise<StoredFile | undefined>;
  };
}

export async function readHistoryFiles(
  tx: HistoryFileReader,
  drawingId: DrawingId,
  fileIds: readonly string[],
): Promise<BinaryFiles> {
  const store = tx.objectStore("historyFiles");
  const files: BinaryFiles = {};
  for (const fileId of fileIds) {
    const row = await store.get([drawingId, fileId]);
    if (row) files[fileId] = row.data;
  }
  return files;
}

export async function collectGarbageHistoryFiles(
  tx: HistoryTx,
  drawingId: DrawingId,
): Promise<void> {
  const checkpoints = await tx.objectStore("checkpoints").index("by-drawing").getAll(drawingId);
  const referenced = new Set(checkpoints.flatMap((checkpoint) => checkpoint.fileIds));
  const store = tx.objectStore("historyFiles");
  for (const key of await store.index("by-drawing").getAllKeys(drawingId)) {
    if (!referenced.has(key[1])) await store.delete(key);
  }
}
