import { Folder, FolderOpen } from "lucide-react";
import type { MouseEvent } from "react";
import type { FolderMeta } from "../../domain/folder";
import { useLibrary } from "../../features/library/LibraryContext";
import { folderMenuEntries } from "../../features/library/menuEntries";
import { useFolderCounts } from "../../features/library/useFolderCounts";
import { useOpenItem } from "../../features/library/useOpenItem";
import { Menu } from "../../shared/Menu";
import { classNames } from "../../shared/classNames";
import { useContextMenu } from "../../shared/useContextMenu";
import { useDragSource } from "../useDragSource";
import { useFolderDropTarget } from "../useFolderDropTarget";
import { TreeLevel } from "./TreeLevel";
import { FolderChevron } from "./FolderChevron";
import { RowMoreButton, TreeRow } from "./TreeRow";
import { TreeRowName } from "./TreeRowName";
import { useTree } from "./treeState";
import { useTreeRename } from "./useTreeRename";

interface FolderRowProps {
  folder: FolderMeta;
  depth: number;
  expanded: boolean;
  openMenu: ReturnType<typeof useContextMenu>;
}

/** The row of a folder: chevron, icon and name, drawing count and the more button. */
function FolderRow({ folder, depth, expanded, openMenu }: FolderRowProps) {
  const library = useLibrary();
  const tree = useTree();
  const open = useOpenItem();
  const dragSource = useDragSource({ kind: "folder", id: folder.id });
  const drop = useFolderDropTarget(folder.id);
  const rename = useTreeRename(folder.id, (name) => void library.renameFolder(folder.id, name));
  const className = classNames(
    "tree-row",
    open.folderId === folder.id && "active",
    drop.isOver && "drop-over",
  );
  const Icon = expanded ? FolderOpen : Folder;

  return (
    <TreeRow
      depth={depth}
      className={className}
      onContextMenu={openMenu.onContextMenu}
      {...dragSource}
      {...drop.handlers}
    >
      <FolderChevron folder={folder} expanded={expanded} onToggle={() => tree.toggle(folder.id)} />
      <TreeRowName
        to={`/f/${folder.id}`}
        name={folder.name}
        icon={<Icon size={16} strokeWidth={1.75} className="tree-icon folder" />}
        renaming={rename.renaming}
        onRenamed={rename.onRenamed}
        onOpen={() => {
          tree.expand(folder.id);
          tree.onNavigate();
        }}
      />
      {!rename.renaming && <FolderRowTail folder={folder} onOpenMenu={openMenu.openBelow} />}
    </TreeRow>
  );
}

/** The end of a folder row: how many drawings it holds, and the more button. */
function FolderRowTail({
  folder,
  onOpenMenu,
}: {
  folder: FolderMeta;
  onOpenMenu: (e: MouseEvent<HTMLElement>) => void;
}) {
  const { drawings } = useFolderCounts(folder);
  return (
    <>
      {drawings > 0 && <span className="tree-count">{drawings}</span>}
      <RowMoreButton name={folder.name} onOpen={onOpenMenu} />
    </>
  );
}

/**
 * A folder in the tree: its row, and below it the folders and drawings inside when it is open. It is
 * a drag source and a drop target, and has a menu on right click or the more button.
 */
export function FolderNode({ folder, depth }: { folder: FolderMeta; depth: number }) {
  const library = useLibrary();
  const tree = useTree();
  const openMenu = useContextMenu();
  const expanded = tree.expanded.has(folder.id);

  const onCreatedSubfolder = (created: FolderMeta) => {
    tree.expand(folder.id);
    tree.startRename(created.id);
  };

  return (
    <div role="treeitem" aria-expanded={expanded}>
      <FolderRow folder={folder} depth={depth} expanded={expanded} openMenu={openMenu} />
      {expanded && (
        <div role="group">
          <TreeLevel parentId={folder.id} depth={depth + 1} />
        </div>
      )}
      {openMenu.position && (
        <Menu
          position={openMenu.position}
          onClose={openMenu.close}
          entries={folderMenuEntries(
            folder,
            library,
            () => tree.startRename(folder.id),
            onCreatedSubfolder,
          )}
        />
      )}
    </div>
  );
}
