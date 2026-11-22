import { Eye, Flag, History, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { CheckpointMeta } from "../../domain/checkpoint";
import type { DrawingId } from "../../domain/drawing";
import { formatRelativeTime } from "../../shared/time";
import { useRepository } from "../../storage/RepositoryContext";
import { CheckpointPreview } from "./CheckpointPreview";
import type { SaveController } from "./SaveController";

interface HistoryPanelProps {
  drawingId: DrawingId;
  controller: SaveController;
  onRestored: () => void;
  onClose: () => void;
}

const formatAbsolute = (timestamp: number): string =>
  new Date(timestamp).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/**
 * Side panel listing a drawing's saved versions, with a field to save a named checkpoint. A version
 * can be previewed, restored or deleted. It refreshes when storage changes, so new automatic
 * versions appear while you draw.
 */
export function HistoryPanel({ drawingId, controller, onRestored, onClose }: HistoryPanelProps) {
  const repository = useRepository();
  const [checkpoints, setCheckpoints] = useState<CheckpointMeta[] | null>(null);
  const [label, setLabel] = useState("");
  const [previewId, setPreviewId] = useState<CheckpointMeta["id"] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void repository.listCheckpoints(drawingId).then((list) => {
        if (!cancelled) setCheckpoints(list);
      });
    load();
    const unsubscribe = repository.subscribe(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repository, drawingId]);

  const saveCheckpoint = async () => {
    await controller.flush();
    await repository.createCheckpoint(drawingId, label.trim() || undefined);
    setLabel("");
  };

  const restore = async (checkpoint: CheckpointMeta) => {
    const message = "Restore this version? Your current version is kept in history.";
    if (!window.confirm(message)) return;
    await controller.flush();
    await repository.restoreCheckpoint(checkpoint.id);
    setPreviewId(null);
    // Excalidraw does not watch storage, so ask the editor to reload with the restored drawing.
    onRestored();
  };

  const previewIndex = checkpoints?.findIndex((checkpoint) => checkpoint.id === previewId) ?? -1;

  return (
    <aside className="history-panel" aria-label="Version history">
      <header className="history-header">
        <h2>
          <History size={15} strokeWidth={1.75} /> Version history
        </h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close history">
          <X size={16} strokeWidth={1.75} />
        </button>
      </header>

      <form
        className="history-save"
        onSubmit={(event) => {
          event.preventDefault();
          void saveCheckpoint();
        }}
      >
        <input
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Name this version (optional)"
          aria-label="Checkpoint name"
        />
        <button type="submit" className="button primary">
          Save
        </button>
      </form>

      <ul className="history-list">
        {checkpoints === null && <li className="history-empty">Loading...</li>}
        {checkpoints?.length === 0 && (
          <li className="history-empty">
            No versions yet. Versions are saved automatically while you work.
          </li>
        )}
        {checkpoints?.map((checkpoint) => (
          <li key={checkpoint.id} className="history-item">
            <span className={`history-icon ${checkpoint.kind}`}>
              {checkpoint.kind === "manual" ? (
                <Flag size={13} strokeWidth={1.75} />
              ) : (
                <History size={13} strokeWidth={1.75} />
              )}
            </span>
            <button
              type="button"
              className="history-text history-main"
              onClick={() => setPreviewId(checkpoint.id)}
              title="Preview this version"
            >
              <span className="history-title">
                {checkpoint.label ?? (checkpoint.kind === "manual" ? "Checkpoint" : "Autosave")}
              </span>
              <span className="card-meta" title={formatAbsolute(checkpoint.updatedAt)}>
                {formatRelativeTime(checkpoint.updatedAt)} · {checkpoint.elementCount}{" "}
                {checkpoint.elementCount === 1 ? "element" : "elements"}
              </span>
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => setPreviewId(checkpoint.id)}
              aria-label={`Preview version from ${formatAbsolute(checkpoint.updatedAt)}`}
              title="Preview"
            >
              <Eye size={15} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => void restore(checkpoint)}
              aria-label={`Restore version from ${formatAbsolute(checkpoint.updatedAt)}`}
              title="Restore this version"
            >
              <RotateCcw size={15} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="icon-button danger"
              onClick={() => void repository.deleteCheckpoint(checkpoint.id)}
              aria-label="Delete this version"
              title="Delete this version"
            >
              <Trash2 size={15} strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ul>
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
