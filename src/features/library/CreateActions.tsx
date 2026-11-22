import { FilePlus2, FolderPlus, Upload } from "lucide-react";
import type { FolderId } from "../../domain/folder";
import { useLibrary } from "./LibraryContext";
import { useImportPicker } from "./useImportPicker";

/** The buttons that create a drawing, create a folder or import a file, all inside `folderId`. */
export function CreateActions({ folderId }: { folderId: FolderId | null }) {
  const { createDrawing, createFolder } = useLibrary();
  const importer = useImportPicker(folderId);

  return (
    <div className="hero-actions">
      <button type="button" className="button primary" onClick={() => void createDrawing(folderId)}>
        <FilePlus2 size={16} strokeWidth={1.75} /> New drawing
      </button>
      <button type="button" className="button" onClick={() => void createFolder(folderId)}>
        <FolderPlus size={16} strokeWidth={1.75} /> New folder
      </button>
      <button type="button" className="button" onClick={importer.open}>
        <Upload size={16} strokeWidth={1.75} /> Import
      </button>
      {importer.input}
    </div>
  );
}
