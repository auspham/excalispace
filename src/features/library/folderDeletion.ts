import type { DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { countDrawingsIn, descendantIds } from "../../domain/folderTree";

/** What the user is looking at right now, taken from the address. */
export interface OpenItem {
  drawingId: string | undefined;
  folderId: string | undefined;
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;

/** The confirmation shown before deleting a folder, spelling out what it contains and what happens to it. */
export function folderDeletionMessage(
  folders: readonly FolderMeta[],
  drawings: readonly DrawingMeta[],
  folder: FolderMeta,
): string {
  const drawingCount = countDrawingsIn(folders, drawings, folder.id);
  const subfolderCount = descendantIds(folders, folder.id).size - 1;
  const contents = [
    drawingCount > 0 ? plural(drawingCount, "drawing") : null,
    subfolderCount > 0 ? plural(subfolderCount, "subfolder") : null,
  ].filter(Boolean);

  if (contents.length === 0) return `Delete folder "${folder.name}"?`;
  const fate = drawingCount > 0 ? " Its drawings will be moved to Recently deleted." : "";
  return `Delete folder "${folder.name}"? It contains ${contents.join(" and ")}.${fate}`;
}

/**
 * Whether the open drawing or folder is inside the folders about to be deleted. If so the page
 * must go home first, so it is not left showing something that no longer exists.
 */
export function isOpenInside(
  doomed: ReadonlySet<FolderId>,
  drawings: readonly DrawingMeta[],
  open: OpenItem,
): boolean {
  if (open.folderId !== undefined && doomed.has(open.folderId as FolderId)) return true;
  const drawingFolder = drawings.find((meta) => meta.id === open.drawingId)?.folderId;
  return drawingFolder != null && doomed.has(drawingFolder);
}
