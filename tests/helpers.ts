import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFileData, BinaryFiles } from "@excalidraw/excalidraw/types";

export const rect = (id: string, version = 1): ExcalidrawElement =>
  ({ id, type: "rectangle", version, isDeleted: false }) as unknown as ExcalidrawElement;

export const image = (id: string, fileId: string, isDeleted = false): ExcalidrawElement =>
  ({ id, type: "image", version: 1, isDeleted, fileId }) as unknown as ExcalidrawElement;

export const file = (id: string): BinaryFileData =>
  ({
    id,
    mimeType: "image/png",
    dataURL: `data:image/png;base64,${id}`,
    created: 1,
  }) as unknown as BinaryFileData;

export const filesOf = (...ids: string[]): BinaryFiles =>
  Object.fromEntries(ids.map((id) => [id, file(id)])) as BinaryFiles;

export const appState = (viewBackgroundColor = "#ffffff"): AppState =>
  ({ viewBackgroundColor }) as unknown as AppState;

export const text = (id: string, version = 1): ExcalidrawElement =>
  ({ id, type: "text", version, isDeleted: false }) as unknown as ExcalidrawElement;

export const arrow = (id: string, version = 1): ExcalidrawElement =>
  ({ id, type: "arrow", version, isDeleted: false }) as unknown as ExcalidrawElement;
