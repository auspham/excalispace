import type { FolderId, FolderMeta } from "../domain/folder";

export interface FolderRepository {
  listFolders(): Promise<FolderMeta[]>;
  createFolder(name: string, parentId: FolderId | null): Promise<FolderMeta>;
  renameFolder(id: FolderId, name: string): Promise<FolderMeta>;
  moveFolder(id: FolderId, parentId: FolderId | null): Promise<FolderMeta>;
  deleteFolder(id: FolderId): Promise<void>;
}
