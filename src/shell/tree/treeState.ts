import { createContext, useContext } from "react";
import type { FolderId } from "../../domain/folder";

/**
 * State shared by every row of the tree: which folders are open, which row is being renamed, and a
 * hook to close the sidebar after navigating on small screens.
 */
export interface TreeState {
  expanded: ReadonlySet<FolderId>;
  expand: (id: FolderId) => void;
  toggle: (id: FolderId) => void;
  renamingId: string | null;
  startRename: (id: string) => void;
  stopRename: () => void;
  onNavigate: () => void;
}

/** Provides the tree's shared state to its rows. Provided by the sidebar. */
export const TreeStateContext = createContext<TreeState | null>(null);

/** The tree's shared state. Throws when used outside the sidebar. */
export function useTree(): TreeState {
  const value = useContext(TreeStateContext);
  if (!value) throw new Error("Tree components need a TreeStateContext");
  return value;
}
