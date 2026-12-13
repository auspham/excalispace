import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { descendantIds } from "../../domain/folderTree";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { type Navigate, confirmThen, createLibraryActions, guarded } from "./libraryActions";
import { importFiles } from "./libraryTransfer";
import { type OpenItem, folderDeletionMessage, isOpenInside } from "./folderDeletion";
import type { LibraryData } from "./useLibraryData";
import type { LibraryValue } from "./LibraryContext";

/** The data the state-dependent actions need, plus where the user is. */
export interface LibraryView extends LibraryData {
  open: OpenItem;
}

/** Moves a drawing to Recently deleted, leaving the page first if it is the one being viewed. */
const trashDrawing =
  (repository: LibraryRepository, navigate: Navigate, view: LibraryView) =>
  async (meta: DrawingMeta) => {
    if (view.open.drawingId === meta.id) navigate("/");
    await guarded(() => repository.trash(meta.id));
  };

const emptyTrash = (repository: LibraryRepository, trashed: readonly DrawingMeta[]) => async () => {
  if (trashed.length === 0) return;
  const noun = trashed.length === 1 ? "drawing" : "drawings";
  await confirmThen(`Permanently delete ${trashed.length} ${noun}? This cannot be undone.`, () =>
    Promise.all(trashed.map((meta) => repository.delete(meta.id))),
  );
};

const deleteFolder =
  (repository: LibraryRepository, navigate: Navigate, view: LibraryView) =>
  async (folder: FolderMeta) => {
    const drawings = view.drawings ?? [];
    if (!window.confirm(folderDeletionMessage(view.folders, drawings, folder))) return;
    const doomed = descendantIds(view.folders, folder.id);
    if (isOpenInside(doomed, drawings, view.open)) navigate("/");
    await guarded(() => repository.deleteFolder(folder.id));
  };

/** Everything the UI can read from and do to the library, assembled from its parts. */
export function buildLibraryValue(
  repository: LibraryRepository,
  navigate: Navigate,
  view: LibraryView,
): LibraryValue {
  return {
    drawings: view.drawings,
    trashed: view.trashed,
    folders: view.folders,
    ...createLibraryActions(repository, navigate),
    importFiles: (files, folderId = null) => importFiles(repository, navigate, files, folderId),
    trashDrawing: trashDrawing(repository, navigate, view),
    emptyTrash: emptyTrash(repository, view.trashed),
    deleteFolder: deleteFolder(repository, navigate, view),
  };
}
