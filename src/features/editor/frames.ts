import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
} from "@excalidraw/excalidraw/element/types";

/** Frames and AI frames that have not been deleted. */
export const isFrame = (element: ExcalidrawElement): element is ExcalidrawFrameLikeElement =>
  (element.type === "frame" || element.type === "magicframe") && !element.isDeleted;

/**
 * The drawing's frames in scene order, which is the order they were created. This is the slide
 * order in a presentation and the page order in a PDF export.
 */
export const slideFrames = (elements: readonly ExcalidrawElement[]): ExcalidrawFrameLikeElement[] =>
  elements.filter(isFrame);
