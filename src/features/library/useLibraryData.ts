import { useEffect, useState } from "react";
import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { TRASH_RETENTION_MS } from "../../shared/constants";
import type { ObservableLibraryRepository } from "../../storage/ChangeNotifyingRepository";

/** The library's data as the UI shows it. `drawings` is null until the first load finishes. */
export interface LibraryData {
  drawings: DrawingMeta[] | null;
  trashed: DrawingMeta[];
  folders: FolderMeta[];
}

const NOT_LOADED: LibraryData = { drawings: null, trashed: [], folders: [] };

/**
 * Loads the library and keeps it current. It subscribes to the repository, so any write, including
 * a background autosave, refreshes the data. On startup it also permanently removes drawings that
 * have been in the trash longer than the retention period.
 */
export function useLibraryData(repository: ObservableLibraryRepository): LibraryData {
  const [data, setData] = useState<LibraryData>(NOT_LOADED);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void Promise.all([
        repository.list(),
        repository.listTrashed(),
        repository.listFolders(),
      ]).then(([drawings, trashed, folders]) => {
        if (!cancelled) setData({ drawings, trashed, folders });
      });
    load();
    const unsubscribe = repository.subscribe(load);
    void repository.purgeTrashedBefore(Date.now() - TRASH_RETENTION_MS).catch(() => undefined);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repository]);

  return data;
}
