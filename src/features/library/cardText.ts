import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { pathTo } from "../../domain/folderTree";
import { formatRelativeTime } from "../../shared/time";

const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

/** The line under a drawing's name: where it lives (when asked for) and when it last changed. */
export function drawingSubtitle(
  meta: DrawingMeta,
  folders: readonly FolderMeta[],
  showLocation: boolean,
): string {
  const location = pathTo(folders, meta.folderId)
    .map((folder) => folder.name)
    .join(" / ");
  const where = showLocation && location ? `${location} · ` : "";
  return `${where}${formatRelativeTime(meta.updatedAt)}`;
}

/** The line under a folder's name: how many drawings it holds and, if any, how many folders. */
export function folderSubtitle(drawingCount: number, subfolderCount: number): string {
  const drawings = `${drawingCount} ${plural(drawingCount, "drawing", "drawings")}`;
  if (subfolderCount === 0) return drawings;
  return `${drawings} · ${subfolderCount} ${plural(subfolderCount, "folder", "folders")}`;
}
