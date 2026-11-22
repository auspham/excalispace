import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DrawingId } from "../src/domain/drawing";
import { AUTO_CHECKPOINT_INTERVAL_MS, MAX_SAFETY_SNAPSHOTS } from "../src/shared/constants";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { type ManagerDatabase, openManagerDb } from "../src/storage/local/db";
import { appState, arrow, filesOf, image, rect, text } from "./helpers";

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
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS / 2);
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

  it("thins old automatic versions over time but keeps the recent hour and manual ones", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await save(meta.id, 0);
    const manual = await repo.createCheckpoint(meta.id, "Milestone");
    const minutes = 3 * 60;
    for (let version = 1; version <= minutes; version += 1) {
      vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS);
      await save(meta.id, version);
    }
    const all = await repo.listCheckpoints(meta.id);
    const autos = all.filter((c) => c.kind === "auto" && c.label === null);
    const now = Date.now();
    const lastHour = autos.filter((c) => now - c.createdAt < 60 * 60 * 1000);
    expect(lastHour.length).toBeGreaterThanOrEqual(59);
    expect(autos.length).toBeLessThan(60 + 3 * 4 + 3);
    expect(autos.length).toBeLessThan(minutes);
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
    const original = await repo.createCheckpoint(meta.id, "original");
    expect(original.elementCount).toBe(1);

    vi.setSystemTime(Date.now() + 1000);
    await repo.saveContent(meta.id, {
      elements: [rect("r1"), rect("r2")],
      appState: appState(),
      files: {},
    });
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);

    await repo.restoreCheckpoint(original.id);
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
    const pinned = await repo.createCheckpoint(meta.id, "pinned");
    await save(meta.id, 5);

    const content = await repo.getCheckpoint(pinned.id);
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

describe("automatic checkpoints track the drawing", () => {
  const clientServer = [rect("client"), text("client-label"), arrow("link"), rect("server")];
  const withServerLabel = [...clientServer, text("server-label")];

  const saveElements = (id: DrawingId, elements: ReturnType<typeof rect>[]) =>
    repo.saveContent(id, { elements, appState: appState(), files: {} });

  it("reflects the final drawing instead of an early snapshot (client and server diagram)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("diagram");

    await saveElements(meta.id, clientServer);
    expect((await repo.listCheckpoints(meta.id))[0]?.elementCount).toBe(4);

    vi.setSystemTime(Date.now() + 30_000);
    await saveElements(meta.id, withServerLabel);

    const autos = (await repo.listCheckpoints(meta.id)).filter((c) => c.kind === "auto");
    expect(autos).toHaveLength(1);
    expect(autos[0]?.elementCount).toBe(5);
    const preview = await repo.getCheckpoint(autos[0]?.id as never);
    const current = await repo.get(meta.id);
    expect(preview?.elements.map((e) => e.id)).toEqual(current?.elements.map((e) => e.id));
  });

  it("keeps the newest automatic version equal to the saved drawing after every save", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("many");
    for (let count = 1; count <= 12; count += 1) {
      vi.setSystemTime(Date.now() + 20_000);
      await saveElements(
        meta.id,
        Array.from({ length: count }, (_, index) => rect(`r${index}`, count)),
      );
      const newest = (await repo.listCheckpoints(meta.id)).find((c) => c.kind === "auto");
      expect(newest?.elementCount).toBe(count);
    }
  });

  it("records when the automatic version was last brought up to date", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await saveElements(meta.id, clientServer);
    const [first] = await repo.listCheckpoints(meta.id);
    vi.setSystemTime(Date.now() + 30_000);
    await saveElements(meta.id, withServerLabel);
    const [after] = await repo.listCheckpoints(meta.id);
    expect(after?.id).toBe(first?.id);
    expect(after?.createdAt).toBe(first?.createdAt);
    expect((after?.updatedAt ?? 0) - (first?.updatedAt ?? 0)).toBe(30_000);
  });

  it("freezes a version once its window has passed and starts a new one", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await saveElements(meta.id, clientServer);
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
    await saveElements(meta.id, withServerLabel);
    const counts = (await repo.listCheckpoints(meta.id)).map((c) => c.elementCount);
    expect(counts).toEqual([5, 4]);
  });

  it("never rewrites a manual checkpoint", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await saveElements(meta.id, clientServer);
    const manual = await repo.createCheckpoint(meta.id, "Milestone");
    vi.setSystemTime(Date.now() + 30_000);
    await saveElements(meta.id, withServerLabel);
    const all = await repo.listCheckpoints(meta.id);
    expect(all.find((c) => c.id === manual.id)?.elementCount).toBe(4);
    expect(all.find((c) => c.kind === "auto" && c.label === null)?.elementCount).toBe(5);
  });

  it("never rewrites the safety snapshot taken before a restore", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await saveElements(meta.id, clientServer);
    const [older] = await repo.listCheckpoints(meta.id);
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
    await saveElements(meta.id, withServerLabel);

    await repo.restoreCheckpoint(older?.id as never);
    await saveElements(meta.id, [...withServerLabel, rect("extra")]);

    const safety = (await repo.listCheckpoints(meta.id)).find((c) => c.label === "Before restore");
    expect(safety?.elementCount).toBe(5);
  });

  it("brings the files of the automatic version up to date as well", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1")],
      appState: appState(),
      files: filesOf("f1"),
    });
    vi.setSystemTime(Date.now() + 30_000);
    await repo.saveContent(meta.id, {
      elements: [image("e1", "f1"), image("e2", "f2")],
      appState: appState(),
      files: filesOf("f1", "f2"),
    });
    const [auto] = await repo.listCheckpoints(meta.id);
    const content = await repo.getCheckpoint(auto?.id as never);
    expect(Object.keys(content?.files ?? {}).sort()).toEqual(["f1", "f2"]);
  });

  it("treats checkpoints saved before this field existed as updated when created", async () => {
    const meta = await repo.create("d");
    await db.put("checkpoints", {
      id: "legacy" as never,
      drawingId: meta.id,
      createdAt: 1234,
      kind: "auto",
      label: null,
      elementCount: 1,
      scene: JSON.stringify({ elements: [], appState: {} }),
      fileIds: [],
    });
    const [legacy] = await repo.listCheckpoints(meta.id);
    expect(legacy?.updatedAt).toBe(1234);
  });
});

