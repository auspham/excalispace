import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { FolderId } from "../domain/folder";

export interface DrawingRepository {
  list(): Promise<DrawingMeta[]>;
  listTrashed(): Promise<DrawingMeta[]>;
  get(id: DrawingId): Promise<DrawingContent | null>;
  getMeta(id: DrawingId): Promise<DrawingMeta | null>;
  create(name?: string, content?: DrawingContent, folderId?: FolderId | null): Promise<DrawingMeta>;
  saveContent(id: DrawingId, content: DrawingContent, thumbnail?: Blob): Promise<DrawingMeta>;
  rename(id: DrawingId, name: string): Promise<DrawingMeta>;
  moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta>;
  setFavorite(id: DrawingId, favorite: boolean): Promise<DrawingMeta>;
  setThumbnail(id: DrawingId, thumbnail: Blob): Promise<DrawingMeta>;
  duplicate(id: DrawingId): Promise<DrawingMeta>;
  trash(id: DrawingId): Promise<DrawingMeta>;
  restore(id: DrawingId): Promise<DrawingMeta>;
  delete(id: DrawingId): Promise<void>;
  purgeTrashedBefore(timestamp: number): Promise<number>;
}
