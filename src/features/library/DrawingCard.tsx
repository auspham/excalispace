import { MoreHorizontal, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { DrawingMeta } from "../../domain/drawing";
import { pathTo } from "../../domain/folderTree";
import { InlineRename } from "../../shared/InlineRename";
import { Menu, type MenuPosition } from "../../shared/Menu";
import { Thumbnail } from "../../shared/Thumbnail";
import { formatRelativeTime } from "../../shared/time";
import { useDragSource } from "../../shell/useDragSource";
import { useLibrary } from "./LibraryContext";
import { drawingMenuEntries } from "./menuEntries";

/**
 * A drawing in a grid: preview, name, where it lives and when it changed. It can be dragged into a
 * folder, favorited with the star, and has a menu on right click or the more button.
 */
export function DrawingCard({
  meta,
  showLocation = false,
}: {
  meta: DrawingMeta;
  showLocation?: boolean;
}) {
  const library = useLibrary();
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const [renaming, setRenaming] = useState(false);
  const dragSource = useDragSource({ kind: "drawing", id: meta.id });
  const location = pathTo(library.folders, meta.folderId)
    .map((folder) => folder.name)
    .join(" / ");

  return (
    <article
      className="card"
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
      {...dragSource}
    >
      <Link
        to={`/d/${meta.id}`}
        className="card-preview"
        aria-label={`Open ${meta.name}`}
        draggable={false}
      >
        <Thumbnail blob={meta.thumbnail} />
      </Link>
      <button
        type="button"
        className={`card-star${meta.favorite ? " on" : ""}`}
        aria-label={
          meta.favorite ? `Remove ${meta.name} from favorites` : `Add ${meta.name} to favorites`
        }
        aria-pressed={meta.favorite}
        onClick={() => void library.toggleFavorite(meta)}
      >
        <Star size={15} strokeWidth={1.75} />
      </button>
      <button
        type="button"
        className="card-more"
        aria-label={`Actions for ${meta.name}`}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setMenuAt({ x: rect.left, y: rect.bottom + 4 });
        }}
      >
        <MoreHorizontal size={16} />
      </button>
      <div className="card-footer">
        {renaming ? (
          <InlineRename
            initial={meta.name}
            onDone={(name) => {
              setRenaming(false);
              if (name) void library.renameDrawing(meta.id, name);
            }}
          />
        ) : (
          <Link to={`/d/${meta.id}`} className="card-name" title={meta.name} draggable={false}>
            {meta.name}
          </Link>
        )}
        <span className="card-meta">
          {showLocation && location ? `${location} · ` : ""}
          {formatRelativeTime(meta.updatedAt)}
        </span>
      </div>
      {menuAt && (
        <Menu
          position={menuAt}
          onClose={() => setMenuAt(null)}
          entries={drawingMenuEntries(meta, library, () => setRenaming(true))}
        />
      )}
    </article>
  );
}
