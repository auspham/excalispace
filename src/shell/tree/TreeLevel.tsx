import { sortDrawings } from "../../domain/drawing";
import type { FolderId } from "../../domain/folder";
import { childFolders, drawingsUnder } from "../../domain/folderTree";
import { useLibrary } from "../../features/library/LibraryContext";
import { useSettings } from "../../shared/settings";
import { DrawingRow } from "./DrawingRow";
import { FolderNode } from "./FolderNode";

/** One level of the tree: its folders first (A to Z), then its drawings in the chosen sort order. */
export function TreeLevel({ parentId, depth }: { parentId: FolderId | null; depth: number }) {
  const { drawings, folders } = useLibrary();
  const { settings } = useSettings();
  const items = sortDrawings(drawingsUnder(drawings ?? [], folders, parentId), settings.sort);

  return (
    <>
      {childFolders(folders, parentId).map((folder) => (
        <FolderNode key={folder.id} folder={folder} depth={depth} />
      ))}
      {items.map((meta) => (
        <DrawingRow key={meta.id} meta={meta} depth={depth} />
      ))}
    </>
  );
}
