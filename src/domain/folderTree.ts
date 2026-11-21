import type { DrawingMeta } from "./drawing";
import type { FolderId, FolderMeta } from "./folder";

const byName = (a: FolderMeta, b: FolderMeta): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });

export const childFolders = (
  folders: readonly FolderMeta[],
  parentId: FolderId | null,
): FolderMeta[] => folders.filter((folder) => folder.parentId === parentId).sort(byName);

export const descendantIds = (folders: readonly FolderMeta[], rootId: FolderId): Set<FolderId> => {
  const ids = new Set<FolderId>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const folder of folders) {
      if (folder.parentId !== null && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id);
        grew = true;
      }
    }
  }
  return ids;
};

export const canMoveFolder = (
  folders: readonly FolderMeta[],
  folderId: FolderId,
  targetParentId: FolderId | null,
): boolean => targetParentId === null || !descendantIds(folders, folderId).has(targetParentId);

export const pathTo = (folders: readonly FolderMeta[], id: FolderId | null): FolderMeta[] => {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const path: FolderMeta[] = [];
  let current = id === null ? undefined : byId.get(id);
  while (current && path.length <= folders.length) {
    path.unshift(current);
    current = current.parentId === null ? undefined : byId.get(current.parentId);
  }
  return path;
};

export const countDrawingsIn = (
  folders: readonly FolderMeta[],
  drawings: readonly DrawingMeta[],
  folderId: FolderId,
): number => {
  const ids = descendantIds(folders, folderId);
  return drawings.filter((drawing) => drawing.folderId !== null && ids.has(drawing.folderId))
    .length;
};

export interface FlatFolder {
  folder: FolderMeta;
  depth: number;
}

export const flattenFolders = (
  folders: readonly FolderMeta[],
  exclude: ReadonlySet<FolderId> = new Set(),
): FlatFolder[] => {
  const result: FlatFolder[] = [];
  const visit = (parentId: FolderId | null, depth: number) => {
    for (const folder of childFolders(folders, parentId)) {
      if (exclude.has(folder.id)) continue;
      result.push({ folder, depth });
      visit(folder.id, depth + 1);
    }
  };
  visit(null, 0);
  return result;
};
