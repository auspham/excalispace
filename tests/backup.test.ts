import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBackup, restoreBackup } from "../src/features/backup/backup";
import { BACKUP_FORMAT, BACKUP_VERSION, parseBackup } from "../src/features/backup/backupFormat";
import { LocalDrawingRepository } from "../src/storage/local/LocalDrawingRepository";
import { type LibraryDatabase, openLibraryDb } from "../src/storage/local/db";
import { appState, filesOf, image, rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

let counter = 0;
let source: LocalDrawingRepository;
let target: LocalDrawingRepository;
let targetDb: LibraryDatabase;

beforeEach(async () => {
  source = new LocalDrawingRepository(await openLibraryDb(`backup-src-${counter}`));
  targetDb = await openLibraryDb(`backup-dst-${counter}`);
  target = new LocalDrawingRepository(targetDb);
  counter += 1;
});

const seed = async () => {
  const work = await source.createFolder("Work", null);
  const q1 = await source.createFolder("Q1", work.id);
  const plans = await source.create("Plans", undefined, q1.id);
  await source.saveContent(plans.id, {
    elements: [image("e1", "f1")],
    appState: appState("#112233"),
    files: filesOf("f1"),
  });
  await source.setFavorite(plans.id, true);
  const loose = await source.create("Loose");
  await source.saveContent(loose.id, { elements: [rect("r")], appState: appState(), files: {} });
  const gone = await source.create("Gone");
  await source.trash(gone.id);
};

describe("backup", () => {
  it("writes new backups under the current project name", async () => {
    expect((await buildBackup(source)).format).toBe("excalispace-backup");
  });

  it("builds a backup of active drawings and folders, leaving the trash out", async () => {
    await seed();
    const backup = await buildBackup(source);
    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(backup.folders.map((f) => f.name).sort()).toEqual(["Q1", "Work"]);
    expect(backup.drawings.map((d) => d.name).sort()).toEqual(["Loose", "Plans"]);
  });

  it("round-trips through JSON into a fresh library", async () => {
    await seed();
    const text = JSON.stringify(await buildBackup(source));
    const summary = await restoreBackup(target, parseBackup(text));
    expect(summary).toEqual({ folders: 2, drawings: 2 });

    const folders = await target.listFolders();
    const work = folders.find((f) => f.name === "Work");
    const q1 = folders.find((f) => f.name === "Q1");
    expect(work?.parentId).toBeNull();
    expect(q1?.parentId).toBe(work?.id);

    const drawings = await target.list();
    const plans = drawings.find((d) => d.name === "Plans");
    expect(plans?.folderId).toBe(q1?.id);
    expect(plans?.favorite).toBe(true);
    expect(drawings.find((d) => d.name === "Loose")?.folderId).toBeNull();

    const content = await target.get(plans!.id);
    expect(content?.files["f1"]).toBeDefined();
    expect(content?.appState.viewBackgroundColor).toBe("#112233");
  });

  it("imports into a library that already has content without clobbering it", async () => {
    await seed();
    await target.create("Existing");
    await restoreBackup(target, parseBackup(JSON.stringify(await buildBackup(source))));
    expect((await target.list()).map((d) => d.name).sort()).toEqual(["Existing", "Loose", "Plans"]);
  });

  it("places a drawing at the root when its folder is missing from the backup", async () => {
    const backup = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        exportedAt: 0,
        folders: [],
        drawings: [
          {
            name: "Orphan",
            folderId: "ghost",
            favorite: false,
            createdAt: 1,
            updatedAt: 1,
            scene: JSON.stringify({ elements: [], appState: {} }),
            files: [],
          },
        ],
      }),
    );
    await restoreBackup(target, backup);
    expect((await target.list())[0]?.folderId).toBeNull();
  });

  it("copes with folders listed child-first and with broken parent references", async () => {
    const backup = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        exportedAt: 0,
        folders: [
          { id: "child", name: "Child", parentId: "parent" },
          { id: "parent", name: "Parent", parentId: null },
          { id: "lost", name: "Lost", parentId: "missing" },
        ],
        drawings: [],
      }),
    );
    await restoreBackup(target, backup);
    const folders = await target.listFolders();
    const parent = folders.find((f) => f.name === "Parent");
    expect(folders.find((f) => f.name === "Child")?.parentId).toBe(parent?.id);
    expect(folders.find((f) => f.name === "Lost")?.parentId).toBeNull();
  });
});

describe("parseBackup", () => {
  const valid = { format: BACKUP_FORMAT, version: 1, exportedAt: 1, folders: [], drawings: [] };

  it("accepts a minimal valid backup", () => {
    expect(parseBackup(JSON.stringify(valid)).drawings).toEqual([]);
  });

  it("imports a backup made before the project was renamed", () => {
    const old = { ...valid, format: "excalidraw-manager-backup" };
    expect(parseBackup(JSON.stringify(old)).drawings).toEqual([]);
  });

  it("rejects non-backups with a clear message", () => {
    expect(() => parseBackup("not json")).toThrow(/not a library backup/);
    expect(() => parseBackup(JSON.stringify({ elements: [] }))).toThrow(/not a library backup/);
    expect(() => parseBackup("[]")).toThrow(/not a library backup/);
  });

  it("rejects backups from a newer version", () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, version: 99 }))).toThrow(/newer version/);
  });

  it("rejects incomplete or malformed entries", () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, folders: undefined }))).toThrow(
      /incomplete/,
    );
    expect(() => parseBackup(JSON.stringify({ ...valid, drawings: [{ name: 1 }] }))).toThrow(
      /invalid entries/,
    );
    expect(() => parseBackup(JSON.stringify({ ...valid, folders: [{ id: "a" }] }))).toThrow(
      /invalid entries/,
    );
  });
});
