import { describe, expect, it } from "vitest";
import { openLibraryDb } from "../src/storage/local/db";

/** Each store's key path, and the key path of each of its indexes. */
const SCHEMA = {
  checkpoints: { keyPath: "id", indexes: { "by-drawing": "drawingId" } },
  files: { keyPath: ["drawingId", "fileId"], indexes: { "by-drawing": "drawingId" } },
  folders: { keyPath: "id", indexes: {} },
  historyFiles: { keyPath: ["drawingId", "fileId"], indexes: { "by-drawing": "drawingId" } },
  meta: { keyPath: "id", indexes: { "by-updatedAt": "updatedAt" } },
  scenes: { keyPath: null, indexes: {} },
  syncHead: { keyPath: null, indexes: {} },
  syncState: { keyPath: "key", indexes: {} },
};

describe("browser database", () => {
  it("creates every store and index when opened for the first time", async () => {
    const db = await openLibraryDb("schema-db");
    const stores = [...db.objectStoreNames].map((name) => {
      const store = db.transaction(name).store;
      const indexes = [...store.indexNames].map((index) => [index, store.index(index).keyPath]);
      return [name, { keyPath: store.keyPath, indexes: Object.fromEntries(indexes) }];
    });
    expect(Object.fromEntries(stores)).toEqual(SCHEMA);
    db.close();
  });
});
