export type PresentationAction = "next" | "prev" | "first" | "last" | "exit" | "laser";

export interface KeyLike {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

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

export const stepIndex = (current: number, delta: number, count: number): number =>
  Math.min(Math.max(current + delta, 0), Math.max(count - 1, 0));
