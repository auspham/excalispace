import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DrawingId, DrawingMeta } from "../src/domain/drawing";
import type { FolderId } from "../src/domain/folder";
import { createLibraryActions, guarded } from "../src/features/library/libraryActions";
import type { LibraryRepository } from "../src/storage/LibraryRepository";

const meta = (overrides: Partial<DrawingMeta> = {}): DrawingMeta =>
  ({ id: "d1", name: "Plan", favorite: false, ...overrides }) as unknown as DrawingMeta;

const makeRepo = (overrides: Record<string, unknown> = {}) =>
  ({
    create: vi.fn().mockResolvedValue({ id: "new" }),
    duplicate: vi.fn().mockResolvedValue({ id: "copy" }),
    setFavorite: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue(undefined),
    createFolder: vi.fn().mockResolvedValue({ id: "f1" }),
    ...overrides,
  }) as unknown as LibraryRepository & Record<string, ReturnType<typeof vi.fn>>;

beforeEach(() => {
  vi.spyOn(window, "alert").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("guarded", () => {
  it("shows the error message instead of throwing", async () => {
    await guarded(() => Promise.reject(new Error("disk full")));
    expect(window.alert).toHaveBeenCalledWith("disk full");
  });

  it("falls back to a generic message for errors that are not Error objects", async () => {
    await guarded(() => Promise.reject("nope"));
    expect(window.alert).toHaveBeenCalledWith("Something went wrong.");
  });
});

describe("library actions", () => {
  it("creates a drawing in a folder and opens it", async () => {
    const repo = makeRepo();
    const navigate = vi.fn();
    await createLibraryActions(repo, navigate).createDrawing("work" as FolderId);
    expect(repo.create).toHaveBeenCalledWith(undefined, undefined, "work");
    expect(navigate).toHaveBeenCalledWith("/d/new");
  });

  it("opens the copy after duplicating", async () => {
    const navigate = vi.fn();
    await createLibraryActions(makeRepo(), navigate).duplicateDrawing("d1" as DrawingId);
    expect(navigate).toHaveBeenCalledWith("/d/copy");
  });

  it("toggles a favorite to the opposite of its current value", async () => {
    const repo = makeRepo();
    const actions = createLibraryActions(repo, vi.fn());
    await actions.toggleFavorite(meta({ favorite: false }));
    await actions.toggleFavorite(meta({ favorite: true }));
    expect(repo.setFavorite).toHaveBeenNthCalledWith(1, "d1", true);
    expect(repo.setFavorite).toHaveBeenNthCalledWith(2, "d1", false);
  });

  it("does not navigate when creating fails, and tells the user", async () => {
    const repo = makeRepo({ create: vi.fn().mockRejectedValue(new Error("quota")) });
    const navigate = vi.fn();
    await createLibraryActions(repo, navigate).createDrawing();
    expect(navigate).not.toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith("quota");
  });

  it("deletes forever only after the user confirms", async () => {
    const repo = makeRepo();
    const actions = createLibraryActions(repo, vi.fn());
    vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    await actions.deleteForever(meta());
    expect(repo.delete).not.toHaveBeenCalled();
    vi.spyOn(window, "confirm").mockReturnValueOnce(true);
    await actions.deleteForever(meta());
    expect(repo.delete).toHaveBeenCalledWith("d1");
  });

  it("returns null from createFolder when it fails", async () => {
    const repo = makeRepo({ createFolder: vi.fn().mockRejectedValue(new Error("no")) });
    expect(await createLibraryActions(repo, vi.fn()).createFolder(null)).toBeNull();
    expect(window.alert).toHaveBeenCalledWith("no");
  });
});
