import type { CheckpointId, CheckpointMeta } from "../domain/checkpoint";
import type { DrawingContent, DrawingId } from "../domain/drawing";

/** Reads and writes the saved versions of drawings. */
export interface HistoryRepository {
  /** Versions of a drawing, newest first. */
  listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]>;
  /** Saves a named manual version of the drawing as it is stored now. */
  createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta>;
  /** The content of a version, for previewing it without touching the drawing. */
  getCheckpoint(id: CheckpointId): Promise<DrawingContent | null>;
  /**
   * Replaces the drawing with a version. The current state is saved first as `Before restore`, so
   * a restore can itself be undone.
   */
  restoreCheckpoint(id: CheckpointId): Promise<DrawingId>;
  deleteCheckpoint(id: CheckpointId): Promise<void>;
}
