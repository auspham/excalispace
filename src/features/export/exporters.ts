import { getNonDeletedElements } from "@excalidraw/excalidraw";
import { safeFilename } from "../../shared/download";
import {
  type ExportSource,
  renderExcalidrawFile,
  renderPdf,
  renderPng,
  renderSvg,
} from "./exportFormats";

export type { ExportSource } from "./exportFormats";

/** File formats a drawing can be exported to. */
export type ExportFormat = "png" | "svg" | "pdf" | "excalidraw";

/** A finished export: the file contents and a safe filename for it. */
export interface ExportResult {
  blob: Blob;
  filename: string;
}

/**
 * How each format is made and named. PNG and SVG keep `.excalidraw` in the name to show that they
 * can be imported again as editable drawings.
 */
const FORMATS = {
  png: { suffix: ".excalidraw.png", render: renderPng },
  svg: { suffix: ".excalidraw.svg", render: renderSvg },
  pdf: { suffix: ".pdf", render: renderPdf },
  excalidraw: { suffix: ".excalidraw", render: renderExcalidrawFile },
} as const;

/** The filename for an export: the drawing's name made safe, plus the format's suffix. */
export const exportFilename = (format: ExportFormat, name: string): string =>
  `${safeFilename(name)}${FORMATS[format].suffix}`;

/** Renders the drawing in the chosen format. Throws when there is nothing to export. */
export async function exportDrawing(
  format: ExportFormat,
  source: ExportSource,
): Promise<ExportResult> {
  const live = getNonDeletedElements(source.elements);
  if (live.length === 0) throw new Error("There is nothing to export yet. Draw something first.");
  const blob = await FORMATS[format].render(live, source);
  return { blob, filename: exportFilename(format, source.name) };
}
