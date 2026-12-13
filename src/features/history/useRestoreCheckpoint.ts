import type { CheckpointMeta } from "../../domain/checkpoint";
import { useRepository } from "../../storage/RepositoryContext";

/**
 * Returns a function that restores a version after the user confirms. Pending edits are saved
 * first so they land in the safety snapshot. `onRestored` runs afterwards, so the editor can
 * reload: Excalidraw does not watch storage.
 */
export function useRestoreCheckpoint(flush: () => Promise<void>, onRestored: () => void) {
  const repository = useRepository();

  return async (checkpoint: CheckpointMeta): Promise<void> => {
    const message = "Restore this version? Your current version is kept in history.";
    if (!window.confirm(message)) return;
    await flush();
    await repository.restoreCheckpoint(checkpoint.id);
    onRestored();
  };
}
