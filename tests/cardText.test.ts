import { describe, expect, it } from "vitest";
import type { DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import { drawingSubtitle, folderSubtitle } from "../src/features/library/cardText";

const folders: FolderMeta[] = [
  { id: "work" as FolderId, name: "Work", parentId: null, createdAt: 0 },
  { id: "q1" as FolderId, name: "Q1", parentId: "work" as FolderId, createdAt: 0 },
];
const drawing = (folderId: string | null, updatedAt: number): DrawingMeta =>
  ({ folderId, updatedAt }) as unknown as DrawingMeta;

describe("folderSubtitle", () => {
  it("counts drawings, with the right singular and plural", () => {
    expect(folderSubtitle(0, 0)).toBe("0 drawings");
    expect(folderSubtitle(1, 0)).toBe("1 drawing");
    expect(folderSubtitle(5, 0)).toBe("5 drawings");
  });

  it("adds subfolders only when there are some", () => {
    expect(folderSubtitle(2, 1)).toBe("2 drawings · 1 folder");
    expect(folderSubtitle(1, 3)).toBe("1 drawing · 3 folders");
  });
});

describe("drawingSubtitle", () => {
  const justNow = drawing("q1", Date.now());

  it("shows the folder path in front of the time when asked", () => {
    expect(drawingSubtitle(justNow, folders, true)).toBe("Work / Q1 · just now");
  });

  it("shows only the time when location is not asked for", () => {
    expect(drawingSubtitle(justNow, folders, false)).toBe("just now");
  });

  it("shows only the time for a drawing in the library root", () => {
    expect(drawingSubtitle(drawing(null, Date.now()), folders, true)).toBe("just now");
  });
});
