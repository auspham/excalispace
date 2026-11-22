import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { previewNav } from "./previewNavigation";

interface PreviewFooterProps {
  index: number;
  count: number;
  onNavigate: (index: number) => void;
  onRestore: () => void;
}

/** Older and newer buttons with the position among versions, and the restore button. */
export function PreviewFooter({ index, count, onNavigate, onRestore }: PreviewFooterProps) {
  const nav = previewNav(index, count);

  return (
    <footer className="preview-footer">
      <div className="preview-nav">
        <button
          type="button"
          className="button"
          onClick={() => onNavigate(nav.older)}
          disabled={!nav.hasOlder}
          aria-label="Older version"
        >
          <ChevronLeft size={16} strokeWidth={1.75} /> Older
        </button>
        <span className="muted preview-position">
          Version {nav.position} of {count}
        </span>
        <button
          type="button"
          className="button"
          onClick={() => onNavigate(nav.newer)}
          disabled={!nav.hasNewer}
          aria-label="Newer version"
        >
          Newer <ChevronRight size={16} strokeWidth={1.75} />
        </button>
      </div>
      <button type="button" className="button primary" onClick={onRestore}>
        <RotateCcw size={15} strokeWidth={1.75} /> Restore this version
      </button>
    </footer>
  );
}
