import type { MenuPosition } from "./menuTypes";

interface Size {
  width: number;
  height: number;
}

/** Smallest gap kept between a menu and the window edge. */
export const VIEWPORT_MARGIN = 8;

/**
 * Moves a menu's corner so the whole menu stays inside the window, keeping a margin from every
 * edge. A menu bigger than the window sticks to the top left rather than going off screen.
 */
export function clampToViewport(
  position: MenuPosition,
  menu: Size,
  viewport: Size,
  margin: number = VIEWPORT_MARGIN,
): MenuPosition {
  const fit = (wanted: number, menuSize: number, viewportSize: number) =>
    Math.max(margin, Math.min(wanted, viewportSize - menuSize - margin));
  return {
    x: fit(position.x, menu.width, viewport.width),
    y: fit(position.y, menu.height, viewport.height),
  };
}
