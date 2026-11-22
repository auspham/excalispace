import { classNames } from "../classNames";
import type { MenuItemEntry } from "./menuTypes";

/** Pixels of indent added per level, for choices that stand for nested folders. */
const INDENT_STEP_PX = 14;

/** One choice in a menu. Choosing it closes the menu, then runs its action. */
export function MenuItem({ entry, onClose }: { entry: MenuItemEntry; onClose: () => void }) {
  const Icon = entry.icon;
  const style = entry.indent ? { paddingLeft: 10 + entry.indent * INDENT_STEP_PX } : undefined;

  return (
    <button
      type="button"
      role="menuitem"
      className={classNames("menu-item", entry.danger && "danger")}
      style={style}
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
}