describe("shared history files", () => {
  const withImages = (...ids: string[]) => ({
    elements: ids.map((id, index) => image(`e${index}`, id)),
    appState: appState(),
    files: filesOf(...ids),
  });
  const historyCount = async (drawingId: DrawingId) =>
    (await db.getAllFromIndex("historyFiles", "by-drawing", drawingId)).length;

  it("stores an image once however many versions reference it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, withImages("f1"));
    for (let version = 0; version < 5; version += 1) {
      vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
      await repo.saveContent(meta.id, {
        ...withImages("f1"),
        elements: [image("e0", "f1"), rect(`extra${version}`)],
      });
    }
    expect((await repo.listCheckpoints(meta.id)).length).toBeGreaterThanOrEqual(5);
    expect(await historyCount(meta.id)).toBe(1);
  });

  it("does not grow when the automatic version is updated in place", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, withImages("f1"));
    for (let version = 0; version < 6; version += 1) {
      vi.setSystemTime(Date.now() + 5000);
      await repo.saveContent(meta.id, {
        ...withImages("f1"),
        elements: [image("e0", "f1"), rect(`extra${version}`)],
      });
    }
    expect(await repo.listCheckpoints(meta.id)).toHaveLength(1);
    expect(await historyCount(meta.id)).toBe(1);
  });

  it("keeps an image while any version still uses it and drops it afterwards", async () => {
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, withImages("f1"));
    const first = await repo.createCheckpoint(meta.id, "with f1");
    await repo.saveContent(meta.id, withImages("f1", "f2"));
    const second = await repo.createCheckpoint(meta.id, "with f1 and f2");
    expect(await historyCount(meta.id)).toBe(2);

    await repo.deleteCheckpoint(second.id);
    const [autoLeft] = (await repo.listCheckpoints(meta.id)).filter((c) => c.kind === "auto");
    expect(autoLeft).toBeDefined();
    const remaining = await repo.getCheckpoint(first.id);
    expect(Object.keys(remaining?.files ?? {})).toEqual(["f1"]);

    await repo.deleteCheckpoint(first.id);
    const auto = await repo.getCheckpoint(autoLeft?.id as never);
    expect(Object.keys(auto?.files ?? {}).sort()).toEqual(["f1", "f2"]);
  });

  it("removes a drawing's history files when the drawing is deleted for good", async () => {
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, withImages("f1"));
    await repo.createCheckpoint(meta.id);
    expect(await historyCount(meta.id)).toBe(1);
    await repo.delete(meta.id);
    expect(await historyCount(meta.id)).toBe(0);
  });

  it("restores an image from a version after the live copy was deleted", async () => {
    const meta = await repo.create("d");
    await repo.saveContent(meta.id, withImages("f1"));
    const pinned = await repo.createCheckpoint(meta.id, "pinned");
    await repo.saveContent(meta.id, { elements: [rect("r")], appState: appState(), files: {} });
    expect(await db.getAllFromIndex("files", "by-drawing", meta.id)).toHaveLength(0);
    await repo.restoreCheckpoint(pinned.id);
    expect((await repo.get(meta.id))?.files["f1"]).toBeDefined();
  });

  it("caps the safety snapshots taken before restores", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const meta = await repo.create("d");
    await save(meta.id, 1);
    const pinned = await repo.createCheckpoint(meta.id, "pinned");
    for (let round = 0; round < MAX_SAFETY_SNAPSHOTS + 5; round += 1) {
      vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
      await save(meta.id, round + 2);
      await repo.restoreCheckpoint(pinned.id);
    }
    vi.setSystemTime(Date.now() + AUTO_CHECKPOINT_INTERVAL_MS + 1000);
    await save(meta.id, 99);
    const safety = (await repo.listCheckpoints(meta.id)).filter(
      (c) => c.label === "Before restore",
    );
    expect(safety.length).toBeLessThanOrEqual(MAX_SAFETY_SNAPSHOTS);
  });
});

