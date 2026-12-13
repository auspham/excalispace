import { z } from "zod";

const folderRecord = z.object({
  id: z.string(),
  name: z.string(),
  parentId: z.string().nullable(),
  createdAt: z.number(),
  changedAt: z.number(),
});

/**
 * A drawing as `library.json` describes it. `changedAt` moves on any change, including a rename or
 * a move, while `updatedAt` only moves when the canvas is edited. `sceneSha` identifies the stored
 * scene, and is null for a scene that has not been uploaded yet. `fileIds` lists its images.
 */
const drawingRecord = z.object({
  id: z.string(),
  name: z.string(),
  folderId: z.string().nullable(),
  favorite: z.boolean(),
  deletedAt: z.number().nullable(),
  createdAt: z.number(),
  updatedAt: z.number(),
  changedAt: z.number(),
  sceneSha: z.string().nullable(),
  fileIds: z.array(z.string()),
});

/** Remembers that something was deleted for good, so another device does not bring it back. */
const tombstone = z.object({
  id: z.string(),
  kind: z.enum(["drawing", "folder"]),
  removedAt: z.number(),
});

/** The file `library.json`: every folder, drawing and deletion in one read. */
export const libraryDocumentSchema = z.object({
  version: z.literal(1),
  folders: z.array(folderRecord),
  drawings: z.array(drawingRecord),
  tombstones: z.array(tombstone),
});

export type FolderRecord = z.infer<typeof folderRecord>;
export type DrawingRecord = z.infer<typeof drawingRecord>;
export type Tombstone = z.infer<typeof tombstone>;
export type LibraryDocument = z.infer<typeof libraryDocumentSchema>;

/** A library with nothing in it. It is the base of the first sync. */
export const EMPTY_LIBRARY: LibraryDocument = {
  version: 1,
  folders: [],
  drawings: [],
  tombstones: [],
};
