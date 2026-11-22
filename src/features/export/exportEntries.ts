import { FileCode2, FileJson, FileText, Image } from "lucide-react";
import type { MenuEntry } from "../../shared/Menu";
import type { ExportFormat } from "./exporters";

/** The export menu: one choice per format, with the plain file set apart from the image formats. */
export const exportEntries = (run: (format: ExportFormat) => void): MenuEntry[] => [
  { kind: "item", label: "PNG image (editable)", icon: Image, onSelect: () => run("png") },
  { kind: "item", label: "SVG image (editable)", icon: FileCode2, onSelect: () => run("svg") },
  { kind: "item", label: "PDF document", icon: FileText, onSelect: () => run("pdf") },
  { kind: "separator" },
  { kind: "item", label: "Excalidraw file", icon: FileJson, onSelect: () => run("excalidraw") },
];
