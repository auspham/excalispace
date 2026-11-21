import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { descendantIds } from "../../domain/folderTree";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { fromPersistedScene, referencedFileIds, toPersistedScene } from "../../storage/scene";

export const BACKUP_FORMAT = "excalidraw-manager-backup";
export const BACKUP_VERSION = 1;

export interface BackupFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface BackupDrawing {
  name: string;
  folderId: string | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  scene: string;
  files: BinaryFileData[];
}

export interface LibraryBackup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: number;
  folders: BackupFolder[];
  drawings: BackupDrawing[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

const isBackupFolder = (value: unknown): value is BackupFolder =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  isNullableString(value.parentId);

const isBackupDrawing = (value: unknown): value is BackupDrawing =>
  isRecord(value) &&
  typeof value.name === "string" &&
  isNullableString(value.folderId) &&
  typeof value.favorite === "boolean" &&
  typeof value.createdAt === "number" &&
  typeof value.updatedAt === "number" &&
  typeof value.scene === "string" &&
  Array.isArray(value.files);

export const parseBackup = (text: string): LibraryBackup => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This file is not a library backup.");
  }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT) {
    throw new Error("This file is not a library backup.");
  }
  if (typeof parsed.version !== "number" || parsed.version > BACKUP_VERSION) {
    throw new Error("This backup was made by a newer version of the app.");
  }
  if (!Array.isArray(parsed.folders) || !Array.isArray(parsed.drawings)) {
    throw new Error("This backup is incomplete.");
  }
  if (!parsed.folders.every(isBackupFolder) || !parsed.drawings.every(isBackupDrawing)) {
    throw new Error("This backup contains invalid entries.");
  }
  return {
    format: BACKUP_FORMAT,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === "number" ? parsed.exportedAt : 0,
    folders: parsed.folders,
    drawings: parsed.drawings,
  };
};

export async function buildBackup(repository: LibraryRepository): Promise<LibraryBackup> {
  const [folders, drawings] = await Promise.all([repository.listFolders(), repository.list()]);
  const entries: BackupDrawing[] = [];
  for (const meta of drawings as DrawingMeta[]) {
    const content = await repository.get(meta.id);
    if (!content) continue;
    const referenced = new Set(referencedFileIds(content.elements));
    entries.push({
      name: meta.name,
      folderId: meta.folderId,
      favorite: meta.favorite,
      createdAt: meta.createdAt,
      updatedAt: meta.updatedAt,
      scene: toPersistedScene(content.elements, content.appState),
      files: Object.values(content.files).filter((file) => referenced.has(file.id)),
    });
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    folders: folders.map(({ id, name, parentId }) => ({ id, name, parentId })),
    drawings: entries,
  };
}

export interface RestoreSummary {
  folders: number;
  drawings: number;
}

const orderParentsFirst = (folders: readonly BackupFolder[]): BackupFolder[] => {
  const ids = new Set(folders.map((folder) => folder.id));
  const asMeta: FolderMeta[] = folders.map((folder) => ({
    id: folder.id as FolderId,
    name: folder.name,
    parentId:
      folder.parentId !== null && ids.has(folder.parentId) ? (folder.parentId as FolderId) : null,
    createdAt: 0,
  }));
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const ordered: BackupFolder[] = [];
  const placed = new Set<string>();
  const place = (rootId: FolderId) => {
    for (const id of descendantIds(asMeta, rootId)) {
      if (placed.has(id)) continue;
      const folder = byId.get(id);
      if (folder) {
        ordered.push(folder);
        placed.add(id);
      }
    }
  };
  for (const folder of asMeta.filter((item) => item.parentId === null)) place(folder.id);
  for (const folder of folders) if (!placed.has(folder.id)) ordered.push(folder);
  return ordered;
};

export async function restoreBackup(
  repository: LibraryRepository,
  backup: LibraryBackup,
): Promise<RestoreSummary> {
  const idMap = new Map<string, FolderId>();
  const knownIds = new Set(backup.folders.map((folder) => folder.id));

  for (const folder of orderParentsFirst(backup.folders)) {
    const parent =
      folder.parentId !== null && knownIds.has(folder.parentId)
        ? (idMap.get(folder.parentId) ?? null)
        : null;
    const created = await repository.createFolder(folder.name, parent);
    idMap.set(folder.id, created.id);
  }

  for (const drawing of backup.drawings) {
    const files = Object.fromEntries(drawing.files.map((file) => [file.id, file]));
    const content = fromPersistedScene(drawing.scene, files);
    const folderId = drawing.folderId !== null ? (idMap.get(drawing.folderId) ?? null) : null;
    const created = await repository.create(drawing.name, content, folderId);
    if (drawing.favorite) await repository.setFavorite(created.id, true);
  }

  return { folders: backup.folders.length, drawings: backup.drawings.length };
}
