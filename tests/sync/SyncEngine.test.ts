import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appState, filesOf, image, rect } from "../helpers";
import { makeDevice, tick } from "./device";
import { LocalReplica } from "../../src/sync/LocalReplica";
import { SyncEngine } from "../../src/sync/SyncEngine";
import { MemoryRemote } from "./memoryRemote";

vi.mock("@excalidraw/excalidraw", async () => (await import("../excalidrawMock")).excalidrawMock);

const content = (...ids: string[]) => ({
  elements: ids.map((id) => rect(id)),
  appState: appState(),
  files: {},
});
const names = async (device: Awaited<ReturnType<typeof makeDevice>>) =>
  (await device.repo.list()).map((meta) => meta.name).sort();

let remote: MemoryRemote;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T00:00:00Z"));
  remote = new MemoryRemote();
});
afterEach(() => vi.useRealTimers());

describe("syncing between two devices", () => {
  it("uploads a new drawing and another device downloads it with its canvas", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1", "r2"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    const copy = await b.repo.get(meta.id);
    expect(copy?.elements.map((element) => element.id)).toEqual(["r1", "r2"]);
    expect(await names(b)).toEqual(["Plan"]);
    expect(remote.files().has("excalispace.json")).toBe(true);
    expect(remote.files().has(`drawings/${meta.id}/scene.excalidraw`)).toBe(true);
  });

  it("does not upload again when nothing changed, and a download is not mistaken for an edit", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    const commits = remote.commitCount;
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(remote.commitCount).toBe(commits);
  });

  it("carries folders, renames, favorites and moves across", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const work = await a.repo.createFolder("Work", null);
    const meta = await a.repo.create("Plan", content("r1"), work.id);
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect((await b.repo.listFolders()).map((folder) => folder.name)).toEqual(["Work"]);
    expect((await b.repo.getMeta(meta.id))?.folderId).toBe(work.id);
    tick();
    await b.repo.rename(meta.id, "Plan v2");
    await b.repo.setFavorite(meta.id, true);
    await b.repo.moveDrawing(meta.id, null);
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(await a.repo.getMeta(meta.id)).toMatchObject({
      name: "Plan v2",
      favorite: true,
      folderId: null,
    });
  });

  it("brings a canvas edit to the other device and tells it which drawing changed", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    tick();
    await a.repo.saveContent(meta.id, content("r1", "r2"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect((await b.repo.get(meta.id))?.elements).toHaveLength(2);
    expect(b.applied.at(-1)).toEqual([meta.id]);
  });

  it("keeps both canvases when both devices edited, as the original and a conflict copy", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    tick();
    await a.repo.saveContent(meta.id, content("r1", "fromA"));
    await a.engine.syncNow();
    tick();
    await b.repo.saveContent(meta.id, content("r1", "fromB"));
    await b.engine.syncNow();
    expect((await b.repo.get(meta.id))?.elements.map((e) => e.id)).toEqual(["r1", "fromA"]);
    expect(await names(b)).toEqual(["Plan", "Plan (conflict copy)"]);
    await a.engine.syncNow();
    expect(await names(a)).toEqual(["Plan", "Plan (conflict copy)"]);
    const copy = (await a.repo.list()).find((m) => m.name.endsWith("(conflict copy)"));
    expect((await a.repo.get(copy!.id))?.elements.map((e) => e.id)).toEqual(["r1", "fromB"]);
  });

  it("does not bring back a drawing that was deleted for good", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    tick();
    await a.repo.trash(meta.id);
    await a.repo.delete(meta.id);
    await a.engine.syncNow();
    expect(remote.files().has(`drawings/${meta.id}/scene.excalidraw`)).toBe(false);
    await b.engine.syncNow();
    expect(await b.repo.getMeta(meta.id)).toBeNull();
    await b.engine.syncNow();
    expect(await names(b)).toEqual([]);
  });

  it("moves a drawing to the trash on the other device without deleting it", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    await b.engine.syncNow();
    tick();
    await a.repo.trash(meta.id);
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect((await b.repo.listTrashed()).map((m) => m.id)).toEqual([meta.id]);
  });
});

describe("pointing the library at a different repo", () => {
  it("uploads the whole library to the new repo, folders included", async () => {
    const a = await makeDevice(remote);
    const folder = await a.repo.createFolder("Work", null);
    const meta = await a.repo.create("Plan", content("r1"), folder.id);
    await a.engine.syncNow();
    const other = new MemoryRemote();
    const moved = await makeDevice(other);
    await moved.repo.create("Plan", content("r1"));
    await new LocalReplica(a.db).reset();
    const again = new SyncEngine({
      remote: other,
      local: new LocalReplica(a.db),
      env: () => ({ now: Date.now(), newId: () => "x" }),
      onApplied: () => undefined,
    });
    await again.syncNow();
    expect(other.files().has(`drawings/${meta.id}/scene.excalidraw`)).toBe(true);
    expect(JSON.parse(other.files().get("library.json") ?? "{}").folders).toHaveLength(1);
  });
});

