import { FilePlus2, FolderPlus, Upload } from "lucide-react";
import type { FolderId } from "../../domain/folder";
import { useShell } from "../../shell/ShellContext";
import { useLibrary } from "./LibraryContext";

/** The buttons that create a drawing, create a folder or open the import dialog, all inside `folderId`. */
export function CreateActions({ folderId }: { folderId: FolderId | null }) {
  const { createDrawing, createFolder } = useLibrary();
  const { openImport } = useShell();

  return (
    <div className="hero-actions">
      <button type="button" className="button primary" onClick={() => void createDrawing(folderId)}>
        <FilePlus2 size={16} strokeWidth={1.75} /> New drawing
      </button>
      <button type="button" className="button" onClick={() => void createFolder(folderId)}>
        <FolderPlus size={16} strokeWidth={1.75} /> New folder
      </button>
      <button type="button" className="button" onClick={() => openImport(folderId)}>
        <Upload size={16} strokeWidth={1.75} /> Import
      </button>
    </div>
  );
}
