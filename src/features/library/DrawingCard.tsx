import type { DrawingMeta } from "../../domain/drawing";
import { Menu } from "../../shared/Menu";
import { MoreButton } from "../../shared/MoreButton";
import { useContextMenu } from "../../shared/useContextMenu";
import { useRenaming } from "../../shared/useRenaming";
import { useDragSource } from "../../shell/useDragSource";
import { CardPreview, CardTitle, FavoriteStar } from "./CardParts";
import { drawingSubtitle } from "./cardText";
import { useLibrary } from "./LibraryContext";
import { drawingMenuEntries } from "./menuEntries";

interface DrawingCardProps {
  meta: DrawingMeta;
  showLocation?: boolean;
}

/**
 * A drawing in a grid: preview, name, where it lives and when it changed. It can be dragged into a
 * folder, favorited with the star, and has a menu on right click or the more button.
 */
export function DrawingCard({ meta, showLocation = false }: DrawingCardProps) {
  const library = useLibrary();
  const menu = useContextMenu();
  const dragSource = useDragSource({ kind: "drawing", id: meta.id });

  const rename = useRenaming((name) => void library.renameDrawing(meta.id, name));

  return (
    <article className="card" onContextMenu={menu.onContextMenu} {...dragSource}>
      <CardPreview meta={meta} />
      <FavoriteStar meta={meta} onToggle={() => void library.toggleFavorite(meta)} />
      <MoreButton
        label={`Actions for ${meta.name}`}
        className="card-more"
        onOpen={menu.openBelow}
      />
      <div className="card-footer">
        <CardTitle
          to={`/d/${meta.id}`}
          name={meta.name}
          renaming={rename.renaming}
          onRenamed={rename.onRenamed}
        />
        <span className="card-meta">{drawingSubtitle(meta, library.folders, showLocation)}</span>
      </div>
      {menu.position && (
        <Menu
          position={menu.position}
          onClose={menu.close}
          entries={drawingMenuEntries(meta, library, rename.start)}
        />
      )}
    </article>
  );
}
