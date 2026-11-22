import { PanelLeft } from "lucide-react";
import { useShell } from "./ShellContext";

/**
 * Button that shows or hides the sidebar. With `onlyWhenClosed` it appears only while the sidebar
 * is
 * hidden, so pages can offer a way to bring it back.
 */
export function SidebarToggle({ onlyWhenClosed = false }: { onlyWhenClosed?: boolean }) {
  const { sidebarOpen, toggleSidebar } = useShell();
  if (onlyWhenClosed && sidebarOpen) return null;
  const label = sidebarOpen ? "Hide sidebar" : "Show sidebar";
  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggleSidebar}
      aria-label={label}
      title={label}
    >
      <PanelLeft size={17} strokeWidth={1.75} />
    </button>
  );
}
