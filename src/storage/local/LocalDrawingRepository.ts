import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import {
  type DrawingContent,
  type DrawingId,
  type DrawingMeta,
  newDrawingId,
} from "../../domain/drawing";
import { type FolderId, type FolderMeta, newFolderId } from "../../domain/folder";
import { canMoveFolder, descendantIds } from "../../domain/folderTree";
import { defaultDrawingName } from "../../shared/time";
import type { LibraryRepository } from "../LibraryRepository";
import { fromPersistedScene, referencedFileIds, toPersistedScene } from "../scene";
import type { ManagerDatabase } from "./db";

const EMPTY_CONTENT: DrawingContent = { elements: [], appState: {}, files: {} };

export class LocalDrawingRepository implements LibraryRepository {
  constructor(private readonly db: ManagerDatabase) {}

  async list(): Promise<DrawingMeta[]> {
    const all = await this.db.getAllFromIndex("meta", "by-updatedAt");
    return all.reverse();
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
    const now = Date.now();
    const meta: DrawingMeta = {
      id: newDrawingId(),
      name: name ?? defaultDrawingName(new Date(now)),
      folderId,
      createdAt: now,
      updatedAt: now,
      thumbnail: null,
    };
    const scene = toPersistedScene(content.elements, content.appState);
    const referenced = new Set(referencedFileIds(content.elements));

    const tx = this.db.transaction(["meta", "scenes", "files", "folders"], "readwrite");
    if (folderId !== null && !(await tx.objectStore("folders").get(folderId))) {
      await tx.done.catch(() => undefined);
      throw new Error(`Folder ${folderId} does not exist`);
    }
    await Promise.all([
      tx.objectStore("meta").put(meta),
      tx.objectStore("scenes").put(scene, meta.id),
      ...Object.values(content.files)
        .filter((file) => referenced.has(file.id))
        .map((file) =>
          tx.objectStore("files").put({ drawingId: meta.id, fileId: file.id, data: file }),
        ),
      tx.done,
    ]);
    return meta;
  }

  async saveContent(
    id: DrawingId,
    content: DrawingContent,
    thumbnail?: Blob,
  ): Promise<DrawingMeta> {
    const scene = toPersistedScene(content.elements, content.appState);
    const referenced = new Set(referencedFileIds(content.elements));

    const tx = this.db.transaction(["meta", "scenes", "files"], "readwrite");
    const metaStore = tx.objectStore("meta");
    const filesStore = tx.objectStore("files");

    const existing = await metaStore.get(id);
    if (!existing) throw new Error(`Drawing ${id} does not exist`);

    const storedIds = new Set<string>();
    const removals: Promise<void>[] = [];
    const storedFiles = await filesStore.index("by-drawing").getAll(id);
    for (const file of storedFiles) {
      if (referenced.has(file.fileId)) storedIds.add(file.fileId);
      else removals.push(filesStore.delete([id, file.fileId]));
    }

    const additions = Object.values(content.files)
      .filter((file) => referenced.has(file.id) && !storedIds.has(file.id))
      .map((file) => filesStore.put({ drawingId: id, fileId: file.id, data: file }));

    const updated: DrawingMeta = {
      ...existing,
      updatedAt: Date.now(),
      thumbnail: thumbnail ?? existing.thumbnail,
    };
    await Promise.all([
      tx.objectStore("scenes").put(scene, id),
      metaStore.put(updated),
      ...removals,
      ...additions,
      tx.done,
    ]);
    return updated;
  }

