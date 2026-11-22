import type { CheckpointId, CheckpointMeta } from "../domain/checkpoint";
import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import type { LibraryRepository } from "./LibraryRepository";

type Listener = () => void;

/** A repository whose changes the UI can subscribe to. */
export interface ObservableLibraryRepository extends LibraryRepository {
  subscribe(listener: Listener): () => void;
}

/**
 * Wraps a repository and tells subscribers after every successful write. Reads pass straight
 * through. This keeps the sidebar, home page and history panel current without polling,
 * including when autosave writes in the background.
 */
export class ChangeNotifyingRepository implements ObservableLibraryRepository {
  private readonly listeners = new Set<Listener>();

  constructor(private readonly inner: LibraryRepository) {}

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  list(): Promise<DrawingMeta[]> {
    return this.inner.list();
  }

  listTrashed(): Promise<DrawingMeta[]> {
    return this.inner.listTrashed();
  }

  getCheckpoint(id: CheckpointId): Promise<DrawingContent | null> {
    return this.inner.getCheckpoint(id);
  }

  listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]> {
    return this.inner.listCheckpoints(drawingId);
  }

  get(id: DrawingId): Promise<DrawingContent | null> {
    return this.inner.get(id);
  }

  getMeta(id: DrawingId): Promise<DrawingMeta | null> {
    return this.inner.getMeta(id);
  }

  listFolders(): Promise<FolderMeta[]> {
    return this.inner.listFolders();
  }

  create(
    name?: string,
    content?: DrawingContent,
    folderId?: FolderId | null,
  ): Promise<DrawingMeta> {
    return this.notify(this.inner.create(name, content, folderId));
  }

  saveContent(id: DrawingId, content: DrawingContent, thumbnail?: Blob): Promise<DrawingMeta> {
    return this.notify(this.inner.saveContent(id, content, thumbnail));
  }

  rename(id: DrawingId, name: string): Promise<DrawingMeta> {
    return this.notify(this.inner.rename(id, name));
  }

  moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta> {
    return this.notify(this.inner.moveDrawing(id, folderId));
  }

  setFavorite(id: DrawingId, favorite: boolean): Promise<DrawingMeta> {
    return this.notify(this.inner.setFavorite(id, favorite));
  }

  setThumbnail(id: DrawingId, thumbnail: Blob): Promise<DrawingMeta> {
    return this.notify(this.inner.setThumbnail(id, thumbnail));
  }

  trash(id: DrawingId): Promise<DrawingMeta> {
    return this.notify(this.inner.trash(id));
  }

  restore(id: DrawingId): Promise<DrawingMeta> {
    return this.notify(this.inner.restore(id));
  }

  purgeTrashedBefore(timestamp: number): Promise<number> {
    return this.notify(this.inner.purgeTrashedBefore(timestamp));
  }

  createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta> {
    return this.notify(this.inner.createCheckpoint(drawingId, label));
  }

  restoreCheckpoint(id: CheckpointId): Promise<DrawingId> {
    return this.notify(this.inner.restoreCheckpoint(id));
  }

  deleteCheckpoint(id: CheckpointId): Promise<void> {
    return this.notify(this.inner.deleteCheckpoint(id));
  }

  duplicate(id: DrawingId): Promise<DrawingMeta> {
    return this.notify(this.inner.duplicate(id));
  }

  delete(id: DrawingId): Promise<void> {
    return this.notify(this.inner.delete(id));
  }

  createFolder(name: string, parentId: FolderId | null): Promise<FolderMeta> {
    return this.notify(this.inner.createFolder(name, parentId));
  }

  renameFolder(id: FolderId, name: string): Promise<FolderMeta> {
    return this.notify(this.inner.renameFolder(id, name));
  }

  moveFolder(id: FolderId, parentId: FolderId | null): Promise<FolderMeta> {
    return this.notify(this.inner.moveFolder(id, parentId));
  }

  deleteFolder(id: FolderId): Promise<void> {
    return this.notify(this.inner.deleteFolder(id));
  }

  /** Tells subscribers that data changed behind this repository's back, such as a sync. */
  notifyChanged(): void {
    for (const listener of this.listeners) listener();
  }

  /** Runs the write, then notifies. A failed write rejects without notifying. */
  private async notify<T>(operation: Promise<T>): Promise<T> {
    const result = await operation;
    for (const listener of this.listeners) listener();
    return result;
  }
}
