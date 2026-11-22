import { describe, expect, it } from "vitest";
import type { DrawingMeta } from "../src/domain/drawing";
import type { FolderId, FolderMeta } from "../src/domain/folder";
import { favoritesOf } from "../src/domain/drawing";
import { folderContents } from "../src/features/folder/folderContents";
import {
  greeting,
  greetingFor,
  matchingDrawings,
  matchingFolders,
  recentDrawings,
} from "../src/features/home/homeSearch";
import { trashSubtitle } from "../src/features/trash/TrashRow";

const folder = (id: string, name: string, parentId: string | null): FolderMeta => ({
  id: id as FolderId,
  name,
  parentId: parentId as FolderId | null,
  createdAt: 0,
});
const drawing = (
  name: string,
  folderId: string | null,
  extra: Partial<DrawingMeta> = {},
): DrawingMeta =>
  ({
    id: name,
    name,
    folderId,
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  }) as unknown as DrawingMeta;

const folders = [
  folder("work", "Work", null),
  folder("q1", "Q1 Plans", "work"),
  folder("ideas", "Ideas", null),
];

describe("greeting", () => {
  it("changes with the time of day", () => {
    expect(greeting(2)).toBe("Working late");
    expect(greeting(8)).toBe("Good morning");
    expect(greeting(14)).toBe("Good afternoon");
    expect(greeting(21)).toBe("Good evening");
  });

  it("switches exactly on the hour", () => {
    expect(greeting(4)).toBe("Working late");
    expect(greeting(5)).toBe("Good morning");
    expect(greeting(11)).toBe("Good morning");
    expect(greeting(12)).toBe("Good afternoon");
    expect(greeting(17)).toBe("Good afternoon");
    expect(greeting(18)).toBe("Good evening");
  });
});

describe("home search", () => {
  const drawings = [drawing("Roadmap", "q1"), drawing("Sketch", null), drawing("Budget", "work")];

  it("matches a drawing by its name, ignoring case", () => {
    expect(matchingDrawings(drawings, folders, "road").map((d) => d.name)).toEqual(["Roadmap"]);
  });

  it("also matches the folders a drawing lives in, at any depth", () => {
    expect(matchingDrawings(drawings, folders, "q1 plans").map((d) => d.name)).toEqual(["Roadmap"]);
    expect(matchingDrawings(drawings, folders, "work").map((d) => d.name)).toEqual([
      "Roadmap",
      "Budget",
    ]);
  });

  it("matches folders by name only", () => {
    expect(matchingFolders(folders, "ide").map((f) => f.name)).toEqual(["Ideas"]);
    expect(matchingFolders(folders, "zzz")).toEqual([]);
  });

  it("lists the most recently edited drawings first without changing the input", () => {
    const list = [drawing("old", null, { updatedAt: 1 }), drawing("new", null, { updatedAt: 9 })];
    expect(recentDrawings(list).map((d) => d.name)).toEqual(["new", "old"]);
    expect(list.map((d) => d.name)).toEqual(["old", "new"]);
  });

  it("lists favorites A to Z", () => {
    const list = [
      drawing("b", null, { favorite: true }),
      drawing("a", null, { favorite: true }),
      drawing("c", null),
    ];
    expect(favoritesOf(list).map((d) => d.name)).toEqual(["a", "b"]);
  });
});

describe("folderContents", () => {
  const drawings = [
    drawing("b", "work", { createdAt: 1 }),
    drawing("a", "work", { createdAt: 2 }),
    drawing("x", null),
  ];

  it("lists only this folder's own drawings and its direct subfolders", () => {
    const contents = folderContents(folders, drawings, "work" as FolderId, "name");
    expect(contents.drawings.map((d) => d.name)).toEqual(["a", "b"]);
    expect(contents.subfolders.map((f) => f.name)).toEqual(["Q1 Plans"]);
  });

  it("orders drawings by the chosen sort", () => {
    expect(
      folderContents(folders, drawings, "work" as FolderId, "created").drawings.map((d) => d.name),
    ).toEqual(["a", "b"]);
  });
});

describe("trashSubtitle", () => {
  it("says how long ago it was deleted and how many days remain", () => {
    const now = Date.now();
    expect(trashSubtitle(now, now)).toBe("Deleted just now · 30 days left");
  });

  it("uses the singular for the last day", () => {
    const now = Date.now();
    const almostGone = now - 29 * 24 * 60 * 60 * 1000 - 1000;
    expect(trashSubtitle(almostGone, now)).toMatch(/· 1 day left$/);
  });
});

describe("greetingFor", () => {
  it("addresses the user when their name is known", () => {
    expect(greetingFor(14, "Austin")).toBe("Good afternoon, Austin");
  });

  it("is the plain greeting when it is not", () => {
    expect(greetingFor(14, null)).toBe("Good afternoon");
  });
});
