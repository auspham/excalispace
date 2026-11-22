import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { InlineRename } from "../../shared/InlineRename";

interface TreeRowNameProps {
  to: string;
  name: string;
  icon: ReactNode;
  renaming: boolean;
  onRenamed: (name: string | null) => void;
  onOpen: () => void;
  className?: string | ((state: { isActive: boolean }) => string);
}

/** The icon and name of a row: a link that opens the item, or a text field while it is renamed. */
export function TreeRowName({
  to,
  name,
  icon,
  renaming,
  onRenamed,
  onOpen,
  className = "tree-link",
}: TreeRowNameProps) {
  if (renaming) {
    return (
      <span className="tree-link">
        {icon}
        <InlineRename initial={name} onDone={onRenamed} />
      </span>
    );
  }
  return (
    <NavLink to={to} className={className} title={name} draggable={false} onClick={onOpen}>
      {icon}
      <span className="tree-name">{name}</span>
    </NavLink>
  );
}
