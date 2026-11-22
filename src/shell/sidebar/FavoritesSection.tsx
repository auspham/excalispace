import { Star } from "lucide-react";
import { sortDrawings } from "../../domain/drawing";
import { useLibrary } from "../../features/library/LibraryContext";
import { DrawingRow } from "../tree/DrawingRow";

/** The favorited drawings, A to Z. Nothing is shown when there are none. */
export function FavoritesSection() {
  const { drawings } = useLibrary();
  const favorites = sortDrawings(
    (drawings ?? []).filter((meta) => meta.favorite),
    "name",
  );
  if (favorites.length === 0) return null;

  return (
    <div className="sidebar-favorites">
      <div className="sidebar-section-header">
        <span className="sidebar-section-label">
          <Star size={11} strokeWidth={2} /> Favorites
        </span>
      </div>
      <div className="tree" role="group" aria-label="Favorites">
        {favorites.map((meta) => (
          <DrawingRow key={`fav-${meta.id}`} meta={meta} depth={0} />
        ))}
      </div>
    </div>
  );
}
