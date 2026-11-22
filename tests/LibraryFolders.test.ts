import { openDB } from "idb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FolderId } from "../src/domain/folder";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { type ManagerDatabase, openManagerDb } from "../src/storage/local/db";
import { appState, filesOf, image } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

let counter = 0;
let dbName: string;
let db: ManagerDatabase;
let repo: LocalDrawingRepository;

beforeEach(async () => {
  dbName = `folders-db-${counter++}`;
  db = await openManagerDb(dbName);
  repo = new LocalDrawingRepository(db);
});

describe("folders", () => {
  it("creates nested folders and lists them", async () => {
    const parent = await repo.createFolder("Work", null);
    const child = await repo.createFolder("Q1", parent.id);
    const all = await repo.listFolders();
    expect(all.map((f) => f.name).sort()).toEqual(["Q1", "Work"]);
    expect(child.parentId).toBe(parent.id);
  });

  it("rejects a folder under a missing parent", async () => {
    await expect(repo.createFolder("x", "missing" as FolderId)).rejects.toThrow(/does not exist/);
  });

  it("renames a folder", async () => {
    const folder = await repo.createFolder("Old", null);
    expect((await repo.renameFolder(folder.id, "New")).name).toBe("New");
    expect((await repo.listFolders())[0]?.name).toBe("New");
  });

  it("creates a drawing inside a folder and moves it", async () => {
    const a = await repo.createFolder("A", null);
    const b = await repo.createFolder("B", null);
    const drawing = await repo.create("d", undefined, a.id);
    expect(drawing.folderId).toBe(a.id);

    const moved = await repo.moveDrawing(drawing.id, b.id);
    expect(moved.folderId).toBe(b.id);
    expect((await repo.moveDrawing(drawing.id, null)).folderId).toBeNull();
  });

  it("does not bump updatedAt when moving a drawing", async () => {
    const folder = await repo.createFolder("A", null);
    const drawing = await repo.create("d");
    const moved = await repo.moveDrawing(drawing.id, folder.id);
    expect(moved.updatedAt).toBe(drawing.updatedAt);
  });

  it("rejects creating or moving a drawing into a missing folder", async () => {
    const drawing = await repo.create("d");
    await expect(repo.create("x", undefined, "nope" as FolderId)).rejects.toThrow(/does not exist/);
    await expect(repo.moveDrawing(drawing.id, "nope" as FolderId)).rejects.toThrow(
      /does not exist/,
    );
  });

  it("keeps a drawing in its folder across saves, renames and duplicates", async () => {
    const folder = await repo.createFolder("A", null);
    const drawing = await repo.create("d", undefined, folder.id);
    await repo.saveContent(drawing.id, { elements: [], appState: appState(), files: {} });
    await repo.rename(drawing.id, "renamed");
    const copy = await repo.duplicate(drawing.id);
    expect((await repo.getMeta(drawing.id))?.folderId).toBe(folder.id);
    expect(copy.folderId).toBe(folder.id);
  });

  it("moves a folder to another parent and to the root", async () => {
    const a = await repo.createFolder("A", null);
    const b = await repo.createFolder("B", null);
    expect((await repo.moveFolder(b.id, a.id)).parentId).toBe(a.id);
    expect((await repo.moveFolder(b.id, null)).parentId).toBeNull();
  });

  it("refuses to move a folder into itself or a descendant", async () => {
    const a = await repo.createFolder("A", null);
    const b = await repo.createFolder("B", a.id);
    await expect(repo.moveFolder(a.id, a.id)).rejects.toThrow(/into itself/);
    await expect(repo.moveFolder(a.id, b.id)).rejects.toThrow(/into itself/);
    expect((await repo.listFolders()).find((f) => f.id === a.id)?.parentId).toBeNull();
  });

  it("deleting a folder removes its subtree and sends its drawings to the trash", async () => {
    const a = await repo.createFolder("A", null);
    const b = await repo.createFolder("B", a.id);
    const keep = await repo.create("keep");
    const inA = await repo.create("inA", undefined, a.id);
    const inB = await repo.create("inB", undefined, b.id);
    await repo.saveContent(inB.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });

    await repo.deleteFolder(a.id);

    expect(await repo.listFolders()).toEqual([]);
    expect((await repo.list()).map((d) => d.id)).toEqual([keep.id]);
    expect((await repo.listTrashed()).map((d) => d.id).sort()).toEqual([inA.id, inB.id].sort());
    expect(await db.getAllFromIndex("files", "by-drawing", inB.id)).toHaveLength(1);
  });

  it("restores a drawing from a deleted folder into the library root", async () => {
    const folder = await repo.createFolder("Gone", null);
    const drawing = await repo.create("d", undefined, folder.id);
    await repo.deleteFolder(folder.id);
    const restored = await repo.restore(drawing.id);
    expect(restored.folderId).toBeNull();
    expect(restored.deletedAt).toBeNull();
  });
});

