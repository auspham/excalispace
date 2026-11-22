import { ChevronRight, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** An item, a separator, or a submenu inside a menu. */
export type MenuEntry =
  | {
      kind: "item";
      label: string;
      icon?: LucideIcon;
      onSelect: () => void;
      danger?: boolean;
      disabled?: boolean;
      indent?: number;
    }
  | { kind: "separator" }
  | { kind: "submenu"; label: string; icon?: LucideIcon; entries: MenuEntry[] };

/** Where to open a menu, in screen pixels. */
export interface MenuPosition {
  x: number;
  y: number;
}

interface MenuProps {
  position: MenuPosition;
  entries: MenuEntry[];
  onClose: () => void;
}

/** Smallest gap kept between a menu and the window edge. */
const VIEWPORT_MARGIN = 8;

/**
 * A context or action menu rendered into the page body, so scrolling containers like the sidebar do
 * not clip it. It opens at the click, is nudged to stay inside the window, supports expandable
 * submenus, and closes on an outside click, Escape or the window losing focus.
 */
export function Menu({ position, entries, onClose }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [openSubmenu, setOpenSubmenu] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    element.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(position.x, window.innerWidth - width - VIEWPORT_MARGIN))}px`;
    element.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(position.y, window.innerHeight - height - VIEWPORT_MARGIN))}px`;
  }, [position.x, position.y, openSubmenu]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onClose);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  const renderItem = (entry: Extract<MenuEntry, { kind: "item" }>, key: string) => {
    const Icon = entry.icon;
    return (
      <button
        key={key}
        type="button"
        role="menuitem"
        className={`menu-item${entry.danger ? " danger" : ""}`}
        style={entry.indent ? { paddingLeft: 10 + entry.indent * 14 } : undefined}
        disabled={entry.disabled}
        onClick={() => {
          onClose();
          entry.onSelect();
        }}
      >
        {Icon && <Icon size={15} strokeWidth={1.75} />}
        <span>{entry.label}</span>
      </button>
    );
  };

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
        if (entry.kind === "item") return renderItem(entry, String(index));
        const Icon = entry.icon;
        const open = openSubmenu === index;
        return (
          <div key={index}>
            <button
              type="button"
              role="menuitem"
              aria-expanded={open}
              className="menu-item"
              onClick={() => setOpenSubmenu(open ? null : index)}
            >
              {Icon && <Icon size={15} strokeWidth={1.75} />}
              <span>{entry.label}</span>
              <ChevronRight size={14} className={`menu-chevron${open ? " open" : ""}`} />
            </button>
            {open && (
              <div className="menu-submenu">
                {entry.entries.map((sub, subIndex) =>
                  sub.kind === "item" ? (
                    renderItem(sub, `${index}-${subIndex}`)
                  ) : (
                    <div key={`${index}-${subIndex}`} className="menu-separator" />
                  ),
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
