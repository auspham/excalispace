import type { DrawingMeta } from "./drawing";
import type { FolderId, FolderMeta } from "./folder";

/** Natural, case-insensitive ordering, so `Q2` sorts before `Q10`. */
const byName = (a: FolderMeta, b: FolderMeta): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });

/** Direct children of `parentId` (null means the library root), sorted by name. */
export const childFolders = (
  folders: readonly FolderMeta[],
  parentId: FolderId | null,
): FolderMeta[] => folders.filter((folder) => folder.parentId === parentId).sort(byName);

/**
 * The folder itself plus every folder nested below it at any depth. Used to find everything a
 * delete will remove and to stop a folder being moved into its own subtree.
 */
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

/**
 * Whether a folder may be moved under `targetParentId`. It cannot go into itself or one of its
 * own descendants, which would create a cycle.
 */
export const canMoveFolder = (
  folders: readonly FolderMeta[],
  folderId: FolderId,
  targetParentId: FolderId | null,
): boolean => targetParentId === null || !descendantIds(folders, folderId).has(targetParentId);

/**
 * The chain of folders from the root down to `id`, for breadcrumbs. Empty for the root or an
 * unknown id. The length guard stops a corrupted parent loop from spinning forever.
 */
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

/** Number of drawings in a folder and in all of its subfolders. */
export const countDrawingsIn = (
  folders: readonly FolderMeta[],
  drawings: readonly DrawingMeta[],
  folderId: FolderId,
): number => {
  const ids = descendantIds(folders, folderId);
  return drawings.filter((drawing) => drawing.folderId !== null && ids.has(drawing.folderId))
    .length;
};

/** A folder paired with its nesting depth, for indented lists. */
export interface FlatFolder {
  folder: FolderMeta;
  depth: number;
}

/**
 * Depth-first listing of the whole tree with each folder's depth, for pickers such as Move to.
 * Folders in `exclude` are skipped together with their subtrees.
 */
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

/**
 * The drawings shown directly under `parentId` (null is the library root). A drawing whose folder
 * no longer exists counts as being in the root, so it never vanishes from the tree.
 */
export const drawingsUnder = (
  drawings: readonly DrawingMeta[],
  folders: readonly FolderMeta[],
  parentId: FolderId | null,
): DrawingMeta[] => {
  const folderIds = new Set(folders.map((folder) => folder.id));
  const isAtRoot = (meta: DrawingMeta) => meta.folderId === null || !folderIds.has(meta.folderId);
  return drawings.filter((meta) =>
    parentId === null ? isAtRoot(meta) : meta.folderId === parentId,
  );
};
