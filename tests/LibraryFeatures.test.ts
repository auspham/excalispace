import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DrawingId } from "../src/domain/drawing";
import { AUTO_CHECKPOINT_INTERVAL_MS, MAX_AUTO_CHECKPOINTS } from "../src/shared/constants";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { type ManagerDatabase, openManagerDb } from "../src/storage/local/db";
import { appState, filesOf, image, rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

let counter = 0;
let db: ManagerDatabase;
let repo: LocalDrawingRepository;

beforeEach(async () => {
  db = await openManagerDb(`features-db-${counter++}`);
  repo = new LocalDrawingRepository(db);
});

afterEach(() => {
  vi.useRealTimers();
});

const save = (id: DrawingId, version: number) =>
  repo.saveContent(id, { elements: [rect("a", version)], appState: appState(), files: {} });

describe("favorites", () => {
  it("toggles the favorite flag without touching other fields", async () => {
    const meta = await repo.create("fav");
    expect(meta.favorite).toBe(false);
    const starred = await repo.setFavorite(meta.id, true);
    expect(starred.favorite).toBe(true);
    expect(starred.updatedAt).toBe(meta.updatedAt);
    expect((await repo.setFavorite(meta.id, false)).favorite).toBe(false);
  });

  it("keeps the favorite flag across saves and renames", async () => {
    const meta = await repo.create("fav");
    await repo.setFavorite(meta.id, true);
    await save(meta.id, 1);
    await repo.rename(meta.id, "renamed");
    expect((await repo.getMeta(meta.id))?.favorite).toBe(true);
  });

  it("does not copy the favorite flag onto a duplicate", async () => {
    const meta = await repo.create("fav");
    await repo.setFavorite(meta.id, true);
    expect((await repo.duplicate(meta.id)).favorite).toBe(false);
  });
});

describe("thumbnails", () => {
  it("sets a thumbnail without changing the last edited time", async () => {
    const meta = await repo.create("t");
    const blob = new Uint8Array([9]) as unknown as Blob;
    const updated = await repo.setThumbnail(meta.id, blob);
    expect(updated.updatedAt).toBe(meta.updatedAt);
    expect(Array.from(updated.thumbnail as unknown as Uint8Array)).toEqual([9]);
  });
});

describe("trash", () => {
  it("moves a drawing out of the library and into the trash", async () => {
    const keep = await repo.create("keep");
    const doomed = await repo.create("doomed");
    const trashed = await repo.trash(doomed.id);
    expect(trashed.deletedAt).not.toBeNull();
    expect((await repo.list()).map((d) => d.id)).toEqual([keep.id]);
    expect((await repo.listTrashed()).map((d) => d.id)).toEqual([doomed.id]);
  });

  it("keeps content and files while trashed, and restores them", async () => {
    const meta = await repo.create("img");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    await repo.trash(meta.id);
    expect((await repo.get(meta.id))?.files["f1"]).toBeDefined();
    const restored = await repo.restore(meta.id);
    expect(restored.deletedAt).toBeNull();
    expect((await repo.list()).map((d) => d.id)).toEqual([meta.id]);
  });

  it("lists the most recently trashed first", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const first = await repo.create("first");
    const second = await repo.create("second");
    vi.setSystemTime(Date.now() + 1000);
    await repo.trash(first.id);
    vi.setSystemTime(Date.now() + 1000);
    await repo.trash(second.id);
    expect((await repo.listTrashed()).map((d) => d.id)).toEqual([second.id, first.id]);
  });

  it("permanently deletes a drawing along with its files and checkpoints", async () => {
    const meta = await repo.create("gone");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(1);
    await repo.delete(meta.id);
    expect(await repo.getMeta(meta.id)).toBeNull();
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(0);
  });

  it("purges only drawings trashed before the cutoff", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const old = await repo.create("old");
    const recent = await repo.create("recent");
    await repo.trash(old.id);
    vi.setSystemTime(Date.now() + 10_000);
    await repo.trash(recent.id);
    const removed = await repo.purgeTrashedBefore(Date.now() - 5000);
    expect(removed).toBe(1);
    expect((await repo.listTrashed()).map((d) => d.id)).toEqual([recent.id]);
  });

  it("rejects restoring or trashing a missing drawing", async () => {
    await expect(repo.trash("nope" as DrawingId)).rejects.toThrow(/does not exist/);
    await expect(repo.restore("nope" as DrawingId)).rejects.toThrow(/does not exist/);
  });
});

