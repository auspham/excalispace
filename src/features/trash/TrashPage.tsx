import { RotateCcw, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { TRASH_RETENTION_MS } from "../../shared/constants";
import { Thumbnail } from "../../shared/Thumbnail";
import { daysUntilPurge, formatRelativeTime } from "../../shared/time";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { useLibrary } from "../library/LibraryContext";

/**
 * Recently deleted drawings, with restore, delete forever and empty trash. Drawings are removed for
 * good automatically after the retention period.
 */
export function TrashPage() {
  const { trashed, drawings, restoreDrawing, deleteForever, emptyTrash } = useLibrary();
  if (drawings === null) return <div className="page-message">Loading...</div>;

  return (
    <div className="page">
      <div className="page-bar">
        <SidebarToggle onlyWhenClosed />
      </div>
      <div className="page-content">
        <header className="folder-header">
          <h1 className="folder-title">Recently deleted</h1>
          <p className="muted trash-note">
            Drawings are removed for good after {Math.round(TRASH_RETENTION_MS / 86_400_000)} days.
          </p>
          {trashed.length > 0 && (
            <div className="hero-actions">
              <button type="button" className="button danger" onClick={() => void emptyTrash()}>
                <Trash2 size={16} strokeWidth={1.75} /> Empty trash
              </button>
            </div>
          )}
        </header>

        {trashed.length === 0 ? (
          <p className="muted empty-note">Nothing here. Deleted drawings show up in this list.</p>
        ) : (
          <ul className="trash-list">
            {trashed.map((meta) => {
              const left = daysUntilPurge(meta.deletedAt ?? 0, TRASH_RETENTION_MS);
              return (
                <li key={meta.id} className="trash-row">
                  <div className="trash-thumb">
                    <Thumbnail blob={meta.thumbnail} />
                  </div>
                  <div className="trash-info">
                    <Link to={`/d/${meta.id}`} className="trash-name">
                      {meta.name}
                    </Link>
                    <span className="card-meta">
                      Deleted {formatRelativeTime(meta.deletedAt ?? 0)} · {left}{" "}
                      {left === 1 ? "day" : "days"} left
                    </span>
                  </div>
                  <button
                    type="button"
                    className="button"
                    onClick={() => void restoreDrawing(meta.id)}
                  >
                    <RotateCcw size={15} strokeWidth={1.75} /> Restore
                  </button>
                  <button
                    type="button"
                    className="icon-button danger"
                    aria-label={`Delete ${meta.name} permanently`}
                    title="Delete permanently"
                    onClick={() => void deleteForever(meta)}
                  >
                    <Trash2 size={16} strokeWidth={1.75} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
