import { exportToSvg, getNonDeletedElements } from "@excalidraw/excalidraw";
import { ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CheckpointId, CheckpointMeta } from "../../domain/checkpoint";
import { useSettings } from "../../shared/settings";
import type { Theme } from "../../shared/settingsModel";
import { formatRelativeTime } from "../../shared/time";
import { useRepository } from "../../storage/RepositoryContext";

/** Where a preview is in its life: still rendering, shown, an empty version, or failed. */
type StageState = "loading" | "ready" | "empty" | "error";

const formatAbsolute = (timestamp: number): string =>
  new Date(timestamp).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });

const titleOf = (checkpoint: CheckpointMeta): string =>
  checkpoint.label ?? (checkpoint.kind === "manual" ? "Checkpoint" : "Autosave");

/**
 * Renders one version as an SVG, which stays crisp at any size. The parent keys it by version id,
 * so each version starts from a fresh loading state.
 */
function PreviewStage({ checkpointId, theme }: { checkpointId: CheckpointId; theme: Theme }) {
  const repository = useRepository();
  const stageRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<StageState>("loading");
  const [backdrop, setBackdrop] = useState<{ color: string; filter: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const content = await repository.getCheckpoint(checkpointId);
        if (cancelled) return;
        if (!content) return setState("error");
        const elements = getNonDeletedElements(content.elements);
        if (elements.length === 0) return setState("empty");
        const svg = await exportToSvg({
          elements,
          appState: {
            ...content.appState,
            exportBackground: true,
            exportWithDarkMode: theme === "dark",
            exportEmbedScene: false,
          },
          files: content.files,
          exportPadding: 32,
        });
        if (cancelled) return;
        // Drop the fixed size so the SVG scales to fit its box.
        svg.removeAttribute("width");
        svg.removeAttribute("height");
        svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
        // Excalidraw's dark export keeps the SVG background white and inverts the whole SVG with a
        // CSS
        // filter. Copy the fill and the filter onto a layer behind it, so the margin around a small
        // drawing matches in every theme.
        const fill = svg.querySelector(":scope > rect")?.getAttribute("fill");
        const filter = svg.getAttribute("filter") ?? (svg.style.filter || null);
        stageRef.current?.replaceChildren(svg);
        setBackdrop(fill && fill !== "none" ? { color: fill, filter } : null);
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repository, checkpointId, theme]);

  return (
    <div className="preview-stage" data-state={state}>
      {backdrop && (
        <div
          className="preview-backdrop"
          style={{ background: backdrop.color, filter: backdrop.filter ?? undefined }}
        />
      )}
      <div ref={stageRef} className="preview-canvas" />
      {state === "loading" && <p className="preview-note">Loading preview...</p>}
      {state === "empty" && <p className="preview-note">This version is an empty drawing.</p>}
      {state === "error" && <p className="preview-note">This version could not be displayed.</p>}
    </div>
  );
}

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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const checkpoint = checkpoints[index];
  const hasOlder = index < checkpoints.length - 1;
  const hasNewer = index > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    // Arrow keys are handled on the window, not on the dialog. After a navigation button becomes
    // disabled, focus leaves the dialog and dialog-level key handlers stop firing.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "ArrowLeft" && hasOlder) onNavigate(index + 1);
      if (event.key === "ArrowRight" && hasNewer) onNavigate(index - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, hasOlder, hasNewer, onNavigate]);

  if (!checkpoint) return null;

  return (
    <dialog
      ref={dialogRef}
      className="dialog wide"
      aria-labelledby="preview-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-panel preview-panel">
        <header className="dialog-header">
          <div className="preview-heading">
            <h2 id="preview-title">{titleOf(checkpoint)}</h2>
            <span className="muted">
              {formatAbsolute(checkpoint.updatedAt)} ({formatRelativeTime(checkpoint.updatedAt)}) ·{" "}
              {checkpoint.elementCount} {checkpoint.elementCount === 1 ? "element" : "elements"}
            </span>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close preview"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </header>

        <PreviewStage key={checkpoint.id} checkpointId={checkpoint.id} theme={canvasTheme} />

        <footer className="preview-footer">
          <div className="preview-nav">
            <button
              type="button"
              className="button"
              onClick={() => onNavigate(index + 1)}
              disabled={!hasOlder}
              aria-label="Older version"
            >
              <ChevronLeft size={16} strokeWidth={1.75} /> Older
            </button>
            <span className="muted preview-position">
              Version {checkpoints.length - index} of {checkpoints.length}
            </span>
            <button
              type="button"
              className="button"
              onClick={() => onNavigate(index - 1)}
              disabled={!hasNewer}
              aria-label="Newer version"
            >
              Newer <ChevronRight size={16} strokeWidth={1.75} />
            </button>
          </div>
          <button type="button" className="button primary" onClick={() => onRestore(checkpoint)}>
            <RotateCcw size={15} strokeWidth={1.75} /> Restore this version
          </button>
        </footer>
      </div>
    </dialog>
  );
}
