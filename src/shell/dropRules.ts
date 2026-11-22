import type { DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import { canMoveFolder } from "../domain/folderTree";
import type { DragItem } from "./DragContext";

interface LibraryContents {
  folders: readonly FolderMeta[];
  drawings: readonly DrawingMeta[] | null;
}

/** The folder a drawing is in now, or null for the root (and for a drawing not yet loaded). */
const currentFolderOf = (drawings: LibraryContents["drawings"], id: string): FolderId | null =>
  drawings?.find((meta) => meta.id === id)?.folderId ?? null;

/** The folder a folder is in now, or null for the root. */
const currentParentOf = (folders: readonly FolderMeta[], id: FolderId): FolderId | null =>
  folders.find((folder) => folder.id === id)?.parentId ?? null;

/**
 * Whether dropping `dragged` on `targetId` (null is the library root) would do something useful. A
 * drop that leaves the item where it already is does nothing, and a folder may not be dropped into
 * itself or its own subtree.
 */
export function canDrop(
  dragged: DragItem | null,
  targetId: FolderId | null,
  { folders, drawings }: LibraryContents,
): boolean {
  if (!dragged) return false;
  if (dragged.kind === "drawing") return currentFolderOf(drawings, dragged.id) !== targetId;
  return (
    currentParentOf(folders, dragged.id) !== targetId &&
    canMoveFolder(folders, dragged.id, targetId)
  );
}
