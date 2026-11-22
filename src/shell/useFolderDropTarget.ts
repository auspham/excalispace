import { type DragEvent, useState } from "react";
import type { FolderId } from "../domain/folder";
import { canMoveFolder } from "../domain/folderTree";
import { useLibrary } from "../features/library/LibraryContext";
import { useDrag } from "./DragContext";

/**
 * Turns an element into a place drawings or folders can be dropped (null means the library root).
 * It only highlights and accepts drops that would change something and, for folders, that would not
 * create a cycle.
 */
export function useFolderDropTarget(targetId: FolderId | null) {
  const { dragging, setDragging } = useDrag();
  const { folders, drawings, moveDrawing, moveFolder } = useLibrary();
  const [isOver, setIsOver] = useState(false);

  const accepts = (): boolean => {
    if (!dragging) return false;
    if (dragging.kind === "drawing") {
      const current = drawings?.find((meta) => meta.id === dragging.id)?.folderId ?? null;
      return current !== targetId;
    }
    const current = folders.find((folder) => folder.id === dragging.id)?.parentId ?? null;
    return current !== targetId && canMoveFolder(folders, dragging.id, targetId);
  };

  return {
    isOver: isOver && accepts(),
    handlers: {
      onDragOver: (event: DragEvent) => {
        if (!accepts()) return;
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = "move";
        setIsOver(true);
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
      },
      onDrop: (event: DragEvent) => {
        setIsOver(false);
        if (!dragging || !accepts()) return;
        event.preventDefault();
        event.stopPropagation();
        setDragging(null);
        if (dragging.kind === "drawing") void moveDrawing(dragging.id, targetId);
        else void moveFolder(dragging.id, targetId);
      },
    },
  };
}
