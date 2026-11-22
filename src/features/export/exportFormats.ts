import {
  exportToBlob,
  exportToSvg,
  getNonDeletedElements,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { slideFrames } from "../../domain/frames";
import { pngsToPdf } from "./pdf";

/** The scene to export, read from the live editor so unsaved changes are included. */
export interface ExportSource {
  name: string;
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
}

/**
 * PDF pages are rendered at twice the pixel size and scaled back down, so they stay sharp when
 * zoomed.
 */
const PDF_PIXEL_RATIO = 2;

/** Blank margin around an exported drawing, in pixels. */
const EXPORT_PADDING = 24;

/**
 * Exports always use a light background and the normal theme, whatever the canvas theme, so files
 * look the same everywhere. `embedScene` stores the drawing inside PNG and SVG files so they can be
 * imported again as editable drawings.
 */
const lightState = (appState: Partial<AppState>, embedScene: boolean): Partial<AppState> => ({
  ...appState,
  exportBackground: true,
  exportWithDarkMode: false,
  exportEmbedScene: embedScene,
});

/** The elements that have not been deleted, which are the ones that get exported. */
type Live = ReturnType<typeof getNonDeletedElements>;

/** A PNG of the whole drawing, with the scene embedded so it can be imported again. */
export const renderPng = (live: Live, source: ExportSource): Promise<Blob> =>
  exportToBlob({
    elements: live,
    appState: lightState(source.appState, true),
    files: source.files,
    exportPadding: EXPORT_PADDING,
    mimeType: "image/png",
  });

/** An SVG of the whole drawing, with the scene embedded so it can be imported again. */
export const renderSvg = async (live: Live, source: ExportSource): Promise<Blob> => {
  const svg = await exportToSvg({
    elements: live,
    appState: lightState(source.appState, true),
    files: source.files,
    exportPadding: EXPORT_PADDING,
  });
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
};

/** One PNG at double resolution: the frame cropped out, or the whole drawing when `frame` is null. */
const renderPdfPage = async (
  live: Live,
  source: ExportSource,
  frame: ReturnType<typeof slideFrames>[number] | null,
) => {
  const blob = await exportToBlob({
    elements: live,
    appState: lightState(source.appState, false),
    files: source.files,
    exportingFrame: frame,
    exportPadding: frame ? 0 : EXPORT_PADDING,
    mimeType: "image/png",
    getDimensions: (width: number, height: number) => ({
      width: width * PDF_PIXEL_RATIO,
      height: height * PDF_PIXEL_RATIO,
      scale: PDF_PIXEL_RATIO,
    }),
  });
  return { png: new Uint8Array(await blob.arrayBuffer()), pixelRatio: PDF_PIXEL_RATIO };
};

/**
 * A PDF with one page per frame when the drawing has frames, each cropped to its frame, otherwise a
 * single page of everything.
 */
export const renderPdf = async (live: Live, source: ExportSource): Promise<Blob> => {
  const frames = slideFrames(live);
  const pages = [];
  for (const frame of frames.length > 0 ? frames : [null]) {
    pages.push(await renderPdfPage(live, source, frame));
  }
  return new Blob([(await pngsToPdf(pages)) as BlobPart], { type: "application/pdf" });
};

/** The drawing as an `.excalidraw` file, which other Excalidraw apps can open. */
export const renderExcalidrawFile = async (_live: Live, source: ExportSource): Promise<Blob> =>
  new Blob([serializeAsJSON(source.elements, source.appState, source.files, "local")], {
    type: "application/json",
  });
