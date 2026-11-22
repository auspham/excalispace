import { type DrawingMeta, type DrawingSort, sortDrawings } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { childFolders } from "../../domain/folderTree";

/** What a folder page lists: its subfolders A to Z, and its own drawings in the chosen order. */
export function folderContents(
  folders: readonly FolderMeta[],
  drawings: readonly DrawingMeta[],
  folderId: FolderId,
  sort: DrawingSort,
): { subfolders: FolderMeta[]; drawings: DrawingMeta[] } {
  return {
    subfolders: childFolders(folders, folderId),
    drawings: sortDrawings(
      drawings.filter((meta) => meta.folderId === folderId),
      sort,
    ),
  };
}
