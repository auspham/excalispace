import type { LucideIcon } from "lucide-react";

/** A clickable choice in a menu. */
export interface MenuItemEntry {
  kind: "item";
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  indent?: number;
}

/** A choice that expands in place to show more choices. */
export interface MenuSubmenuEntry {
  kind: "submenu";
  label: string;
  icon?: LucideIcon;
  entries: MenuEntry[];
}

/** An item, a separator, or a submenu inside a menu. */
export type MenuEntry = MenuItemEntry | { kind: "separator" } | MenuSubmenuEntry;

/** Where to open a menu, in screen pixels. */
export interface MenuPosition {
  x: number;
  y: number;
}
