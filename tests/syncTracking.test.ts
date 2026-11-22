import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { SyncStateStore } from "../src/storage/local/SyncStateStore";
import { openManagerDb } from "../src/storage/local/db";
import { SyncTrackingRepository } from "../src/storage/SyncTrackingRepository";
import { SyncTrigger } from "../src/storage/SyncTrigger";
import { appState, rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

let counter = 0;
let state: SyncStateStore;
let repo: SyncTrackingRepository;
let fired: number;

const record = async (kind: string, id: string) => state.get(`${kind}:${id}`);
const content = (version = 1) => ({
  elements: [rect("a", version)],
  appState: appState(),
  files: {},
});

beforeEach(async () => {
  const db = await openManagerDb(`tracking-db-${counter++}`);
  state = new SyncStateStore(db);
  const trigger = new SyncTrigger();
  fired = 0;
  trigger.subscribe(() => fired++);
  repo = new SyncTrackingRepository(new LocalDrawingRepository(db), state, trigger);
});

describe("tracking drawing changes", () => {
  it("marks a new drawing's canvas as not uploaded", async () => {
    const meta = await repo.create("A", content());
    expect(await record("drawing", meta.id)).toMatchObject({ sceneDirty: true, sceneVersion: 1 });
    expect(fired).toBe(1);
  });

  it("counts each canvas edit, so an upload can tell the canvas changed while it ran", async () => {
    const meta = await repo.create("A", content());
    await repo.saveContent(meta.id, content(2));
    expect((await record("drawing", meta.id))?.sceneVersion).toBe(2);
  });

  it("does not mark the canvas for a rename, a move or a favorite", async () => {
    const meta = await repo.create("A", content());
    await state.record([{ key: `drawing:${meta.id}` }]);
    const clean = { ...(await record("drawing", meta.id))!, sceneDirty: false, sceneVersion: 1 };
    await (await openManagerDb(`tracking-db-${counter - 1}`)).put("syncState", clean);
    await repo.rename(meta.id, "B");
    await repo.setFavorite(meta.id, true);
    expect(await record("drawing", meta.id)).toMatchObject({ sceneDirty: false, sceneVersion: 1 });
  });

  it("moves the changed time forward on a rename, which is how a rename reaches the other device", async () => {
    const meta = await repo.create("A", content());
    const before = (await record("drawing", meta.id))!.changedAt;
    await new Promise((resolve) => setTimeout(resolve, 5));
    await repo.rename(meta.id, "B");
    expect((await record("drawing", meta.id))!.changedAt).toBeGreaterThan(before);
  });

  it("remembers a drawing deleted for good, so the deletion can reach the remote", async () => {
    const meta = await repo.create("A", content());
    await repo.trash(meta.id);
    await repo.delete(meta.id);
    expect((await record("drawing", meta.id))?.removedAt).not.toBeNull();
  });

  it("remembers every trashed drawing that a purge removed", async () => {
    const old = await repo.create("Old", content());
    await repo.trash(old.id);
    expect(await repo.purgeTrashedBefore(Date.now() + 1000)).toBe(1);
    expect((await record("drawing", old.id))?.removedAt).not.toBeNull();
  });
});

describe("tracking folder changes", () => {
  it("remembers deleted folders with their subfolders and marks the drawings that went to the trash", async () => {
    const parent = await repo.createFolder("Work", null);
    const child = await repo.createFolder("Q1", parent.id);
    const meta = await repo.create("A", content(), child.id);
    await repo.deleteFolder(parent.id);
    expect((await record("folder", parent.id))?.removedAt).not.toBeNull();
    expect((await record("folder", child.id))?.removedAt).not.toBeNull();
    expect((await record("drawing", meta.id))?.removedAt).toBeNull();
  });

  it("tracks a rename and a move", async () => {
    const a = await repo.createFolder("A", null);
    const b = await repo.createFolder("B", null);
    await repo.renameFolder(a.id, "A2");
    await repo.moveFolder(a.id, b.id);
    expect(await record("folder", a.id)).toBeDefined();
    expect(fired).toBe(4);
  });
});
