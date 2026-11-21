import { getSceneVersion, restore, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { DrawingContent } from "../domain/drawing";
import { pickToolStyle } from "./toolStyle";

export const toPersistedScene = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
): string => {
  const serialized = JSON.parse(serializeAsJSON(elements, appState, {}, "local")) as {
    appState?: Record<string, unknown>;
  };
  serialized.appState = { ...serialized.appState, ...pickToolStyle(appState) };
  return JSON.stringify(serialized, null, 2);
};

export const fromPersistedScene = (json: string, files: BinaryFiles): DrawingContent => {
  const restored = restore(JSON.parse(json), null, null);
  return { elements: restored.elements, appState: restored.appState, files };
};

export const referencedFileIds = (elements: readonly ExcalidrawElement[]): string[] => {
  const ids = new Set<string>();
  for (const element of elements) {
    if (element.type === "image" && !element.isDeleted && element.fileId) {
      ids.add(element.fileId);
    }
  }
  return [...ids].sort();
};

export const sceneFingerprint = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string => {
  const presentFileIds = referencedFileIds(elements).filter((id) => id in files);
  return `${toPersistedScene(elements, appState)}\n${presentFileIds.join(",")}`;
};

export const sceneSignal = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string =>
  `${getSceneVersion(elements)}|${appState.viewBackgroundColor ?? ""}|${Object.keys(files).length}|${JSON.stringify(pickToolStyle(appState))}`;
