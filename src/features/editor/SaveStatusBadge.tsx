import { SaveStatus } from "../../domain/drawing";

const LABELS: Record<SaveStatus, string> = {
  [SaveStatus.Saved]: "Saved",
  [SaveStatus.Dirty]: "Unsaved changes",
  [SaveStatus.Saving]: "Saving...",
  [SaveStatus.Error]: "Save failed",
};

interface SaveStatusBadgeProps {
  status: SaveStatus;
  onRetry: () => void;
}

/**
 * A small pill showing whether the drawing is saved, with a retry button after a failed write.
 */
export function SaveStatusBadge({ status, onRetry }: SaveStatusBadgeProps) {
  return (
    <div className={`save-status save-status-${status}`} role="status" aria-live="polite">
      <span className="save-status-dot" />
      {LABELS[status]}
      {status === SaveStatus.Error && (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
