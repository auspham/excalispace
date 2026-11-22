import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MenuItem } from "./menu/MenuItem";
import { MenuSubmenu } from "./menu/MenuSubmenu";
import { clampToViewport } from "./menu/menuPosition";
import type { MenuEntry, MenuPosition } from "./menu/menuTypes";
import { useMenuDismiss } from "./menu/useMenuDismiss";

export type { MenuEntry, MenuPosition } from "./menu/menuTypes";

interface MenuProps {
  position: MenuPosition;
  entries: MenuEntry[];
  onClose: () => void;
}

/**
 * A context or action menu rendered into the page body, so scrolling containers like the sidebar do
 * not clip it. It opens at the click, is nudged to stay inside the window, supports expandable
 * submenus, and closes on an outside click, Escape or the window losing focus.
 */
export function Menu({ position, entries, onClose }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [openSubmenu, setOpenSubmenu] = useState<number | null>(null);
  useMenuDismiss(ref, onClose);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const { x, y } = clampToViewport(position, element.getBoundingClientRect(), {
      width: window.innerWidth,
      height: window.innerHeight,
    });
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
  }, [position, openSubmenu]);

  return createPortal(
    <div
      ref={ref}
      className="menu"
      role="menu"
      style={{ left: position.x, top: position.y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {entries.map((entry, index) => {
        if (entry.kind === "separator") return <div key={index} className="menu-separator" />;
        if (entry.kind === "item") return <MenuItem key={index} entry={entry} onClose={onClose} />;
        const open = openSubmenu === index;
        const toggle = () => setOpenSubmenu(open ? null : index);
        return (
          <MenuSubmenu key={index} entry={entry} open={open} onToggle={toggle} onClose={onClose} />
        );
      })}
    </div>,
    document.body,
  );
}
