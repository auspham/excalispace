import { ChevronRight, Folder, FolderOpen, File, MoreHorizontal } from "lucide-react";
import { type CSSProperties, createContext, useContext, useState } from "react";
import { NavLink, useMatch } from "react-router";
import type { DrawingMeta } from "../domain/drawing";
import type { FolderId, FolderMeta } from "../domain/folder";
import { childFolders, countDrawingsIn } from "../domain/folderTree";
import { sortDrawings } from "../domain/drawing";
import { useLibrary } from "../features/library/LibraryContext";
import { drawingMenuEntries, folderMenuEntries } from "../features/library/menuEntries";
import { InlineRename } from "../shared/InlineRename";
import { useSettings } from "../shared/settings";
import { Menu, type MenuPosition } from "../shared/Menu";
import { useDragSource } from "./useDragSource";
import { useFolderDropTarget } from "./useFolderDropTarget";

/**
 * State shared by every row of the tree: which folders are open, which row is being renamed, and a
 * hook to close the sidebar after navigating on small screens.
 */
interface TreeState {
  expanded: ReadonlySet<FolderId>;
  expand: (id: FolderId) => void;
  toggle: (id: FolderId) => void;
  renamingId: string | null;
  startRename: (id: string) => void;
  stopRename: () => void;
  onNavigate: () => void;
}

/** Provides the tree's shared state to its rows. Provided by the sidebar. */
export const TreeStateContext = createContext<TreeState | null>(null);

const useTree = (): TreeState => {
  const value = useContext(TreeStateContext);
  if (!value) throw new Error("Tree components need a TreeStateContext");
  return value;
};

/** Passes nesting depth to CSS, which turns it into indentation. */
const depthStyle = (depth: number): CSSProperties => ({ "--depth": depth }) as CSSProperties;

/**
 * One level of the tree: its folders first (A to Z), then its drawings in the chosen sort order.
 * A drawing whose folder no longer exists is shown at the root instead of vanishing.
 */
export function TreeLevel({ parentId, depth }: { parentId: FolderId | null; depth: number }) {
  const { drawings, folders } = useLibrary();
  const { settings } = useSettings();
  const folderIds = new Set(folders.map((folder) => folder.id));
  const items = sortDrawings(drawings ?? [], settings.sort).filter((meta) =>
    parentId === null
      ? meta.folderId === null || !folderIds.has(meta.folderId)
      : meta.folderId === parentId,
  );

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

/**
 * A folder row. It is a drag source and a drop target, expands and collapses, and has a menu on
 * right click or the more button.
 */
function FolderNode({ folder, depth }: { folder: FolderMeta; depth: number }) {
  const library = useLibrary();
  const tree = useTree();
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const activeFolderId = useMatch("/f/:folderId")?.params.folderId;
  const dragSource = useDragSource({ kind: "folder", id: folder.id });
  const drop = useFolderDropTarget(folder.id);
  const isExpanded = tree.expanded.has(folder.id);
  const isRenaming = tree.renamingId === folder.id;
  const count = countDrawingsIn(library.folders, library.drawings ?? [], folder.id);
  const FolderIcon = isExpanded ? FolderOpen : Folder;

  return (
    <div role="treeitem" aria-expanded={isExpanded}>
      <div
        className={`tree-row${activeFolderId === folder.id ? " active" : ""}${drop.isOver ? " drop-over" : ""}`}
        style={depthStyle(depth)}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenuAt({ x: event.clientX, y: event.clientY });
        }}
        {...dragSource}
        {...drop.handlers}
      >
        <button
          type="button"
          className="tree-chevron"
          aria-label={isExpanded ? `Collapse ${folder.name}` : `Expand ${folder.name}`}
          onClick={() => tree.toggle(folder.id)}
        >
          <ChevronRight size={14} strokeWidth={2} className={isExpanded ? "open" : ""} />
        </button>
        {isRenaming ? (
          <span className="tree-link">
            <FolderIcon size={16} strokeWidth={1.75} className="tree-icon folder" />
            <InlineRename
              initial={folder.name}
              onDone={(name) => {
                tree.stopRename();
                if (name) void library.renameFolder(folder.id, name);
              }}
            />
          </span>
        ) : (
          <NavLink
            to={`/f/${folder.id}`}
            className="tree-link"
            title={folder.name}
            draggable={false}
            onClick={() => {
              tree.expand(folder.id);
              tree.onNavigate();
            }}
          >
            <FolderIcon size={16} strokeWidth={1.75} className="tree-icon folder" />
            <span className="tree-name">{folder.name}</span>
          </NavLink>
        )}
        {!isRenaming && count > 0 && <span className="tree-count">{count}</span>}
        {!isRenaming && (
          <button
            type="button"
            className="tree-more"
            aria-label={`Actions for ${folder.name}`}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              setMenuAt({ x: rect.left, y: rect.bottom + 4 });
            }}
          >
            <MoreHorizontal size={15} />
          </button>
        )}
      </div>
      {isExpanded && (
        <div role="group">
          <TreeLevel parentId={folder.id} depth={depth + 1} />
        </div>
      )}
      {menuAt && (
        <Menu
          position={menuAt}
          onClose={() => setMenuAt(null)}
          entries={folderMenuEntries(
            folder,
            library,
            () => tree.startRename(folder.id),
            (created) => {
              tree.expand(folder.id);
              tree.startRename(created.id);
            },
          )}
        />
      )}
    </div>
  );
}

/** A drawing row. It is a drag source, opens the drawing, and has a menu like folders do. */
export function DrawingRow({ meta, depth }: { meta: DrawingMeta; depth: number }) {
  const library = useLibrary();
  const tree = useTree();
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const dragSource = useDragSource({ kind: "drawing", id: meta.id });
  const isRenaming = tree.renamingId === meta.id;

  return (
    <div
      role="treeitem"
      aria-selected={false}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <div className="tree-row drawing" style={depthStyle(depth)} {...dragSource}>
        <span className="tree-chevron spacer" />
        {isRenaming ? (
          <span className="tree-link">
            <File size={16} strokeWidth={1.75} className="tree-icon" />
            <InlineRename
              initial={meta.name}
              onDone={(name) => {
                tree.stopRename();
                if (name) void library.renameDrawing(meta.id, name);
              }}
            />
          </span>
        ) : (
          <NavLink
            to={`/d/${meta.id}`}
            className={({ isActive }) => `tree-link${isActive ? " active" : ""}`}
            title={meta.name}
            draggable={false}
            onClick={tree.onNavigate}
          >
            <File size={16} strokeWidth={1.75} className="tree-icon" />
            <span className="tree-name">{meta.name}</span>
          </NavLink>
        )}
        {!isRenaming && (
          <button
            type="button"
            className="tree-more"
            aria-label={`Actions for ${meta.name}`}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              setMenuAt({ x: rect.left, y: rect.bottom + 4 });
            }}
          >
            <MoreHorizontal size={15} />
          </button>
        )}
      </div>
      {menuAt && (
        <Menu
          position={menuAt}
          onClose={() => setMenuAt(null)}
          entries={drawingMenuEntries(meta, library, () => tree.startRename(meta.id))}
        />
      )}
    </div>
  );
}
