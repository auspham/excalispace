import { beforeEach, describe, expect, it, vi } from "vitest";
import { importFiles } from "../src/features/library/libraryTransfer";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { openLibraryDb } from "../src/storage/local/db";
import { rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => ({
  ...(await import("./excalidrawMock")).excalidrawMock,
  loadFromBlob: async (file: File) => {
    const parsed = JSON.parse(await file.text());
    if (!parsed.elements) throw new Error("not a drawing");
    return { elements: parsed.elements, appState: {}, files: {} };
  },
}));

let counter = 0;
let repo: LocalDrawingRepository;
const navigate = vi.fn();
const drawingFile = (name: string) =>
  new File([JSON.stringify({ elements: [rect("a")] })], name, { type: "application/json" });

beforeEach(async () => {
  navigate.mockClear();
  repo = new LocalDrawingRepository(await openLibraryDb(`import-db-${counter++}`));
});

describe("importFiles", () => {
  it("opens the drawing when one file is imported", async () => {
    await importFiles(repo, navigate, [drawingFile("Plan.excalidraw")], null);
    const [meta] = await repo.list();
    expect(meta?.name).toBe("Plan");
    expect(navigate).toHaveBeenCalledWith(`/d/${meta?.id}`);
  });

  it("imports every file when several are dropped, and stays where the user is", async () => {
    await importFiles(
      repo,
      navigate,
      [drawingFile("A.excalidraw"), drawingFile("B.excalidraw")],
      null,
    );
    expect((await repo.list()).map((meta) => meta.name).sort()).toEqual(["A", "B"]);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("puts the drawings in the folder they were dropped on", async () => {
    const folder = await repo.createFolder("Work", null);
    await importFiles(repo, navigate, [drawingFile("A.excalidraw")], folder.id);
    expect((await repo.list())[0]?.folderId).toBe(folder.id);
  });

  it("carries on with the rest when one file is not a drawing", async () => {
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
    const broken = new File(["{}"], "Broken.json", { type: "application/json" });
    await importFiles(repo, navigate, [broken, drawingFile("Good.excalidraw")], null);
    expect((await repo.list()).map((meta) => meta.name)).toEqual(["Good"]);
  });
});
