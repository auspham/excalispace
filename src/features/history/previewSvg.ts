import { exportToSvg, getNonDeletedElements } from "@excalidraw/excalidraw";
import type { CheckpointId } from "../../domain/checkpoint";
import type { Theme } from "../../shared/settingsModel";
import type { LibraryRepository } from "../../storage/LibraryRepository";

/** The colour and filter that make up the SVG's own background. */
export interface Backdrop {
  color: string;
  filter: string | null;
}

/** What loading a preview produced: the drawing, a note that it is empty, or a failure. */
export type PreviewResult =
  | { status: "ready"; svg: SVGSVGElement; backdrop: Backdrop | null }
  | { status: "empty" }
  | { status: "error" };

const PADDING_PX = 32;

/**
 * The background an exported SVG draws for itself. Excalidraw's dark export keeps the background
 * white and inverts the whole SVG with a CSS filter, so both the fill and the filter are needed to
 * draw a matching margin behind a small drawing.
 */
export const backdropOf = (svg: SVGSVGElement): Backdrop | null => {
  const fill = svg.querySelector(":scope > rect")?.getAttribute("fill");
  if (!fill || fill === "none") return null;
  return { color: fill, filter: svg.getAttribute("filter") ?? (svg.style.filter || null) };
};

/** Lets the SVG scale to fit its box instead of keeping the size it was exported at. */
const makeResponsive = (svg: SVGSVGElement): void => {
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
};

/** Renders a saved version as an SVG, which stays crisp at any size. Never throws. */
export async function loadPreview(
  repository: LibraryRepository,
  id: CheckpointId,
  theme: Theme,
): Promise<PreviewResult> {
  try {
    const content = await repository.getCheckpoint(id);
    if (!content) return { status: "error" };
    const elements = getNonDeletedElements(content.elements);
    if (elements.length === 0) return { status: "empty" };
    const svg = await exportToSvg({
      elements,
      appState: {
        ...content.appState,
        exportBackground: true,
        exportWithDarkMode: theme === "dark",
        exportEmbedScene: false,
      },
      files: content.files,
      exportPadding: PADDING_PX,
    });
    makeResponsive(svg);
    return { status: "ready", svg, backdrop: backdropOf(svg) };
  } catch {
    return { status: "error" };
  }
}
