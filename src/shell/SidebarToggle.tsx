import { PanelLeft } from "lucide-react";
import { useShell } from "./ShellContext";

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
