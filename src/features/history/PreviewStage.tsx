import { useEffect, useRef } from "react";
import type { CheckpointId } from "../../domain/checkpoint";
import type { Theme } from "../../shared/settingsModel";
import type { Backdrop } from "./previewSvg";
import { describePreview } from "./previewView";
import { usePreview } from "./usePreview";

/** Puts the rendered SVG into the stage, which React does not manage the inside of. */
function PreviewCanvas({ svg }: { svg: SVGSVGElement }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.replaceChildren(svg), [svg]);
  return <div ref={ref} className="preview-canvas" />;
}

/** A layer behind the drawing that carries its background, so the margin around it matches. */
function PreviewBackdrop({ backdrop }: { backdrop: Backdrop }) {
  return (
    <div
      className="preview-backdrop"
      style={{ background: backdrop.color, filter: backdrop.filter ?? undefined }}
    />
  );
}

/**
 * Shows one version as an SVG, which stays crisp at any size. The parent keys it by version id, so
 * each version starts from a fresh loading state.
 */
export function PreviewStage({
  checkpointId,
  theme,
}: {
  checkpointId: CheckpointId;
  theme: Theme;
}) {
  const view = describePreview(usePreview(checkpointId, theme));

  return (
    <div className="preview-stage" data-state={view.state}>
      {view.backdrop && <PreviewBackdrop backdrop={view.backdrop} />}
      {view.svg && <PreviewCanvas svg={view.svg} />}
      {view.note && <p className="preview-note">{view.note}</p>}
    </div>
  );
}
