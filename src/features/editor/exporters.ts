import {
  exportToBlob,
  exportToSvg,
  getNonDeletedElements,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { safeFilename } from "../../shared/download";
import { slideFrames } from "./frames";
import { pngsToPdf } from "./pdf";

export type ExportFormat = "png" | "svg" | "pdf" | "excalidraw";

export interface ExportSource {
  name: string;
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
}

const PDF_PIXEL_RATIO = 2;
const EXPORT_PADDING = 24;

const lightExportState = (appState: Partial<AppState>, embedScene: boolean): Partial<AppState> => ({
  ...appState,
  exportBackground: true,
  exportWithDarkMode: false,
  exportEmbedScene: embedScene,
});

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
