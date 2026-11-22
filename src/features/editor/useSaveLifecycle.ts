import { useEffect } from "react";
import type { SaveController } from "./SaveController";
import { isSaveShortcut } from "./saveShortcut";

/**
 * Makes sure edits are saved at the moments the page might go away, and warns if they are not.
 * Ctrl or Cmd+S saves at once. It is captured on the window and stopped so Excalidraw's own
 * save-to-file shortcut does not also run. Edits are saved when the tab is hidden or the page is
 * leaving, since later timers may never run, and when the editor closes. The browser is asked to
 * warn before the tab closes, but only while there are unsaved edits.
 */
export function useSaveLifecycle(controller: SaveController): void {
  useEffect(() => {
    const flush = () => void controller.flush();
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSaveShortcut(event)) return;
      event.preventDefault();
      event.stopPropagation();
      flush();
    };
    const onVisibility = () => document.visibilityState === "hidden" && flush();
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!controller.isPending()) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", onBeforeUnload);
      flush();
    };
  }, [controller]);
}
