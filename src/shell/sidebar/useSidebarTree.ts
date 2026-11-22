import { useMemo, useState } from "react";
import { useShell } from "../ShellContext";
import type { TreeState } from "../tree/treeState";
import { useExpandedFolders } from "./useExpandedFolders";

/** Builds the state the tree rows share: open folders, the row being renamed, and navigation. */
export function useSidebarTree(): TreeState {
  const { closeSidebarIfNarrow } = useShell();
  const expansion = useExpandedFolders();
  const [renamingId, setRenamingId] = useState<string | null>(null);

  return useMemo(
    () => ({
      ...expansion,
      renamingId,
      startRename: setRenamingId,
      stopRename: () => setRenamingId(null),
      onNavigate: closeSidebarIfNarrow,
    }),
    [expansion, renamingId, closeSidebarIfNarrow],
  );
}
