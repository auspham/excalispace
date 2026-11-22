import type { DrawingRecord, FolderRecord, LibraryDocument } from "../../src/sync/libraryDocument";

export const drawing = (id: string, overrides: Partial<DrawingRecord> = {}): DrawingRecord => ({
  id,
  name: id,
  folderId: null,
  favorite: false,
  deletedAt: null,
  createdAt: 1,
  updatedAt: 1,
  changedAt: 1,
  sceneSha: `sha-${id}`,
  fileIds: [],
  ...overrides,
});

export const folder = (id: string, overrides: Partial<FolderRecord> = {}): FolderRecord => ({
  id,
  name: id,
  parentId: null,
  createdAt: 1,
  changedAt: 1,
  ...overrides,
});

export const library = (parts: Partial<LibraryDocument> = {}): LibraryDocument => ({
  version: 1,
  folders: [],
  drawings: [],
  tombstones: [],
  ...parts,
});

export const env = { now: 1000, newId: () => "copy-1" };
