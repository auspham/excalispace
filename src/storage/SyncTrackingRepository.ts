import type { CheckpointId, CheckpointMeta } from "../domain/checkpoint";
import { type DrawingContent, type DrawingId, type DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import { descendantIds } from "../domain/folderTree";
import type { LibraryRepository } from "./LibraryRepository";
import type { SyncStateStore } from "./local/SyncStateStore";
import type { SyncTrigger } from "./SyncTrigger";
import { syncKey } from "./syncRecords";

const drawingKey = (id: string) => syncKey("drawing", id);
const folderKey = (id: string) => syncKey("folder", id);

/**
 * Wraps a repository and records what changed, so the sync engine knows what to upload. It only
 * records and forwards, and never changes what the wrapped repository does. Reads pass through.
 */
export class SyncTrackingRepository implements LibraryRepository {
  constructor(
    private readonly inner: LibraryRepository,
    private readonly state: SyncStateStore,
    private readonly trigger: SyncTrigger,
  ) {}

  list = () => this.inner.list();
  listTrashed = () => this.inner.listTrashed();
  get = (id: DrawingId) => this.inner.get(id);
  getMeta = (id: DrawingId) => this.inner.getMeta(id);
  listFolders = () => this.inner.listFolders();
  listCheckpoints = (id: DrawingId) => this.inner.listCheckpoints(id);
  getCheckpoint = (id: CheckpointId) => this.inner.getCheckpoint(id);
  setThumbnail = (id: DrawingId, thumbnail: Blob) => this.inner.setThumbnail(id, thumbnail);
  createCheckpoint = (id: DrawingId, label?: string): Promise<CheckpointMeta> =>
    this.inner.createCheckpoint(id, label);
  deleteCheckpoint = (id: CheckpointId) => this.inner.deleteCheckpoint(id);

  create = async (name?: string, content?: DrawingContent, folderId?: FolderId | null) =>
    this.changed(await this.inner.create(name, content, folderId), true);
  saveContent = async (id: DrawingId, content: DrawingContent, thumbnail?: Blob) =>
    this.changed(await this.inner.saveContent(id, content, thumbnail), true);
  duplicate = async (id: DrawingId) => this.changed(await this.inner.duplicate(id), true);
  rename = async (id: DrawingId, name: string) => this.changed(await this.inner.rename(id, name));
  moveDrawing = async (id: DrawingId, folderId: FolderId | null) =>
    this.changed(await this.inner.moveDrawing(id, folderId));
  setFavorite = async (id: DrawingId, favorite: boolean) =>
    this.changed(await this.inner.setFavorite(id, favorite));
  trash = async (id: DrawingId) => this.changed(await this.inner.trash(id));
  restore = async (id: DrawingId) => this.changed(await this.inner.restore(id));

  restoreCheckpoint = async (id: CheckpointId): Promise<DrawingId> => {
    const drawingId = await this.inner.restoreCheckpoint(id);
    await this.record([{ key: drawingKey(drawingId), scene: true }]);
    return drawingId;
  };

  delete = async (id: DrawingId): Promise<void> => {
    await this.inner.delete(id);
    await this.record([{ key: drawingKey(id), removed: true }]);
  };

  purgeTrashedBefore = async (timestamp: number): Promise<number> => {
    const expired = (await this.inner.listTrashed()).filter((m) => (m.deletedAt ?? 0) < timestamp);
    const count = await this.inner.purgeTrashedBefore(timestamp);
    await this.record(expired.map((meta) => ({ key: drawingKey(meta.id), removed: true })));
    return count;
  };

  createFolder = async (name: string, parentId: FolderId | null) =>
    this.folderChanged(await this.inner.createFolder(name, parentId));
  renameFolder = async (id: FolderId, name: string) =>
    this.folderChanged(await this.inner.renameFolder(id, name));
  moveFolder = async (id: FolderId, parentId: FolderId | null) =>
    this.folderChanged(await this.inner.moveFolder(id, parentId));

  deleteFolder = async (id: FolderId): Promise<void> => {
    const doomed = descendantIds(await this.inner.listFolders(), id);
    const inside = (await this.inner.list()).filter((m) => m.folderId && doomed.has(m.folderId));
    await this.inner.deleteFolder(id);
    await this.record([
      ...[...doomed].map((folderId) => ({ key: folderKey(folderId), removed: true })),
      ...inside.map((meta) => ({ key: drawingKey(meta.id) })),
    ]);
  };

  private async changed(meta: DrawingMeta, scene = false): Promise<DrawingMeta> {
    await this.record([{ key: drawingKey(meta.id), scene }]);
    return meta;
  }

  private async folderChanged(folder: FolderMeta): Promise<FolderMeta> {
    await this.record([{ key: folderKey(folder.id) }]);
    return folder;
  }

  private async record(changes: Parameters<SyncStateStore["record"]>[0]): Promise<void> {
    await this.state.record(changes);
    this.trigger.fire();
  }
}
