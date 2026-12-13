import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { FolderId } from "../domain/folder";

/**
 * Reads and writes drawings. A drawing moves through a lifecycle: active, then trashed (kept for
 * a while and restorable), then deleted for good.
 */
export interface DrawingRepository {
  /** Active drawings, most recently edited first. Trashed drawings are not included. */
  list(): Promise<DrawingMeta[]>;
  /** Trashed drawings, most recently deleted first. */
  listTrashed(): Promise<DrawingMeta[]>;
  get(id: DrawingId): Promise<DrawingContent | null>;
  /** Metadata for any drawing, including trashed ones, or null if it does not exist. */
  getMeta(id: DrawingId): Promise<DrawingMeta | null>;
  /** Creates a drawing, optionally with starting content and inside a folder. */
  create(name?: string, content?: DrawingContent, folderId?: FolderId | null): Promise<DrawingMeta>;
  /**
   * Writes the canvas, bumps `updatedAt`, keeps the stored images in step with what the scene
   * uses, and brings the current automatic version up to date. Keeps the existing thumbnail unless
   * a new one is given.
   */
  saveContent(id: DrawingId, content: DrawingContent, thumbnail?: Blob): Promise<DrawingMeta>;
  rename(id: DrawingId, name: string): Promise<DrawingMeta>;
  /** Moves a drawing into a folder (null for the root). Does not count as an edit. */
  moveDrawing(id: DrawingId, folderId: FolderId | null): Promise<DrawingMeta>;
  setFavorite(id: DrawingId, favorite: boolean): Promise<DrawingMeta>;
  /** Stores a preview image without bumping `updatedAt`, since it is not an edit. */
  setThumbnail(id: DrawingId, thumbnail: Blob): Promise<DrawingMeta>;
  /** Copies a drawing into the same folder under a new name. History is not copied. */
  duplicate(id: DrawingId): Promise<DrawingMeta>;
  /** Moves a drawing to Recently deleted. Its content and history are kept. */
  trash(id: DrawingId): Promise<DrawingMeta>;
  /** Brings a drawing back from the trash, into the root if its folder no longer exists. */
  restore(id: DrawingId): Promise<DrawingMeta>;
  /** Permanently removes a drawing with its images and history. This cannot be undone. */
  delete(id: DrawingId): Promise<void>;
  /** Permanently removes drawings trashed before `timestamp`. Returns how many. */
  purgeTrashedBefore(timestamp: number): Promise<number>;
}
