import { Folder, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { FolderMeta } from "../../domain/folder";
import { countDrawingsIn } from "../../domain/folderTree";
import { InlineRename } from "../../shared/InlineRename";
import { Menu, type MenuPosition } from "../../shared/Menu";
import { useDragSource } from "../../shell/useDragSource";
import { useFolderDropTarget } from "../../shell/useFolderDropTarget";
import { useLibrary } from "./LibraryContext";
import { folderMenuEntries } from "./menuEntries";

/**
 * A folder in a grid with its counts. It opens the folder, accepts dropped drawings and folders,
 * can be dragged itself, and has the same menu as in the sidebar.
 */
export function FolderCard({ folder }: { folder: FolderMeta }) {
  const library = useLibrary();
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const [renaming, setRenaming] = useState(false);
  const dragSource = useDragSource({ kind: "folder", id: folder.id });
  const drop = useFolderDropTarget(folder.id);
  const drawingCount = countDrawingsIn(library.folders, library.drawings ?? [], folder.id);
  const subfolderCount = library.folders.filter((item) => item.parentId === folder.id).length;

  return (
    <article
      className={`folder-card${drop.isOver ? " drop-over" : ""}`}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
      {...dragSource}
      {...drop.handlers}
    >
      <Link
        to={`/f/${folder.id}`}
        className="folder-card-link"
        aria-label={`Open ${folder.name}`}
        draggable={false}
      >
        <span className="folder-card-icon">
          <Folder size={20} strokeWidth={1.6} />
        </span>
      </Link>
      <div className="folder-card-body">
        {renaming ? (
          <InlineRename
            initial={folder.name}
            onDone={(name) => {
              setRenaming(false);
              if (name) void library.renameFolder(folder.id, name);
            }}
          />
        ) : (
          <Link to={`/f/${folder.id}`} className="card-name" title={folder.name} draggable={false}>
            {folder.name}
          </Link>
        )}
        <span className="card-meta">
          {drawingCount} {drawingCount === 1 ? "drawing" : "drawings"}
          {subfolderCount > 0
            ? ` · ${subfolderCount} ${subfolderCount === 1 ? "folder" : "folders"}`
            : ""}
        </span>
      </div>
      <button
        type="button"
        className="card-more inline"
        aria-label={`Actions for ${folder.name}`}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setMenuAt({ x: rect.left, y: rect.bottom + 4 });
        }}
      >
        <MoreHorizontal size={16} />
      </button>
      {menuAt && (
        <Menu
          position={menuAt}
          onClose={() => setMenuAt(null)}
          entries={folderMenuEntries(
            folder,
            library,
            () => setRenaming(true),
            () => undefined,
          )}
        />
      )}
    </article>
  );
}
