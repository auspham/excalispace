import { Trash2 } from "lucide-react";
import { TRASH_RETENTION_MS } from "../../shared/constants";
import { PageFrame } from "../../shell/PageFrame";
import { useLibrary } from "../library/LibraryContext";
import { TrashRow } from "./TrashRow";

const DAY_MS = 86_400_000;

/**
 * Recently deleted drawings, with restore, delete forever and empty trash. Drawings are removed for
 * good automatically after the retention period.
 */
export function TrashPage() {
  const { trashed, drawings, emptyTrash } = useLibrary();
  if (drawings === null) return <div className="page-message">Loading...</div>;

  return (
    <PageFrame>
      <header className="folder-header">
        <h1 className="folder-title">Recently deleted</h1>
        <p className="muted trash-note">
          Drawings are removed for good after {Math.round(TRASH_RETENTION_MS / DAY_MS)} days.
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
          {trashed.map((meta) => (
            <TrashRow key={meta.id} meta={meta} />
          ))}
        </ul>
      )}
    </PageFrame>
  );
}
