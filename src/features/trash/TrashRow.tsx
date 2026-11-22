import { RotateCcw, Trash2 } from "lucide-react";
import { Link } from "react-router";
import type { DrawingMeta } from "../../domain/drawing";
import { TRASH_RETENTION_MS } from "../../shared/constants";
import { IconButton } from "../../shared/IconButton";
import { Thumbnail } from "../../shared/Thumbnail";
import { daysUntilPurge, formatRelativeTime } from "../../shared/time";
import { useLibrary } from "../library/LibraryContext";

/** How long ago a drawing was deleted and how long it has left, such as `Deleted 2 days ago, 28 days left`. */
export function trashSubtitle(deletedAt: number, now: number = Date.now()): string {
  const left = daysUntilPurge(deletedAt, TRASH_RETENTION_MS, now);
  return `Deleted ${formatRelativeTime(deletedAt, now)} · ${left} ${left === 1 ? "day" : "days"} left`;
}

/** A deleted drawing with its preview, how long it has left, and buttons to restore or remove it. */
export function TrashRow({ meta }: { meta: DrawingMeta }) {
  const { restoreDrawing, deleteForever } = useLibrary();

  return (
    <li className="trash-row">
      <div className="trash-thumb">
        <Thumbnail blob={meta.thumbnail} />
      </div>
      <div className="trash-info">
        <Link to={`/d/${meta.id}`} className="trash-name">
          {meta.name}
        </Link>
        <span className="card-meta">{trashSubtitle(meta.deletedAt ?? 0)}</span>
      </div>
      <button type="button" className="button" onClick={() => void restoreDrawing(meta.id)}>
        <RotateCcw size={15} strokeWidth={1.75} /> Restore
      </button>
      <IconButton
        danger
        label={`Delete ${meta.name} permanently`}
        onClick={() => void deleteForever(meta)}
      >
        <Trash2 size={16} strokeWidth={1.75} />
      </IconButton>
    </li>
  );
}
