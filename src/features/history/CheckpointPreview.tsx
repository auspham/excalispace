import type { CheckpointMeta } from "../../domain/checkpoint";
import { useSettings } from "../../shared/settings";
import { useModalDialog } from "../../shared/useModalDialog";
import { PreviewFooter } from "./PreviewFooter";
import { PreviewHeader } from "./PreviewHeader";
import { PreviewStage } from "./PreviewStage";
import { usePreviewKeys } from "./usePreviewKeys";

interface CheckpointPreviewProps {
  checkpoints: readonly CheckpointMeta[];
  index: number;
  onNavigate: (index: number) => void;
  onRestore: (checkpoint: CheckpointMeta) => void;
  onClose: () => void;
}

/**
 * Modal viewer for a version, with older and newer navigation (buttons or arrow keys) and a restore
 * button. Opened from the history panel.
 */
export function CheckpointPreview({
  checkpoints,
  index,
  onNavigate,
  onRestore,
  onClose,
}: CheckpointPreviewProps) {
  const { canvasTheme } = useSettings();
  const dialogRef = useModalDialog(true);
  usePreviewKeys(index, checkpoints.length, onNavigate);
  const checkpoint = checkpoints[index];
  if (!checkpoint) return null;

  return (
    <dialog
      ref={dialogRef}
      className="dialog wide"
      aria-labelledby="preview-title"
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
    >
      <div className="dialog-panel preview-panel">
        <PreviewHeader checkpoint={checkpoint} onClose={onClose} />
        <PreviewStage key={checkpoint.id} checkpointId={checkpoint.id} theme={canvasTheme} />
        <PreviewFooter
          index={index}
          count={checkpoints.length}
          onNavigate={onNavigate}
          onRestore={() => onRestore(checkpoint)}
        />
      </div>
    </dialog>
  );
}
