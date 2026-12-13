import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

const CYCLE = ["rectangle", "diamond", "ellipse"] as const;
type ShapeType = (typeof CYCLE)[number];

const isShapeType = (type: string): type is ShapeType => CYCLE.some((shape) => shape === type);

const step = (type: ShapeType, backwards: boolean): ShapeType => {
  const offset = backwards ? CYCLE.length - 1 : 1;
  return CYCLE[(CYCLE.indexOf(type) + offset) % CYCLE.length] ?? type;
};

/**
 * Moves each selected shape to the next type in the cycle rectangle, diamond, ellipse (or the
 * previous one when going backwards). Returns the updated copies, or null when the selection is
 * empty or holds anything other than these three shapes, so the key keeps its normal meaning.
 */
export function switchShapes(
  selected: readonly ExcalidrawElement[],
  backwards: boolean,
): ExcalidrawElement[] | null {
  if (selected.length === 0) return null;
  const switched: ExcalidrawElement[] = [];
  for (const element of selected) {
    if (!isShapeType(element.type)) return null;
    switched.push(newElementWith(element, { type: step(element.type, backwards) }));
  }
  return switched;
}
