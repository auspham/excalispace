import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
} from "@excalidraw/excalidraw/element/types";

export const isFrame = (element: ExcalidrawElement): element is ExcalidrawFrameLikeElement =>
  (element.type === "frame" || element.type === "magicframe") && !element.isDeleted;

export const slideFrames = (elements: readonly ExcalidrawElement[]): ExcalidrawFrameLikeElement[] =>
  elements.filter(isFrame);
