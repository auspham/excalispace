import { Outlet } from "react-router";
import { DropOverlay } from "../features/import/DropOverlay";
import { ImportDialog } from "../features/import/ImportDialog";
import { useLibraryFileDrop } from "../features/import/useLibraryFileDrop";
import { UpdateNotice } from "../features/pwa/UpdateNotice";
import { SearchDialog } from "../features/search/SearchDialog";
import { useOpenSettingsAfterSignIn } from "../features/account/useOpenSettingsAfterSignIn";
import { DragProvider } from "./DragContext";
import { SettingsDialog } from "./settings/SettingsDialog";
import { Sidebar } from "./sidebar/Sidebar";
import { useShell } from "./ShellContext";

/**
 * The page frame: sidebar, content area, settings dialog, and a backdrop that closes the sidebar
 * on small screens.
 */
export function AppShell() {
  const { sidebarOpen, toggleSidebar } = useShell();
  useOpenSettingsAfterSignIn();
  const dropping = useLibraryFileDrop();
  return (
    <DragProvider>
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
        <SettingsDialog />
        <ImportDialog />
        <SearchDialog />
        {dropping && <DropOverlay />}
        <UpdateNotice />
      </div>
    </DragProvider>
  );
}
