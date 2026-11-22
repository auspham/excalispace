import { useEffect } from "react";
import { previewNav } from "./previewNavigation";

/**
 * Left and right arrows move to the older and newer version. They are handled on the window, not on
 * the dialog: after a navigation button becomes disabled, focus leaves the dialog and key handlers
 * on it stop firing.
 */
export function usePreviewKeys(
  index: number,
  count: number,
  onNavigate: (index: number) => void,
): void {
  useEffect(() => {
    const nav = previewNav(index, count);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "ArrowLeft" && nav.hasOlder) onNavigate(nav.older);
      if (event.key === "ArrowRight" && nav.hasNewer) onNavigate(nav.newer);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, count, onNavigate]);
}
