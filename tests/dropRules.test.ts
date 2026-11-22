import { describe, expect, it } from "vitest";
import type { DrawingId, DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import { canDrop } from "../src/shell/dropRules";

const folder = (id: string, parentId: string | null): FolderMeta => ({
  id: id as FolderId,
  name: id,
  parentId: parentId as FolderId | null,
  createdAt: 0,
});
const drawing = (id: string, folderId: string | null): DrawingMeta =>
  ({ id, folderId, name: id }) as unknown as DrawingMeta;

const folders = [folder("work", null), folder("q1", "work"), folder("ideas", null)];
const drawings = [drawing("d1", "work"), drawing("d2", null)];
const library = { folders, drawings };
const drag = {
  drawing: (id: string) => ({ kind: "drawing", id: id as DrawingId }) as const,
  folder: (id: string) => ({ kind: "folder", id: id as FolderId }) as const,
};

describe("canDrop", () => {
  it("accepts nothing when nothing is being dragged", () => {
    expect(canDrop(null, "work" as FolderId, library)).toBe(false);
  });

  it("accepts a drawing dropped on a different folder or on the root", () => {
    expect(canDrop(drag.drawing("d1"), "ideas" as FolderId, library)).toBe(true);
    expect(canDrop(drag.drawing("d1"), null, library)).toBe(true);
  });

  it("ignores a drawing dropped where it already is", () => {
    expect(canDrop(drag.drawing("d1"), "work" as FolderId, library)).toBe(false);
    expect(canDrop(drag.drawing("d2"), null, library)).toBe(false);
  });

  it("accepts a folder moved somewhere new, including the root", () => {
    expect(canDrop(drag.folder("q1"), "ideas" as FolderId, library)).toBe(true);
    expect(canDrop(drag.folder("q1"), null, library)).toBe(true);
  });

  it("refuses to drop a folder into itself or its own subfolder", () => {
    expect(canDrop(drag.folder("work"), "work" as FolderId, library)).toBe(false);
    expect(canDrop(drag.folder("work"), "q1" as FolderId, library)).toBe(false);
  });

  it("ignores a folder dropped on its current parent", () => {
    expect(canDrop(drag.folder("q1"), "work" as FolderId, library)).toBe(false);
  });

  it("treats every drawing as sitting at the root while the library has not loaded", () => {
    const unloaded = { folders: [], drawings: null };
    expect(canDrop(drag.drawing("d1"), null, unloaded)).toBe(false);
    expect(canDrop(drag.drawing("d1"), "work" as FolderId, unloaded)).toBe(true);
  });
});