describe("connecting again to a repo the library was already synced to", () => {
  it("makes no conflict copies when the canvases are the same as the remote's", async () => {
    const a = await makeDevice(remote);
    await a.repo.create("Plan", content("r1"));
    await a.repo.create("Notes", content("r2"));
    await a.engine.syncNow();
    await new LocalReplica(a.db).reset();
    await a.engine.syncNow();
    await a.engine.syncNow();
    expect(await names(a)).toEqual(["Notes", "Plan"]);
    expect(JSON.parse(remote.files().get("library.json") ?? "{}").drawings).toHaveLength(2);
  });

  it("still keeps a real edit made before connecting again, as a conflict copy", async () => {
    const a = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    const b = await makeDevice(remote);
    await b.engine.syncNow();
    tick();
    await b.repo.saveContent(meta.id, content("r1", "fromB"));
    await b.engine.syncNow();
    await new LocalReplica(a.db).reset();
    tick();
    await a.repo.saveContent(meta.id, content("r1", "fromA"));
    await a.engine.syncNow();
    expect(await names(a)).toEqual(["Plan", "Plan (conflict copy)"]);
  });

  it("does not lose deletions that are waiting to be uploaded while settling", async () => {
    const a = await makeDevice(remote);
    const keep = await a.repo.create("Keep", content("r1"));
    const gone = await a.repo.create("Gone", content("r2"));
    await a.engine.syncNow();
    await a.repo.trash(gone.id);
    await a.repo.delete(gone.id);
    await a.engine.syncNow();
    expect(await a.repo.getMeta(keep.id)).not.toBeNull();
    expect(remote.files().has(`drawings/${gone.id}/scene.excalidraw`)).toBe(false);
  });
});

describe("images", () => {
  const withImage = (fileId: string) => ({
    elements: [image("i1", fileId)],
    appState: appState(),
    files: filesOf(fileId),
  });

  it("uploads each image once and downloads it on the other device", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    const meta = await a.repo.create("Pic", withImage("f1"));
    await a.engine.syncNow();
    expect(remote.files().has(`drawings/${meta.id}/files/f1.json`)).toBe(true);
    await b.engine.syncNow();
    expect(Object.keys((await b.repo.get(meta.id))?.files ?? {})).toEqual(["f1"]);
  });

  it("removes an image from the remote when the drawing no longer uses it", async () => {
    const a = await makeDevice(remote);
    const meta = await a.repo.create("Pic", withImage("f1"));
    await a.engine.syncNow();
    tick();
    await a.repo.saveContent(meta.id, content("r1"));
    await a.engine.syncNow();
    expect(remote.files().has(`drawings/${meta.id}/files/f1.json`)).toBe(false);
  });
});

describe("when things go wrong", () => {
  it("retries after another device committed first, and keeps both devices' work", async () => {
    const a = await makeDevice(remote);
    const b = await makeDevice(remote);
    await a.repo.create("From A", content("r1"));
    await b.repo.create("From B", content("r2"));
    remote.beforeCommit = () => b.engine.syncNow();
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(await names(a)).toEqual(["From A", "From B"]);
    expect(await names(b)).toEqual(["From A", "From B"]);
    expect(a.engine.status.get().state).toBe("idle");
  });

  it("keeps an edit made while uploading marked as not uploaded, so it goes up next time", async () => {
    const a = await makeDevice(remote);
    const meta = await a.repo.create("Plan", content("r1"));
    remote.beforeCommit = async () =>
      void (await a.repo.saveContent(meta.id, content("r1", "late")));
    await a.engine.syncNow();
    expect((await a.state.get(`drawing:${meta.id}`))?.sceneDirty).toBe(true);
    await a.engine.syncNow();
    expect((await a.state.get(`drawing:${meta.id}`))?.sceneDirty).toBe(false);
    const scene = remote.files().get(`drawings/${meta.id}/scene.excalidraw`);
    expect(scene).toContain("late");
  });

  it("goes offline without losing anything, and catches up later", async () => {
    const a = await makeDevice(remote);
    await a.repo.create("Plan", content("r1"));
    remote.offline = true;
    await a.engine.syncNow();
    expect(a.engine.status.get()).toMatchObject({ state: "offline", error: null });
    expect(await names(a)).toEqual(["Plan"]);
    remote.offline = false;
    await a.engine.syncNow();
    expect(a.engine.status.get().state).toBe("idle");
    expect(remote.commitCount).toBe(1);
  });

  it("tells the account when the session has ended, and only then", async () => {
    const a = await makeDevice(remote);
    await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    expect(a.sessionEnds).toHaveLength(0);
    remote.sessionEnded = true;
    await a.engine.syncNow();
    expect(a.sessionEnds).toHaveLength(1);
    expect(await names(a)).toEqual(["Plan"]);
  });

  it("reports a damaged library file instead of overwriting it", async () => {
    const a = await makeDevice(remote);
    await a.repo.create("Plan", content("r1"));
    await a.engine.syncNow();
    remote.files().set("library.json", "not json");
    await a.engine.syncNow();
    expect(a.engine.status.get()).toMatchObject({ state: "error" });
    expect(a.engine.status.get().error).toMatch(/not a valid library/);
  });

  it("uploads after a quiet period when something changes", async () => {
    vi.useRealTimers();
    const a = await makeDevice(remote, 20);
    await a.repo.create("Plan", content("r1"));
    a.engine.schedule();
    expect(a.engine.status.get().pending).toBe(true);
    await vi.waitFor(() => expect(remote.commitCount).toBe(1));
    await vi.waitFor(() => expect(a.engine.status.get().pending).toBe(false));
  });

  it("uploads while the user is still working, instead of waiting for them to stop", async () => {
    vi.useRealTimers();
    const a = await makeDevice(remote, 60);
    await a.repo.create("Plan", content("r1"));
    const keepWorking = setInterval(() => a.engine.schedule(), 15);
    try {
      await vi.waitFor(() => expect(remote.commitCount).toBeGreaterThanOrEqual(1), {
        timeout: 1000,
      });
    } finally {
      clearInterval(keepWorking);
    }
  });
});
