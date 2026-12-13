/** Things the presenter can do with the keyboard. */
export type PresentationAction = "next" | "prev" | "first" | "last" | "exit" | "laser";

/** The parts of a keyboard event the mapping reads, so it can be tested without a browser. */
export interface KeyLike {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

/** Which action each key triggers. A Map, so inherited names like `constructor` never match. */
const KEY_ACTIONS: ReadonlyMap<string, PresentationAction> = new Map([
  ["ArrowRight", "next"],
  ["ArrowDown", "next"],
  ["PageDown", "next"],
  ["Enter", "next"],
  ["ArrowLeft", "prev"],
  ["ArrowUp", "prev"],
  ["PageUp", "prev"],
  ["Backspace", "prev"],
  ["Home", "first"],
  ["End", "last"],
  ["Escape", "exit"],
  ["l", "laser"],
  ["L", "laser"],
]);

/**
 * Maps a key press to a presentation action. Presenter clickers usually send PageUp and PageDown,
 * so those work alongside the arrows and space. Keys held with Ctrl, Meta or Alt are ignored so
 * browser shortcuts keep working.
 */
export const keyToAction = (event: KeyLike): PresentationAction | null => {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.key === " ") return event.shiftKey ? "prev" : "next";
  return KEY_ACTIONS.get(event.key) ?? null;
};

/** Moves the slide index by `delta`, clamped to the slides that exist. */
export const stepIndex = (current: number, delta: number, count: number): number =>
  Math.min(Math.max(current + delta, 0), Math.max(count - 1, 0));
