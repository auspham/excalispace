import { useState } from "react";

/**
 * State for renaming something in place. `onRenamed` is passed to the text field and ends the
 * rename; `commit` receives the new name only when the user actually changed it.
 */
export function useRenaming(commit: (name: string) => void) {
  const [renaming, setRenaming] = useState(false);
  return {
    renaming,
    start: () => setRenaming(true),
    onRenamed: (name: string | null) => {
      setRenaming(false);
      if (name) commit(name);
    },
  };
}
