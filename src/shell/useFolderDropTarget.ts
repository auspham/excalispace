import { type DragEvent, useState } from "react";
import type { FolderId } from "../domain/folder";
import { useLibrary } from "../features/library/LibraryContext";
import { useDrag } from "./DragContext";
import { canDrop } from "./dropRules";

/**
 * Turns an element into a place drawings or folders can be dropped (null means the library root).
 * It only highlights and accepts drops that would change something and, for folders, that would not
 * create a cycle.
 */
export function useFolderDropTarget(targetId: FolderId | null) {
  const { dragging, setDragging } = useDrag();
  const { folders, drawings, moveDrawing, moveFolder } = useLibrary();
  const [isOver, setIsOver] = useState(false);

  const accepts = (): boolean => canDrop(dragging, targetId, { folders, drawings });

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
