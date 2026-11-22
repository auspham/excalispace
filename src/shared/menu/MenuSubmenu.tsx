import { ChevronRight } from "lucide-react";
import { classNames } from "../classNames";
import { MenuItem } from "./MenuItem";
import type { MenuSubmenuEntry } from "./menuTypes";

interface MenuSubmenuProps {
  entry: MenuSubmenuEntry;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/** A choice that expands in place to list more choices. Only items and separators nest in it. */
export function MenuSubmenu({ entry, open, onToggle, onClose }: MenuSubmenuProps) {
  const Icon = entry.icon;

  return (
    <div>
      <button
        type="button"
        role="menuitem"
        aria-expanded={open}
        className="menu-item"
        onClick={onToggle}
      >
        {Icon && <Icon size={15} strokeWidth={1.75} />}
        <span>{entry.label}</span>
        <ChevronRight size={14} className={classNames("menu-chevron", open && "open")} />
      </button>
      {open && (
        <div className="menu-submenu">
          {entry.entries.map((sub, index) =>
            sub.kind === "item" ? (
              <MenuItem key={index} entry={sub} onClose={onClose} />
            ) : (
              <div key={index} className="menu-separator" />
            ),
          )}
        </div>
      )}
    </div>
  );
}
