import { X } from "lucide-react";
import type { DragEvent } from "react";
import { IconButton } from "../../shared/IconButton";
import { useModalDialog } from "../../shared/useModalDialog";
import { useShell } from "../../shell/ShellContext";
import { useLibrary } from "../library/LibraryContext";
import { DropZone } from "./DropZone";
import { droppedFiles, isFileDrag } from "./fileDrag";
import { TextImport } from "./TextImport";

/**
 * The import dialog: drop or choose files, or paste Mermaid code or Excalidraw JSON. Drawings go
 * into the folder it was opened from. Files can also be dropped anywhere on a library page.
 */
export function ImportDialog() {
  const { importTarget, closeImport } = useShell();
  const { importFiles } = useLibrary();
  const ref = useModalDialog(importTarget !== null);
  const folderId = importTarget?.folderId ?? null;

  const onFiles = (files: File[]) => {
    closeImport();
    void importFiles(files, folderId);
  };

  // A file dropped on the dialog but not on the drop zone, for example on the text box, would be
  // opened by the browser in place of the app. Import it like any other.
  const onDragOver = (event: DragEvent) =>
    isFileDrag(event.dataTransfer.types) && event.preventDefault();
  const onDrop = (event: DragEvent) => {
    if (!isFileDrag(event.dataTransfer.types)) return;
    event.preventDefault();
    onFiles(droppedFiles(event.dataTransfer));
  };

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="import-title"
      onClose={closeImport}
      onClick={(event) => event.target === ref.current && closeImport()}
    >
      {importTarget && (
        <div className="dialog-panel" onDragOver={onDragOver} onDrop={onDrop}>
          <header className="dialog-header">
            <h2 id="import-title">Import</h2>
            <IconButton label="Close import" onClick={closeImport}>
              <X size={17} strokeWidth={1.75} />
            </IconButton>
          </header>
          <DropZone onFiles={onFiles} />
          <TextImport folderId={folderId} onDone={closeImport} />
        </div>
      )}
    </dialog>
  );
}
