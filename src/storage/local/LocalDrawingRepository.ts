import type { BinaryFileData, BinaryFiles } from "@excalidraw/excalidraw/types";
import {
  type CheckpointId,
  type CheckpointKind,
  type CheckpointMeta,
  type StoredCheckpoint,
  newCheckpointId,
} from "../../domain/checkpoint";
import {
  type DrawingContent,
  type DrawingId,
  type DrawingMeta,
  newDrawingId,
} from "../../domain/drawing";
import { type FolderId, type FolderMeta, newFolderId } from "../../domain/folder";
import { selectExpiredCheckpoints } from "../../domain/checkpointRetention";
import { canMoveFolder, descendantIds } from "../../domain/folderTree";
import { AUTO_CHECKPOINT_INTERVAL_MS, MAX_SAFETY_SNAPSHOTS } from "../../shared/constants";
import { defaultDrawingName } from "../../shared/time";
import type { LibraryRepository } from "../LibraryRepository";
import { fromPersistedScene, referencedFileIds, toPersistedScene } from "../scene";
import type { ManagerDatabase } from "./db";
import {
  type HistoryTx,
  collectGarbageHistoryFiles,
  putHistoryFiles,
  readHistoryFiles,
} from "./history";

/** Every store a save or a history operation may touch, opened together in one transaction. */
const HISTORY_STORES = ["meta", "scenes", "files", "checkpoints", "historyFiles"] as const;

/** What a brand new drawing contains. */
const EMPTY_CONTENT: DrawingContent = { elements: [], appState: {}, files: {} };

/**
 * The few fields of a stored element that history code reads. Stored scenes are read as plain
 * JSON here rather than through Excalidraw, so history stays independent of the editor library.
 */
interface SceneElementLike {
  type?: string;
  isDeleted?: boolean;
  fileId?: string | null;
}

/** Elements of a stored scene, or an empty list if it cannot be parsed. */
const sceneElements = (scene: string): SceneElementLike[] => {
  try {
    const parsed = JSON.parse(scene) as { elements?: SceneElementLike[] };
    return Array.isArray(parsed.elements) ? parsed.elements : [];
  } catch {
    return [];
  }
};

/** Number of elements in a stored scene that have not been deleted. */
const countLiveElements = (scene: string): number =>
  sceneElements(scene).filter((element) => !element.isDeleted).length;

/** Ids of the image files a stored scene still uses. */
const referencedInScene = (scene: string): Set<string> =>
  new Set(
    sceneElements(scene)
      .filter((element) => element.type === "image" && !element.isDeleted && element.fileId)
      .map((element) => element.fileId as string),
  );

/**
 * The 'rolling' kind: the automatic version the app keeps current within its time window.
 * Automatic versions that carry a label (Before restore) are safety snapshots and are never
 * rewritten.
 */
const isRollingCheckpoint = (checkpoint: StoredCheckpoint): boolean =>
  checkpoint.kind === "auto" && checkpoint.label === null;

/** The most recently created version that satisfies `predicate`, if any. */
const latestBy = (
  checkpoints: readonly StoredCheckpoint[],
  predicate: (checkpoint: StoredCheckpoint) => boolean,
): StoredCheckpoint | undefined =>
  checkpoints
    .filter(predicate)
    .reduce<StoredCheckpoint | undefined>(
      (best, candidate) => (!best || candidate.createdAt > best.createdAt ? candidate : best),
      undefined,
    );

/**
 * Versions to delete after a new automatic one is added: rolling versions thinned by the
 * retention tiers, plus safety snapshots beyond their cap. Manual versions are never included.
 */
