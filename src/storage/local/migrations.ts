import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { IDBPDatabase, IDBPTransaction, StoreNames } from "idb";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { ManagerDB } from "./db";

type UpgradeDb = IDBPDatabase<ManagerDB>;
type UpgradeTx = IDBPTransaction<ManagerDB, StoreNames<ManagerDB>[], "versionchange">;

interface Migration {
  version: number;
  run: (db: UpgradeDb, tx: UpgradeTx) => Promise<void>;
}

/** The record with any of `defaults` it is missing filled in, or null if nothing was missing. */
export const addMissingFields = (
  value: object,
  defaults: Record<string, unknown>,
): Record<string, unknown> | null => {
  const record = value as Record<string, unknown>;
  const missing = Object.keys(defaults).filter((key) => record[key] === undefined);
  if (missing.length === 0) return null;
  return { ...record, ...Object.fromEntries(missing.map((key) => [key, defaults[key]])) };
};

/** Fills in fields that drawings saved by older versions of the app do not have. */
async function backfillDrawingMeta(
  tx: UpgradeTx,
  defaults: Record<string, unknown>,
): Promise<void> {
  let cursor = await tx.objectStore("meta").openCursor();
  while (cursor) {
    const patched = addMissingFields(cursor.value, defaults);
    if (patched) await cursor.update(patched as unknown as DrawingMeta);
    cursor = await cursor.continue();
  }
}

async function createInitialStores(db: UpgradeDb): Promise<void> {
  db.createObjectStore("meta", { keyPath: "id" }).createIndex("by-updatedAt", "updatedAt");
  db.createObjectStore("scenes");
  const files = db.createObjectStore("files", { keyPath: ["drawingId", "fileId"] });
  files.createIndex("by-drawing", "drawingId");
}

/** Drawings made before folders existed have no folderId. Put them in the library root. */
async function addFolders(db: UpgradeDb, tx: UpgradeTx): Promise<void> {
  db.createObjectStore("folders", { keyPath: "id" });
  await backfillDrawingMeta(tx, { folderId: null });
}

/** Drawings made before favorites and trash existed get the neutral defaults. */
async function addFavoritesTrashAndVersions(db: UpgradeDb, tx: UpgradeTx): Promise<void> {
  db.createObjectStore("checkpoints", { keyPath: "id" }).createIndex("by-drawing", "drawingId");
  await backfillDrawingMeta(tx, { favorite: false, deletedAt: null });
}

interface LegacyCheckpoint extends Record<string, unknown> {
  drawingId: DrawingId;
  files?: BinaryFileData[];
}

/** The version without its inline images, keeping only their ids. */
const withImageIds = ({ files, ...rest }: LegacyCheckpoint): Record<string, unknown> => ({
  ...rest,
  fileIds: (files ?? []).map((file) => file.id),
});

/**
 * Versions used to carry their own copy of every image. Move the images into the shared store
 * and keep only their ids on the version, so an image is stored once per drawing.
 */
async function shareVersionImages(db: UpgradeDb, tx: UpgradeTx): Promise<void> {
  db.createObjectStore("historyFiles", { keyPath: ["drawingId", "fileId"] }).createIndex(
    "by-drawing",
    "drawingId",
  );
  const shared = tx.objectStore("historyFiles");
  let cursor = await tx.objectStore("checkpoints").openCursor();
  while (cursor) {
    const legacy = cursor.value as unknown as LegacyCheckpoint;
    for (const file of legacy.files ?? []) {
      await shared.put({ drawingId: legacy.drawingId, fileId: file.id, data: file });
    }
    if (legacy.files) await cursor.update(withImageIds(legacy) as never);
    cursor = await cursor.continue();
  }
}

/** Bookkeeping for syncing with a remote repo. Existing items need no record: they count as never synced. */
async function addSyncState(db: UpgradeDb): Promise<void> {
  db.createObjectStore("syncState", { keyPath: "key" });
  db.createObjectStore("syncHead");
}

const MIGRATIONS: readonly Migration[] = [
  { version: 1, run: createInitialStores },
  { version: 2, run: addFolders },
  { version: 3, run: addFavoritesTrashAndVersions },
  { version: 4, run: shareVersionImages },
  { version: 5, run: addSyncState },
];

/** Applies every migration newer than the database's current version, oldest first. */
export async function migrate(db: UpgradeDb, oldVersion: number, tx: UpgradeTx): Promise<void> {
  for (const migration of MIGRATIONS) {
    if (oldVersion < migration.version) await migration.run(db, tx);
  }
}
