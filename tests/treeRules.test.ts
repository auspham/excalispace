import { beforeEach, describe, expect, it } from "vitest";
import type { DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import { drawingsUnder } from "../src/domain/folderTree";
import { classNames } from "../src/shared/classNames";
import { readExpanded, withAncestors, writeExpanded } from "../src/shell/sidebar/expandedFolders";

const folder = (id: string, parentId: string | null): FolderMeta => ({
  id: id as FolderId,
  name: id,
  parentId: parentId as FolderId | null,
  createdAt: 0,
});
const drawing = (id: string, folderId: string | null): DrawingMeta =>
  ({ id, folderId }) as unknown as DrawingMeta;

const folders = [folder("work", null), folder("q1", "work"), folder("ideas", null)];

describe("drawingsUnder", () => {
  const drawings = [
    drawing("a", null),
    drawing("b", "work"),
    drawing("c", "q1"),
    drawing("lost", "deleted"),
  ];

  it("returns the drawings directly in a folder, not those in its subfolders", () => {
    expect(drawingsUnder(drawings, folders, "work" as FolderId).map((d) => d.id)).toEqual(["b"]);
  });

  it("treats a drawing whose folder no longer exists as being in the root", () => {
    expect(drawingsUnder(drawings, folders, null).map((d) => d.id)).toEqual(["a", "lost"]);
  });

  it("returns nothing for a folder with no drawings", () => {
    expect(drawingsUnder(drawings, folders, "ideas" as FolderId)).toEqual([]);
  });
});

describe("withAncestors", () => {
  it("adds every folder on the way to the revealed one", () => {
    const shown = withAncestors(new Set(), folders, "q1" as FolderId);
    expect([...shown].sort()).toEqual(["q1", "work"]);
  });

  it("keeps the folders the user opened as well", () => {
    const shown = withAncestors(new Set(["ideas" as FolderId]), folders, "q1" as FolderId);
    expect([...shown].sort()).toEqual(["ideas", "q1", "work"]);
  });

  it("changes nothing when there is nothing to reveal, and never mutates its input", () => {
    const opened = new Set(["ideas" as FolderId]);
    expect([...withAncestors(opened, folders, null)]).toEqual(["ideas"]);
    withAncestors(opened, folders, "q1" as FolderId);
    expect([...opened]).toEqual(["ideas"]);
  });
});

describe("remembered open folders", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips through storage", () => {
    writeExpanded(new Set(["work" as FolderId, "q1" as FolderId]));
    expect(readExpanded()).toEqual(["work", "q1"]);
  });

  it("starts empty when nothing is stored", () => {
    expect(readExpanded()).toEqual([]);
  });

  it("ignores corrupt storage and non-string entries", () => {
    localStorage.setItem("excalidraw-manager:expanded-folders", "{not json");
    expect(readExpanded()).toEqual([]);
    localStorage.setItem(
      "excalidraw-manager:expanded-folders",
      JSON.stringify(["a", 3, null, "b"]),
    );
    expect(readExpanded()).toEqual(["a", "b"]);
  });
});

describe("classNames", () => {
  it("joins the names that are set and skips the rest", () => {
    expect(classNames("row", false, "active", null, undefined, "")).toBe("row active");
    expect(classNames(false, null)).toBe("");
  });
});
