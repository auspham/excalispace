import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from "react";

/** Screens narrower than this show the sidebar as an overlay instead of a column. */
const NARROW_QUERY = "(max-width: 760px)";

interface ShellValue {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebarIfNarrow: () => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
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
    }),
    [sidebarOpen, toggleSidebar, closeSidebarIfNarrow, settingsOpen, openSettings, closeSettings],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

/** The shared shell state. Throws outside a `ShellProvider`. */
export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside a ShellProvider");
  return value;
}
