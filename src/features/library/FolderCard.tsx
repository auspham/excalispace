import type { FolderMeta } from "../../domain/folder";
import { countDrawingsIn } from "../../domain/folderTree";
import { Menu } from "../../shared/Menu";
import { MoreButton } from "../../shared/MoreButton";
import { useContextMenu } from "../../shared/useContextMenu";
import { useRenaming } from "../../shared/useRenaming";
import { useDragSource } from "../../shell/useDragSource";
import { useFolderDropTarget } from "../../shell/useFolderDropTarget";
import { CardTitle, FolderIconLink } from "./CardParts";
import { folderSubtitle } from "./cardText";
import { useLibrary } from "./LibraryContext";
import { folderMenuEntries } from "./menuEntries";

/** The line under a folder's name, from how many drawings and folders it holds. */
function useFolderSubtitle(folder: FolderMeta): string {
  const { folders, drawings } = useLibrary();
  const drawingCount = countDrawingsIn(folders, drawings ?? [], folder.id);
  return folderSubtitle(drawingCount, folders.filter((item) => item.parentId === folder.id).length);
}

/**
 * A folder in a grid with its counts. It opens the folder, accepts dropped drawings and folders,
 * can be dragged itself, and has the same menu as in the sidebar.
 */
export function FolderCard({ folder }: { folder: FolderMeta }) {
  const library = useLibrary();
  const menu = useContextMenu();
  const dragSource = useDragSource({ kind: "folder", id: folder.id });
  const drop = useFolderDropTarget(folder.id);
  const subtitle = useFolderSubtitle(folder);

  const rename = useRenaming((name) => void library.renameFolder(folder.id, name));

  return (
    <article
      className={`folder-card${drop.isOver ? " drop-over" : ""}`}
      onContextMenu={menu.onContextMenu}
      {...dragSource}
      {...drop.handlers}
    >
      <FolderIconLink folder={folder} />
      <div className="folder-card-body">
        <CardTitle
          to={`/f/${folder.id}`}
          name={folder.name}
          renaming={rename.renaming}
          onRenamed={rename.onRenamed}
        />
        <span className="card-meta">{subtitle}</span>
      </div>
      <MoreButton
        label={`Actions for ${folder.name}`}
        className="card-more inline"
        onOpen={menu.openBelow}
      />
      {menu.position && (
        <Menu
          position={menu.position}
          onClose={menu.close}
          entries={folderMenuEntries(folder, library, rename.start, () => undefined)}
        />
      )}
    </article>
  );
}
