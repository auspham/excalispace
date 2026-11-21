import { describe, expect, it } from "vitest";
import type { DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import {
  canMoveFolder,
  childFolders,
  countDrawingsIn,
  descendantIds,
  pathTo,
} from "../src/domain/folderTree";

const folder = (id: string, name: string, parentId: string | null): FolderMeta => ({
  id: id as FolderId,
  name,
  parentId: parentId as FolderId | null,
  createdAt: 0,
});

const drawing = (id: string, folderId: string | null): DrawingMeta =>
  ({
    id,
    name: id,
    folderId,
    createdAt: 0,
    updatedAt: 0,
    thumbnail: null,
  }) as unknown as DrawingMeta;

const folders = [
  folder("work", "Work", null),
  folder("ideas", "ideas", null),
  folder("q1", "Q1", "work"),
  folder("plans", "Plans", "q1"),
];

describe("folderTree", () => {
  it("lists children sorted by name, case-insensitively", () => {
    expect(childFolders(folders, null).map((f) => f.id)).toEqual(["ideas", "work"]);
    expect(childFolders(folders, "work" as FolderId).map((f) => f.id)).toEqual(["q1"]);
  });

  it("collects all descendants including the root", () => {
    expect([...descendantIds(folders, "work" as FolderId)].sort()).toEqual(["plans", "q1", "work"]);
    expect([...descendantIds(folders, "ideas" as FolderId)]).toEqual(["ideas"]);
  });

  it("forbids moving a folder into itself or its descendants", () => {
    expect(canMoveFolder(folders, "work" as FolderId, "work" as FolderId)).toBe(false);
    expect(canMoveFolder(folders, "work" as FolderId, "plans" as FolderId)).toBe(false);
    expect(canMoveFolder(folders, "plans" as FolderId, "ideas" as FolderId)).toBe(true);
    expect(canMoveFolder(folders, "plans" as FolderId, null)).toBe(true);
  });

  it("builds the path from the root to a folder", () => {
    expect(pathTo(folders, "plans" as FolderId).map((f) => f.id)).toEqual(["work", "q1", "plans"]);
    expect(pathTo(folders, null)).toEqual([]);
    expect(pathTo(folders, "missing" as FolderId)).toEqual([]);
  });

  it("survives a corrupted parent cycle without looping forever", () => {
    const cyclic = [folder("a", "A", "b"), folder("b", "B", "a")];
    expect(pathTo(cyclic, "a" as FolderId).length).toBeLessThanOrEqual(cyclic.length + 1);
  });

  it("counts drawings in a folder and its subfolders", () => {
    const drawings = [drawing("d1", "work"), drawing("d2", "plans"), drawing("d3", null)];
    expect(countDrawingsIn(folders, drawings, "work" as FolderId)).toBe(2);
    expect(countDrawingsIn(folders, drawings, "ideas" as FolderId)).toBe(0);
  });
});
