import { useCallback, useState } from "react";
import type { FolderId } from "../domain/folder";

/** Where the import dialog will put drawings. It is null while the dialog is closed. */
export type ImportTargetState = { folderId: FolderId | null } | null;

/** The open or closed state of the import dialog, with the folder it was opened from. */
export function useImportTarget() {
  const [importTarget, setImportTarget] = useState<ImportTargetState>(null);
  const openImport = useCallback(
    (folderId: FolderId | null = null) => setImportTarget({ folderId }),
    [],
  );
  const closeImport = useCallback(() => setImportTarget(null), []);
  return { importTarget, openImport, closeImport };
}
