import type { FolderMeta } from "../../domain/folder";
import { countDrawingsIn } from "../../domain/folderTree";
import { useLibrary } from "./LibraryContext";

/** How many drawings a folder holds, counting its subfolders too, and how many folders are directly in it. */
export function useFolderCounts(folder: FolderMeta): { drawings: number; subfolders: number } {
  const { folders, drawings } = useLibrary();
  return {
    drawings: countDrawingsIn(folders, drawings ?? [], folder.id),
    subfolders: folders.filter((item) => item.parentId === folder.id).length,
  };
}
