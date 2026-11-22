import {
  exportToBlob,
  exportToSvg,
  getNonDeletedElements,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { safeFilename } from "../../shared/download";
import { slideFrames } from "../../domain/frames";
import { pngsToPdf } from "./pdf";

/** File formats a drawing can be exported to. */
export type ExportFormat = "png" | "svg" | "pdf" | "excalidraw";

/** The scene to export, read from the live editor so unsaved changes are included. */
export interface ExportSource {
  name: string;
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
}

/** A finished export: the file contents and a safe filename for it. */
export interface ExportResult {
  blob: Blob;
  filename: string;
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
const lightExportState = (appState: Partial<AppState>, embedScene: boolean): Partial<AppState> => ({
  ...appState,
  exportBackground: true,
  exportWithDarkMode: false,
  exportEmbedScene: embedScene,
});

/**
 * One image per frame when the drawing has frames, each cropped to its frame, otherwise a single
 * image of everything.
 */
const pdfPages = async (source: ExportSource, live: ReturnType<typeof getNonDeletedElements>) => {
  const frames = slideFrames(live);
  const targets = frames.length > 0 ? frames : [null];
  const pages = [];
  for (const frame of targets) {
    const blob = await exportToBlob({
      elements: live,
      appState: lightExportState(source.appState, false),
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
    pages.push({ png: new Uint8Array(await blob.arrayBuffer()), pixelRatio: PDF_PIXEL_RATIO });
  }
  return pages;
};

/** Renders the drawing in the chosen format. Throws when there is nothing to export. */
export async function exportDrawing(
  format: ExportFormat,
  source: ExportSource,
): Promise<ExportResult> {
  const live = getNonDeletedElements(source.elements);
  if (live.length === 0) throw new Error("There is nothing to export yet. Draw something first.");
  const base = safeFilename(source.name);

  switch (format) {
    case "png": {
      const blob = await exportToBlob({
        elements: live,
        appState: lightExportState(source.appState, true),
        files: source.files,
        exportPadding: EXPORT_PADDING,
        mimeType: "image/png",
      });
      return { blob, filename: `${base}.excalidraw.png` };
    }
    case "svg": {
      const svg = await exportToSvg({
        elements: live,
        appState: lightExportState(source.appState, true),
        files: source.files,
        exportPadding: EXPORT_PADDING,
      });
      const markup = new XMLSerializer().serializeToString(svg);
      return {
        blob: new Blob([markup], { type: "image/svg+xml" }),
        filename: `${base}.excalidraw.svg`,
      };
    }
    case "pdf": {
      const bytes = await pngsToPdf(await pdfPages(source, live));
      return {
        blob: new Blob([bytes as BlobPart], { type: "application/pdf" }),
        filename: `${base}.pdf`,
      };
    }
    case "excalidraw": {
      const json = serializeAsJSON(source.elements, source.appState, source.files, "local");
      return {
        blob: new Blob([json], { type: "application/json" }),
        filename: `${base}.excalidraw`,
      };
    }
  }
}
