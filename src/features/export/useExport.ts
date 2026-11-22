import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useState } from "react";
import { downloadBlob } from "../../shared/download";
import { type ExportFormat, exportDrawing } from "./exporters";

/**
 * Exports the open drawing and downloads the file. The scene is read from Excalidraw at the moment
 * of export, so unsaved changes are included. A failure is shown to the user. `busy` is true while
 * an export is running.
 */
export function useExport(api: ExcalidrawImperativeAPI | null, name: string) {
  const [busy, setBusy] = useState(false);

  const run = async (format: ExportFormat): Promise<void> => {
    if (!api) return;
    setBusy(true);
    try {
      const source = {
        name,
        elements: api.getSceneElements(),
        appState: api.getAppState(),
        files: api.getFiles(),
      };
      const { blob, filename } = await exportDrawing(format, source);
      downloadBlob(blob, filename);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  return { run, busy };
}
