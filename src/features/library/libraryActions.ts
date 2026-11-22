import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { downloadBackup } from "./libraryTransfer";

export type Navigate = (to: string) => void;

/** Name given to a new folder. The UI immediately starts renaming it. */
const DEFAULT_FOLDER_NAME = "New folder";

/** Shows an error to the user. A dialog is enough for the rare failures that reach here. */
export const reportFailure = (error: unknown): void => {
  window.alert(error instanceof Error ? error.message : "Something went wrong.");
};

/** Runs an action and shows any failure to the user, so callers never need their own handling. */
export const guarded = async (action: () => Promise<unknown>): Promise<void> => {
  try {
    await action();
  } catch (error) {
    reportFailure(error);
  }
};

/** Asks the user to confirm, then runs the action. Does nothing if they decline. */
export const confirmThen = async (
  message: string,
  action: () => Promise<unknown>,
): Promise<void> => {
  if (window.confirm(message)) await guarded(action);
};

/**
 * The library actions that need only the repository and navigation, not the current state. Each one
 * reports its own failures.
 */
export function createLibraryActions(repository: LibraryRepository, navigate: Navigate) {
  const open = (meta: DrawingMeta) => navigate(`/d/${meta.id}`);

  return {
    createDrawing: (folderId: FolderId | null = null) =>
      guarded(async () => open(await repository.create(undefined, undefined, folderId))),
    duplicateDrawing: (id: DrawingId) => guarded(async () => open(await repository.duplicate(id))),
    renameDrawing: (id: DrawingId, name: string) => guarded(() => repository.rename(id, name)),
    restoreDrawing: (id: DrawingId) => guarded(() => repository.restore(id)),
    toggleFavorite: (meta: DrawingMeta) =>
      guarded(() => repository.setFavorite(meta.id, !meta.favorite)),
    moveDrawing: (id: DrawingId, folderId: FolderId | null) =>
      guarded(() => repository.moveDrawing(id, folderId)),
    deleteForever: (meta: DrawingMeta) =>
      confirmThen(`Permanently delete "${meta.name}"? This cannot be undone.`, () =>
        repository.delete(meta.id),
      ),
    createFolder: async (parentId: FolderId | null): Promise<FolderMeta | null> => {
      try {
        return await repository.createFolder(DEFAULT_FOLDER_NAME, parentId);
      } catch (error) {
        reportFailure(error);
        return null;
      }
    },
    renameFolder: (id: FolderId, name: string) => guarded(() => repository.renameFolder(id, name)),
    moveFolder: (id: FolderId, parentId: FolderId | null) =>
      guarded(() => repository.moveFolder(id, parentId)),
    exportBackup: () => guarded(() => downloadBackup(repository)),
  };
}
