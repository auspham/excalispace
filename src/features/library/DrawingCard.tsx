import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { DrawingMeta } from "../../domain/drawing";
import { formatRelativeTime } from "../../shared/time";

interface DrawingCardProps {
  meta: DrawingMeta;
  onRename: (meta: DrawingMeta, name: string) => void;
  onDuplicate: (meta: DrawingMeta) => void;
  onDelete: (meta: DrawingMeta) => void;
}

export function DrawingCard({ meta, onRename, onDuplicate, onDelete }: DrawingCardProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(meta.name);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !meta.thumbnail) return;
    const url = URL.createObjectURL(meta.thumbnail);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [meta.thumbnail]);

  const commitRename = () => {
    const name = draftName.trim();
    setEditing(false);
    if (name && name !== meta.name) onRename(meta, name);
    else setDraftName(meta.name);
  };

  return (
    <article className="card">
      <Link to={`/d/${meta.id}`} className="card-preview" aria-label={`Open ${meta.name}`}>
        {meta.thumbnail ? (
          <img ref={imageRef} alt="" />
        ) : (
          <span className="card-placeholder">No preview</span>
        )}
      </Link>
      <div className="card-body">
        {editing ? (
          <input
            className="card-rename"
            value={draftName}
            autoFocus
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitRename();
              if (event.key === "Escape") {
                setDraftName(meta.name);
                setEditing(false);
              }
            }}
          />
        ) : (
          <Link to={`/d/${meta.id}`} className="card-name" title={meta.name}>
            {meta.name}
          </Link>
        )}
        <span className="card-time">{formatRelativeTime(meta.updatedAt)}</span>
        <div className="card-actions">
          <button type="button" onClick={() => setEditing(true)}>
            Rename
          </button>
          <button type="button" onClick={() => onDuplicate(meta)}>
            Duplicate
          </button>
          <button type="button" className="danger" onClick={() => onDelete(meta)}>
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
