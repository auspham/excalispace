import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { pathTo } from "../../domain/folderTree";
import { useLibrary } from "../library/LibraryContext";

/**
 * The drawing's current name and the folders it sits in. They come from the live library, so a
 * rename or a move made in the sidebar shows up here straight away.
 */
export function useDrawingLocation(initial: DrawingMeta): { name: string; trail: FolderMeta[] } {
  const { drawings, folders } = useLibrary();
  const current = drawings?.find((meta) => meta.id === initial.id) ?? initial;
  return { name: current.name, trail: pathTo(folders, current.folderId) };
}
