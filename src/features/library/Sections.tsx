import type { ReactNode } from "react";
import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { DrawingCard } from "./DrawingCard";
import { FolderCard } from "./FolderCard";

interface DrawingsSectionProps {
  title: string;
  icon?: ReactNode;
  drawings: readonly DrawingMeta[];
  showLocation?: boolean;
  emptyMessage?: ReactNode;
}

/** A titled grid of drawing cards. Hidden when empty, unless an `emptyMessage` is given to show. */
export function DrawingsSection({
  title,
  icon,
  drawings,
  showLocation = false,
  emptyMessage,
}: DrawingsSectionProps) {
  if (drawings.length === 0 && !emptyMessage) return null;

  return (
    <section className="section">
      <h2 className="section-title">
        {icon} {title}
      </h2>
      {drawings.length === 0 ? (
        emptyMessage
      ) : (
        <div className="grid">
          {drawings.map((meta) => (
            <DrawingCard key={meta.id} meta={meta} showLocation={showLocation} />
          ))}
        </div>
      )}
    </section>
  );
}

/** A titled grid of folder cards. Hidden when there are no folders. */
export function FoldersSection({ folders }: { folders: readonly FolderMeta[] }) {
  if (folders.length === 0) return null;

  return (
    <section className="section">
      <h2 className="section-title">Folders</h2>
      <div className="grid folders">
        {folders.map((folder) => (
          <FolderCard key={folder.id} folder={folder} />
        ))}
      </div>
    </section>
  );
}
