import type { CheckpointMeta } from "../../domain/checkpoint";
import { HistoryItem } from "./HistoryItem";

interface HistoryListProps {
  checkpoints: readonly CheckpointMeta[] | null;
  onPreview: (checkpoint: CheckpointMeta) => void;
  onRestore: (checkpoint: CheckpointMeta) => void;
  onDelete: (checkpoint: CheckpointMeta) => void;
}

/** The saved versions, newest first, with a note while loading or when there are none. */
export function HistoryList({ checkpoints, onPreview, onRestore, onDelete }: HistoryListProps) {
  if (checkpoints === null) {
    return (
      <ul className="history-list">
        <li className="history-empty">Loading...</li>
      </ul>
    );
  }
  return (
    <ul className="history-list">
      {checkpoints.length === 0 && (
        <li className="history-empty">
          No versions yet. Versions are saved automatically while you work.
        </li>
      )}
      {checkpoints.map((checkpoint) => (
        <HistoryItem
          key={checkpoint.id}
          checkpoint={checkpoint}
          onPreview={() => onPreview(checkpoint)}
          onRestore={() => onRestore(checkpoint)}
          onDelete={() => onDelete(checkpoint)}
        />
      ))}
    </ul>
  );
}
