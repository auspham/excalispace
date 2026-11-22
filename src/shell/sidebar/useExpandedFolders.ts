import { useCallback, useMemo, useState } from "react";
import type { FolderId } from "../../domain/folder";
import { useLibrary } from "../../features/library/LibraryContext";
import { useOpenItem } from "../../features/library/useOpenItem";
import { readExpanded, withAncestors, writeExpanded } from "./expandedFolders";

/** Which folders of the tree are open, with ways to open and toggle them. The choice is remembered. */
export function useExpandedFolders() {
  const { folders, drawings } = useLibrary();
  const open = useOpenItem();
  const [opened, setOpened] = useState<ReadonlySet<FolderId>>(() => new Set(readExpanded()));

  const openDrawing = drawings?.find((meta) => meta.id === open.drawingId);
  const revealId = (open.folderId as FolderId | undefined) ?? openDrawing?.folderId ?? null;
  const expanded = useMemo(
    () => withAncestors(opened, folders, revealId),
    [opened, folders, revealId],
  );

  const update = useCallback((change: (next: Set<FolderId>) => void) => {
    setOpened((current) => {
      const next = new Set(current);
      change(next);
      writeExpanded(next);
      return next;
    });
  }, []);

  const expand = useCallback((id: FolderId) => update((next) => next.add(id)), [update]);
  const toggle = useCallback(
    (id: FolderId) => update((next) => (expanded.has(id) ? next.delete(id) : next.add(id))),
    [update, expanded],
  );
  return useMemo(() => ({ expanded, expand, toggle }), [expanded, expand, toggle]);
}
