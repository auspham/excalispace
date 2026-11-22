import type { DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import { canMoveFolder } from "../domain/folderTree";
import type { DragItem } from "./DragContext";

interface LibraryContents {
  folders: readonly FolderMeta[];
  drawings: readonly DrawingMeta[] | null;
}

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
  if (dragged.kind === "drawing") {
    const current = drawings?.find((meta) => meta.id === dragged.id)?.folderId ?? null;
    return current !== targetId;
  }
  const current = folders.find((folder) => folder.id === dragged.id)?.parentId ?? null;
  return current !== targetId && canMoveFolder(folders, dragged.id, targetId);
}
