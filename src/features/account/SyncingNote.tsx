import { Spinner } from "../../shared/Spinner";

/** A line with a spinner, telling the user their drawings are being fetched. */
export function SyncingNote({ className }: { className: string }) {
  return (
    <p className={className} role="status" aria-live="polite">
      <Spinner /> Syncing your drawings from GitHub...
    </p>
  );
}
