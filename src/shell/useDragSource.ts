import type { DragEvent } from "react";
import { type DragItem, useDrag } from "./DragContext";

/**
 * Makes an element draggable and records what is being dragged. The payload is kept in React state
 * instead of the browser's dataTransfer, because browsers hide dataTransfer contents until the
 * drop,
 * and drop targets need to know during the drag whether they would accept it.
 */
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
