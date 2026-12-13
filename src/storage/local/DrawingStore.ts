import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import {
  type DrawingContent,
  type DrawingId,
  type DrawingMeta,
  isTrashed,
  newDrawingId,
} from "../../domain/drawing";
import type { FolderId } from "../../domain/folder";
import { defaultDrawingName } from "../../shared/time";
import { fromPersistedScene, referencedFileIds, toPersistedScene } from "../scene";
import type { LibraryDatabase } from "./db";
import { updateDrawingMeta } from "./metaUpdate";
import { failTransaction } from "./txErrors";

/** What a brand new drawing contains. */
const EMPTY_CONTENT: DrawingContent = { elements: [], appState: {}, files: {} };

/** Reads, creates and edits drawings. Saving content and the trash lifecycle live elsewhere. */
export class DrawingStore {
  constructor(private readonly db: LibraryDatabase) {}

  async list(): Promise<DrawingMeta[]> {
    const all = await this.db.getAllFromIndex("meta", "by-updatedAt");
    return all.filter((meta) => !isTrashed(meta)).reverse();
  }

  getMeta(id: DrawingId): Promise<DrawingMeta | null> {
    return this.db.get("meta", id).then((meta) => meta ?? null);
  }

  async get(id: DrawingId): Promise<DrawingContent | null> {
    const [scene, stored] = await Promise.all([
      this.db.get("scenes", id),
      this.db.getAllFromIndex("files", "by-drawing", id),
    ]);
    if (scene === undefined) return null;
    const files: BinaryFiles = {};
    for (const file of stored) files[file.fileId] = file.data;
    return fromPersistedScene(scene, files);
  }

  async create(
    name?: string,
    content: DrawingContent = EMPTY_CONTENT,
    folderId: FolderId | null = null,
  ): Promise<DrawingMeta> {
    const meta = newMeta(name, folderId);
    const referenced = new Set(referencedFileIds(content.elements));
    const tx = this.db.transaction(["meta", "scenes", "files", "folders"], "readwrite");
    if (folderId !== null && !(await tx.objectStore("folders").get(folderId))) {
      return failTransaction(tx, `Folder ${folderId} does not exist`);
    }
    await Promise.all([
      tx.objectStore("meta").put(meta),
      tx.objectStore("scenes").put(toPersistedScene(content.elements, content.appState), meta.id),
      ...Object.values(content.files)
        .filter((file) => referenced.has(file.id))
        .map((file) =>
          tx.objectStore("files").put({ drawingId: meta.id, fileId: file.id, data: file }),
        ),
      tx.done,
    ]);
    return meta;
  }

  rename(id: DrawingId, name: string): Promise<DrawingMeta> {
    return updateDrawingMeta(this.db, id, (existing) => ({
      ...existing,
      name,
      updatedAt: Date.now(),
    }));
  }

  setFavorite(id: DrawingId, favorite: boolean): Promise<DrawingMeta> {
    return updateDrawingMeta(this.db, id, (existing) => ({ ...existing, favorite }));
  }

  setThumbnail(id: DrawingId, thumbnail: Blob): Promise<DrawingMeta> {
    return updateDrawingMeta(this.db, id, (existing) => ({ ...existing, thumbnail }));
  }

  async moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta> {
    const tx = this.db.transaction(["meta", "folders"], "readwrite");
    const existing = await tx.objectStore("meta").get(id);
    if (!existing) return failTransaction(tx, `Drawing ${id} does not exist`);
    if (folderId !== null && !(await tx.objectStore("folders").get(folderId))) {
      return failTransaction(tx, `Folder ${folderId} does not exist`);
    }
    const updated: DrawingMeta = { ...existing, folderId };
    await Promise.all([tx.objectStore("meta").put(updated), tx.done]);
    return updated;
  }

  async duplicate(id: DrawingId): Promise<DrawingMeta> {
    const [meta, content] = await Promise.all([this.getMeta(id), this.get(id)]);
    if (!meta || !content) throw new Error(`Drawing ${id} does not exist`);
    return this.create(`${meta.name} copy`, content, meta.folderId);
  }
}

const newMeta = (name: string | undefined, folderId: FolderId | null): DrawingMeta => {
  const now = Date.now();
  return {
    id: newDrawingId(),
    name: name ?? defaultDrawingName(new Date(now)),
    folderId,
    favorite: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    thumbnail: null,
  };
};
