import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Download, FileCode2, FileJson, FileText, Image } from "lucide-react";
import { useState } from "react";
import { downloadBlob } from "../../shared/download";
import { Menu, type MenuEntry, type MenuPosition } from "../../shared/Menu";
import { type ExportFormat, exportDrawing } from "./exporters";

interface ExportMenuProps {
  api: ExcalidrawImperativeAPI | null;
  name: string;
}

/**
 * The export button and its menu. It reads the live scene from Excalidraw at the moment of export,
 * so unsaved changes are included.
 */
export function ExportMenu({ api, name }: ExportMenuProps) {
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (format: ExportFormat) => {
    if (!api) return;
    setBusy(true);
    try {
      const { blob, filename } = await exportDrawing(format, {
        name,
        elements: api.getSceneElements(),
        appState: api.getAppState(),
        files: api.getFiles(),
      });
      downloadBlob(blob, filename);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  const entries: MenuEntry[] = [
    { kind: "item", label: "PNG image (editable)", icon: Image, onSelect: () => void run("png") },
    {
      kind: "item",
      label: "SVG image (editable)",
      icon: FileCode2,
      onSelect: () => void run("svg"),
    },
    { kind: "item", label: "PDF document", icon: FileText, onSelect: () => void run("pdf") },
    { kind: "separator" },
    {
      kind: "item",
      label: "Excalidraw file",
      icon: FileJson,
      onSelect: () => void run("excalidraw"),
    },
  ];

  return (
    <>
      <button
        type="button"
        className="icon-button"
        disabled={!api || busy}
        aria-label="Export"
        aria-haspopup="menu"
        title={busy ? "Exporting..." : "Export"}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setMenuAt({ x: rect.right - 230, y: rect.bottom + 6 });
        }}
      >
        <Download size={17} strokeWidth={1.75} />
      </button>
      {menuAt && <Menu position={menuAt} entries={entries} onClose={() => setMenuAt(null)} />}
    </>
  );
}
