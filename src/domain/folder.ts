/** Branded string so a folder id cannot be mixed up with a drawing id. */
export type FolderId = string & { readonly __brand: "FolderId" };

/** Creates a fresh random id for a new folder. */
export const newFolderId = (): FolderId => crypto.randomUUID() as FolderId;

/**
 * A folder in the library tree. `parentId` is null for top level folders, and folders can nest
 * to any depth.
 */
export interface FolderMeta {
  id: FolderId;
  name: string;
  parentId: FolderId | null;
  createdAt: number;
}
