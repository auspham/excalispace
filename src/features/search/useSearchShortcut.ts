import { useEffect } from "react";
import { isSearchShortcut } from "./searchShortcut";

/**
 * Opens the search on Ctrl+Shift+F (Cmd+Shift+F on a Mac) from any page. It listens in the capture
 * phase so the editor's canvas cannot swallow the key first.
 */
export function useSearchShortcut(openSearch: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [openSearch]);
}