  async rename(id: DrawingId, name: string): Promise<DrawingMeta> {
    const tx = this.db.transaction("meta", "readwrite");
    const existing = await tx.store.get(id);
    if (!existing) {
      await tx.done;
      throw new Error(`Drawing ${id} does not exist`);
    }
    const updated: DrawingMeta = { ...existing, name, updatedAt: Date.now() };
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  async duplicate(id: DrawingId): Promise<DrawingMeta> {
    const [meta, content] = await Promise.all([this.getMeta(id), this.get(id)]);
    if (!meta || !content) throw new Error(`Drawing ${id} does not exist`);
    return this.create(`${meta.name} copy`, content, meta.folderId);
  }

  async delete(id: DrawingId): Promise<void> {
    const tx = this.db.transaction(["meta", "scenes", "files"], "readwrite");
    const filesStore = tx.objectStore("files");
    const keys = await filesStore.index("by-drawing").getAllKeys(id);
    await Promise.all([
      tx.objectStore("meta").delete(id),
      tx.objectStore("scenes").delete(id),
      ...keys.map((key) => filesStore.delete(key)),
      tx.done,
    ]);
  }

  async moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta> {
    const tx = this.db.transaction(["meta", "folders"], "readwrite");
    const existing = await tx.objectStore("meta").get(id);
    if (!existing) {
      await tx.done.catch(() => undefined);
      throw new Error(`Drawing ${id} does not exist`);
    }
    if (folderId !== null && !(await tx.objectStore("folders").get(folderId))) {
      await tx.done.catch(() => undefined);
      throw new Error(`Folder ${folderId} does not exist`);
    }
    const updated: DrawingMeta = { ...existing, folderId };
    await Promise.all([tx.objectStore("meta").put(updated), tx.done]);
    return updated;
  }

  listFolders(): Promise<FolderMeta[]> {
    return this.db.getAll("folders");
  }

  async createFolder(name: string, parentId: FolderId | null): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    if (parentId !== null && !(await tx.store.get(parentId))) {
      await tx.done.catch(() => undefined);
      throw new Error(`Folder ${parentId} does not exist`);
    }
    const folder: FolderMeta = { id: newFolderId(), name, parentId, createdAt: Date.now() };
    await Promise.all([tx.store.put(folder), tx.done]);
    return folder;
  }

  async renameFolder(id: FolderId, name: string): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    const existing = await tx.store.get(id);
    if (!existing) {
      await tx.done.catch(() => undefined);
      throw new Error(`Folder ${id} does not exist`);
    }
    const updated: FolderMeta = { ...existing, name };
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  async moveFolder(id: FolderId, parentId: FolderId | null): Promise<FolderMeta> {
    const tx = this.db.transaction("folders", "readwrite");
    const folders = await tx.store.getAll();
    const existing = folders.find((folder) => folder.id === id);
    const fail = async (message: string): Promise<never> => {
      await tx.done.catch(() => undefined);
      throw new Error(message);
    };
    if (!existing) return fail(`Folder ${id} does not exist`);
    if (parentId !== null && !folders.some((folder) => folder.id === parentId)) {
      return fail(`Folder ${parentId} does not exist`);
    }
    if (!canMoveFolder(folders, id, parentId)) return fail("Cannot move a folder into itself");
    const updated: FolderMeta = { ...existing, parentId };
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  async deleteFolder(id: FolderId): Promise<void> {
    const tx = this.db.transaction(["folders", "meta", "scenes", "files"], "readwrite");
    const folders = await tx.objectStore("folders").getAll();
    const doomed = descendantIds(folders, id);
    const drawings = (await tx.objectStore("meta").getAll()).filter(
      (meta) => meta.folderId !== null && doomed.has(meta.folderId),
    );
    const filesStore = tx.objectStore("files");
    const operations: Promise<unknown>[] = [tx.done];
    for (const folderId of doomed) operations.push(tx.objectStore("folders").delete(folderId));
    for (const drawing of drawings) {
      operations.push(tx.objectStore("meta").delete(drawing.id));
      operations.push(tx.objectStore("scenes").delete(drawing.id));
      const keys = await filesStore.index("by-drawing").getAllKeys(drawing.id);
      for (const key of keys) operations.push(filesStore.delete(key));
    }
    await Promise.all(operations);
  }
}
