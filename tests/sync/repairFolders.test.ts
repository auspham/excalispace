import { describe, expect, it } from "vitest";
import { repairFolders } from "../../src/sync/repairFolders";
import { folder } from "./records";

describe("repairFolders", () => {
  it("leaves a valid tree alone", () => {
    const tree = [folder("a"), folder("b", { parentId: "a" }), folder("c", { parentId: "b" })];
    expect(repairFolders(tree)).toEqual(tree);
  });

  it("moves a folder with a missing parent to the top level", () => {
    expect(repairFolders([folder("a", { parentId: "gone" })])[0]?.parentId).toBeNull();
  });

  it("moves the most recently changed folder in a loop to the top level", () => {
    const loop = [
      folder("a", { parentId: "b", changedAt: 1 }),
      folder("b", { parentId: "a", changedAt: 2 }),
    ];
    const repaired = Object.fromEntries(repairFolders(loop).map((f) => [f.id, f.parentId]));
    expect(repaired).toEqual({ a: "b", b: null });
  });

  it("breaks a folder that is its own parent, and a longer loop", () => {
    expect(repairFolders([folder("a", { parentId: "a" })])[0]?.parentId).toBeNull();
    const three = [
      folder("a", { parentId: "c", changedAt: 3 }),
      folder("b", { parentId: "a" }),
      folder("c", { parentId: "b" }),
    ];
    expect(repairFolders(three).filter((f) => f.parentId === null)).toHaveLength(1);
  });
});
