import { Spinner } from "../../shared/Spinner";

/**
 * A block where the drawings will appear while they are being fetched, so an empty-looking page
 * is not mistaken for a library with nothing in it.
 */
export function SyncingPanel() {
  return (
    <div className="syncing-panel" role="status" aria-live="polite">
      <Spinner size={22} />
      <div>
        <p className="syncing-title">Syncing your drawings from GitHub...</p>
        <p className="muted">
          They will appear here in a moment, so there is no need to start a new one.
        </p>
      </div>
    </div>
  );
}
