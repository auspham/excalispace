import { History, X } from "lucide-react";
import { useState } from "react";
import type { CheckpointId } from "../../domain/checkpoint";
import type { DrawingId } from "../../domain/drawing";
import { IconButton } from "../../shared/IconButton";
import { useRepository } from "../../storage/RepositoryContext";
import { CheckpointPreview } from "./CheckpointPreview";
import { HistoryList } from "./HistoryList";
import { SaveCheckpointForm } from "./SaveCheckpointForm";
import { useCheckpoints } from "./useCheckpoints";
import { useRestoreCheckpoint } from "./useRestoreCheckpoint";

interface HistoryPanelProps {
  drawingId: DrawingId;
  flush: () => Promise<void>;
  onRestored: () => void;
  onClose: () => void;
}

/**
 * Side panel listing a drawing's saved versions, with a field to save a named checkpoint. A version
 * can be previewed, restored or deleted. `flush` saves pending edits before a version is taken or
 * restored.
 */
export function HistoryPanel({ drawingId, flush, onRestored, onClose }: HistoryPanelProps) {
  const repository = useRepository();
  const checkpoints = useCheckpoints(drawingId);
  const [previewId, setPreviewId] = useState<CheckpointId | null>(null);
  const restore = useRestoreCheckpoint(flush, () => {
    setPreviewId(null);
    onRestored();
  });
  const previewIndex = checkpoints?.findIndex((checkpoint) => checkpoint.id === previewId) ?? -1;

  return (
    <aside className="history-panel" aria-label="Version history">
      <header className="history-header">
        <h2>
          <History size={15} strokeWidth={1.75} /> Version history
        </h2>
        <IconButton label="Close history" onClick={onClose}>
          <X size={16} strokeWidth={1.75} />
        </IconButton>
      </header>
      <SaveCheckpointForm drawingId={drawingId} flush={flush} />
      <HistoryList
        checkpoints={checkpoints}
        onPreview={(checkpoint) => setPreviewId(checkpoint.id)}
        onRestore={(checkpoint) => void restore(checkpoint)}
        onDelete={(checkpoint) => void repository.deleteCheckpoint(checkpoint.id)}
      />
      {checkpoints && previewIndex >= 0 && (
        <CheckpointPreview
          checkpoints={checkpoints}
          index={previewIndex}
          onNavigate={(next) => setPreviewId(checkpoints[next]?.id ?? null)}
          onRestore={(checkpoint) => void restore(checkpoint)}
          onClose={() => setPreviewId(null)}
        />
      )}
    </aside>
  );
}