describe("schema migration", () => {
  it("backfills folderId on drawings created before folders existed", async () => {
    const legacyName = `legacy-${counter++}`;
    const legacy = await openDB(legacyName, 1, {
      upgrade(database) {
        const meta = database.createObjectStore("meta", { keyPath: "id" });
        meta.createIndex("by-updatedAt", "updatedAt");
        database.createObjectStore("scenes");
        const files = database.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
        files.createIndex("by-drawing", "drawingId");
      },
    });
    await legacy.put("meta", {
      id: "old-1",
      name: "Old drawing",
      createdAt: 1,
      updatedAt: 1,
      thumbnail: null,
    });
    legacy.close();

    const migrated = await openManagerDb(legacyName);
    const meta = await migrated.get("meta", "old-1" as never);
    expect(meta?.name).toBe("Old drawing");
    expect(meta?.folderId).toBeNull();
    expect(meta?.favorite).toBe(false);
    expect(meta?.deletedAt).toBeNull();
    expect(await migrated.getAll("folders")).toEqual([]);
    expect(await migrated.getAll("checkpoints")).toEqual([]);
  });

  it("moves images stored inside versions into the shared history store", async () => {
    const legacyName = `legacy-v3-${counter++}`;
    const legacy = await openDB(legacyName, 3, {
      upgrade(database) {
        const meta = database.createObjectStore("meta", { keyPath: "id" });
        meta.createIndex("by-updatedAt", "updatedAt");
        database.createObjectStore("scenes");
        const files = database.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
        files.createIndex("by-drawing", "drawingId");
        database.createObjectStore("folders", { keyPath: "id" });
        const checkpoints = database.createObjectStore("checkpoints", { keyPath: "id" });
        checkpoints.createIndex("by-drawing", "drawingId");
      },
    });
    const image = {
      id: "f1",
      mimeType: "image/png",
      dataURL: "data:image/png;base64,AA",
      created: 1,
    };
    await legacy.put("checkpoints", {
      id: "cp1",
      drawingId: "d1",
      createdAt: 1,
      updatedAt: 1,
      kind: "auto",
      label: null,
      elementCount: 1,
      scene: JSON.stringify({ elements: [], appState: {} }),
      files: [image],
    });
    await legacy.put("checkpoints", {
      id: "cp2",
      drawingId: "d1",
      createdAt: 2,
      updatedAt: 2,
      kind: "manual",
      label: "second",
      elementCount: 1,
      scene: JSON.stringify({ elements: [], appState: {} }),
      files: [image],
    });
    legacy.close();

    const migrated = await openManagerDb(legacyName);
    const checkpoints = await migrated.getAll("checkpoints");
    expect(checkpoints.map((c) => c.fileIds)).toEqual([["f1"], ["f1"]]);
    expect(checkpoints.every((c) => !("files" in c))).toBe(true);
    const shared = await migrated.getAll("historyFiles");
    expect(shared).toHaveLength(1);
    expect(shared[0]?.data).toEqual(image);
  });
});
