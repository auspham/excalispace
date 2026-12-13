import { z } from "zod";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { FolderId } from "./folder";

/**
 * Branded string so a drawing id cannot be passed where a folder or checkpoint id is expected.
 */
export type DrawingId = string & { readonly __brand: "DrawingId" };

/** Creates a fresh random id for a new drawing. */
export const newDrawingId = (): DrawingId => crypto.randomUUID() as DrawingId;

/**
 * Everything about a drawing except its canvas: name, location, flags and timestamps.
 * This is what lists and cards render, so it stays small. `deletedAt` is set while the drawing
 * sits in Recently deleted, and `thumbnail` is null until a preview has been generated.
 */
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

/**
 * The canvas of a drawing in the shape Excalidraw consumes: its elements, the persisted part
 * of the app state, and the image files keyed by file id.
 */
export interface DrawingContent {
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
}

/**
 * What the save indicator shows: Saved, unsaved edits (Dirty), a write in progress (Saving),
 * or a failed write (Error).
 */
export enum SaveStatus {
  Saved = "saved",
  Dirty = "dirty",
  Saving = "saving",
  Error = "error",
}

/** How drawings are ordered in the sidebar and in folders. */
export const drawingSortSchema = z.enum(["created", "modified", "name"]);
export type DrawingSort = z.infer<typeof drawingSortSchema>;

/** Returns a sorted copy. Names use natural order, so `a2` comes before `a10`. */
export const sortDrawings = (drawings: readonly DrawingMeta[], sort: DrawingSort): DrawingMeta[] =>
  [...drawings].sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });
    }
    return sort === "modified" ? b.updatedAt - a.updatedAt : b.createdAt - a.createdAt;
  });

/** Whether a drawing is in Recently deleted. Tolerates older records without the field. */
export const isTrashed = (meta: DrawingMeta): boolean =>
  meta.deletedAt !== null && meta.deletedAt !== undefined;

/** The favorited drawings, A to Z. */
export const favoritesOf = (drawings: readonly DrawingMeta[]): DrawingMeta[] =>
  sortDrawings(
    drawings.filter((meta) => meta.favorite),
    "name",
  );
