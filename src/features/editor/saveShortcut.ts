/** The parts of a keyboard event the shortcut check reads, so it can be tested without a browser. */
export interface ShortcutEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/**
 * Whether a key press is the save shortcut: Ctrl or Cmd with S, and no Shift or Alt. Shift+Ctrl+S is
 * left alone because Excalidraw uses it for something else.
 */
export const isSaveShortcut = (event: ShortcutEvent): boolean =>
  (event.ctrlKey || event.metaKey) &&
  !event.shiftKey &&
  !event.altKey &&
  event.key.toLowerCase() === "s";
