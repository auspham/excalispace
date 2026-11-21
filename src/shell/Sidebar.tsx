import { FolderPlus, Home, Moon, Settings, SquarePen, Sun, Upload } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { NavLink, useMatch } from "react-router";
import type { FolderId } from "../domain/folder";
import { pathTo } from "../domain/folderTree";
import { useImportPicker } from "../features/library/useImportPicker";
import { useLibrary } from "../features/library/LibraryContext";
import { useAppearance } from "../shared/appearance";
import { useShell } from "./ShellContext";
import { SidebarToggle } from "./SidebarToggle";
import { TreeLevel, TreeStateContext } from "./SidebarTree";
import { useFolderDropTarget } from "./useFolderDropTarget";

const EXPANDED_STORAGE_KEY = "excalidraw-manager:expanded-folders";

const readExpanded = (): FolderId[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EXPANDED_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? (parsed.filter((id) => typeof id === "string") as FolderId[])
      : [];
  } catch {
    return [];
  }
};

const writeExpanded = (ids: ReadonlySet<FolderId>): void => {
  try {
    localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    return;
  }
};

export function Sidebar() {
  const library = useLibrary();
  const { appTheme, toggleAppTheme } = useAppearance();
  const { closeSidebarIfNarrow, openSettings } = useShell();
  const importer = useImportPicker();
  const rootDrop = useFolderDropTarget(null);
  const [stored, setStored] = useState<ReadonlySet<FolderId>>(() => new Set(readExpanded()));
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const activeFolderId = useMatch("/f/:folderId")?.params.folderId as FolderId | undefined;
  const activeDrawingId = useMatch("/d/:drawingId")?.params.drawingId;
  const revealId =
    activeFolderId ??
    library.drawings?.find((meta) => meta.id === activeDrawingId)?.folderId ??
    null;

  const expanded = useMemo(() => {
    const ids = new Set(stored);
    for (const ancestor of pathTo(library.folders, revealId)) ids.add(ancestor.id);
    return ids;
  }, [stored, library.folders, revealId]);

  const update = useCallback((change: (next: Set<FolderId>) => void) => {
    setStored((current) => {
      const next = new Set(current);
      change(next);
      writeExpanded(next);
      return next;
    });
  }, []);

  const tree = useMemo(
    () => ({
      expanded,
      expand: (id: FolderId) => update((next) => next.add(id)),
      toggle: (id: FolderId) =>
        update((next) => {
          if (expanded.has(id)) next.delete(id);
          else next.add(id);
        }),
      renamingId,
      startRename: setRenamingId,
      stopRename: () => setRenamingId(null),
      onNavigate: closeSidebarIfNarrow,
    }),
    [expanded, update, renamingId, closeSidebarIfNarrow],
  );

  const createFolder = async () => {
    const created = await library.createFolder(null);
    if (created) setRenamingId(created.id);
  };

  const hasContent = (library.drawings?.length ?? 0) + library.folders.length > 0;

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <span className="brand-mark">
            <SquarePen size={14} strokeWidth={2} />
          </span>
          <span className="brand-name">Excalidraw</span>
        </div>
        <SidebarToggle />
      </div>

      <nav className="sidebar-nav" aria-label="Primary">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          onClick={closeSidebarIfNarrow}
        >
          <Home size={16} strokeWidth={1.75} />
          <span>Home</span>
        </NavLink>
      </nav>

      <div
        className={`sidebar-section${rootDrop.isOver ? " drop-over" : ""}`}
        {...rootDrop.handlers}
      >
        <div className="sidebar-section-header">
          <span className="sidebar-section-label">Library</span>
          <div className="sidebar-section-actions">
            <button
              type="button"
              className="icon-button small"
              onClick={() => {
                void library.createDrawing(null);
                closeSidebarIfNarrow();
              }}
              aria-label="New drawing"
              title="New drawing"
            >
              <SquarePen size={15} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="icon-button small"
              onClick={() => void createFolder()}
              aria-label="New folder"
              title="New folder"
            >
              <FolderPlus size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="tree" role="tree">
          <TreeStateContext.Provider value={tree}>
            <TreeLevel parentId={null} depth={0} />
          </TreeStateContext.Provider>
          {library.drawings !== null && !hasContent && (
            <p className="sidebar-empty">Nothing here yet. Create a drawing or a folder.</p>
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="icon-button"
          onClick={toggleAppTheme}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {appTheme === "dark" ? (
            <Sun size={16} strokeWidth={1.75} />
          ) : (
            <Moon size={16} strokeWidth={1.75} />
          )}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={openSettings}
          aria-label="Settings"
          title="Settings"
        >
          <Settings size={16} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={importer.open}
          aria-label="Import .excalidraw file"
          title="Import .excalidraw file"
        >
          <Upload size={16} strokeWidth={1.75} />
        </button>
        {importer.input}
      </div>
    </aside>
  );
}
