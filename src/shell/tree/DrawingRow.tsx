import { File } from "lucide-react";
import type { DrawingMeta } from "../../domain/drawing";
import { useLibrary } from "../../features/library/LibraryContext";
import { drawingMenuEntries } from "../../features/library/menuEntries";
import { Menu } from "../../shared/Menu";
import { classNames } from "../../shared/classNames";
import { useContextMenu } from "../../shared/useContextMenu";
import { useDragSource } from "../useDragSource";
import { RowMoreButton, TreeRow } from "./TreeRow";
import { TreeRowName } from "./TreeRowName";
import { useTree } from "./treeState";
import { useTreeRename } from "./useTreeRename";

/** The class of a drawing's link, marked when it is the drawing currently open. */
const linkClass = ({ isActive }: { isActive: boolean }): string =>
  classNames("tree-link", isActive && "active");

/** A drawing in the tree. It is a drag source, opens the drawing, and has a menu like folders do. */
export function DrawingRow({ meta, depth }: { meta: DrawingMeta; depth: number }) {
  const library = useLibrary();
  const tree = useTree();
  const menu = useContextMenu();
  const dragSource = useDragSource({ kind: "drawing", id: meta.id });
  const rename = useTreeRename(meta.id, (name) => void library.renameDrawing(meta.id, name));

  return (
    <div role="treeitem" aria-selected={false} onContextMenu={menu.onContextMenu}>
      <TreeRow depth={depth} className="tree-row drawing" {...dragSource}>
        <span className="tree-chevron spacer" />
        <TreeRowName
          to={`/d/${meta.id}`}
          name={meta.name}
          icon={<File size={16} strokeWidth={1.75} className="tree-icon" />}
          renaming={rename.renaming}
          onRenamed={rename.onRenamed}
          onOpen={tree.onNavigate}
          className={linkClass}
        />
        {!rename.renaming && <RowMoreButton name={meta.name} onOpen={menu.openBelow} />}
      </TreeRow>
      {menu.position && (
        <Menu
          position={menu.position}
          onClose={menu.close}
          entries={drawingMenuEntries(meta, library, () => tree.startRename(meta.id))}
        />
      )}
    </div>
  );
}
