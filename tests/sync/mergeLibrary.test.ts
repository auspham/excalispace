import { describe, expect, it } from "vitest";
import { mergeLibrary } from "../../src/sync/mergeLibrary";
import { drawing, env, folder, library } from "./records";

const merge = (base = library(), local = library(), remote = library()) =>
  mergeLibrary(base, local, remote, env);

describe("drawings on one side only", () => {
  it("keeps a new local drawing and uploads its scene", () => {
    const result = merge(library(), library({ drawings: [drawing("a", { sceneSha: null })] }));
    expect(result.document.drawings.map((d) => d.id)).toEqual(["a"]);
    expect(result.pushScenes).toEqual(["a"]);
    expect(result.pullScenes).toEqual([]);
  });

  it("takes a new remote drawing and fetches its scene", () => {
    const result = merge(library(), library(), library({ drawings: [drawing("a")] }));
    expect(result.document.drawings.map((d) => d.id)).toEqual(["a"]);
    expect(result.pullScenes).toEqual(["a"]);
    expect(result.pushScenes).toEqual([]);
  });
});

describe("a drawing both sides have", () => {
  const base = library({ drawings: [drawing("a")] });

  it("changes nothing when neither side changed", () => {
    const result = merge(base, base, base);
    expect(result.document.drawings).toEqual(base.drawings);
    expect(result.pullScenes).toEqual([]);
    expect(result.pushScenes).toEqual([]);
  });

  it("takes a rename made on the other device", () => {
    const remote = library({ drawings: [drawing("a", { name: "Renamed", changedAt: 5 })] });
    expect(merge(base, base, remote).document.drawings[0]?.name).toBe("Renamed");
  });

  it("keeps our rename when only we changed it", () => {
    const local = library({ drawings: [drawing("a", { name: "Mine", changedAt: 5 })] });
    expect(merge(base, local, base).document.drawings[0]?.name).toBe("Mine");
  });

  it("lets the most recent metadata change win when both renamed", () => {
    const local = library({ drawings: [drawing("a", { name: "Mine", changedAt: 5 })] });
    const remote = library({ drawings: [drawing("a", { name: "Theirs", changedAt: 9 })] });
    expect(merge(base, local, remote).document.drawings[0]?.name).toBe("Theirs");
  });

  it("fetches a scene edited on the other device", () => {
    const remote = library({
      drawings: [drawing("a", { sceneSha: "new", changedAt: 5, updatedAt: 5 })],
    });
    const result = merge(base, base, remote);
    expect(result.pullScenes).toEqual(["a"]);
    expect(result.document.drawings[0]?.sceneSha).toBe("new");
  });

  it("uploads a scene we edited, even when the other device only renamed", () => {
    const local = library({
      drawings: [drawing("a", { sceneSha: null, changedAt: 3, updatedAt: 3 })],
    });
    const remote = library({ drawings: [drawing("a", { name: "Theirs", changedAt: 9 })] });
    const result = merge(base, local, remote);
    expect(result.pushScenes).toEqual(["a"]);
    expect(result.document.drawings[0]?.name).toBe("Theirs");
    expect(result.copies).toEqual([]);
  });

  it("keeps both canvases when both edited: theirs under the id, ours as a conflict copy", () => {
    const local = library({
      drawings: [drawing("a", { name: "Plan", sceneSha: null, changedAt: 3 })],
    });
    const remote = library({
      drawings: [drawing("a", { name: "Plan", sceneSha: "theirs", changedAt: 4 })],
    });
    const result = merge(base, local, remote);
    const byId = Object.fromEntries(result.document.drawings.map((d) => [d.id, d]));
    expect(byId.a?.sceneSha).toBe("theirs");
    expect(byId["copy-1"]).toMatchObject({ name: "Plan (conflict copy)", sceneSha: null });
    expect(result.copies).toEqual([{ sourceId: "a", record: byId["copy-1"] }]);
    expect(result.pullScenes).toEqual(["a"]);
    expect(result.pushScenes).toEqual(["copy-1"]);
  });
});

describe("deletions", () => {
  const stone = { id: "a", kind: "drawing" as const, removedAt: 10 };

  it("does not bring back a drawing deleted for good on the other device", () => {
    const local = library({ drawings: [drawing("a", { changedAt: 5 })] });
    const remote = library({ tombstones: [stone] });
    const result = merge(library({ drawings: [drawing("a")] }), local, remote);
    expect(result.document.drawings).toEqual([]);
    expect(result.document.tombstones).toEqual([stone]);
  });

  it("keeps a drawing that was changed after it was deleted", () => {
    const local = library({ drawings: [drawing("a", { changedAt: 20 })] });
    const result = merge(library(), local, library({ tombstones: [stone] }));
    expect(result.document.drawings.map((d) => d.id)).toEqual(["a"]);
  });

  it("carries our deletion over to the remote", () => {
    const remote = library({ drawings: [drawing("a")] });
    const result = merge(remote, library({ tombstones: [stone] }), remote);
    expect(result.document.drawings).toEqual([]);
    expect(result.pullScenes).toEqual([]);
  });
});

describe("folders", () => {
  it("merges folders from both sides", () => {
    const result = merge(
      library(),
      library({ folders: [folder("x")] }),
      library({ folders: [folder("y")] }),
    );
    expect(result.document.folders.map((f) => f.id).sort()).toEqual(["x", "y"]);
  });

  it("takes the most recent rename of a folder", () => {
    const local = library({ folders: [folder("x", { name: "Old", changedAt: 2 })] });
    const remote = library({ folders: [folder("x", { name: "New", changedAt: 3 })] });
    expect(merge(library(), local, remote).document.folders[0]?.name).toBe("New");
  });

  it("moves a drawing to the top level when its folder was deleted on the other device", () => {
    const local = library({ folders: [folder("x")], drawings: [drawing("a", { folderId: "x" })] });
    const remote = library({
      drawings: [drawing("a", { folderId: "x" })],
      tombstones: [{ id: "x", kind: "folder", removedAt: 9 }],
    });
    const result = merge(local, local, remote);
    expect(result.document.folders).toEqual([]);
    expect(result.document.drawings[0]?.folderId).toBeNull();
  });

  it("breaks a loop made by two devices moving folders into each other", () => {
    const local = library({ folders: [folder("x", { parentId: "y", changedAt: 5 }), folder("y")] });
    const remote = library({
      folders: [folder("x"), folder("y", { parentId: "x", changedAt: 6 })],
    });
    const folders = merge(library(), local, remote).document.folders;
    const parents = Object.fromEntries(folders.map((f) => [f.id, f.parentId]));
    expect(Object.values(parents).filter((parent) => parent === null)).toHaveLength(1);
  });
});
