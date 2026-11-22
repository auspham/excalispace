import { z } from "zod";
import { parseJson } from "../../shared/json";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { pathTo } from "../../domain/folderTree";

/** Where the set of folders the user has opened is remembered. */
const STORAGE_KEY = "excalidraw-manager:expanded-folders";

const storedIdsSchema = z
  .array(z.unknown())
  .transform((ids) => ids.filter((id): id is string => typeof id === "string"))
  .catch([]);

/** The folders the user had open, tolerating missing or corrupt storage. */
export const readExpanded = (): FolderId[] => {
  try {
    const stored = parseJson(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return storedIdsSchema.parse(stored) as FolderId[];
  } catch {
    return [];
  }
};

/** Remembers the open folders. A failure is ignored: they just start closed next time. */
export const writeExpanded = (ids: ReadonlySet<FolderId>): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    return;
  }
};

/**
 * The folders to show open: the ones the user opened, plus every folder on the way to `revealId`,
 * so whatever is open on the page is never hidden inside a closed folder.
 */
export const withAncestors = (
  opened: ReadonlySet<FolderId>,
  folders: readonly FolderMeta[],
  revealId: FolderId | null,
): Set<FolderId> => {
  const shown = new Set(opened);
  for (const ancestor of pathTo(folders, revealId)) shown.add(ancestor.id);
  return shown;
};
