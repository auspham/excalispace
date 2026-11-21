import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { FolderId } from "./folder";

export type DrawingId = string & { readonly __brand: "DrawingId" };

export const newDrawingId = (): DrawingId => crypto.randomUUID() as DrawingId;

export interface DrawingMeta {
  id: DrawingId;
  name: string;
  folderId: FolderId | null;
  favorite: boolean;
  deletedAt: number | null;
  createdAt: number;
  updatedAt: number;
  thumbnail: Blob | null;
}

export interface DrawingContent {
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
}

export enum SaveStatus {
  Saved = "saved",
  Dirty = "dirty",
  Saving = "saving",
  Error = "error",
}

export type DrawingSort = "created" | "modified" | "name";

export const sortDrawings = (drawings: readonly DrawingMeta[], sort: DrawingSort): DrawingMeta[] =>
  [...drawings].sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });
    }
    return sort === "modified" ? b.updatedAt - a.updatedAt : b.createdAt - a.createdAt;
  });
