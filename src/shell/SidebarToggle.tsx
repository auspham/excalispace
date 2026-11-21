import { SidebarIcon } from "./icons";
import { useShell } from "./ShellContext";

export function SidebarToggle({ onlyWhenClosed = false }: { onlyWhenClosed?: boolean }) {
  const { sidebarOpen, toggleSidebar } = useShell();
  if (onlyWhenClosed && sidebarOpen) return null;
  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggleSidebar}
      aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
      title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
    >
      <SidebarIcon />
    </button>
  );
}
