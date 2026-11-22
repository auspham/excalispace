import { useEffect } from "react";
import type { SaveController } from "./SaveController";
import { isSaveShortcut } from "./saveShortcut";

/**
 * Saves edits when the page might go away (tab hidden, page leaving, editor closing) and on Ctrl
 * or Cmd+S, and warns before the tab closes while edits are unsaved. The shortcut is captured on
 * the window and stopped so Excalidraw's own save-to-file does not also run.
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
