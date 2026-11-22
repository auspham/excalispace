import { Home, Trash2 } from "lucide-react";
import { NavLink } from "react-router";
import { useLibrary } from "../../features/library/LibraryContext";
import { classNames } from "../../shared/classNames";
import { useShell } from "../ShellContext";

const linkClass = ({ isActive }: { isActive: boolean }): string =>
  classNames("nav-link", isActive && "active");

/** The two fixed destinations: Home, and Recently deleted with how many drawings it holds. */
export function SidebarNav() {
  const { trashed } = useLibrary();
  const { closeSidebarIfNarrow } = useShell();

  return (
    <nav className="sidebar-nav" aria-label="Primary">
      <NavLink to="/" end className={linkClass} onClick={closeSidebarIfNarrow}>
        <Home size={16} strokeWidth={1.75} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/trash" className={linkClass} onClick={closeSidebarIfNarrow}>
        <Trash2 size={16} strokeWidth={1.75} />
        <span>Recently deleted</span>
        {trashed.length > 0 && <span className="nav-count">{trashed.length}</span>}
      </NavLink>
    </nav>
  );
}