describe("tool style in storage", () => {
  const style = {
    viewBackgroundColor: "#ffffff",
    currentItemFontFamily: 8,
    currentItemArrowType: "elbow",
    currentItemEndArrowhead: "triangle",
  } as never;

  it("returns the configured style when the drawing is opened again", async () => {
    const meta = await repo.create("styled");
    await repo.saveContent(meta.id, { elements: [rect("a")], appState: style, files: {} });
    const content = await repo.get(meta.id);
    expect(content?.appState).toMatchObject({
      currentItemFontFamily: 8,
      currentItemArrowType: "elbow",
      currentItemEndArrowhead: "triangle",
    });
  });

  it("keeps each drawing's style separate", async () => {
    const first = await repo.create("one");
    const second = await repo.create("two");
    await repo.saveContent(first.id, { elements: [], appState: style, files: {} });
    await repo.saveContent(second.id, {
      elements: [],
      appState: {
        ...(style as object),
        currentItemArrowType: "round",
        currentItemFontFamily: 5,
      } as never,
      files: {},
    });
    expect((await repo.get(first.id))?.appState.currentItemArrowType).toBe("elbow");
    expect((await repo.get(second.id))?.appState.currentItemArrowType).toBe("round");
  });

  it("brings back the style a version was saved with when restoring it", async () => {
    const meta = await repo.create("styled");
    await repo.saveContent(meta.id, { elements: [rect("a")], appState: style, files: {} });
    const pinned = await repo.createCheckpoint(meta.id, "elbow arrows");
    await repo.saveContent(meta.id, {
      elements: [rect("a")],
      appState: { ...(style as object), currentItemArrowType: "round" } as never,
      files: {},
    });
    await repo.restoreCheckpoint(pinned.id);
    expect((await repo.get(meta.id))?.appState.currentItemArrowType).toBe("elbow");
  });

  it("keeps the style through duplicating a drawing", async () => {
    const meta = await repo.create("styled");
    await repo.saveContent(meta.id, { elements: [rect("a")], appState: style, files: {} });
    const copy = await repo.duplicate(meta.id);
    expect((await repo.get(copy.id))?.appState.currentItemFontFamily).toBe(8);
  });
});
