import type { FolderId, FolderMeta } from "../domain/folder";
import type { LibraryDatabase } from "../storage/local/db";
import { freshSyncRecord, syncKey } from "../storage/syncRecords";
import type { FolderRecord } from "./libraryDocument";

/** Brings the local folders in line with the merged ones: adds and updates them, and removes the ones that are gone. */
export async function applyFolders(
  db: LibraryDatabase,
  folders: readonly FolderRecord[],
): Promise<void> {
  const tx = db.transaction(["folders", "syncState"], "readwrite");
  const keep = new Set(folders.map((folder) => folder.id));
  const operations: Promise<unknown>[] = [tx.done];
  for (const local of await tx.objectStore("folders").getAll()) {
    if (keep.has(local.id)) continue;
    operations.push(tx.objectStore("folders").delete(local.id));
    operations.push(tx.objectStore("syncState").delete(syncKey("folder", local.id)));
  }
  for (const record of folders) {
    const folder: FolderMeta = {
      id: record.id as FolderId,
      name: record.name,
      parentId: record.parentId as FolderId | null,
      createdAt: record.createdAt,
    };
    const key = syncKey("folder", record.id);
    const state =
      (await tx.objectStore("syncState").get(key)) ?? freshSyncRecord(key, record.changedAt);
    operations.push(
      tx.objectStore("folders").put(folder),
      tx.objectStore("syncState").put({ ...state, changedAt: record.changedAt, removedAt: null }),
    );
  }
  await Promise.all(operations);
}
