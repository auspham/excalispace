import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { type ManagerDatabase, openManagerDb } from "../src/storage/local/db";
import { appState, file, filesOf, image, rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

let counter = 0;
let db: ManagerDatabase;
let repo: LocalDrawingRepository;

beforeEach(async () => {
  db = await openManagerDb(`test-db-${counter++}`);
  repo = new LocalDrawingRepository(db);
});

describe("LocalDrawingRepository", () => {
  it("creates an empty drawing with a default name", async () => {
    const meta = await repo.create();
    expect(meta.name).toMatch(/^Untitled \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    const content = await repo.get(meta.id);
    expect(content?.elements).toEqual([]);
  });

  it("lists drawings by updatedAt descending", async () => {
    const first = await repo.create("first");
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await repo.create("second");
    await new Promise((resolve) => setTimeout(resolve, 5));
    await repo.saveContent(first.id, { elements: [rect("a")], appState: appState(), files: {} });
    const names = (await repo.list()).map((meta) => meta.name);
    expect(names).toEqual(["first", "second"]);
    expect(second.name).toBe("second");
  });

  it("round-trips content and files", async () => {
    const meta = await repo.create("with image");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState("#123456"),
      files: filesOf("f1"),
    });
    const content = await repo.get(meta.id);
    expect(content?.elements).toHaveLength(1);
    expect(content?.appState.viewBackgroundColor).toBe("#123456");
    expect(content?.files["f1"]).toEqual(file("f1"));
  });

  it("garbage collects files no longer referenced by an image element", async () => {
    const meta = await repo.create("gc");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1"), image("e2", "f2")],
      appState: appState(),
      files: filesOf("f1", "f2"),
    });
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1"), image("e2", "f2", true)],
      appState: appState(),
      files: filesOf("f1", "f2"),
    });
    const stored = await db.getAllFromIndex("files", "by-drawing", meta.id);
    expect(stored.map((entry) => entry.fileId)).toEqual(["f1"]);
  });

  it("does not store files that no element references", async () => {
    const meta = await repo.create("orphans");
    await repo.saveContent(meta.id, {
      elements: [rect("a")],
      appState: appState(),
      files: filesOf("orphan"),
    });
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);
  });

  it("renames a drawing", async () => {
    const meta = await repo.create("old");
    const renamed = await repo.rename(meta.id, "new");
    expect(renamed.name).toBe("new");
    expect((await repo.getMeta(meta.id))?.name).toBe("new");
  });

  it("keeps the stored thumbnail when renaming", async () => {
    const meta = await repo.create("thumb");
    const thumbnail = new Uint8Array([1, 2, 3]) as unknown as Blob;
    await db.put("meta", { ...meta, thumbnail });
    const renamed = await repo.rename(meta.id, "renamed");
    expect(Array.from(renamed.thumbnail as unknown as Uint8Array)).toEqual([1, 2, 3]);
    const stored = (await repo.getMeta(meta.id))?.thumbnail as unknown as Uint8Array;
    expect(Array.from(stored)).toEqual([1, 2, 3]);
  });

  it("rejects renaming a missing drawing", async () => {
    await expect(repo.rename("missing" as never, "x")).rejects.toThrow(/does not exist/);
  });

  it("duplicates a drawing including its files", async () => {
    const meta = await repo.create("original");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    const copy = await repo.duplicate(meta.id);
    expect(copy.id).not.toBe(meta.id);
    expect(copy.name).toBe("original copy");
    const content = await repo.get(copy.id);
    expect(content?.files["f1"]).toBeDefined();
  });

  it("deletes the meta, scene and files together", async () => {
    const meta = await repo.create("doomed");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    await repo.delete(meta.id);
    expect(await repo.getMeta(meta.id)).toBeNull();
    expect(await repo.get(meta.id)).toBeNull();
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);
  });

  it("rejects saving into a missing drawing", async () => {
    await expect(
      repo.saveContent("missing" as never, { elements: [], appState: {}, files: {} }),
    ).rejects.toThrow(/does not exist/);
  });
});
