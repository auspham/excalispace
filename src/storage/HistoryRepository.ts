import type { CheckpointId, CheckpointMeta } from "../domain/checkpoint";
import type { DrawingId } from "../domain/drawing";

export interface HistoryRepository {
  listCheckpoints(drawingId: DrawingId): Promise<CheckpointMeta[]>;
  createCheckpoint(drawingId: DrawingId, label?: string): Promise<CheckpointMeta>;
  restoreCheckpoint(id: CheckpointId): Promise<DrawingId>;
  deleteCheckpoint(id: CheckpointId): Promise<void>;
}
