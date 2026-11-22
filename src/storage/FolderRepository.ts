import type { FolderId, FolderMeta } from "../domain/folder";

/** Reads and writes the folder tree. */
export interface FolderRepository {
  listFolders(): Promise<FolderMeta[]>;
  createFolder(name: string, parentId: FolderId | null): Promise<FolderMeta>;
  renameFolder(id: FolderId, name: string): Promise<FolderMeta>;
  /** Re-parents a folder. Rejects moves into itself or one of its own subfolders. */
  moveFolder(id: FolderId, parentId: FolderId | null): Promise<FolderMeta>;
  /**
   * Removes a folder and everything nested in it. Drawings inside go to Recently deleted instead
   * of being destroyed.
   */
  deleteFolder(id: FolderId): Promise<void>;
}
