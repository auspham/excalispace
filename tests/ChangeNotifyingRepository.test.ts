import { describe, expect, it, vi } from "vitest";
import type { DrawingId } from "../src/domain/drawing";
import type { DrawingRepository } from "../src/storage/DrawingRepository";
import { ChangeNotifyingRepository } from "../src/storage/ChangeNotifyingRepository";

const ID = "d1" as DrawingId;

const makeInner = (): DrawingRepository =>
  ({
    list: vi.fn().mockResolvedValue([]),
    get: vi.fn().mockResolvedValue(null),
    getMeta: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({ id: ID }),
    saveContent: vi.fn().mockResolvedValue({ id: ID }),
    rename: vi.fn().mockResolvedValue({ id: ID }),
    duplicate: vi.fn().mockResolvedValue({ id: ID }),
    delete: vi.fn().mockResolvedValue(undefined),
  }) as unknown as DrawingRepository;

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

    expect(listener).toHaveBeenCalledTimes(5);
  });

  it("does not notify on reads or after unsubscribe", async () => {
    const repo = new ChangeNotifyingRepository(makeInner());
    const listener = vi.fn();
    const unsubscribe = repo.subscribe(listener);

    await repo.list();
    await repo.get(ID);
    await repo.getMeta(ID);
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
