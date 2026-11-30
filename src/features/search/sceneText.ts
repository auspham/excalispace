import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

/** A piece of text on the canvas and the element to select when it matches. */
export interface SceneText {
  elementId: string;
  text: string;
}

/**
 * The searchable text of a scene: every text element and every frame title. Text bound inside a
 * shape points at the shape, since that is what the user sees and can select. `originalText` is
 * used because `text` has line breaks inserted where Excalidraw wraps it.
 */
export const sceneTexts = (elements: readonly ExcalidrawElement[]): SceneText[] => {
  const texts: SceneText[] = [];
  for (const element of elements) {
    if (element.isDeleted) continue;
    if (element.type === "text") {
      texts.push({ elementId: element.containerId ?? element.id, text: element.originalText });
    } else if ((element.type === "frame" || element.type === "magicframe") && element.name) {
      texts.push({ elementId: element.id, text: element.name });
    }
  }
  return texts;
};
