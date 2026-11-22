import { type FolderId, type FolderMeta, newFolderId } from "../../domain/folder";
import { canMoveFolder, descendantIds } from "../../domain/folderTree";
import { isTrashed } from "../../domain/drawing";
import type { ManagerDatabase } from "./db";
import { failTransaction } from "./txErrors";

/** Reads and edits the folder tree. */
export class FolderStore {
  constructor(private readonly db: ManagerDatabase) {}

  listFolders(): Promise<FolderMeta[]> {
    return this.db.getAll("folders");
  }

  async createFolder(name: string, parentId: FolderId | null): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    if (parentId !== null && !(await tx.store.get(parentId))) {
      return failTransaction(tx, `Folder ${parentId} does not exist`);
    }
    const folder: FolderMeta = { id: newFolderId(), name, parentId, createdAt: Date.now() };
    await Promise.all([tx.store.put(folder), tx.done]);
    return folder;
  }

  async renameFolder(id: FolderId, name: string): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    const existing = await tx.store.get(id);
    if (!existing) return failTransaction(tx, `Folder ${id} does not exist`);
    const updated: FolderMeta = { ...existing, name };
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  async moveFolder(id: FolderId, parentId: FolderId | null): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    const folders = await tx.store.getAll();
    const existing = folders.find((folder) => folder.id === id);
    if (!existing) return failTransaction(tx, `Folder ${id} does not exist`);
    if (parentId !== null && !folders.some((folder) => folder.id === parentId)) {
      return failTransaction(tx, `Folder ${parentId} does not exist`);
    }
    if (!canMoveFolder(folders, id, parentId)) {
      return failTransaction(tx, "Cannot move a folder into itself");
    }
    const updated: FolderMeta = { ...existing, parentId };
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  /**
   * Drawings in the deleted folders go to Recently deleted instead of being destroyed, so a
   * mistaken folder delete is recoverable. Their folderId is kept and `restore` falls back to the
   * root.
   */
  async deleteFolder(id: FolderId): Promise<void> {
    const tx = this.db.transaction(["folders", "meta"], "readwrite");
    const doomed = descendantIds(await tx.objectStore("folders").getAll(), id);
    const inside = (await tx.objectStore("meta").getAll()).filter(
      (meta) => meta.folderId !== null && doomed.has(meta.folderId) && !isTrashed(meta),
    );
    const now = Date.now();
    await Promise.all([
      tx.done,
      ...[...doomed].map((folderId) => tx.objectStore("folders").delete(folderId)),
      ...inside.map((meta) => tx.objectStore("meta").put({ ...meta, deletedAt: now })),
    ]);
  }
}
