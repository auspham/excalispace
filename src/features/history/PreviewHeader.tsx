import { X } from "lucide-react";
import type { CheckpointMeta } from "../../domain/checkpoint";
import { IconButton } from "../../shared/IconButton";
import { formatRelativeTime } from "../../shared/time";
import { checkpointTitle, elementCountText, formatAbsolute } from "./checkpointText";

/** The preview dialog's heading: the version's name, when it was saved and how big it is. */
export function PreviewHeader({
  checkpoint,
  onClose,
}: {
  checkpoint: CheckpointMeta;
  onClose: () => void;
}) {
  const when = `${formatAbsolute(checkpoint.updatedAt, "long")} (${formatRelativeTime(checkpoint.updatedAt)})`;

  return (
    <header className="dialog-header">
      <div className="preview-heading">
        <h2 id="preview-title">{checkpointTitle(checkpoint)}</h2>
        <span className="muted">
          {when} · {elementCountText(checkpoint.elementCount)}
        </span>
      </div>
      <IconButton label="Close preview" onClick={onClose}>
        <X size={17} strokeWidth={1.75} />
      </IconButton>
    </header>
  );
}
