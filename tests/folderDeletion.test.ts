import { describe, expect, it } from "vitest";
import type { DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import { descendantIds } from "../src/domain/folderTree";
import { folderDeletionMessage, isOpenInside } from "../src/features/library/folderDeletion";

const folder = (id: string, parentId: string | null): FolderMeta => ({
  id: id as FolderId,
  name: id,
  parentId: parentId as FolderId | null,
  createdAt: 0,
});
const drawing = (id: string, folderId: string | null): DrawingMeta =>
  ({ id, folderId, name: id }) as unknown as DrawingMeta;

const folders = [folder("work", null), folder("q1", "work"), folder("empty", null)];
const drawings = [drawing("d1", "work"), drawing("d2", "q1"), drawing("d3", null)];
const byId = (id: string) => folders.find((item) => item.id === id) as FolderMeta;

describe("folderDeletionMessage", () => {
  it("says nothing extra about an empty folder", () => {
    expect(folderDeletionMessage(folders, drawings, byId("empty"))).toBe('Delete folder "empty"?');
  });

  it("counts drawings and subfolders, and says drawings go to Recently deleted", () => {
    expect(folderDeletionMessage(folders, drawings, byId("work"))).toBe(
      'Delete folder "work"? It contains 2 drawings and 1 subfolder. Its drawings will be moved to Recently deleted.',
    );
  });

  it("uses the singular for one drawing", () => {
    expect(folderDeletionMessage(folders, drawings, byId("q1"))).toBe(
      'Delete folder "q1"? It contains 1 drawing. Its drawings will be moved to Recently deleted.',
    );
  });

  it("does not promise Recently deleted when only subfolders are involved", () => {
    const nested = [folder("a", null), folder("b", "a"), folder("c", "a")];
    expect(folderDeletionMessage(nested, [], nested[0] as FolderMeta)).toBe(
      'Delete folder "a"? It contains 2 subfolders.',
    );
  });
});

describe("isOpenInside", () => {
  const doomed = descendantIds(folders, "work" as FolderId);

  it("is true when the open folder is being deleted, or is inside one that is", () => {
    expect(isOpenInside(doomed, drawings, { drawingId: undefined, folderId: "work" })).toBe(true);
    expect(isOpenInside(doomed, drawings, { drawingId: undefined, folderId: "q1" })).toBe(true);
  });

  it("is true when the open drawing lives in a deleted folder", () => {
    expect(isOpenInside(doomed, drawings, { drawingId: "d2", folderId: undefined })).toBe(true);
  });

  it("is false for something elsewhere, or when nothing is open", () => {
    expect(isOpenInside(doomed, drawings, { drawingId: "d3", folderId: undefined })).toBe(false);
    expect(isOpenInside(doomed, drawings, { drawingId: undefined, folderId: "empty" })).toBe(false);
    expect(isOpenInside(doomed, drawings, { drawingId: undefined, folderId: undefined })).toBe(
      false,
    );
  });

  it("is false for a root drawing and an unknown drawing", () => {
    expect(isOpenInside(doomed, drawings, { drawingId: "missing", folderId: undefined })).toBe(
      false,
    );
  });
});
