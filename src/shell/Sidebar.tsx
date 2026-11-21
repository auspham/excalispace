import { useRef } from "react";
import { NavLink } from "react-router";
import { useDrawings } from "../features/drawings/DrawingsContext";
import { useTheme } from "../shared/useTheme";
import { HomeIcon, ImportIcon, MoonIcon, NewDrawingIcon, SunIcon } from "./icons";
import { useShell } from "./ShellContext";
import { SidebarItem } from "./SidebarItem";
import { SidebarToggle } from "./SidebarToggle";

export function Sidebar() {
  const { drawings, createDrawing, importFile, renameDrawing, duplicateDrawing, deleteDrawing } =
    useDrawings();
  const { theme, toggleTheme } = useTheme();
  const { closeSidebarIfNarrow } = useShell();
  const importRef = useRef<HTMLInputElement>(null);

  const sorted = [...(drawings ?? [])].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="brand">Excalidraw</span>
        <div className="sidebar-header-actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => {
              void createDrawing();
              closeSidebarIfNarrow();
            }}
            aria-label="New drawing"
            title="New drawing"
          >
            <NewDrawingIcon />
          </button>
          <SidebarToggle />
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `sidebar-item${isActive ? " active" : ""}`}
          onClick={closeSidebarIfNarrow}
        >
          <HomeIcon size={16} />
          <span className="sidebar-item-name">Home</span>
        </NavLink>
      </nav>

      <div className="sidebar-section-label">Drawings</div>
      <div className="sidebar-list">
        {drawings !== null && sorted.length === 0 && (
          <p className="sidebar-empty">No drawings yet</p>
        )}
        {sorted.map((meta) => (
          <SidebarItem
            key={meta.id}
            meta={meta}
            onNavigate={closeSidebarIfNarrow}
            onRename={(item, name) => void renameDrawing(item.id, name)}
            onDuplicate={(item) => void duplicateDrawing(item.id)}
            onDelete={(item) => void deleteDrawing(item)}
          />
        ))}
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => importRef.current?.click()}
          aria-label="Import .excalidraw file"
          title="Import .excalidraw file"
        >
          <ImportIcon />
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".excalidraw,.json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file)
              void importFile(file).catch(() =>
                window.alert("That file is not a valid Excalidraw drawing."),
              );
          }}
        />
      </div>
    </aside>
  );
}