describe("checkpoints", () => {
  it("creates an automatic checkpoint on the first save", async () => {
    const meta = await repo.create("d");
    await save(meta.id, 1);
    const [first] = await repo.listCheckpoints(meta.id);
    expect(first?.kind).toBe("auto");
    expect(first?.elementCount).toBe(1);
  });

  it("does not add automatic checkpoints more often than the interval", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await save(meta.id, 1);
    vi.setSystemTime(Date.now() + 60_000);
    await save(meta.id, 2);
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(1);
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS);
    await save(meta.id, 3);
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(2);
  });

  it("skips an automatic checkpoint when nothing changed since the last one", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await save(meta.id, 1);
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
    await save(meta.id, 1);
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(1);
  });

  it("prunes the oldest automatic checkpoints but keeps manual ones", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await save(meta.id, 0);
    const manual = await repo.createCheckpoint(meta.id, "Milestone");
    for (let version = 1; version <= MAX_AUTO_CHECKPOINTS + 5; version += 1) {
      vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
      await save(meta.id, version);
    }
    const all = await repo.listCheckpoints(meta.id);
    expect(all.filter((c) => c.kind === "auto")).toHaveLength(MAX_AUTO_CHECKPOINTS);
    expect(all.some((c) => c.id === manual.id)).toBe(true);
  });

  it("creates a labelled manual checkpoint of the saved state", async () => {
    const meta = await repo.create("d");
    await save(meta.id, 1);
    const checkpoint = await repo.createCheckpoint(meta.id, "Before refactor");
    expect(checkpoint.kind).toBe("manual");
    expect(checkpoint.label).toBe("Before refactor");
    expect(checkpoint.elementCount).toBe(1);
  });

  it("restores an older state, including its files, and keeps a way back", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    const [original] = await repo.listCheckpoints(meta.id);
    expect(original?.elementCount).toBe(1);

    vi.setSystemTime(Date.now() + 1000);
    await repo.saveContent(meta.id, {
      elements: [rect("r1"), rect("r2")],
      appState: appState(),
      files: {},
    });
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);

    await repo.restoreCheckpoint(original?.id as never);
    const content = await repo.get(meta.id);
    expect(content?.elements).toHaveLength(1);
    expect(content?.files["f1"]).toBeDefined();

    const after = await repo.listCheckpoints(meta.id);
    expect(after.some((c) => c.label === "Before restore" && c.elementCount === 2)).toBe(true);
  });

  it("clears the thumbnail on restore so it is regenerated", async () => {
    const meta = await repo.create("d");
    await save(meta.id, 1);
    await db.put("meta", {
      ...(await repo.getMeta(meta.id))!,
      thumbnail: new Uint8Array([1]) as never,
    });
    const [checkpoint] = await repo.listCheckpoints(meta.id);
    await repo.restoreCheckpoint(checkpoint?.id as never);
    expect((await repo.getMeta(meta.id))?.thumbnail).toBeNull();
  });

  it("reads a checkpoint's content without changing the drawing", async () => {
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState("#abcdef"),
      files: filesOf("f1"),
    });
    const [checkpoint] = await repo.listCheckpoints(meta.id);
    await save(meta.id, 5);

    const content = await repo.getCheckpoint(checkpoint?.id as never);
    expect(content?.elements).toHaveLength(1);
    expect(content?.files["f1"]).toBeDefined();
    expect(content?.appState.viewBackgroundColor).toBe("#abcdef");
    expect((await repo.get(meta.id))?.elements[0]).toMatchObject({ type: "rectangle" });
  });

  it("returns null when reading a checkpoint that does not exist", async () => {
    expect(await repo.getCheckpoint("nope" as never)).toBeNull();
  });

  it("deletes a single checkpoint", async () => {
    const meta = await repo.create("d");
    await save(meta.id, 1);
    const checkpoint = await repo.createCheckpoint(meta.id);
    await repo.deleteCheckpoint(checkpoint.id);
    expect((await repo.listCheckpoints(meta.id)).some((c) => c.id === checkpoint.id)).toBe(false);
  });

  it("rejects restoring or snapshotting something that does not exist", async () => {
    await expect(repo.restoreCheckpoint("nope" as never)).rejects.toThrow(/does not exist/);
    await expect(repo.createCheckpoint("nope" as DrawingId)).rejects.toThrow(/does not exist/);
  });
});
