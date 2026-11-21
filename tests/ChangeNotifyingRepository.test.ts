import { describe, expect, it, vi } from "vitest";
import type { DrawingId } from "../src/domain/drawing";
import type { FolderId } from "../src/domain/folder";
import type { LibraryRepository } from "../src/storage/LibraryRepository";
import { ChangeNotifyingRepository } from "../src/storage/ChangeNotifyingRepository";

const ID = "d1" as DrawingId;

const makeInner = (): LibraryRepository =>
  ({
    list: vi.fn().mockResolvedValue([]),
    get: vi.fn().mockResolvedValue(null),
    getMeta: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({ id: ID }),
    saveContent: vi.fn().mockResolvedValue({ id: ID }),
    rename: vi.fn().mockResolvedValue({ id: ID }),
    duplicate: vi.fn().mockResolvedValue({ id: ID }),
    moveDrawing: vi.fn().mockResolvedValue({ id: ID }),
    delete: vi.fn().mockResolvedValue(undefined),
    listFolders: vi.fn().mockResolvedValue([]),
    createFolder: vi.fn().mockResolvedValue({ id: "f1" }),
    renameFolder: vi.fn().mockResolvedValue({ id: "f1" }),
    moveFolder: vi.fn().mockResolvedValue({ id: "f1" }),
    deleteFolder: vi.fn().mockResolvedValue(undefined),
  }) as unknown as LibraryRepository;

describe("ChangeNotifyingRepository", () => {
  it("notifies subscribers after every mutation", async () => {
    const repo = new ChangeNotifyingRepository(makeInner());
    const listener = vi.fn();
    repo.subscribe(listener);

    await repo.create();
    await repo.saveContent(ID, { elements: [], appState: {}, files: {} });
    await repo.rename(ID, "x");
    await repo.duplicate(ID);
    await repo.delete(ID);
    await repo.moveDrawing(ID, null);
    const folderId = "f1" as FolderId;
    await repo.createFolder("x", null);
    await repo.renameFolder(folderId, "y");
    await repo.moveFolder(folderId, null);
    await repo.deleteFolder(folderId);

    expect(listener).toHaveBeenCalledTimes(10);
  });

  it("does not notify on reads or after unsubscribe", async () => {
    const repo = new ChangeNotifyingRepository(makeInner());
    const listener = vi.fn();
    const unsubscribe = repo.subscribe(listener);

    await repo.list();
    await repo.get(ID);
    await repo.getMeta(ID);
    await repo.listFolders();
    expect(listener).not.toHaveBeenCalled();

    unsubscribe();
    await repo.create();
    expect(listener).not.toHaveBeenCalled();
  });

  it("does not notify when the inner operation fails", async () => {
    const inner = makeInner();
    inner.rename = vi.fn().mockRejectedValue(new Error("nope"));
    const repo = new ChangeNotifyingRepository(inner);
    const listener = vi.fn();
    repo.subscribe(listener);

    await expect(repo.rename(ID, "x")).rejects.toThrow("nope");
    expect(listener).not.toHaveBeenCalled();
  });
});
