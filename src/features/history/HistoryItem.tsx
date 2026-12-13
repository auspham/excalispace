import { Eye, Flag, History, RotateCcw, Trash2 } from "lucide-react";
import type { CheckpointMeta } from "../../domain/checkpoint";
import { IconButton } from "../../shared/IconButton";
import { formatRelativeTime } from "../../shared/time";
import { checkpointTitle, elementCountText, formatAbsolute } from "./checkpointText";

interface HistoryItemProps {
  checkpoint: CheckpointMeta;
  onPreview: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

/** One saved version in the list: what it is and when, with preview, restore and delete. */
export function HistoryItem({ checkpoint, onPreview, onRestore, onDelete }: HistoryItemProps) {
  const when = formatAbsolute(checkpoint.updatedAt);
  const Icon = checkpoint.kind === "manual" ? Flag : History;

  return (
    <li className="history-item">
      <span className={`history-icon ${checkpoint.kind}`}>
        <Icon size={13} strokeWidth={1.75} />
      </span>
      <button
        type="button"
        className="history-text history-main"
        onClick={onPreview}
        title="Preview this version"
      >
        <span className="history-title">{checkpointTitle(checkpoint)}</span>
        <span className="card-meta" title={when}>
          {formatRelativeTime(checkpoint.updatedAt)} · {elementCountText(checkpoint.elementCount)}
        </span>
      </button>
      <IconButton label={`Preview version from ${when}`} onClick={onPreview}>
        <Eye size={15} strokeWidth={1.75} />
      </IconButton>
      <IconButton label={`Restore version from ${when}`} onClick={onRestore}>
        <RotateCcw size={15} strokeWidth={1.75} />
      </IconButton>
      <IconButton danger label="Delete this version" onClick={onDelete}>
        <Trash2 size={15} strokeWidth={1.75} />
      </IconButton>
    </li>
  );
}
