import type { DragEvent } from "react";
import { type DragItem, useDrag } from "./DragContext";

export function useDragSource(item: DragItem) {
  const { setDragging } = useDrag();
  return {
    draggable: true,
    onDragStart: (event: DragEvent) => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.id);
      setDragging(item);
    },
    onDragEnd: () => setDragging(null),
  };
}
