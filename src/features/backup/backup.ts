import type { DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { descendantIds } from "../../domain/folderTree";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { fromPersistedScene, referencedFileIds, toPersistedScene } from "../../storage/scene";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupDrawing,
  type BackupFolder,
  type LibraryBackup,
} from "./backupFormat";

/** One drawing as it is written to a backup: its scene and only the images the scene uses. */
async function backupDrawing(
  repository: LibraryRepository,
  meta: DrawingMeta,
): Promise<BackupDrawing | null> {
  const content = await repository.get(meta.id);
  if (!content) return null;
  const referenced = new Set(referencedFileIds(content.elements));
  return {
    name: meta.name,
    folderId: meta.folderId,
    favorite: meta.favorite,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    scene: toPersistedScene(content.elements, content.appState),
    files: Object.values(content.files).filter((file) => referenced.has(file.id)),
  };
}

/** Collects the folder tree and every active drawing with its scene and images. Trashed drawings are left out. */
export async function buildBackup(repository: LibraryRepository): Promise<LibraryBackup> {
  const [folders, drawings] = await Promise.all([repository.listFolders(), repository.list()]);
  const entries = await Promise.all(drawings.map((meta) => backupDrawing(repository, meta)));
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    folders: folders.map(({ id, name, parentId }) => ({ id, name, parentId })),
    drawings: entries.filter((entry): entry is BackupDrawing => entry !== null),
  };
}

/** How much a restore added. */
export interface RestoreSummary {
  folders: number;
  drawings: number;
}

/** The folders as tree nodes, with a parent that is missing from the file treated as top level. */
const asTreeNodes = (folders: readonly BackupFolder[]): FolderMeta[] => {
  const ids = new Set(folders.map((folder) => folder.id));
  return folders.map((folder) => ({
    id: folder.id as FolderId,
    name: folder.name,
    parentId:
      folder.parentId !== null && ids.has(folder.parentId) ? (folder.parentId as FolderId) : null,
    createdAt: 0,
  }));
};

/**
 * Orders folders so every parent comes before its children, whatever order the file lists them in.
 * A folder whose parent is missing from the file is treated as top level.
 */
const orderParentsFirst = (folders: readonly BackupFolder[]): BackupFolder[] => {
  const nodes = asTreeNodes(folders);
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const ordered = new Set<BackupFolder>();
  for (const root of nodes.filter((node) => node.parentId === null)) {
    for (const id of descendantIds(nodes, root.id)) ordered.add(byId.get(id) as BackupFolder);
  }
  for (const folder of folders) ordered.add(folder);
  return [...ordered];
};

/** Creates the backup's folders, parents first, and returns how each old id maps to a new one. */
async function restoreFolders(
  repository: LibraryRepository,
  folders: readonly BackupFolder[],
): Promise<Map<string, FolderId>> {
  const idMap = new Map<string, FolderId>();
  for (const folder of orderParentsFirst(folders)) {
    const parent = folder.parentId === null ? null : (idMap.get(folder.parentId) ?? null);
    idMap.set(folder.id, (await repository.createFolder(folder.name, parent)).id);
  }
  return idMap;
}

async function restoreDrawing(
  repository: LibraryRepository,
  drawing: BackupDrawing,
  folderId: FolderId | null,
): Promise<void> {
  const files = Object.fromEntries(drawing.files.map((file) => [file.id, file]));
  const content = fromPersistedScene(drawing.scene, files);
  const created = await repository.create(drawing.name, content, folderId);
  if (drawing.favorite) await repository.setFavorite(created.id, true);
}

/**
 * Adds the backup's folders and drawings to the library. Everything is created fresh with new ids,
 * so restoring never overwrites or merges with existing content. Created and edited dates are not
 * preserved.
 */
export async function restoreBackup(
  repository: LibraryRepository,
  backup: LibraryBackup,
): Promise<RestoreSummary> {
  const idMap = await restoreFolders(repository, backup.folders);
  for (const drawing of backup.drawings) {
    const folderId = drawing.folderId === null ? null : (idMap.get(drawing.folderId) ?? null);
    await restoreDrawing(repository, drawing, folderId);
  }
  return { folders: backup.folders.length, drawings: backup.drawings.length };
}
