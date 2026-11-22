import { useMatch } from "react-router";
import type { FolderId } from "../../domain/folder";
import { useShell } from "../../shell/ShellContext";
import { useLibrary } from "../library/LibraryContext";
import { useWindowFileDrop } from "./useWindowFileDrop";

/**
 * Importing by dropping files anywhere on a library page. Files go into the folder being viewed.
 * It is off on a drawing, where Excalidraw handles dropped files itself (it would replace the
 * drawing on screen), and while the import dialog is open, which has its own drop target.
 * Returns true while a file is held over the page.
 */
export function useLibraryFileDrop(): boolean {
  const { importFiles } = useLibrary();
  const { importTarget } = useShell();
  const onDrawing = useMatch("/d/:drawingId") !== null;
  const folderId = (useMatch("/f/:folderId")?.params.folderId ?? null) as FolderId | null;

  return useWindowFileDrop(!onDrawing && importTarget === null, (files) => {
    void importFiles(files, folderId);
  });
}
