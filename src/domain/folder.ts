export type FolderId = string & { readonly __brand: "FolderId" };

export const newFolderId = (): FolderId => crypto.randomUUID() as FolderId;

export interface FolderMeta {
  id: FolderId;
  name: string;
  parentId: FolderId | null;
  createdAt: number;
}
