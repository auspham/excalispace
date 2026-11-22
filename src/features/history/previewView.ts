import type { Backdrop, PreviewResult } from "./previewSvg";

/** What the preview stage should show for a given loading result. */
export interface PreviewView {
  state: "loading" | "ready" | "empty" | "error";
  svg: SVGSVGElement | null;
  backdrop: Backdrop | null;
  note: string | null;
}

const NOTES = {
  loading: "Loading preview...",
  empty: "This version is an empty drawing.",
  error: "This version could not be displayed.",
} as const;

/** Turns a loading result (null while still loading) into what to render: the drawing or a note. */
export function describePreview(result: PreviewResult | null): PreviewView {
  if (result === null) return { state: "loading", svg: null, backdrop: null, note: NOTES.loading };
  if (result.status !== "ready") {
    return { state: result.status, svg: null, backdrop: null, note: NOTES[result.status] };
  }
  return { state: "ready", svg: result.svg, backdrop: result.backdrop, note: null };
}
