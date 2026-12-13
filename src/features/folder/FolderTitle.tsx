import type { FolderMeta } from "../../domain/folder";
import { InlineRename } from "../../shared/InlineRename";
import { useRenaming } from "../../shared/useRenaming";
import { useLibrary } from "../library/LibraryContext";

/** The folder's name as the page heading. Double-click to rename it in place. */
export function FolderTitle({ folder }: { folder: FolderMeta }) {
  const { renameFolder } = useLibrary();
  const rename = useRenaming((name) => void renameFolder(folder.id, name));

  if (rename.renaming) {
    return (
      <InlineRename className="title-rename" initial={folder.name} onDone={rename.onRenamed} />
    );
  }
  return (
    <h1 className="folder-title" title="Double-click to rename" onDoubleClick={rename.start}>
      {folder.name}
    </h1>
  );
}
