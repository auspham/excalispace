import type { CheckpointId, CheckpointMeta } from "../domain/checkpoint";
import type { DrawingContent, DrawingId } from "../domain/drawing";

export interface HistoryRepository {
  listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]>;
  createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta>;
  getCheckpoint(id: CheckpointId): Promise<DrawingContent | null>;
  restoreCheckpoint(id: CheckpointId): Promise<DrawingId>;
  deleteCheckpoint(id: CheckpointId): Promise<void>;
}
