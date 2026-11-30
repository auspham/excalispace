import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from "react";
import type { FolderId } from "../domain/folder";
import { type ImportTargetState, useImportTarget } from "./useImportTarget";
import { useSearchOpen } from "./useSearchOpen";

/** Screens narrower than this show the sidebar as an overlay instead of a column. */
const NARROW_QUERY = "(max-width: 760px)";

interface ShellValue {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebarIfNarrow: () => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  /** Where the import dialog will put drawings, or null while it is closed. */
  importTarget: ImportTargetState;
  openImport: (folderId?: FolderId | null) => void;
  closeImport: () => void;
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}

const ShellContext = createContext<ShellValue | null>(null);

/**
 * Holds UI state shared across the page: whether the sidebar is open (closed by default on small
 * screens) and whether the settings dialog is open.
 */
export function ShellProvider({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(() => !window.matchMedia(NARROW_QUERY).matches);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const { importTarget, openImport, closeImport } = useImportTarget();
  const search = useSearchOpen();

  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), []);
  const closeSidebarIfNarrow = useCallback(() => {
    if (window.matchMedia(NARROW_QUERY).matches) setSidebarOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      sidebarOpen,
      toggleSidebar,
      closeSidebarIfNarrow,
      settingsOpen,
      openSettings,
      closeSettings,
      importTarget,
      openImport,
      closeImport,
      ...search,
    }),
    [
      sidebarOpen,
      toggleSidebar,
      closeSidebarIfNarrow,
      settingsOpen,
      openSettings,
      closeSettings,
      importTarget,
      openImport,
      closeImport,
      search,
    ],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

/** The shared shell state. Throws outside a `ShellProvider`. */
export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside a ShellProvider");
  return value;
}
