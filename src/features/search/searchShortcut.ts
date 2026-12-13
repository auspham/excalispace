import type { ShortcutEvent } from "../editor/saveShortcut";

/** Whether a key press opens the search: Ctrl+Shift+F, or Cmd+Shift+F on a Mac. */
export const isSearchShortcut = (event: ShortcutEvent): boolean =>
  (event.ctrlKey || event.metaKey) &&
  event.shiftKey &&
  !event.altKey &&
  event.key.toLowerCase() === "f";
