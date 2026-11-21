import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { DrawingId } from "./drawing";

export type CheckpointId = string & { readonly __brand: "CheckpointId" };

export const newCheckpointId = (): CheckpointId => crypto.randomUUID() as CheckpointId;

export type CheckpointKind = "auto" | "manual";

export interface CheckpointMeta {
  id: CheckpointId;
  drawingId: DrawingId;
  createdAt: number;
  updatedAt: number;
  kind: CheckpointKind;
  label: string | null;
  elementCount: number;
}

export interface StoredCheckpoint extends Omit<CheckpointMeta, "updatedAt"> {
  updatedAt?: number;
  scene: string;
  files: BinaryFileData[];
}
