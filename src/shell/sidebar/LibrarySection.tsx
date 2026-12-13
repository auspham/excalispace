import { FolderPlus, SquarePen } from "lucide-react";
import { SyncingNote } from "../../features/account/SyncingNote";
import { useFirstSyncPending } from "../../features/account/useFirstSyncPending";
import { useLibrary } from "../../features/library/LibraryContext";
import { IconButton } from "../../shared/IconButton";
import { classNames } from "../../shared/classNames";
import { useShell } from "../ShellContext";
import { TreeLevel } from "../tree/TreeLevel";
import { useTree } from "../tree/treeState";
import { useFolderDropTarget } from "../useFolderDropTarget";

/** The header of the library section, with the buttons that create a drawing or a folder. */
function LibraryHeader() {
  const library = useLibrary();
  const tree = useTree();
  const { closeSidebarIfNarrow } = useShell();

  const createDrawing = () => {
    void library.createDrawing(null);
    closeSidebarIfNarrow();
  };
  const createFolder = async () => {
    const created = await library.createFolder(null);
    if (created) tree.startRename(created.id);
  };

  return (
    <div className="sidebar-section-header">
      <span className="sidebar-section-label">Library</span>
      <div className="sidebar-section-actions">
        <IconButton small label="New drawing" onClick={createDrawing}>
          <SquarePen size={15} strokeWidth={1.75} />
        </IconButton>
        <IconButton small label="New folder" onClick={() => void createFolder()}>
          <FolderPlus size={15} strokeWidth={1.75} />
        </IconButton>
      </div>
    </div>
  );
}

/** The folder tree. Dropping something on the section itself moves it to the library root. */
export function LibrarySection() {
  const { drawings, folders } = useLibrary();
  const rootDrop = useFolderDropTarget(null);
  const syncing = useFirstSyncPending();
  const isEmpty = drawings !== null && drawings.length + folders.length === 0;

  return (
    <div
      className={classNames("sidebar-section", rootDrop.isOver && "drop-over")}
      {...rootDrop.handlers}
    >
      <LibraryHeader />
      {syncing && <SyncingNote className="sidebar-syncing" />}
      <div className="tree" role="tree">
        <TreeLevel parentId={null} depth={0} />
        {isEmpty && !syncing && (
          <p className="sidebar-empty">Nothing here yet. Create a drawing or a folder.</p>
        )}
      </div>
    </div>
  );
}
