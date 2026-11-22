import { Folder, Star } from "lucide-react";
import { Link } from "react-router";
import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { InlineRename } from "../../shared/InlineRename";
import { Thumbnail } from "../../shared/Thumbnail";

/** The preview image of a drawing, which opens the drawing. */
export function CardPreview({ meta }: { meta: DrawingMeta }) {
  return (
    <Link
      to={`/d/${meta.id}`}
      className="card-preview"
      aria-label={`Open ${meta.name}`}
      draggable={false}
    >
      <Thumbnail blob={meta.thumbnail} />
    </Link>
  );
}

/** The star that adds a drawing to, or removes it from, favorites. */
export function FavoriteStar({ meta, onToggle }: { meta: DrawingMeta; onToggle: () => void }) {
  const label = meta.favorite ? "Remove from favorites" : "Add to favorites";
  return (
    <button
      type="button"
      className={`card-star${meta.favorite ? " on" : ""}`}
      aria-label={`${label}: ${meta.name}`}
      aria-pressed={meta.favorite}
      onClick={onToggle}
    >
      <Star size={15} strokeWidth={1.75} />
    </button>
  );
}

interface CardTitleProps {
  to: string;
  name: string;
  renaming: boolean;
  onRenamed: (name: string | null) => void;
}

/** A card's name: a link, or a text field while it is being renamed. */
export function CardTitle({ to, name, renaming, onRenamed }: CardTitleProps) {
  if (renaming) return <InlineRename initial={name} onDone={onRenamed} />;
  return (
    <Link to={to} className="card-name" title={name} draggable={false}>
      {name}
    </Link>
  );
}

/** The folder icon of a folder card, which opens the folder. */
export function FolderIconLink({ folder }: { folder: FolderMeta }) {
  return (
    <Link
      to={`/f/${folder.id}`}
      className="folder-card-link"
      aria-label={`Open ${folder.name}`}
      draggable={false}
    >
      <span className="folder-card-icon">
        <Folder size={20} strokeWidth={1.6} />
      </span>
    </Link>
  );
}
