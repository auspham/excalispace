import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import type { LibraryRepository } from "./LibraryRepository";

type Listener = () => void;

export interface ObservableLibraryRepository extends LibraryRepository {
  subscribe(listener: Listener): () => void;
}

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

  private async notify<T>(operation: Promise<T>): Promise<T> {
    const result = await operation;
    for (const listener of this.listeners) listener();
    return result;
  }
}
