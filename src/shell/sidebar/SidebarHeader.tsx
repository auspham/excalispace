import { SquarePen } from "lucide-react";
import { SidebarToggle } from "../SidebarToggle";

/** The app name and mark, with the button that hides the sidebar. */
export function SidebarHeader() {
  return (
    <div className="sidebar-header">
      <div className="brand">
        <span className="brand-mark">
          <SquarePen size={14} strokeWidth={2} />
        </span>
        <span className="brand-name">Excalidraw</span>
      </div>
      <SidebarToggle />
    </div>
  );
}
