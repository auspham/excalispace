import { ChevronRight } from "lucide-react";
import type { FolderMeta } from "../../domain/folder";

interface FolderChevronProps {
  folder: FolderMeta;
  expanded: boolean;
  onToggle: () => void;
}

/** The arrow that opens or closes a folder. */
export function FolderChevron({ folder, expanded, onToggle }: FolderChevronProps) {
  return (
    <button
      type="button"
      className="tree-chevron"
      aria-label={`${expanded ? "Collapse" : "Expand"} ${folder.name}`}
      onClick={onToggle}
    >
      <ChevronRight size={14} strokeWidth={2} className={expanded ? "open" : ""} />
    </button>
  );
}