const expiredCheckpointIds = (checkpoints: readonly StoredCheckpoint[], now: number): string[] => {
  const tiered = selectExpiredCheckpoints(checkpoints.filter(isRollingCheckpoint), now);
  const safetyOverflow = checkpoints
    .filter((checkpoint) => checkpoint.kind === "auto" && checkpoint.label !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(MAX_SAFETY_SNAPSHOTS)
    .map((checkpoint) => checkpoint.id);
  return [...tiered, ...safetyOverflow];
};

/** Whether a drawing is in Recently deleted. Tolerates older records without the field. */
const isTrashed = (meta: DrawingMeta): boolean =>
  meta.deletedAt !== null && meta.deletedAt !== undefined;

/**
 * Stores the whole library in the browser's IndexedDB. Operations that touch several stores run
 * in a single transaction, so a drawing, its images and its history never get out of step.
 */
export class LocalDrawingRepository implements LibraryRepository {
  constructor(private readonly db: ManagerDatabase) {}

  async list(): Promise<DrawingMeta[]> {
    const all = await this.db.getAllFromIndex("meta", "by-updatedAt");
    return all.filter((meta) => !isTrashed(meta)).reverse();
  }

  async listTrashed(): Promise<DrawingMeta[]> {
    const all = await this.db.getAll("meta");
    return all.filter(isTrashed).sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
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
      favorite: false,
      deletedAt: null,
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

    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const metaStore = tx.objectStore("meta");
    const filesStore = tx.objectStore("files");
    const checkpointStore = tx.objectStore("checkpoints");

    const existing = await metaStore.get(id);
    if (!existing) {
      await tx.done.catch(() => undefined);
      throw new Error(`Drawing ${id} does not exist`);
    }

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

    const now = Date.now();
    // Automatic history keeps one 'rolling' version per time window. It is created by the first
    // save in a window and rewritten by every later save in it, so the newest automatic version
    // always matches the saved drawing. When the window passes it freezes and the next save starts
    // a new one.
    const checkpoints = await checkpointStore.index("by-drawing").getAll(id);
    const newest = latestBy(checkpoints, () => true);
    const rolling = latestBy(checkpoints, isRollingCheckpoint);

    // The images a version needs: those already stored plus any just added, limited to the ones the
    // scene still uses.
    const files = new Map<string, BinaryFileData>();
    for (const file of storedFiles) files.set(file.fileId, file.data);
    for (const file of Object.values(content.files)) files.set(file.id, file);
    const checkpointFiles = [...files.values()].filter((file) => referenced.has(file.id));
    const elementCount = content.elements.filter((element) => !element.isDeleted).length;

    let historyChanged = false;
    const windowOpen =
      rolling !== undefined && now - rolling.createdAt < AUTO_CHECKPOINT_INTERVAL_MS;
    if (rolling && windowOpen) {
      if (rolling.scene !== scene) {
        // Only rewrite when the scene really changed, so a save that changes nothing leaves it
        // alone.
        await putHistoryFiles(tx, id, checkpointFiles);
        await checkpointStore.put({
          ...rolling,
          updatedAt: now,
          elementCount,
          scene,
          fileIds: checkpointFiles.map((file) => file.id),
        });
        historyChanged = true;
      }
    } else if (newest?.scene !== scene) {
      // A new window. Skipped above when the newest version of any kind already holds this exact
      // scene, so a manual checkpoint is not duplicated by an automatic one.
      const created: StoredCheckpoint = {
        id: newCheckpointId(),
        drawingId: id,
        createdAt: now,
        updatedAt: now,
        kind: "auto",
        label: null,
        elementCount,
        scene,
        fileIds: checkpointFiles.map((file) => file.id),
      };
      await putHistoryFiles(tx, id, checkpointFiles);
      await checkpointStore.put(created);
      for (const expiredId of expiredCheckpointIds([...checkpoints, created], now)) {
        await checkpointStore.delete(expiredId as StoredCheckpoint["id"]);
      }
      historyChanged = true;
    }
    // Images no longer used by any version, for example after pruning, are removed.
    if (historyChanged) await collectGarbageHistoryFiles(tx, id);

    const updated: DrawingMeta = {
      ...existing,
      updatedAt: now,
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
    return this.updateMeta(id, (existing) => ({ ...existing, name, updatedAt: Date.now() }));
  }

  async setFavorite(id: DrawingId, favorite: boolean): Promise<DrawingMeta> {
    return this.updateMeta(id, (existing) => ({ ...existing, favorite }));
  }

  async setThumbnail(id: DrawingId, thumbnail: Blob): Promise<DrawingMeta> {
    return this.updateMeta(id, (existing) => ({ ...existing, thumbnail }));
  }

  async trash(id: DrawingId): Promise<DrawingMeta> {
    return this.updateMeta(id, (existing) => ({ ...existing, deletedAt: Date.now() }));
  }

  async restore(id: DrawingId): Promise<DrawingMeta> {
    const tx = this.db.transaction(["meta", "folders"], "readwrite");
    const existing = await tx.objectStore("meta").get(id);
    if (!existing) {
      await tx.done.catch(() => undefined);
      throw new Error(`Drawing ${id} does not exist`);
    }
    // The folder may have been deleted while the drawing was in the trash.
    const folderStillExists =
      existing.folderId !== null && !!(await tx.objectStore("folders").get(existing.folderId));
    const updated: DrawingMeta = {
      ...existing,
      deletedAt: null,
      folderId: folderStillExists ? existing.folderId : null,
    };
    await Promise.all([tx.objectStore("meta").put(updated), tx.done]);
    return updated;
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

  async duplicate(id: DrawingId): Promise<DrawingMeta> {
    const [meta, content] = await Promise.all([this.getMeta(id), this.get(id)]);
    if (!meta || !content) throw new Error(`Drawing ${id} does not exist`);
    return this.create(`${meta.name} copy`, content, meta.folderId);
  }

  async delete(id: DrawingId): Promise<void> {
    await this.deletePermanently([id]);
  }

  async purgeTrashedBefore(timestamp: number): Promise<number> {
    const trashed = await this.listTrashed();
    const expired = trashed.filter((meta) => (meta.deletedAt ?? 0) < timestamp);
    await this.deletePermanently(expired.map((meta) => meta.id));
    return expired.length;
  }

  async listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]> {
    const all = await this.db.getAllFromIndex("checkpoints", "by-drawing", drawingId);
    return all
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(({ id, createdAt, updatedAt, kind, label, elementCount }) => ({
        id,
        drawingId,
        createdAt,
        updatedAt: updatedAt ?? createdAt,
        kind,
        label,
        elementCount,
      }));
  }

  async getCheckpoint(id: CheckpointId): Promise<DrawingContent | null> {
    const tx = this.db.transaction(["checkpoints", "historyFiles"]);
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (!checkpoint) return null;
    const files = await readHistoryFiles(tx, checkpoint.drawingId, checkpoint.fileIds);
    return fromPersistedScene(checkpoint.scene, files);
  }

  async createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await snapshotCurrent(tx, drawingId, "manual", label ?? null);
    if (!checkpoint) {
      await tx.done.catch(() => undefined);
      throw new Error(`Drawing ${drawingId} does not exist`);
    }
    await tx.done;
    return {
      id: checkpoint.id,
      drawingId: checkpoint.drawingId,
      createdAt: checkpoint.createdAt,
      updatedAt: checkpoint.updatedAt ?? checkpoint.createdAt,
      kind: checkpoint.kind,
      label: checkpoint.label,
      elementCount: checkpoint.elementCount,
    };
  }

  async restoreCheckpoint(id: CheckpointId): Promise<DrawingId> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (!checkpoint) {
      await tx.done.catch(() => undefined);
      throw new Error("Checkpoint does not exist");
    }
    const drawingId = checkpoint.drawingId;
    // Keep the current state reachable before replacing it. Skipped when nothing would be lost.
    const currentScene = await tx.objectStore("scenes").get(drawingId);
    if (currentScene !== undefined && currentScene !== checkpoint.scene) {
      await snapshotCurrent(tx, drawingId, "auto", "Before restore");
    }

    const restoredFiles = await readHistoryFiles(tx, drawingId, checkpoint.fileIds);
    const filesStore = tx.objectStore("files");
    const currentKeys = await filesStore.index("by-drawing").getAllKeys(drawingId);
    // The thumbnail is cleared because it no longer matches. It is regenerated when the drawing is
    // opened.
    const meta = await tx.objectStore("meta").get(drawingId);
    await Promise.all([
      tx.objectStore("scenes").put(checkpoint.scene, drawingId),
      ...currentKeys.map((key) => filesStore.delete(key)),
      ...Object.values(restoredFiles).map((file) =>
        filesStore.put({ drawingId, fileId: file.id, data: file }),
      ),
      meta
        ? tx.objectStore("meta").put({ ...meta, updatedAt: Date.now(), thumbnail: null })
        : Promise.resolve(),
      tx.done,
    ]);
    return drawingId;
  }

  async deleteCheckpoint(id: CheckpointId): Promise<void> {
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const checkpoint = await tx.objectStore("checkpoints").get(id);
    if (checkpoint) {
      await tx.objectStore("checkpoints").delete(id);
      await collectGarbageHistoryFiles(tx, checkpoint.drawingId);
    }
    await tx.done;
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
    // Drawings in the deleted folders go to Recently deleted instead of being destroyed, so a
    // mistaken
    // folder delete is recoverable. Their folderId is kept and `restore` falls back to the root.
    const tx = this.db.transaction(["folders", "meta"], "readwrite");
    const folders = await tx.objectStore("folders").getAll();
    const doomed = descendantIds(folders, id);
    const drawings = (await tx.objectStore("meta").getAll()).filter(
      (meta) => meta.folderId !== null && doomed.has(meta.folderId) && !isTrashed(meta),
    );
    const now = Date.now();
    const operations: Promise<unknown>[] = [tx.done];
    for (const folderId of doomed) operations.push(tx.objectStore("folders").delete(folderId));
    for (const drawing of drawings) {
      operations.push(tx.objectStore("meta").put({ ...drawing, deletedAt: now }));
    }
    await Promise.all(operations);
  }

  /**
   * Reads and rewrites a drawing's metadata in one transaction. Doing both steps together stops a
   * concurrent save from being overwritten by stale data, which used to wipe thumbnails on rename.
   */
  private async updateMeta(
    id: DrawingId,
    change: (existing: DrawingMeta) => DrawingMeta,
  ): Promise<DrawingMeta> {
    const tx = this.db.transaction("meta", "readwrite");
    const existing = await tx.store.get(id);
    if (!existing) {
      await tx.done.catch(() => undefined);
      throw new Error(`Drawing ${id} does not exist`);
    }
    const updated = change(existing);
    await Promise.all([tx.store.put(updated), tx.done]);
    return updated;
  }

  /**
   * Removes drawings with everything attached: scene, images, versions and the images versions use.
   */
  private async deletePermanently(ids: readonly DrawingId[]): Promise<void> {
    if (ids.length === 0) return;
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const filesStore = tx.objectStore("files");
    const checkpointStore = tx.objectStore("checkpoints");
    const historyStore = tx.objectStore("historyFiles");
    const operations: Promise<unknown>[] = [tx.done];
    for (const id of ids) {
      operations.push(tx.objectStore("meta").delete(id), tx.objectStore("scenes").delete(id));
      for (const key of await filesStore.index("by-drawing").getAllKeys(id)) {
        operations.push(filesStore.delete(key));
      }
      for (const key of await checkpointStore.index("by-drawing").getAllKeys(id)) {
        operations.push(checkpointStore.delete(key));
      }
      for (const key of await historyStore.index("by-drawing").getAllKeys(id)) {
        operations.push(historyStore.delete(key));
      }
    }
    await Promise.all(operations);
  }
}

/**
 * Saves the drawing as it is stored right now as a new version, and returns it, or null if the
 * drawing has no scene. Used for manual checkpoints and the Before restore safety snapshot.
 */
async function snapshotCurrent(
  tx: HistoryTx,
  drawingId: DrawingId,
  kind: CheckpointKind,
  label: string | null,
): Promise<StoredCheckpoint | null> {
  const scene = await tx.objectStore("scenes").get(drawingId);
  if (scene === undefined) return null;
  const referenced = referencedInScene(scene);
  const stored = await tx.objectStore("files").index("by-drawing").getAll(drawingId);
  const used = stored.filter((file) => referenced.has(file.fileId)).map((file) => file.data);
  const createdAt = Date.now();
  const checkpoint: StoredCheckpoint = {
    id: newCheckpointId(),
    drawingId,
    createdAt,
    updatedAt: createdAt,
    kind,
    label,
    elementCount: countLiveElements(scene),
    scene,
    fileIds: used.map((file) => file.id),
  };
  await putHistoryFiles(tx, drawingId, used);
  await tx.objectStore("checkpoints").put(checkpoint);
  return checkpoint;
}
