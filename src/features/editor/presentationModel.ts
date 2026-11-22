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

/**
 * Maps a key press to a presentation action. Presenter clickers usually send PageUp and PageDown,
 * so those work alongside the arrows and space. Keys held with Ctrl, Meta or Alt are ignored so
 * browser shortcuts keep working.
 */
export const keyToAction = (event: KeyLike): PresentationAction | null => {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  switch (event.key) {
    case " ":
      return event.shiftKey ? "prev" : "next";
    case "ArrowRight":
    case "ArrowDown":
    case "PageDown":
    case "Enter":
      return "next";
    case "ArrowLeft":
    case "ArrowUp":
    case "PageUp":
    case "Backspace":
      return "prev";
    case "Home":
      return "first";
    case "End":
      return "last";
    case "Escape":
      return "exit";
    case "l":
    case "L":
      return "laser";
    default:
      return null;
  }
};

/** Moves the slide index by `delta`, clamped to the slides that exist. */
export const stepIndex = (current: number, delta: number, count: number): number =>
  Math.min(Math.max(current + delta, 0), Math.max(count - 1, 0));
