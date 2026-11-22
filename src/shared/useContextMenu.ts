import { type MouseEvent, useState } from "react";
import type { MenuPosition } from "./Menu";

/**
 * State for a menu that opens either at the pointer (right click) or just below a button. Render a
 * `Menu` at `position` while it is not null, and call `close` when it asks to close.
 */
export function useContextMenu() {
  const [position, setPosition] = useState<MenuPosition | null>(null);

  return {
    position,
    close: () => setPosition(null),
    onContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      setPosition({ x: event.clientX, y: event.clientY });
    },
    openBelow: (event: MouseEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setPosition({ x: rect.left, y: rect.bottom + 4 });
    },
  };
}
