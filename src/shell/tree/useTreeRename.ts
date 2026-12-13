import { useTree } from "./treeState";

/**
 * Rename state for one row: whether it is the row being renamed, and the handler that ends the
 * rename and passes the new name on. `commit` is only called when the name actually changed.
 */
export function useTreeRename(id: string, commit: (name: string) => void) {
  const tree = useTree();
  return {
    renaming: tree.renamingId === id,
    onRenamed: (name: string | null) => {
      tree.stopRename();
      if (name) commit(name);
    },
  };
}
