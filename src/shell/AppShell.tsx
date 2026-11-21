import { Outlet } from "react-router";
import { Sidebar } from "./Sidebar";
import { useShell } from "./ShellContext";

export function AppShell() {
  const { sidebarOpen, toggleSidebar } = useShell();
  return (
    <div className="shell" data-sidebar={sidebarOpen ? "open" : "closed"}>
      <Sidebar />
      <button
        type="button"
        className="shell-backdrop"
        aria-label="Close sidebar"
        tabIndex={-1}
        onClick={toggleSidebar}
      />
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}
