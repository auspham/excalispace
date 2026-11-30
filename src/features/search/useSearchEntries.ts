import { useEffect, useState } from "react";
import { pathTo } from "../../domain/folderTree";
import { mapLimit } from "../../shared/mapLimit";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { useRepository } from "../../storage/RepositoryContext";
import { sceneTexts } from "./sceneText";
import type { SearchEntry } from "./searchLibrary";

/** How many drawings are read from storage at the same time. */
const READ_LIMIT = 8;

/** Reads every active drawing and keeps only what the search needs. Trashed drawings are not listed. */
async function loadEntries(repository: LibraryRepository): Promise<SearchEntry[]> {
  const [drawings, folders] = await Promise.all([repository.list(), repository.listFolders()]);
  return mapLimit(drawings, READ_LIMIT, async (meta) => {
    const content = await repository.get(meta.id);
    return {
      id: meta.id,
      name: meta.name,
      path: pathTo(folders, meta.folderId)
        .map((folder) => folder.name)
        .join(" / "),
      texts: content ? sceneTexts(content.elements) : [],
    };
  });
}

/**
 * The searchable text of the whole library, loaded once when the search opens rather than kept up
 * to date, so autosaves while it is open do not reread every drawing. Null while loading.
 */
export function useSearchEntries(): SearchEntry[] | null {
  const repository = useRepository();
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadEntries(repository)
      .catch((): SearchEntry[] => [])
      .then((loaded) => {
        if (!cancelled) setEntries(loaded);
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  return entries;
}
