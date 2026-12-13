import type { CheckpointId, CheckpointMeta } from "../../domain/checkpoint";
import type { DrawingContent, DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import type { LibraryRepository } from "../LibraryRepository";
import type { LibraryDatabase } from "./db";
import { DrawingStore } from "./DrawingStore";
import { FolderStore } from "./FolderStore";
import { HistoryStore } from "./HistoryStore";
import { saveDrawingContent } from "./saveContent";
import { TrashStore } from "./TrashStore";

/**
 * Stores the whole library in the browser's IndexedDB. It only forwards to four stores, each with
 * one job, so it is the one place to see the full surface and no place to look for logic. Work that
 * touches several stores runs in a single transaction, so a drawing, its images and its history
 * never get out of step.
 */
export class LocalDrawingRepository implements LibraryRepository {
  private readonly drawings: DrawingStore;
  private readonly trashed: TrashStore;
  private readonly folders: FolderStore;
  private readonly history: HistoryStore;

  constructor(private readonly db: LibraryDatabase) {
    this.drawings = new DrawingStore(db);
    this.trashed = new TrashStore(db);
    this.folders = new FolderStore(db);
    this.history = new HistoryStore(db);
  }

  list = (): Promise<DrawingMeta[]> => this.drawings.list();
  getMeta = (id: DrawingId): Promise<DrawingMeta | null> => this.drawings.getMeta(id);
  get = (id: DrawingId): Promise<DrawingContent | null> => this.drawings.get(id);
  create = (name?: string, content?: DrawingContent, folderId?: FolderId | null) =>
    this.drawings.create(name, content, folderId);
  rename = (id: DrawingId, name: string) => this.drawings.rename(id, name);
  setFavorite = (id: DrawingId, favorite: boolean) => this.drawings.setFavorite(id, favorite);
  setThumbnail = (id: DrawingId, thumbnail: Blob) => this.drawings.setThumbnail(id, thumbnail);
  moveDrawing = (id: DrawingId, folderId: FolderId | null) =>
    this.drawings.moveDrawing(id, folderId);
  duplicate = (id: DrawingId) => this.drawings.duplicate(id);

  saveContent = (id: DrawingId, content: DrawingContent, thumbnail?: Blob) =>
    saveDrawingContent(this.db, id, content, thumbnail);

  listTrashed = (): Promise<DrawingMeta[]> => this.trashed.listTrashed();
  trash = (id: DrawingId) => this.trashed.trash(id);
  restore = (id: DrawingId) => this.trashed.restore(id);
  delete = (id: DrawingId): Promise<void> => this.trashed.delete(id);
  purgeTrashedBefore = (timestamp: number) => this.trashed.purgeTrashedBefore(timestamp);

  listFolders = (): Promise<FolderMeta[]> => this.folders.listFolders();
  createFolder = (name: string, parentId: FolderId | null) =>
    this.folders.createFolder(name, parentId);
  renameFolder = (id: FolderId, name: string) => this.folders.renameFolder(id, name);
  moveFolder = (id: FolderId, parentId: FolderId | null) => this.folders.moveFolder(id, parentId);
  deleteFolder = (id: FolderId): Promise<void> => this.folders.deleteFolder(id);

  listCheckpoints = (drawingId: DrawingId): Promise<CheckpointMeta[]> =>
    this.history.listCheckpoints(drawingId);
  getCheckpoint = (id: CheckpointId): Promise<DrawingContent | null> =>
    this.history.getCheckpoint(id);
  createCheckpoint = (drawingId: DrawingId, label?: string) =>
    this.history.createCheckpoint(drawingId, label);
  restoreCheckpoint = (id: CheckpointId) => this.history.restoreCheckpoint(id);
  deleteCheckpoint = (id: CheckpointId): Promise<void> => this.history.deleteCheckpoint(id);
}
