import { Search } from "lucide-react";
import { IconButton } from "../../shared/IconButton";
import { useShell } from "../ShellContext";
import { SidebarToggle } from "../SidebarToggle";

/**
 * The app name and mark, with buttons to search the library and to hide the sidebar. The mark is
 * the favicon.
 */
export function SidebarHeader() {
  const { openSearch } = useShell();
  return (
    <div className="sidebar-header">
      <div className="brand">
        <img className="brand-mark" src="/favicon.svg" alt="" width={24} height={24} />
        <span className="brand-name">Excalispace</span>
      </div>
      <div className="sidebar-header-actions">
        <IconButton label="Search (Ctrl+Shift+F)" onClick={openSearch}>
          <Search size={17} strokeWidth={1.75} />
        </IconButton>
        <SidebarToggle />
      </div>
    </div>
  );
}
