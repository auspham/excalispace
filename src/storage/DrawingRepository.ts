import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { FolderId } from "../domain/folder";

export interface DrawingRepository {
  list(): Promise<DrawingMeta[]>;
  get(id: DrawingId): Promise<DrawingContent | null>;
  getMeta(id: DrawingId): Promise<DrawingMeta | null>;
  create(name?: string, content?: DrawingContent, folderId?: FolderId | null): Promise<DrawingMeta>;
  saveContent(id: DrawingId, content: DrawingContent, thumbnail?: Blob): Promise<DrawingMeta>;
  rename(id: DrawingId, name: string): Promise<DrawingMeta>;
  moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta>;
  duplicate(id: DrawingId): Promise<DrawingMeta>;
  delete(id: DrawingId): Promise<void>;
}
