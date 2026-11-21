import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import type { DrawingMeta } from "../domain/drawing";
import { DrawingIcon, MoreIcon } from "./icons";

interface SidebarItemProps {
  meta: DrawingMeta;
  onNavigate: () => void;
  onRename: (meta: DrawingMeta, name: string) => void;
  onDuplicate: (meta: DrawingMeta) => void;
  onDelete: (meta: DrawingMeta) => void;
}

export function SidebarItem({
  meta,
  onNavigate,
  onRename,
  onDuplicate,
  onDelete,
}: SidebarItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(meta.name);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const commit = () => {
    const name = draft.trim();
    setEditing(false);
    if (name && name !== meta.name) onRename(meta, name);
    else setDraft(meta.name);
  };

  const run = (action: (meta: DrawingMeta) => void) => {
    setMenuOpen(false);
    action(meta);
  };

  return (
    <div
      ref={rootRef}
      className="sidebar-item-wrap"
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuOpen(true);
      }}
    >
      {editing ? (
        <div className="sidebar-item editing">
          <DrawingIcon size={16} />
          <input
            value={draft}
            autoFocus
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit();
              if (event.key === "Escape") {
                setDraft(meta.name);
                setEditing(false);
              }
            }}
          />
        </div>
      ) : (
        <NavLink
          to={`/d/${meta.id}`}
          className={({ isActive }) => `sidebar-item${isActive ? " active" : ""}`}
          onClick={onNavigate}
          title={meta.name}
        >
          <DrawingIcon size={16} />
          <span className="sidebar-item-name">{meta.name}</span>
        </NavLink>
      )}
      {!editing && (
        <button
          type="button"
          className="icon-button sidebar-item-more"
          aria-label={`Actions for ${meta.name}`}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MoreIcon size={16} />
        </button>
      )}
      {menuOpen && (
        <div className="popover-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setDraft(meta.name);
              setEditing(true);
            }}
          >
            Rename
          </button>
          <button type="button" role="menuitem" onClick={() => run(onDuplicate)}>
            Duplicate
          </button>
          <button type="button" role="menuitem" className="danger" onClick={() => run(onDelete)}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
