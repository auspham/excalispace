import { X } from "lucide-react";
import { IconButton } from "../../shared/IconButton";
import { useModalDialog } from "../../shared/useModalDialog";
import { useShell } from "../../shell/ShellContext";
import { useLibrary } from "../library/LibraryContext";
import { DropZone } from "./DropZone";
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

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="import-title"
      onClose={closeImport}
      onClick={(event) => event.target === ref.current && closeImport()}
    >
      {importTarget && (
        <div className="dialog-panel">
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
