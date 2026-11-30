import { newElementWith, restoreElements } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";

// The same font can measure a pixel apart between Excalidraw builds (Comic Shanns 'graphql' is 77
// on excalidraw.com and 78 here), so text that close is left as it is.
const TOLERANCE_PX = 1;

const isText = (element: ExcalidrawElement | undefined): element is ExcalidrawTextElement =>
  element?.type === "text";

const misfits = (stored: ExcalidrawTextElement, measured: ExcalidrawTextElement): boolean =>
  Math.abs(stored.width - measured.width) > TOLERANCE_PX ||
  Math.abs(stored.height - measured.height) > TOLERANCE_PX;

/** The element refitted to its measured size, or the element itself when it needs no change. */
function fitOne(
  element: ExcalidrawElement,
  measured: ExcalidrawElement | undefined,
  loadedFamilies: ReadonlySet<number>,
): ExcalidrawElement {
  if (!isText(element) || element.isDeleted || !isText(measured)) return element;
  if (!loadedFamilies.has(element.fontFamily) || !misfits(element, measured)) return element;
  const { text, x, y, width, height } = measured;
  return newElementWith(element, { text, x, y, width, height });
}

/**
 * Resizes text whose stored size does not match its font, such as text that another Excalidraw
 * measured before its font had loaded. Excalidraw keeps stored sizes and clips the text to them.
 * Only text in `loadedFamilies` is measured, since measuring an unloaded font gives the fallback
 * font's size. Returns null when nothing changed.
 */
export function fitTextToFonts(
  elements: readonly ExcalidrawElement[],
  loadedFamilies: ReadonlySet<number>,
): ExcalidrawElement[] | null {
  const measured = restoreElements(elements, null, {
    repairBindings: true,
    refreshDimensions: true,
  });
  const byId = new Map<string, ExcalidrawElement>(measured.map((element) => [element.id, element]));
  const fitted = elements.map((element) => fitOne(element, byId.get(element.id), loadedFamilies));
  return fitted.some((element, index) => element !== elements[index]) ? fitted : null;
}
