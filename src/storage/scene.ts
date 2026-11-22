import { getSceneVersion, restore, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { DrawingContent } from "../domain/drawing";
import { pickToolStyle } from "./toolStyle";

/**
 * Serializes a scene for storage.
 *
 * Excalidraw's serializer keeps only a short allow-list of app state (grid, background colour)
 * and drops the tool style it considers browser-only. The style keys are merged back in here,
 * otherwise arrow type, fonts and colours would reset every time a drawing is opened.
 */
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

/**
 * Parses a stored scene back into content Excalidraw can open. `restore` upgrades old formats,
 * fills any missing app state with defaults, and accepts the tool style keys stored above.
 */
export const fromPersistedScene = (json: string, files: BinaryFiles): DrawingContent => {
  const restored = restore(JSON.parse(json), null, null);
  return { elements: restored.elements, appState: restored.appState, files };
};

/**
 * Sorted ids of the image files used by live image elements. Stored files not in this list are
 * garbage and get removed on save.
 */
export const referencedFileIds = (elements: readonly ExcalidrawElement[]): string[] => {
  const ids = new Set<string>();
  for (const element of elements) {
    if (element.type === "image" && !element.isDeleted && element.fileId) {
      ids.add(element.fileId);
    }
  }
  return [...ids].sort();
};

/**
 * A string that changes exactly when something worth saving changed: the serialized scene plus
 * which referenced images have actually arrived.
 *
 * An image is added in two steps (the element first, its file data a moment later). Including
 * the file ids stops the second step being skipped as 'nothing changed' and the image lost.
 * Viewport movement and selection are not part of it.
 */
export const sceneFingerprint = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string => {
  const presentFileIds = referencedFileIds(elements).filter((id) => id in files);
  return `${toPersistedScene(elements, appState)}\n${presentFileIds.join(",")}`;
};

/**
 * A cheap change detector run on every change event, so it never serializes. It answers 'might
 * something have changed' for the unsaved indicator. The fingerprint decides whether to write.
 */
export const sceneSignal = (
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
): string =>
  `${getSceneVersion(elements)}|${appState.viewBackgroundColor ?? ""}|${Object.keys(files).length}|${JSON.stringify(pickToolStyle(appState))}`;
