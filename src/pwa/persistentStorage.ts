/** The part of the browser's storage manager used here. */
export interface StorageManagerLike {
  persisted(): Promise<boolean>;
  persist(): Promise<boolean>;
}

/**
 * Asks the browser not to clear this site's data when the device runs low on space. Drawings live
 * in the browser, so losing that data would mean losing work. Browsers decide on their own (some
 * ask the user, some decide from how the site is used), so this is a request and the answer is
 * returned. It never throws.
 */
export async function requestPersistentStorage(
  storage: StorageManagerLike | undefined = navigator.storage,
): Promise<boolean> {
  try {
    if (!storage) return false;
    return (await storage.persisted()) || (await storage.persist());
  } catch {
    return false;
  }
}
