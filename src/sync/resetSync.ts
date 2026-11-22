import type { ManagerDatabase } from "../storage/local/db";

/**
 * Forgets what is known about the remote, for when the library is pointed at a different repo.
 * Every canvas counts as not uploaded again, so the new repo receives all of it. Reminders of
 * deletions only concerned the old repo, so they go.
 */
export async function resetSyncState(db: ManagerDatabase): Promise<void> {
  const tx = db.transaction(["syncState", "syncHead"], "readwrite");
  const operations: Promise<unknown>[] = [tx.done, tx.objectStore("syncHead").clear()];
  for (const state of await tx.objectStore("syncState").getAll()) {
    operations.push(
      state.removedAt !== null || state.key.startsWith("folder:")
        ? tx.objectStore("syncState").delete(state.key)
        : tx.objectStore("syncState").put({
            ...state,
            sceneDirty: true,
            sceneVersion: state.sceneVersion + 1,
            remoteSceneSha: null,
            remoteFileIds: [],
          }),
    );
  }
  await Promise.all(operations);
}
