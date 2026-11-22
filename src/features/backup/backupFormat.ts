import type { BinaryFileData } from "@excalidraw/excalidraw/types";

/** Marker that identifies a backup file, so import can tell a backup from an ordinary drawing. */
export const BACKUP_FORMAT = "excalidraw-manager-backup";

/** Version of the backup file format. A file with a higher version is refused rather than misread. */
export const BACKUP_VERSION = 1;

/** A folder in a backup. Ids are only meaningful inside the file, to link drawings and parents. */
export interface BackupFolder {
  id: string;
  name: string;
  parentId: string | null;
}

/** A drawing in a backup: its stored scene, its images, and which backup folder it sits in. */
export interface BackupDrawing {
  name: string;
  folderId: string | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  scene: string;
  files: BinaryFileData[];
}

/** A whole-library backup: the folder tree and every active drawing. */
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

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * Validates a backup file and returns it typed. Throws a message fit to show the user when the file
 * is not a backup, comes from a newer version, or is malformed.
 */
export const parseBackup = (text: string): LibraryBackup => {
  const parsed = parseJson(text);
  invariant(
    isRecord(parsed) && parsed.format === BACKUP_FORMAT,
    "This file is not a library backup.",
  );
  invariant(
    typeof parsed.version === "number" && parsed.version <= BACKUP_VERSION,
    "This backup was made by a newer version of the app.",
  );
  invariant(
    Array.isArray(parsed.folders) && Array.isArray(parsed.drawings),
    "This backup is incomplete.",
  );
  invariant(
    parsed.folders.every(isBackupFolder) && parsed.drawings.every(isBackupDrawing),
    "This backup contains invalid entries.",
  );
  return {
    format: BACKUP_FORMAT,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === "number" ? parsed.exportedAt : 0,
    folders: parsed.folders,
    drawings: parsed.drawings,
  };
};
